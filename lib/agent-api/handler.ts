// The agent API's one entry (docs/agent-api.md), given every /api request by app/api/[[...path]]/route.ts through
// lib/agent-api/index.ts. In order:
//   1. With the API off, and for any /api path outside /api/agent/v1, a bare 404, the same for every path and method.
//   2. A right key passes. A missing or wrong key answers 429 from an address locked out for failed authentication (or,
//      while the failure guard is on alert, from one with no recent success), and otherwise 401, the same for every way
//      of being wrong, whatever the method, query or address; it counts as a failure for the address and is written to
//      the audit log. An IPv6 address counts by its /64 (limitKeyOf).
//   3. The rate limits per key and per address (uploads separately) answer 429.
//   4. A query is refused (no address takes one, so no key can travel in an address); a method other than GET, POST,
//      PUT and DELETE answers 405.
//   5. The route: 404 for no address, 405 for a method the address does not take, 403 for the agent key on an owner one.
//   6. The action; every request that changes anything (POST, PUT, DELETE) is written to the audit log with its outcome,
//      except that a key's requests refused for exceeding a rate limit are written once a minute at most, so that a key
//      looping past its limits cannot fill the disk (CD-17).
// An error that is not the API's own answers 500 with a message that names nothing of the server; its details go to the
// server's log only.
import { clientAddress, limitKeyOf } from "../security/client-address.ts";
import { createFailureGuard, createWindowLimiter } from "../security/rate-limit.ts";
import type { Clock, FailureGuard, WindowLimiter } from "../security/rate-limit.ts";
import type { Action, ApiServices } from "./actions/context.ts";
import * as changesetActions from "./actions/changesets.ts";
import * as operations from "./actions/operations.ts";
import * as owner from "./actions/owner.ts";
import * as read from "./actions/read.ts";
import { appendAudit } from "./audit.ts";
import { authenticate } from "./auth.ts";
import type { Caller } from "./auth.ts";
import { absent, failure, success } from "./envelope.ts";
import { AgentApiError, isAgentApiError } from "./errors.ts";
import {
  FAILED_AUTHENTICATION,
  HEAVY_REQUESTS_PER_KEY,
  MAX_BODIES_IN_FLIGHT,
  MAX_CHECKS_IN_FLIGHT,
  REFUSED_LINES_PER_KEY,
  REQUESTS_PER_ADDRESS,
  REQUESTS_PER_KEY,
  UPLOADS_PER_ADDRESS,
  UPLOADS_PER_KEY,
} from "./limits.ts";
import { isChangesetId, isPublishId } from "./paths.ts";
import { apiSegments, matchRoute, METHODS } from "./routes.ts";
import type { ActionName } from "./routes.ts";
import { LockBusyError } from "./store/lock.ts";
import { UnsafePathError } from "./store/safe-path.ts";

/** A count of requests of one kind in progress in this process, with a ceiling. */
export interface Gate {
  /** Counts one more in; false, counting nothing, when the ceiling is reached. */
  enter(): boolean;
  leave(): void;
}

export function createGate(limit: number): Gate {
  let inside = 0;
  return {
    enter() {
      if (inside >= limit) return false;
      inside += 1;
      return true;
    },
    leave() {
      inside = Math.max(0, inside - 1);
    },
  };
}

export interface ApiLimiters {
  readonly failures: FailureGuard;
  readonly requestsPerKey: WindowLimiter;
  readonly requestsPerAddress: WindowLimiter;
  readonly uploadsPerKey: WindowLimiter;
  readonly uploadsPerAddress: WindowLimiter;
  readonly heavyPerKey: WindowLimiter;
  /** A key's requests refused for exceeding a rate limit: one audit line a window (REFUSED_LINES_PER_KEY). */
  readonly refusedLines: WindowLimiter;
  /** Requests with a body in progress (MAX_BODIES_IN_FLIGHT), and whole-site checks (MAX_CHECKS_IN_FLIGHT). */
  readonly bodies: Gate;
  readonly checks: Gate;
}

export interface ApiDeps {
  readonly services: ApiServices;
  readonly limiters: ApiLimiters;
}

export function createLimiters(now?: Clock): ApiLimiters {
  const options = now === undefined ? {} : { now };
  return {
    failures: createFailureGuard({ ...FAILED_AUTHENTICATION, ...options }),
    requestsPerKey: createWindowLimiter(REQUESTS_PER_KEY, options),
    requestsPerAddress: createWindowLimiter(REQUESTS_PER_ADDRESS, options),
    uploadsPerKey: createWindowLimiter(UPLOADS_PER_KEY, options),
    uploadsPerAddress: createWindowLimiter(UPLOADS_PER_ADDRESS, options),
    heavyPerKey: createWindowLimiter(HEAVY_REQUESTS_PER_KEY, options),
    refusedLines: createWindowLimiter(REFUSED_LINES_PER_KEY, options),
    bodies: createGate(MAX_BODIES_IN_FLIGHT),
    checks: createGate(MAX_CHECKS_IN_FLIGHT),
  };
}

/** The methods that may carry a body: every request of them holds a place among the bodies, whether it brings one or not. */
const WITH_BODY: ReadonlySet<string> = new Set(["PUT", "POST"]);

/**
 * Runs `task` holding a place in each gate the request needs; with one full, 503 busy at once. So the memory a process
 * gives bodies and whole-site checks has a ceiling, whatever many requests come together.
 */
async function withGates<T>(request: Request, action: ActionName, limiters: ApiLimiters, task: () => Promise<T>): Promise<T> {
  const needed = [...(WITH_BODY.has(request.method.toUpperCase()) ? [limiters.bodies] : []), ...(HEAVY.has(action) ? [limiters.checks] : [])];
  const entered: Gate[] = [];
  try {
    for (const gate of needed) {
      if (!gate.enter()) throw new AgentApiError("busy", "the server is taking as many uploads or whole-site checks as it can at once: try again in a few seconds", { headers: retryAfter(BUSY_RETRY_MS) });
      entered.push(gate);
    }
    return await task();
  } finally {
    for (const gate of entered) gate.leave();
  }
}

/** The actions that read the whole content folder (HEAVY_REQUESTS_PER_KEY). */
const HEAVY: ReadonlySet<ActionName> = new Set(["listContent", "validate", "submit", "publish", "revert"]);

const ACTIONS: Readonly<Record<ActionName, Action>> = {
  status: read.status,
  schema: read.schema,
  listContent: read.listContent,
  readContent: read.readContent,
  createChangeset: changesetActions.createChangeset,
  listChangesets: changesetActions.listChangesets,
  getChangeset: changesetActions.getChangeset,
  discardChangeset: changesetActions.discardChangeset,
  validate: changesetActions.validate,
  submit: changesetActions.submit,
  putContent: operations.putContent,
  deleteContent: operations.deleteContent,
  putMedia: operations.putMedia,
  deleteMedia: operations.deleteMedia,
  publish: owner.publish,
  reject: owner.reject,
  listPublishes: owner.listPublishes,
  revert: owner.revert,
};

const MUTATING: ReadonlySet<string> = new Set(["POST", "PUT", "DELETE"]);
const BUSY_RETRY_MS = 5000;
const WWW_AUTHENTICATE = 'Bearer realm="agent-api"';

function retryAfter(ms: number): Record<string, string> {
  return { "Retry-After": String(Math.max(1, Math.ceil(ms / 1000))) };
}

function toApiError(error: unknown): AgentApiError {
  if (isAgentApiError(error)) return error;
  if (error instanceof LockBusyError) return new AgentApiError("busy", "another change is being made: try again in a few seconds", { headers: retryAfter(BUSY_RETRY_MS) });
  if (error instanceof UnsafePathError) return new AgentApiError("invalid_path", "the path is not one the API accepts");
  console.error("agent API: a request failed", error);
  return new AgentApiError("internal_error", "the request could not be completed; the server's log has the details");
}

interface Audit {
  (outcome: string, status: number, caller: Caller | null, id: string | null, publish?: string): Promise<void>;
}

function auditor(request: Request, deps: ApiDeps, address: string, path: string): Audit {
  return async (outcome, status, caller, id, publish) => {
    const changeset = id !== null && isChangesetId(id) ? id : null;
    const publishId = publish ?? (id !== null && isPublishId(id) ? id : null);
    const line = {
      at: deps.services.now().toISOString(),
      role: caller?.role ?? null,
      key: caller?.actor.key ?? null,
      address,
      method: request.method.toUpperCase(),
      path,
      changeset,
      publish: publishId,
      outcome,
      status,
    };
    await appendAudit(deps.services.store.data, line).catch((error: unknown) => console.error("agent API: the audit log could not be written", error));
  };
}

/**
 * The caller of a right key. A key is 32 random bytes, which no number of guesses finds: it is checked first, and a right
 * one passes whatever the lock-outs, so that no flood of wrong ones can keep the agent or the owner out. Only a wrong
 * attempt is refused for a lock-out (written nowhere), or counted and written to the audit log; on alert, an address
 * with no recent success is refused, so a flood from ever new addresses adds at most the ceiling's lines to the log.
 */
async function authenticated(request: Request, deps: ApiDeps, limitKey: string, audit: Audit): Promise<Caller> {
  const { failures } = deps.limiters;
  const result = authenticate(request.headers.get("authorization"), deps.services.config.keys);
  if (result.ok) {
    failures.succeed(limitKey);
    return result.caller;
  }
  const locked = failures.lockedFor(limitKey);
  if (locked > 0) throw new AgentApiError("rate_limited", "too many failed attempts: try again later", { headers: retryAfter(locked) });
  failures.fail(limitKey);
  await audit("unauthorized", 401, null, null);
  throw new AgentApiError("unauthorized", "a valid key is required: send Authorization: Bearer <key>", { headers: { "WWW-Authenticate": WWW_AUTHENTICATE } });
}

function limit(caller: Caller, method: string, limitKey: string, limiters: ApiLimiters): void {
  const waits = [limiters.requestsPerKey.hit(caller.digest), limiters.requestsPerAddress.hit(limitKey)];
  if (method === "PUT") waits.push(limiters.uploadsPerKey.hit(caller.digest), limiters.uploadsPerAddress.hit(limitKey));
  const wait = Math.max(...waits);
  if (wait > 0) throw new AgentApiError("rate_limited", "too many requests: slow down and try again", { headers: retryAfter(wait) });
}

/** The API's answer to a request; `deps` is null when the API is off. */
export async function handleRequest(request: Request, deps: ApiDeps | null): Promise<Response> {
  const url = new URL(request.url);
  const segments = apiSegments(url.pathname);
  if (deps === null || segments === null) return absent();
  const method = request.method.toUpperCase();
  const address = clientAddress(request.headers);
  const limitKey = limitKeyOf(address);
  const audit = auditor(request, deps, address, url.pathname);
  let caller: Caller | null = null;
  let id: string | null = null;
  try {
    // A caller without a right key learns nothing but 401: not whether its query, method or address would do.
    caller = await authenticated(request, deps, limitKey, audit);
    limit(caller, method, limitKey, deps.limiters);
    if (url.search !== "") throw new AgentApiError("query_not_allowed", "no address of the API takes a query: the key goes in the Authorization header, data in the body");
    if (!(METHODS as readonly string[]).includes(method)) {
      throw new AgentApiError("method_not_allowed", `the API answers ${METHODS.join(", ")} only`, { headers: { Allow: METHODS.join(", ") } });
    }
    const found = matchRoute(method, segments);
    if (found.kind === "none") throw new AgentApiError("not_found", "the API has no such address: GET /api/agent/v1/schema and docs/agent-api.md list them");
    if (found.kind === "method") throw new AgentApiError("method_not_allowed", `this address answers ${found.allow.join(", ")}`, { headers: { Allow: found.allow.join(", ") } });
    const { route, rest } = found.match;
    id = found.match.id;
    if (route.owner && caller.role !== "owner") throw new AgentApiError("forbidden", "only the owner key may do this");
    if (HEAVY.has(route.action)) {
      const wait = deps.limiters.heavyPerKey.hit(caller.digest);
      if (wait > 0) throw new AgentApiError("rate_limited", "too many checks of the whole site: wait and try again", { headers: retryAfter(wait) });
    }
    const context = { services: deps.services, caller, request, id, rest };
    const outcome = await withGates(request, route.action, deps.limiters, () => ACTIONS[route.action](context));
    if (MUTATING.has(method)) await audit("ok", outcome.status, caller, outcome.changeset ?? id, outcome.publish);
    return success(outcome.data, outcome.status);
  } catch (error) {
    const apiError = toApiError(error);
    const written = caller !== null && MUTATING.has(method) && (apiError.code !== "rate_limited" || deps.limiters.refusedLines.hit(caller.digest) === 0);
    if (written) await audit(apiError.code, apiError.status, caller, id);
    return failure(apiError);
  }
}
