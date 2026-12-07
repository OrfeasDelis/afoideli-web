// The site-wide password (docs/agent-api.md, "The site password"): one setting, SITE_ACCESS_PASSWORD_SHA256. Unset, the
// site is open. Set, every response of the site needs the password, pages and files alike (photographs, the image
// optimizer, scripts and styles): proxy.ts runs this for every path but /api, which has its own keys. With
// MEDIA_BASE_URL set, the records' pictures come from the public picture store instead, which no password covers. HTTP
// Basic authentication: any user name, the password's SHA-256 compared in constant time with the configured digest (and
// with the one-time digest npm run serve sets for its own checks of a new server process,
// SITE_ACCESS_SUPERVISOR_SHA256); a neutral realm; no login page, no cookie, no session. A right password always
// passes. A wrong one counts towards a growing lock-out with the same policy as the API's (FAILED_AUTHENTICATION, a
// guard of its own), which only turns the answer to a wrong password from 401 into 429: it limits no guessing, so the
// password must be one npm run agent:keygen made. A request without credentials is always a challenge, never a failure,
// since a browser asks for the password that way.
//
// The image optimizer fetches the photograph it optimizes through the server's own router with a request of no headers at
// all (next/dist/server/image-optimizer.js, fetchInternalImage), which cannot carry the visitor's password. So a GET with
// no Host header passes for a photograph the optimizer serves only once per authenticated /_next/image request for that
// same photograph, within GRANT_MS. Node.js refuses an HTTP/1.1 request without Host, so from outside only an HTTP/1.0
// client can send one, and it gets a photograph only in the moment after someone with the password asked for it; the
// front proxy of npm run serve refuses every request without Host (scripts/lib/serve/front-proxy.ts), which closes even
// that.
import type { Env } from "../env.ts";
import { clientAddress, limitKeyOf } from "./client-address.ts";
import { isOptimizableImagePath } from "./images.ts";
import { createFailureGuard, FAILED_AUTHENTICATION } from "./rate-limit.ts";
import type { Clock } from "./rate-limit.ts";
import { matchDigest, sameDigest, sha256Hex } from "./secrets.ts";

export interface GateRequest {
  readonly method: string;
  readonly pathname: string;
  readonly searchParams: URLSearchParams;
  readonly headers: Headers;
}

export type GateDecision = { readonly kind: "pass" } | { readonly kind: "challenge" } | { readonly kind: "locked"; readonly retryAfterSeconds: number };

export interface SiteGateOptions {
  /** The digests a password may match; none leaves the site open. */
  readonly digests: readonly string[];
  /**
   * npm run serve's one-time digest (SITE_ACCESS_SUPERVISOR_SHA256), for its checks of a new server process: it passes
   * before the failure guard, so that no lock-out can make a publish's check fail; its password is 32 random bytes.
   */
  readonly supervisorDigest?: string | null;
  readonly now?: Clock;
  readonly grantMs?: number;
}

export interface SiteGate {
  readonly enabled: boolean;
  check(request: GateRequest): GateDecision;
}

/**
 * How long after an authenticated /_next/image request the optimizer's own fetch of that photograph may pass. The fetch
 * follows within milliseconds, before any resizing; when the optimizer answers from its cache it makes no fetch, and the
 * pass lapses unused after this time (on a bare next start an HTTP/1.0 client without Host could take it meanwhile).
 */
export const GRANT_MS = 5000;
/** Photographs with a pass waiting, at most; the oldest is dropped beyond. */
const MAX_GRANTS = 1000;

const PASS: GateDecision = { kind: "pass" };
const CHALLENGE: GateDecision = { kind: "challenge" };

interface Grant {
  readonly count: number;
  readonly until: number;
}

/** The password of a Basic header: null for no credentials (or another scheme); "" for Basic credentials it cannot read. */
function basicPassword(header: string | null): string | null {
  const value = header?.trim() ?? "";
  if (!/^Basic\b/iu.test(value)) return null;
  try {
    const bytes = Uint8Array.from(atob(value.slice("Basic".length).trim()), (char) => char.charCodeAt(0));
    const text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const colon = text.indexOf(":");
    return colon === -1 ? "" : text.slice(colon + 1);
  } catch {
    return "";
  }
}

function lockedOut(ms: number): GateDecision {
  return { kind: "locked", retryAfterSeconds: Math.max(1, Math.ceil(ms / 1000)) };
}

export function createSiteGate(options: SiteGateOptions): SiteGate {
  const digests = options.digests;
  const now = options.now ?? Date.now;
  const grantMs = options.grantMs ?? GRANT_MS;
  const guard = createFailureGuard({ ...FAILED_AUTHENTICATION, now });
  const grants = new Map<string, Grant>();

  const grant = (path: string | null): void => {
    if (path === null || !isOptimizableImagePath(path)) return;
    const time = now();
    const held = grants.get(path);
    grants.delete(path);
    grants.set(path, { count: (held !== undefined && held.until > time ? held.count : 0) + 1, until: time + grantMs });
    if (grants.size > MAX_GRANTS) grants.delete(grants.keys().next().value ?? path);
  };

  const take = (path: string): boolean => {
    const held = grants.get(path);
    if (held === undefined || held.until <= now()) {
      grants.delete(path);
      return false;
    }
    if (held.count <= 1) grants.delete(path);
    else grants.set(path, { ...held, count: held.count - 1 });
    return true;
  };

  /** An authenticated request passes; an optimizer request also lets the optimizer's own fetch of its photograph through. */
  const passed = (request: GateRequest): GateDecision => {
    if (request.pathname === "/_next/image") grant(request.searchParams.get("url"));
    return PASS;
  };

  return {
    enabled: digests.length > 0,
    check(request) {
      if (digests.length === 0) return PASS;
      if (request.headers.get("host") === null) return request.method === "GET" && take(request.pathname) ? PASS : CHALLENGE;
      const password = basicPassword(request.headers.get("authorization"));
      const address = limitKeyOf(clientAddress(request.headers));
      // A right password always passes, from any address and during any lock-out or alert: no one else's wrong attempts,
      // and no X-Forwarded-For someone names, can keep out a visitor who has it.
      if (password !== null && password !== "") {
        if (options.supervisorDigest && sameDigest(sha256Hex(password), options.supervisorDigest)) return passed(request);
        if (matchDigest(password, digests) !== -1) {
          guard.succeed(address);
          return passed(request);
        }
      }
      // No credentials is a browser asking for the prompt: always the challenge, never counted, never a 429.
      if (password === null) return CHALLENGE;
      // A wrong password: 429 while its address is locked out (not counted), else counted and challenged. The one that
      // starts a lock-out is challenged too, as the API answers the wrong key that starts one (lib/agent-api/handler.ts),
      // so that both answer ten wrong attempts 401 and the ones after them 429, as docs/agent-api.md says.
      const locked = guard.lockedFor(address);
      if (locked > 0) return lockedOut(locked);
      guard.fail(address);
      return CHALLENGE;
    },
  };
}

/** The gate the environment sets: on only with SITE_ACCESS_PASSWORD_SHA256, npm run serve's own digest beside it. */
export function siteGateFromEnv(env: Pick<Env, "SITE_ACCESS_PASSWORD_SHA256" | "SITE_ACCESS_SUPERVISOR_SHA256">): SiteGate {
  if (env.SITE_ACCESS_PASSWORD_SHA256 === null) return createSiteGate({ digests: [] });
  return createSiteGate({ digests: [env.SITE_ACCESS_PASSWORD_SHA256], supervisorDigest: env.SITE_ACCESS_SUPERVISOR_SHA256 });
}
