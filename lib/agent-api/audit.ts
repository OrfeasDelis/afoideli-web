// The audit log (docs/agent-api.md): audit.jsonl in the data folder, one JSON line per request that changes anything
// (POST, PUT, DELETE) and per failed authentication, and one per change the owner makes from the command line or the
// supervisor makes when it restores a backup. A line names the time, the role, the first eight hexadecimal digits of the
// key's digest, the client address, the method, the path, the changeset or publish id, the outcome and the status.
// Never a key, never a body, never a query (the API refuses every query). The log is kept to a size, since refused
// requests are logged too and a key looping at its limits would add some 250 MB a day: when the next line would take
// audit.jsonl past its limit, the file is renamed audit-<time of that line>-<random>.jsonl, which sorts by time, and the
// line begins a new audit.jsonl; past their number, the oldest renamed logs are removed. A rename is one step, and a
// writer that finds the log already renamed by another writes on, so no line is lost. Nor is one lost while the log
// cannot be kept to its size: a full log that cannot be renamed (on Windows, while another program, a backup say, holds
// it open) takes the line past its size, and the next line tries the rename again; an old log that cannot be removed goes
// at the next rename. The server's log says so each time.
import { randomBytes } from "node:crypto";
import type { Role } from "./changeset-model.ts";
import { MAX_AUDIT_BYTES, MAX_AUDIT_FILES } from "./limits.ts";
import { readRecord } from "./records.ts";
import type { FileArea } from "./store/types.ts";

export const AUDIT_LOG = "audit.jsonl";
/** A renamed log: the time of the line that filled it, in a form that sorts, and a random part. */
const ROTATED = /^audit-\d{8}T\d{9}Z-[0-9a-f]{8}\.jsonl$/u;

export interface AuditRotation {
  /** The size audit.jsonl is kept below, unless its one line is larger. */
  readonly maxBytes: number;
  /** How many renamed logs are kept, the newest. */
  readonly maxFiles: number;
}

export const AUDIT_ROTATION: AuditRotation = { maxBytes: MAX_AUDIT_BYTES, maxFiles: MAX_AUDIT_FILES };
/** A path in a line is cut to this length: an address is the caller's to choose. */
export const MAX_AUDIT_PATH = 512;

export interface AuditLine {
  readonly at: string;
  readonly role: Role | null;
  /** The first eight hexadecimal digits of the key's digest; "cli" for the owner's command line; null when unknown. */
  readonly key: string | null;
  readonly address: string;
  readonly method: string;
  readonly path: string;
  readonly changeset: string | null;
  readonly publish: string | null;
  /** "ok", or the error code. */
  readonly outcome: string;
  readonly status: number;
}

/** The line as it is written: one JSON object and a newline. */
export function auditText(line: AuditLine): string {
  return `${JSON.stringify({ ...line, path: line.path.slice(0, MAX_AUDIT_PATH) })}\n`;
}

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "ENOENT";
}

/** "2026-11-22T19:00:03.000Z" as "20261122T190003000Z". */
function stampOf(at: string): string {
  return at.replace(/[-:.]/gu, "");
}

/** What the server's log says when the log was not kept to its size this time; the line itself was written. */
const NOT_KEPT_TO_SIZE =
  "agent API: the audit log could not be kept to its size (the full log could not be renamed, or an old one removed); the line was written all the same, and the next line past the size tries again";

/**
 * Renames the full log and removes the oldest renamed logs past their number; nothing when another writer renamed it
 * first. Any other failure is thrown, for the caller to tell once its line is written.
 */
async function rotate(data: FileArea, at: string, rotation: AuditRotation): Promise<void> {
  try {
    await data.rename(AUDIT_LOG, `audit-${stampOf(at)}-${randomBytes(4).toString("hex")}.jsonl`);
  } catch (error) {
    if (isMissing(error)) return;
    throw error;
  }
  const renamed = (await data.children("")).filter((name) => ROTATED.test(name));
  for (const old of renamed.slice(0, Math.max(0, renamed.length - rotation.maxFiles))) await data.remove(old);
}

/** Appends the line, keeping the log to its size first; throws only when the line itself cannot be written. */
export async function appendAudit(data: FileArea, line: AuditLine, rotation: AuditRotation = AUDIT_ROTATION): Promise<void> {
  const text = Buffer.from(auditText(line), "utf8");
  const size = (await data.size(AUDIT_LOG)) ?? 0;
  const full = size > 0 && size + text.length > rotation.maxBytes;
  const refused = full ? await rotate(data, line.at, rotation).then(() => null, (error: unknown) => ({ error })) : null;
  await data.append(AUDIT_LOG, text);
  if (refused !== null) console.error(NOT_KEPT_TO_SIZE, refused.error);
}

function linesOf(bytes: Uint8Array | null): AuditLine[] {
  if (bytes === null) return [];
  return Buffer.from(bytes)
    .toString("utf8")
    .split("\n")
    .filter((text) => text.trim() !== "")
    .map((text) => readRecord(Buffer.from(text, "utf8")))
    .filter((line): line is AuditLine => typeof line === "object" && line !== null);
}

/** Every line of the log, the renamed logs first, oldest first; a line that does not parse is skipped. */
export async function readAudit(data: FileArea): Promise<readonly AuditLine[]> {
  const renamed = (await data.children("")).filter((name) => ROTATED.test(name));
  const files = await Promise.all([...renamed, AUDIT_LOG].map((name) => data.read(name)));
  return files.flatMap(linesOf);
}
