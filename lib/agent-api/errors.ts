// The agent API's errors: a closed list of codes, each with its HTTP status, and one error class that the handler turns
// into the envelope's `error` (lib/agent-api/envelope.ts). A message is written for the caller: it says what was wrong
// and how to put it right, and never holds a file-system path, a stack trace or anything of a key.
import type { Problem } from "../content/problems.ts";
import { MAX_PROBLEM_MESSAGE, MAX_PROBLEMS } from "./limits.ts";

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
  /** How many problems there were, when `problems` holds only the first of them (a check run in a worker). */
  readonly problemCount?: number;
  readonly headers?: Readonly<Record<string, string>>;
}

/** At most MAX_PROBLEMS problems, each message cut to MAX_PROBLEM_MESSAGE characters: no answer grows with its input. */
export function capProblems(problems: readonly Problem[]): readonly Problem[] {
  return problems
    .slice(0, MAX_PROBLEMS)
    .map((one) => (one.message.length > MAX_PROBLEM_MESSAGE ? { ...one, message: `${one.message.slice(0, MAX_PROBLEM_MESSAGE - 1)}…` } : one));
}

export class AgentApiError extends Error {
  readonly code: ErrorCode;
  readonly status: number;
  /** The first MAX_PROBLEMS problems (capProblems); problemCount says how many there were. */
  readonly problems: readonly Problem[] | null;
  readonly problemCount: number;
  readonly headers: Readonly<Record<string, string>>;

  constructor(code: ErrorCode, message: string, extras: ErrorExtras = {}) {
    super(message);
    this.name = "AgentApiError";
    this.code = code;
    this.status = ERROR_STATUS[code];
    this.problems = extras.problems === undefined ? null : capProblems(extras.problems);
    this.problemCount = extras.problemCount ?? extras.problems?.length ?? 0;
    this.headers = extras.headers ?? {};
  }
}

export function isAgentApiError(error: unknown): error is AgentApiError {
  return error instanceof AgentApiError;
}
