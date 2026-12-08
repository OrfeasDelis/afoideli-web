// The search document's answer, for the route under /search/index/<version>. The address names the document's version,
// so an answer at the current version never changes: the browser keeps it for a year without asking again (immutable),
// and a page of a later process names a new address. An address of an earlier version (a page loaded before a publish,
// a search opened after it) gets the current document, which no cache may reuse unchecked. The answer holds nothing of
// the visitor (no cookie, no header of theirs) and only what the stage serves. Behind the site password it is the
// visitor's own browser's to keep ("private"), so that no shared cache serves it to someone without the password; open,
// any cache may keep it ("public"). An If-None-Match that names the current version is answered 304, with no body.

/** A year: the longest a browser is asked to keep an answer, and the usual mark of an address that never changes. */
export const KEEP_SECONDS = 31_536_000;

export interface IndexRequest {
  /** The version the address names. */
  readonly version: string;
  /** The request's If-None-Match header, or null. */
  readonly ifNoneMatch: string | null;
  /** Whether a site password is set, either of the two: the answer is then the visitor's browser's alone to keep. */
  readonly gated: boolean;
}

/** The version as an entity tag. */
export const entityTag = (version: string): string => `"${version}"`;

/** Whether an If-None-Match header names this tag (or any, with *); a weak tag counts, as RFC 9110 has it for GET. */
function names(header: string | null, tag: string): boolean {
  if (header === null) return false;
  return header.split(",").some((part) => {
    const candidate = part.trim();
    return candidate === "*" || candidate === tag || candidate === `W/${tag}`;
  });
}

/** The answer to a request for the document whose current version and JSON are given. */
export function searchIndexResponse(current: { readonly version: string; readonly json: string }, request: IndexRequest): Response {
  const scope = request.gated ? "private" : "public";
  const tag = entityTag(current.version);
  const cacheControl = request.version === current.version ? `${scope}, max-age=${KEEP_SECONDS}, immutable` : `${scope}, no-cache`;
  const headers = { "Cache-Control": cacheControl, ETag: tag };
  if (names(request.ifNoneMatch, tag)) return new Response(null, { status: 304, headers });
  return new Response(current.json, { status: 200, headers: { ...headers, "Content-Type": "application/json; charset=utf-8" } });
}
