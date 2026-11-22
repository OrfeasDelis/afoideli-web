// What an action runs with (lib/agent-api/handler.ts calls it): the services of the process (configuration, store,
// changesets, publishes, clock), the authenticated caller, the request (its body is read by the action that takes one),
// and the route's id and path segments as they arrived.
import type { Caller } from "../auth.ts";
import type { Checks } from "../checks.ts";
import type { Changeset } from "../changeset-model.ts";
import type { ChangesetRepo } from "../changeset-repo.ts";
import type { AgentApiConfig } from "../config.ts";
import { AgentApiError } from "../errors.ts";
import { checkContentPath, checkMediaPath, isChangesetId, isPublishId } from "../paths.ts";
import type { ContentPath, MediaPath } from "../paths.ts";
import type { PublishRepo } from "../publish-record.ts";
import type { PublishServices } from "../publish.ts";
import type { AgentStore } from "../store/types.ts";

export interface ApiServices {
  readonly config: AgentApiConfig;
  readonly store: AgentStore;
  readonly changesets: ChangesetRepo;
  readonly publishes: PublishRepo;
  /** The whole-site checks: in a worker in the server process and npm run serve, in place on the command line. */
  readonly checks: Checks;
  readonly now: () => Date;
}

export interface ActionContext {
  readonly services: ApiServices;
  readonly caller: Caller;
  readonly request: Request;
  readonly id: string | null;
  readonly rest: string | null;
}

export interface ActionResult {
  readonly status: number;
  readonly data: unknown;
  /** The changeset or publish the request concerned, for the audit log. */
  readonly changeset?: string;
  readonly publish?: string;
}

export type Action = (context: ActionContext) => Promise<ActionResult>;

export function nowIso(services: ApiServices): string {
  return services.now().toISOString();
}

export function publishServices(services: ApiServices): PublishServices {
  return { store: services.store, changesets: services.changesets, publishes: services.publishes, checks: services.checks, stage: services.config.stage, now: services.now };
}

export function changesetIdOf(context: ActionContext): string {
  const id = context.id ?? "";
  if (!isChangesetId(id)) throw new AgentApiError("invalid_id", "a changeset id is cs- followed by 24 hexadecimal digits, as POST /changesets gives it");
  return id;
}

export function publishIdOf(context: ActionContext): string {
  const id = context.id ?? "";
  if (!isPublishId(id)) throw new AgentApiError("invalid_id", "a publish id is pub- followed by 24 hexadecimal digits, as GET /publishes lists it");
  return id;
}

export function contentPathOf(context: ActionContext): ContentPath {
  const checked = checkContentPath(context.rest ?? "");
  if (!checked.ok) throw new AgentApiError("invalid_path", checked.reason);
  return checked.value;
}

export function mediaPathOf(context: ActionContext): MediaPath {
  const checked = checkMediaPath(context.rest ?? "");
  if (!checked.ok) throw new AgentApiError("invalid_path", checked.reason);
  return checked.value;
}

export async function loadChangeset(services: ApiServices, id: string): Promise<Changeset> {
  const changeset = await services.changesets.get(id);
  if (changeset === null) throw new AgentApiError("not_found", `there is no changeset ${id}`);
  return changeset;
}

/** The fields of a JSON body that must be an object holding exactly the named keys. */
export function fieldsOf(body: unknown, keys: readonly string[]): Readonly<Record<string, unknown>> {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new AgentApiError("bad_request", `send a JSON object with ${keys.join(" and ")}`);
  const unknown = Object.keys(body).filter((key) => !keys.includes(key));
  if (unknown.length > 0) throw new AgentApiError("bad_request", `unknown field ${unknown.join(", ")}: send ${keys.join(" and ")} only`);
  return body as Readonly<Record<string, unknown>>;
}

/**
 * Control characters (line breaks included), format characters (bidirectional controls, zero-width characters) and the
 * line and paragraph separators: a note or a reason is one line of plain text, and the owner reads it in a terminal
 * (scripts/lib/agent/terminal.ts).
 */
const CONTROLS = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u;

/** A text field of a body: one line of text with something visible in it, `max` characters at most, trimmed. */
export function textField(fields: Readonly<Record<string, unknown>>, key: string, max: number): string {
  const value = fields[key];
  if (typeof value !== "string" || value.trim() === "") throw new AgentApiError("bad_request", `${key} is required: a short text`);
  const text = value.trim();
  if (text.length > max) throw new AgentApiError("bad_request", `${key} is at most ${max} characters`);
  if (CONTROLS.test(text)) throw new AgentApiError("bad_request", `${key} is one line of text: no line breaks, tabs or other control characters`);
  return text;
}
