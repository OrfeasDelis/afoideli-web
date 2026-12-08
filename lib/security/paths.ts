// Whether the server can read a request's path, checked in proxy.ts before next-intl routes it. next-intl decodes the
// path with decodeURI before it rewrites to the Greek page or redirects /el/… away: "%25" becomes a lone "%", and the
// address it then hands on is one Next.js answers with 500 (or, after the redirect, sends the visitor to). A path that
// cannot be decoded at all (an escape that is no UTF-8) ends in 500 as well. The site's own addresses are plain ASCII
// slugs, so no page is lost by answering such a path 400.
import type { RuntimeMode } from "./headers.ts";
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

/** The dotted addresses a route of app/ answers, served as files are: app/robots.ts and app/sitemap.ts. */
export const ROUTE_FILES: readonly string[] = ["/robots.txt", "/sitemap.xml"];

/**
 * Whether a path is a file's, which passes the proxy untouched (no page policy, no language handling): Next.js's own
 * (/_next/, /_vercel/), a dotted path under an image folder (public/ holds files there only, and next.config.ts's
 * header rules give each of those paths its strict policy, even when no file is there), or a route of ROUTE_FILES.
 * Any other dotted path names nothing (isDottedPath), and every path without a dot is a page's: Next.js answers it with
 * the page or the Not found page, which take the page policy and its nonce like every page.
 * tests/security/proxy.test.ts fails when public/ gains a file elsewhere, or app/ a route for a dotted address.
 */
export function isFilePath(pathname: string): boolean {
  if (pathname.startsWith("/_next/") || pathname.startsWith("/_vercel/")) return true;
  if (!isDottedPath(pathname)) return false;
  return ROUTE_FILES.includes(pathname) || IMAGE_FOLDERS.some((folder) => pathname.startsWith(folder));
}

/** The folder of the build's own files, as their addresses are written. */
const BUILD_FILES = "/_next/static/";

/**
 * The escapes in next dev's chunk names. Turbopack names a chunk after the files it holds and keeps in the name the
 * brackets of its own roots ([turbopack], [next], [root-of-the-server]) and the "@" of a scoped package (@swc); Next.js
 * writes each address with encodeURIComponent (encodeURIPath), which makes them %5B, %5D and %40, in capitals. None of
 * the three is a slash, a backslash, a dot, a letter or a percent sign, so a path holding them names the same folder and
 * the same extension, and matches the same header rules of next.config.ts, whether it is read as written or decoded.
 */
const DEV_CHUNK_ESCAPES = /%(?:5B|5D|40)/gu;

/**
 * Whether a file's path holds an escape that proxy.ts answers 400. In production, any escape: no address of the build
 * holds one, and Next.js matches next.config.ts's header rules against the path as written while it reads the file at
 * the path decoded, so /%6Dedia/… would reach /media/… without its folder's rule. Under next dev, a path under the
 * build's folder may hold the escapes of next dev's chunk names, without which no page hydrates; any other escape there,
 * and every escape anywhere else, is refused as in production.
 */
export function holdsRefusedEscape(mode: RuntimeMode, pathname: string): boolean {
  const devBuildFile = mode === "development" && pathname.startsWith(BUILD_FILES);
  return (devBuildFile ? pathname.replace(DEV_CHUNK_ESCAPES, "") : pathname).includes("%");
}

/**
 * Whether a path holds a dot. No page's path does: a record's slug is SLUG_PATTERN's (lib/content/constants.ts) and the
 * site's own pages are plain words, so a dotted path that is no file (isFilePath) is a browser's /favicon.ico or a bot's
 * /.env.local or /wp-login.php. proxy.ts answers it a small Not found rather than render the Not found page, some 200 KB,
 * for it (tests/security/proxy-not-found.test.ts checks every page the site serves).
 */
export function isDottedPath(pathname: string): boolean {
  return pathname.includes(".");
}

/** The path decoded as Next.js would read it, or as it is when it cannot be decoded. */
export function decodedOrSame(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

/**
 * Whether a path is a page's: no file's (isFilePath) and no other dotted path, as written or decoded. proxy.ts gives such
 * a path the language handling and the page policy, and the password page's gate sends a visitor without a session there
 * to the password page (lib/security/password-gate.ts), where every other path is refused.
 */
export function isPagePath(pathname: string): boolean {
  const decoded = decodedOrSame(pathname);
  return !isFilePath(pathname) && !isFilePath(decoded) && !isDottedPath(pathname) && !isDottedPath(decoded);
}
