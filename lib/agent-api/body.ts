// A request's body, read with its limit enforced while it is read (docs/agent-api.md): a Content-Length over the limit is
// refused before a byte is read, and a body that runs past the limit without one (chunked) is refused as soon as it does,
// its stream cancelled. A JSON body is sent as application/json in UTF-8, 1 MB at most; a photograph or a document with
// the media type its extension names (image/jpeg, image/png, image/webp, image/avif, application/pdf); a request that
// takes no input carries no body (or an empty JSON object). A wrong or missing Content-Type is refused (415).
import { AgentApiError } from "./errors.ts";
import { MAX_IMAGE_BYTES, MAX_JSON_BODY_BYTES, MAX_PDF_BYTES } from "./limits.ts";
import { MEDIA_TYPES } from "./paths.ts";
import type { MediaFormat } from "./paths.ts";
import { parseJson } from "./records.ts";

const MB = 1024 * 1024;
/** The most a request that takes no input may carry: room for "{}" and white space. */
const EMPTY_BODY_BYTES = 64;
const LENGTH = /^\d{1,15}$/u;

export interface MediaType {
  readonly type: string;
  readonly charset: string | null;
}

/** The request's media type, lowercase, and its charset parameter; null when it names none. */
export function mediaTypeOf(headers: Headers): MediaType | null {
  const header = headers.get("content-type");
  if (header === null) return null;
  const [type = "", ...parameters] = header.split(";").map((part) => part.trim().toLowerCase());
  if (type === "") return null;
  const charset = parameters.find((parameter) => parameter.startsWith("charset="))?.slice("charset=".length).replace(/^"|"$/gu, "") ?? null;
  return { type, charset };
}

function describe(bytes: number): string {
  return bytes >= MB ? `${bytes / MB} MB` : `${bytes} bytes`;
}

function tooLarge(maxBytes: number): AgentApiError {
  return new AgentApiError("payload_too_large", `the body is larger than ${describe(maxBytes)}, this request's limit`);
}

function concat(chunks: readonly Uint8Array[], total: number): Uint8Array {
  const out = new Uint8Array(total);
  let at = 0;
  for (const chunk of chunks) {
    out.set(chunk, at);
    at += chunk.byteLength;
  }
  return out;
}

/**
 * The body's bytes, `maxBytes` at most, refused as soon as it is known to be longer. A body whose length is declared is
 * read straight into one buffer of that length, so it is held once; a chunked one is gathered and joined once at its end.
 */
export async function readBody(request: Request, maxBytes: number): Promise<Uint8Array> {
  const declared = request.headers.get("content-length");
  let expected: number | null = null;
  if (declared !== null) {
    if (!LENGTH.test(declared.trim())) throw new AgentApiError("bad_request", "Content-Length is not a number of bytes");
    expected = Number(declared.trim());
    if (expected > maxBytes) throw tooLarge(maxBytes);
  }
  if (request.body === null) return new Uint8Array(0);
  const reader = request.body.getReader();
  const into = expected === null ? null : new Uint8Array(expected);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (total + value.byteLength > (into?.byteLength ?? maxBytes)) {
      await reader.cancel().catch(() => undefined);
      throw into === null ? tooLarge(maxBytes) : new AgentApiError("bad_request", "the body is longer than its Content-Length");
    }
    if (into === null) chunks.push(value);
    else into.set(value, total);
    total += value.byteLength;
  }
  if (into !== null) return total === into.byteLength ? into : into.subarray(0, total);
  return concat(chunks, total);
}

function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new AgentApiError("invalid_json", "the body is not UTF-8 text");
  }
}

/** The JSON body of a request sent as application/json in UTF-8. */
export async function readJson(request: Request): Promise<unknown> {
  const media = mediaTypeOf(request.headers);
  if (media?.type !== "application/json" || (media.charset !== null && media.charset !== "utf-8")) {
    throw new AgentApiError("unsupported_media_type", "send the body as application/json, in UTF-8");
  }
  const parsed = parseJson(decode(await readBody(request, MAX_JSON_BODY_BYTES)));
  if (!parsed.ok) throw new AgentApiError("invalid_json", `the body is not JSON: ${parsed.message}`);
  return parsed.value;
}

/** The bytes of a photograph or a document, sent with the media type its extension names. */
export async function readMedia(request: Request, format: MediaFormat): Promise<Uint8Array> {
  if (mediaTypeOf(request.headers)?.type !== MEDIA_TYPES[format]) {
    throw new AgentApiError("unsupported_media_type", `send this file as ${MEDIA_TYPES[format]}, the type its extension names`);
  }
  return readBody(request, format === "pdf" ? MAX_PDF_BYTES : MAX_IMAGE_BYTES);
}

/** For a request that takes no input: no body, or an empty JSON object; anything else is refused. */
export async function readNothing(request: Request): Promise<void> {
  let bytes: Uint8Array;
  try {
    bytes = await readBody(request, EMPTY_BODY_BYTES);
  } catch {
    throw new AgentApiError("unexpected_body", "this request takes no body");
  }
  if (bytes.length === 0) return;
  const parsed = mediaTypeOf(request.headers)?.type === "application/json" ? parseJson(decode(bytes)) : null;
  const empty = parsed !== null && parsed.ok && typeof parsed.value === "object" && parsed.value !== null && !Array.isArray(parsed.value) && Object.keys(parsed.value).length === 0;
  if (!empty) throw new AgentApiError("unexpected_body", "this request takes no body");
}
