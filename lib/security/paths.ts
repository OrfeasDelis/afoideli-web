// Whether the server can read a request's path, checked in proxy.ts before next-intl routes it. next-intl decodes the
// path with decodeURI before it rewrites to the Greek page or redirects /el/… away: "%25" becomes a lone "%", and the
// address it then hands on is one Next.js answers with 500 (or, after the redirect, sends the visitor to). A path that
// cannot be decoded at all (an escape that is no UTF-8) ends in 500 as well. The site's own addresses are plain ASCII
// slugs, so no page is lost by answering such a path 400.
import { IMAGE_FOLDERS } from "./images.ts";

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

/** The dotted addresses a route of app/ answers, served as files are: app/robots.ts and, since round 17, app/sitemap.ts. */
export const ROUTE_FILES: readonly string[] = ["/robots.txt", "/sitemap.xml"];

/**
 * Whether a path is a file's, which passes the proxy untouched (no page policy, no language handling): Next.js's own
 * (/_next/, /_vercel/), a dotted path under an image folder (public/ holds files there only, and next.config.ts's
 * header rules give each of those paths its strict policy, even when no file is there), or a route of ROUTE_FILES.
 * Every other path is a page's, a dotted one included: Next.js answers it with the Not found page, which takes the page
 * policy and its nonce like every page. tests/security/proxy.test.ts fails when public/ gains a file elsewhere, or app/
 * a route for a dotted address.
 */
export function isFilePath(pathname: string): boolean {
  if (pathname.startsWith("/_next/") || pathname.startsWith("/_vercel/")) return true;
  if (!pathname.includes(".")) return false;
  return ROUTE_FILES.includes(pathname) || IMAGE_FOLDERS.some((folder) => pathname.startsWith(folder));
}
