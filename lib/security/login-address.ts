// What the password page's addresses carry (lib/security/password-gate.ts, app/[locale]/login/page.tsx). The addresses
// themselves, /login in Greek and /en/login in English, are built by lib/content/routes.ts (loginPath), as every address
// of the site is; this module reads them back (loginLocale) and writes their query. A visitor sent there carries
// where to come back to (next), which the page puts in its form and its language links, and the gate follows once the
// password is right: always a path of this site, never anywhere else. It must begin with one "/" (a second would make
// "//host" another site's address), hold printable ASCII alone (an address is sent percent-encoded; a tab or a line
// break would be dropped by the URL parser, and "/\t/host" become "//host"), no backslash (which browsers read as "/"),
// be at most MAX_NEXT_LENGTH characters, be a plain path (isPlainSitePath), and name no password page; anything else
// gives way to Home in the page's language. A plain path is one that every step between the gate and the browser
// leaves as it is. The redirect names the address as the URL parser reads it, so the value must be what the parser
// leaves unchanged: "/.//host", "/%2e//host" or "/a/../..//host" parse to the path "//host". Next.js's proxy adapter
// then reads every Location on the site's own host as one of its own addresses (next/dist/server/web/next-url.js) and
// writes it back as its path alone: a data address, /_next/data/<build>/<page>.json, loses its prefix and suffix, so
// "/_next/data///host.json" is written "//host". So a plain path also holds no empty segment ("//") and no _next
// segment, where no page lives and which Next.js rewrites; a value that breaks any rule is refused whole rather than
// mended. proxy.ts checks every redirect of the gate once more as it writes it (redirectLocation). A refused password
// comes back to the page with what went wrong (error: empty, password, or locked while its address counts as locked
// out, by its own lock-out or the guard's alert), never with the password, and with no time to wait: the right
// password passes at once, locked out or not.
import { LOCALES } from "../content/constants.ts";
import type { Locale } from "../content/constants.ts";
import { loginPath, pagePath } from "../content/routes.ts";

/** The longest next a password page carries. */
export const MAX_NEXT_LENGTH = 1024;
/** Next.js's own query parameter of a page's payload request, never part of where to come back to. */
const PAYLOAD_PARAMETER = "_rsc";
/** An origin to parse a path against: a path of this site parses the same against any http or https origin. */
const PARSE_BASE = "http://site.invalid";
/** A _next segment: Next.js's own addresses, which hold no page and which its proxy adapter rewrites in a redirect. */
const NEXT_SEGMENT = /(?:^|\/)_next(?:\/|$)/u;

/** What went wrong with a refused password: none typed, a wrong one, or a wrong one from an address locked out. */
export interface LoginProblem {
  readonly kind: "empty" | "password" | "locked";
}

/** The language of a password page's address, or null for every other path. */
export function loginLocale(pathname: string): Locale | null {
  return LOCALES.find((locale) => loginPath(locale) === pathname) ?? null;
}

/**
 * Whether a value is a plain path of this site, which a redirect sends as it is: one "/", then printable ASCII and no
 * backslash; the same once parsed; and a path with no empty segment and no _next segment.
 */
export function isPlainSitePath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  for (const char of value) if (char <= " " || char > "~" || char === "\\") return false;
  const parsed = new URL(value, PARSE_BASE);
  if (`${parsed.pathname}${parsed.search}${parsed.hash}` !== value) return false;
  return !parsed.pathname.includes("//") && !NEXT_SEGMENT.test(parsed.pathname);
}

/** Whether a value is a path of this site that a password page may carry: plain, and at most MAX_NEXT_LENGTH long. */
function isSameSitePath(value: string): boolean {
  return value.length <= MAX_NEXT_LENGTH && isPlainSitePath(value);
}

/** A next the password page follows: a same-site path that names no password page; else null. */
export function acceptedNext(value: string | null | undefined): string | null {
  if (typeof value !== "string" || !isSameSitePath(value)) return null;
  return loginLocale(value.split(/[?#]/u, 1)[0]) === null ? value : null;
}

/** Where the password page sends a visitor once in: the next it accepts, else Home in the page's language. */
export function safeNext(value: string | null | undefined, locale: Locale): string {
  return acceptedNext(value) ?? pagePath("home", locale);
}

/**
 * The address a redirect of the gate is written with (proxy.ts): the location it decided, checked once more as a plain
 * path, whatever made it; Home in `locale` should it be anything else, which the gate never decides.
 */
export function redirectLocation(location: string, locale: Locale): string {
  return isPlainSitePath(location) ? location : pagePath("home", locale);
}

/** Where to come back to after the password page: the path asked for and its query, less Next.js's _rsc. */
export function returnPath(pathname: string, searchParams: URLSearchParams): string {
  const query = new URLSearchParams(searchParams);
  query.delete(PAYLOAD_PARAMETER);
  const search = query.toString();
  return search === "" ? pathname : `${pathname}?${search}`;
}

/**
 * The password page in a language, with where to come back to (left out when it is that language's Home, which the
 * page goes to anyway) and, after a refused password, what went wrong.
 */
export function loginAddress(locale: Locale, next: string | null, problem: LoginProblem | null = null): string {
  const query = new URLSearchParams();
  if (next !== null && next !== pagePath("home", locale)) query.set("next", next);
  if (problem !== null) query.set("error", problem.kind);
  const search = query.toString();
  return search === "" ? loginPath(locale) : `${loginPath(locale)}?${search}`;
}

/** What the password page says, from its error: null for no marker, or one it does not know. */
export function loginProblem(error: string | null | undefined): LoginProblem | null {
  return error === "empty" || error === "password" || error === "locked" ? { kind: error } : null;
}
