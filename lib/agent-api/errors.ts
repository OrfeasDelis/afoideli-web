// The agent API's errors: a closed list of codes, each with its HTTP status, and one error class that the handler turns
// into the envelope's `error` (lib/agent-api/envelope.ts). A message is written for the caller: it says what was wrong
// and how to put it right, and never holds a file-system path, a stack trace or anything of a key.
import type { Problem } from "../content/problems.ts";

export const ERROR_STATUS = {
  bad_request: 400,
  invalid_path: 400,
  invalid_id: 400,
  invalid_json: 400,
  query_not_allowed: 400,
  unexpected_body: 400,
  unauthorized: 401,
  forbidden: 403,
  not_found: 404,
  method_not_allowed: 405,
  conflict: 409,
  media_exists: 409,
  not_draft: 409,
  not_submitted: 409,
  changed_since: 409,
  payload_too_large: 413,
  unsupported_media_type: 415,
  invalid_record: 422,
  invalid_media: 422,
  required_file: 422,
  invalid_changeset: 422,
  limit_exceeded: 422,
  pdf_actions: 422,
  rate_limited: 429,
  internal_error: 500,
  publish_failed: 500,
  busy: 503,
} as const;

export type ErrorCode = keyof typeof ERROR_STATUS;

export interface ErrorExtras {
  readonly problems?: readonly Problem[];
  readonly headers?: Readonly<Record<string, string>>;
}

export class AgentApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  readonly problems: readonly Problem[] | null;
  readonly headers: Readonly<Record<string, string>>;

  constructor(code: ErrorCode, message: string, extras: ErrorExtras = {}) {
    super(message);
    this.name = "AgentApiError";
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.problems = extras.problems ?? null;
    this.headers = extras.headers ?? {};
  }
}

export function isAgentApiError(error: unknown): error is AgentApiError {
  return error instanceof AgentApiError;
}
