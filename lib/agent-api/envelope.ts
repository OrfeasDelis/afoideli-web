// Every API response (docs/agent-api.md) is JSON, never cached, and nothing in it may load anything or be framed:
//   { "success": true, "data": … }   or   { "success": false, "error": { "code", "message", "problems"? } }.
// Its headers are lib/security/headers.ts's API_HEADERS, the same values next.config.ts gives every /api path, so the two
// never disagree, with nosniff. No CORS header is ever sent: the API is for server-side callers, and a browser's
// cross-site request gets nothing it could read. When the API is off, and for any /api path outside it, the answer is a
// bare 404, the same for every path and method, as if nothing were there.
import { API_HEADERS } from "../security/headers.ts";
import type { AgentApiError } from "./errors.ts";

const JSON_TYPE = "application/json; charset=utf-8";

function headersOf(type: string, extra: Readonly<Record<string, string>> = {}): Headers {
  const headers = new Headers({ "Content-Type": type, "X-Content-Type-Options": "nosniff" });
  for (const { key, value } of API_HEADERS) headers.set(key, value);
  for (const [key, value] of Object.entries(extra)) headers.set(key, value);
  return headers;
}

export function success(data: unknown, status = 200): Response {
  return new Response(JSON.stringify({ success: true, data }), { status, headers: headersOf(JSON_TYPE) });
}

export function failure(error: AgentApiError): Response {
  const body = {
    success: false,
    error: { code: error.code, message: error.message, ...(error.problems === null ? {} : { problems: error.problems, problemCount: error.problemCount }) },
  };
  return new Response(JSON.stringify(body), { status: error.status, headers: headersOf(JSON_TYPE, error.headers) });
}

/** The 404 of an API that is off, and of every /api path outside /api/agent/v1. */
export function absent(): Response {
  return new Response("Not Found", { status: 404, headers: headersOf("text/plain; charset=utf-8") });
}
