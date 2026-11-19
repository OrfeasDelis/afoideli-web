// Whether the server can read a request's path, checked in proxy.ts before next-intl routes it. next-intl decodes the
// path with decodeURI before it rewrites to the Greek page or redirects /el/… away: "%25" becomes a lone "%", and the
// address it then hands on is one Next.js answers with 500 (or, after the redirect, sends the visitor to). A path that
// cannot be decoded at all (an escape that is no UTF-8) ends in 500 as well. The site's own addresses are plain ASCII
// slugs, so no page is lost by answering such a path 400.

/** A "%" that does not begin an escape of two hexadecimal digits. */
const BROKEN_ESCAPE = /%(?![0-9A-Fa-f]{2})/u;

/** Whether decodeURI accepts the path (it refuses a broken escape), and decoding it leaves no broken escape behind. */
export function isReadablePath(pathname: string): boolean {
  try {
    return !BROKEN_ESCAPE.test(decodeURI(pathname));
  } catch {
    return false;
  }
}

/** The agent API's paths (app/api, lib/agent-api): /api and everything under it. */
export function isApiPath(pathname: string): boolean {
  return pathname === "/api" || pathname.startsWith("/api/");
}

/**
 * Whether a path is a page's: what proxy.ts's matcher selected before it also ran for files, "/((?!_next|_vercel|.*\..*).*)",
 * less the agent API. A file (an extension) and Next.js's own addresses (_next, _vercel) are not pages; next-intl's
 * routing and the page policy apply to pages only. tests/security/proxy.test.ts holds this to Next.js's own reading of that
 * matcher.
 */
export function isPagePath(pathname: string): boolean {
  if (!pathname.startsWith("/") || isApiPath(pathname)) return false;
  const rest = pathname.slice(1);
  return !rest.startsWith("_next") && !rest.startsWith("_vercel") && !rest.includes(".");
}
