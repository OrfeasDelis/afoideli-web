// A changeset: a named draft of operations, and the state it is in (docs/agent-api.md).
//   draft ──submit──▶ submitted ──publish──▶ published
//   draft ──discard (DELETE, the folder goes)      submitted ──reject──▶ rejected
// Each operation names a path and the SHA-256 of the published file it was made against (`base`, null for a file that
// was not there), so that a publish can tell when another publish changed that file meanwhile and refuse rather than
// overwrite it. Every change to a draft clears its last validation, and a draft is submitted only with a passing
// validation of its current operations. Transitions are pure: each returns a new changeset or throws an AgentApiError.
// changeset.json is read back through ChangesetSchema, so a file changed by hand cannot bring in a state, an id or a path
// the rules do not allow.
import { z } from "zod";
import type { Problem } from "../content/problems.ts";
import { AgentApiError, capProblems } from "./errors.ts";
import { MAX_CHANGESET_BYTES, MAX_CHANGESET_CONTENT_BYTES, MAX_NOTE_LENGTH, MAX_OPERATIONS, MAX_PROBLEMS, MAX_REASON_LENGTH } from "./limits.ts";
import type { MediaFormat } from "./paths.ts";
import { checkContentPath, checkMediaPath, isChangesetId, isPublishId } from "./paths.ts";
import { PDF_ACTION_TOKENS } from "./pdf-actions.ts";
import type { PdfActions } from "./pdf-actions.ts";

export const ROLES = ["agent", "owner"] as const;
export type Role = (typeof ROLES)[number];

export const CHANGESET_STATES = ["draft", "submitted", "published", "rejected"] as const;
export type ChangesetState = (typeof CHANGESET_STATES)[number];

export interface Actor {
  readonly role: Role;
  /**
   * The first eight hexadecimal digits of the key's digest; "cli" for the owner's command line; "supervisor" for
   * npm run serve, when it rolls back a publish the new server process could not serve.
   */
  readonly key: string;
}

/** The supervisor, as the actor of a rollback. */
export const SUPERVISOR: Actor = { role: "owner", key: "supervisor" };

export interface PutContent {
  readonly kind: "put-content";
  readonly path: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly base: string | null;
  readonly at: string;
}

export interface DeleteContent {
  readonly kind: "delete-content";
  readonly path: string;
  readonly base: string;
  readonly at: string;
}

export interface PutMedia {
  readonly kind: "put-media";
  readonly path: string;
  readonly sha256: string;
  readonly bytes: number;
  readonly format: MediaFormat;
  readonly width: number | null;
  readonly height: number | null;
  readonly base: null;
  readonly at: string;
  /** A PDF's action tokens as counted at upload (lib/agent-api/pdf-actions.ts); absent for a photograph. */
  readonly actions?: PdfActions;
}

export type Operation = PutContent | DeleteContent | PutMedia;

export interface Validation {
  readonly at: string;
  readonly ok: boolean;
  /** The first MAX_PROBLEMS problems. */
  readonly problems: readonly Problem[];
  /** How many problems the validation found. */
  readonly problemCount?: number;
}

export interface Decision {
  readonly kind: "published" | "rejected";
  readonly at: string;
  readonly by: Actor;
  readonly reason: string | null;
  readonly publish: string | null;
}

export interface Changeset {
  readonly id: string;
  readonly note: string;
  readonly state: ChangesetState;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly createdBy: Actor;
  readonly operations: readonly Operation[];
  readonly validation: Validation | null;
  readonly submittedAt: string | null;
  readonly decision: Decision | null;
}

// ---------------------------------------------------------------- the file on disk

const Iso = z.iso.datetime({ offset: false });
const Digest = z.string().regex(/^[0-9a-f]{64}$/u);
const Size = z.number().int().nonnegative();
const Pixels = z.number().int().positive().nullable();
const ContentPathText = z.string().refine((path) => checkContentPath(path).ok);
const MediaPathText = z.string().refine((path) => checkMediaPath(path).ok);
export const ActorSchema = z.strictObject({ role: z.enum(ROLES), key: z.string().regex(/^(?:[0-9a-f]{8}|cli|supervisor)$/u) });

const OperationSchema = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("put-content"), path: ContentPathText, sha256: Digest, bytes: Size, base: Digest.nullable(), at: Iso }),
  z.strictObject({ kind: z.literal("delete-content"), path: ContentPathText, base: Digest, at: Iso }),
  z.strictObject({
    kind: z.literal("put-media"),
    path: MediaPathText,
    sha256: Digest,
    bytes: Size,
    format: z.enum(["jpeg", "png", "webp", "avif", "pdf"]),
    width: Pixels,
    height: Pixels,
    base: z.null(),
    at: Iso,
    actions: z.partialRecord(z.enum(PDF_ACTION_TOKENS), z.number().int().positive()).optional(),
  }),
]);

const ProblemSchema = z.strictObject({ file: z.string(), path: z.string(), rule: z.string(), message: z.string() });

export const ChangesetSchema = z.strictObject({
  id: z.string().refine(isChangesetId),
  note: z.string().max(MAX_NOTE_LENGTH),
  state: z.enum(CHANGESET_STATES),
  createdAt: Iso,
  updatedAt: Iso,
  createdBy: ActorSchema,
  operations: z.array(OperationSchema).max(MAX_OPERATIONS),
  validation: z.strictObject({ at: Iso, ok: z.boolean(), problems: z.array(ProblemSchema).max(MAX_PROBLEMS), problemCount: z.number().int().nonnegative().optional() }).nullable(),
  submittedAt: Iso.nullable(),
  decision: z
    .strictObject({
      kind: z.enum(["published", "rejected"]),
      at: Iso,
      by: ActorSchema,
      reason: z.string().max(MAX_REASON_LENGTH).nullable(),
      publish: z.string().refine(isPublishId).nullable(),
    })
    .nullable(),
});

/** A changeset read back from its file, or null when the file is not one. */
export function parseChangeset(value: unknown): Changeset | null {
  const result = ChangesetSchema.safeParse(value);
  return result.success ? (result.data as Changeset) : null;
}

// ---------------------------------------------------------------- transitions

function requireDraft(changeset: Changeset): void {
  if (changeset.state !== "draft") {
    throw new AgentApiError("not_draft", `changeset ${changeset.id} is ${changeset.state}: only a draft can be changed`);
  }
}

function requireSubmitted(changeset: Changeset): void {
  if (changeset.state === "published") {
    throw new AgentApiError("not_submitted", `changeset ${changeset.id} is already published (${changeset.decision?.publish ?? "publish unknown"})`);
  }
  if (changeset.state !== "submitted") {
    throw new AgentApiError("not_submitted", `changeset ${changeset.id} is ${changeset.state}: only a submitted changeset can be published or rejected`);
  }
}

/** The bytes of every file the changeset puts. */
export function changesetBytes(changeset: Changeset): number {
  return changeset.operations.reduce((total, operation) => total + (operation.kind === "delete-content" ? 0 : operation.bytes), 0);
}

export function operationFor(changeset: Changeset, path: string): Operation | undefined {
  return changeset.operations.find((operation) => operation.path === path);
}

export function newChangeset(id: string, note: string, by: Actor, at: string): Changeset {
  return { id, note, state: "draft", createdAt: at, updatedAt: at, createdBy: by, operations: [], validation: null, submittedAt: null, decision: null };
}

/** The draft with `operation` in place of any operation on the same path; its last validation is cleared. */
export function withOperation(changeset: Changeset, operation: Operation): Changeset {
  requireDraft(changeset);
  const operations = [...changeset.operations.filter((existing) => existing.path !== operation.path), operation];
  if (operations.length > MAX_OPERATIONS) {
    throw new AgentApiError("limit_exceeded", `a changeset holds at most ${MAX_OPERATIONS} operations: submit this one and start another`);
  }
  const next: Changeset = { ...changeset, operations, validation: null, updatedAt: operation.at };
  if (changesetBytes(next) > MAX_CHANGESET_BYTES) {
    throw new AgentApiError("limit_exceeded", `the files of a changeset come to at most ${MAX_CHANGESET_BYTES} bytes: submit this one and start another`);
  }
  const recordBytes = operations.reduce((sum, one) => (one.kind === "put-content" ? sum + one.bytes : sum), 0);
  if (recordBytes > MAX_CHANGESET_CONTENT_BYTES) {
    throw new AgentApiError("limit_exceeded", `the records of a changeset come to at most ${MAX_CHANGESET_CONTENT_BYTES} bytes: submit this one and start another`);
  }
  return next;
}

/** The draft without its operation on `path`; its last validation is cleared. */
export function withoutOperation(changeset: Changeset, path: string, at: string): Changeset {
  requireDraft(changeset);
  if (operationFor(changeset, path) === undefined) throw new AgentApiError("not_found", `changeset ${changeset.id} holds no operation on ${path}`);
  return { ...changeset, operations: changeset.operations.filter((operation) => operation.path !== path), validation: null, updatedAt: at };
}

/** The changeset with its validation now: the first MAX_PROBLEMS problems kept, with how many there were. */
export function withValidation(changeset: Changeset, problems: readonly Problem[], at: string, count: number = problems.length): Changeset {
  return { ...changeset, validation: { at, ok: count === 0, problems: capProblems(problems), problemCount: count } };
}

/** The draft submitted: it must hold an operation and pass its validation; it is read-only for the agent from then on. */
export function submitted(changeset: Changeset, at: string): Changeset {
  requireDraft(changeset);
  if (changeset.operations.length === 0) throw new AgentApiError("invalid_changeset", `changeset ${changeset.id} holds no operation: there is nothing to submit`);
  if (changeset.validation === null) throw new AgentApiError("invalid_changeset", `validate changeset ${changeset.id} before submitting it`);
  if (!changeset.validation.ok) {
    throw new AgentApiError("invalid_changeset", `changeset ${changeset.id} has problems: fix them and validate again`, { problems: changeset.validation.problems });
  }
  return { ...changeset, state: "submitted", submittedAt: at, updatedAt: at };
}

export function rejected(changeset: Changeset, reason: string, by: Actor, at: string): Changeset {
  requireSubmitted(changeset);
  return { ...changeset, state: "rejected", updatedAt: at, decision: { kind: "rejected", at, by, reason, publish: null } };
}

export function published(changeset: Changeset, publish: string, by: Actor, at: string): Changeset {
  requireSubmitted(changeset);
  return { ...changeset, state: "published", updatedAt: at, decision: { kind: "published", at, by, reason: null, publish } };
}

/** Throws unless the changeset may be published now (submitted, not yet published). */
export function assertPublishable(changeset: Changeset): void {
  requireSubmitted(changeset);
}

/** A published changeset whose publish was rolled back because the site could not be served with it: rejected. */
export function rolledBack(changeset: Changeset, reason: string, at: string): Changeset {
  if (changeset.state !== "published") return changeset;
  return { ...changeset, state: "rejected", updatedAt: at, decision: { kind: "rejected", at, by: SUPERVISOR, reason, publish: changeset.decision?.publish ?? null } };
}
