// A submission of the password page's form, read by the proxy before any page (lib/security/password-gate.ts): a plain
// HTML form post, which works with scripts off and depends on no Server Action. Next.js 16 hands the proxy the request's
// body (next/dist/server/body-streams.js, as its proxyClientMaxBodySize page says), and so does Vercel unless the project
// asks it not to (skipMiddlewareRequestBody in vercel.json, or VERCEL_SUPPORT_LARGE_REQUEST_BODY): neither may be set
// while this page is in use (docs/agent-api.md, "The site password").
//
// Taken only from the site's own page: the browser's Sec-Fetch-Site must say same-origin, or, from a browser that sends
// none, its Origin must name this host (the first X-Forwarded-Host, else Host, as Next.js reads it for a Server Action),
// so that no other site can make visitors' browsers guess for it. Only as a form sends it
// (application/x-www-form-urlencoded, in UTF-8), and at most MAX_FORM_BYTES: refused by its Content-Length before any of
// it is read, and when what arrives turns out larger. The most a right password can take is 256 characters of up to
// four bytes each, percent-encoded: 3,081 bytes with its field's name.
import { Buffer } from "node:buffer";

export const MAX_FORM_BYTES = 4096;
const FORM_TYPE = "application/x-www-form-urlencoded";
const FIELD = "password";

export type LoginForm =
  | { readonly kind: "form"; readonly password: string }
  /** 403 from elsewhere, 415 another type, 413 too large, 400 not UTF-8 or no password field (missing). */
  | { readonly kind: "refused"; readonly status: 400 | 403 | 413 | 415; readonly missing?: true };

/** Whether the browser says the form was sent from the site's own page. */
export function sentFromSite(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site");
  if (site !== null) return site === "same-origin";
  const origin = headers.get("origin");
  const host = (headers.get("x-forwarded-host") ?? headers.get("host") ?? "").split(",")[0].trim().toLowerCase();
  if (origin === null || host === "" || !URL.canParse(origin)) return false;
  return new URL(origin).host === host;
}

/** The body's bytes, or null once more than `limit` arrive (and the rest is not read). */
async function readBounded(body: ReadableStream<Uint8Array> | null, limit: number): Promise<Buffer | null> {
  if (body === null) return Buffer.alloc(0);
  const reader = body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (let read = await reader.read(); !read.done; read = await reader.read()) {
    size += read.value.byteLength;
    if (size > limit) {
      await reader.cancel();
      return null;
    }
    chunks.push(read.value);
  }
  return Buffer.concat(chunks);
}

const refused = (status: 400 | 403 | 413 | 415): LoginForm => ({ kind: "refused", status });

/** The password a submission carries, or why it is refused. */
export async function readLoginForm(request: Request): Promise<LoginForm> {
  if (!sentFromSite(request.headers)) return refused(403);
  if ((request.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase() !== FORM_TYPE) return refused(415);
  if (Number(request.headers.get("content-length")) > MAX_FORM_BYTES) return refused(413);
  const bytes = await readBounded(request.body, MAX_FORM_BYTES);
  if (bytes === null) return refused(413);
  let text: string;
  try {
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return refused(400);
  }
  const password = new URLSearchParams(text).get(FIELD);
  return password === null ? { kind: "refused", status: 400, missing: true } : { kind: "form", password };
}
