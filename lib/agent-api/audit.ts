// The audit log (docs/agent-api.md): audit.jsonl in the data folder, one JSON line per request that changes anything
// (POST, PUT, DELETE) and per failed authentication, and one per change the owner makes from the command line or the
// supervisor makes when it restores a backup. A line names the time, the role, the first eight hexadecimal digits of the
// key's digest, the client address, the method, the path, the changeset or publish id, the outcome and the status.
// Never a key, never a body, never a query (the API refuses every query).
import type { Role } from "./changeset-model.ts";
import { readRecord } from "./records.ts";
import type { FileArea } from "./store/types.ts";

export const AUDIT_LOG = "audit.jsonl";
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

export async function appendAudit(data: FileArea, line: AuditLine): Promise<void> {
  await data.append(AUDIT_LOG, Buffer.from(auditText(line), "utf8"));
}

/** Every line of the log, oldest first; a line that does not parse is skipped. */
export async function readAudit(data: FileArea): Promise<readonly AuditLine[]> {
  const bytes = await data.read(AUDIT_LOG);
  if (bytes === null) return [];
  return Buffer.from(bytes)
    .toString("utf8")
    .split("\n")
    .filter((text) => text.trim() !== "")
    .map((text) => readRecord(Buffer.from(text, "utf8")))
    .filter((line): line is AuditLine => typeof line === "object" && line !== null);
}
