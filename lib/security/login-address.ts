// The password page's addresses (lib/security/password-gate.ts, app/[locale]/login/page.tsx): /login in Greek and
// /en/login in English, written by lib/content/routes.ts as every address of the site is. A visitor sent there carries
// where to come back to (next), which the page puts in its form and its language links, and the gate follows once the
// password is right: always a path of this site, never anywhere else. It must begin with one "/" (a second would make
// "//host" another site's address), hold printable ASCII alone (an address is sent percent-encoded; a tab or a line
// break would be dropped by the URL parser, and "/\t/host" become "//host"), no backslash (which browsers read as "/"),
// be at most MAX_NEXT_LENGTH characters, be what the address parser leaves as it is, and name no password page; anything
// else gives way to Home in the page's language. The redirect names the parsed address, and Next.js's proxy adapter
// writes a Location on the site's own host as its path alone: "/.//host", "/%2e//host" or "/a/../..//host" parse to the
// path "//host", which would leave the site, so a value with a dot segment, or with a character the parser escapes, is
// refused whole rather than mended. A refused password comes back to the page with what went wrong (error: empty,
// password or locked) and, while its address is locked out, how many seconds to wait (wait); never with the password.
import { DEFAULT_LOCALE, LOCALES } from "../content/constants.ts";
import type { Locale } from "../content/constants.ts";
import { localizePath, pagePath } from "../content/routes.ts";

/** The password page's address without language prefix. */
const LOGIN = "/login";
/** The longest next a password page carries. */
export const MAX_NEXT_LENGTH = 1024;
/** The longest lock-out, a day (lib/security/rate-limit.ts, FAILED_AUTHENTICATION): no wait the page shows is longer. */
const MAX_WAIT_SECONDS = 86_400;
/** Next.js's own query parameter of a page's payload request, never part of where to come back to. */
const PAYLOAD_PARAMETER = "_rsc";
/** An origin to parse a path against: a path of this site parses the same against any http or https origin. */
const PARSE_BASE = "http://site.invalid";

/** What went wrong with a refused password. */
export type LoginProblem = { readonly kind: "empty" } | { readonly kind: "password" } | { readonly kind: "locked"; readonly waitSeconds: number };

/** The password page in a language: /login, /en/login. */
export function loginPath(locale: Locale): string {
  return localizePath(LOGIN, locale);
}

/** The language of a password page's address, or null for every other path. */
export function loginLocale(pathname: string): Locale | null {
  return LOCALES.find((locale) => loginPath(locale) === pathname) ?? null;
}

/** The language of the page at a path: a prefixed language's under its prefix, Greek elsewhere. */
export function pathLocale(pathname: string): Locale {
  return LOCALES.find((locale) => locale !== DEFAULT_LOCALE && (pathname === `/${locale}` || pathname.startsWith(`/${locale}/`))) ?? DEFAULT_LOCALE;
}

/**
 * Whether a value is a path of this site, written as an address writes it: one "/", then printable ASCII, no backslash,
 * and the same once parsed, so that the redirect sends the very path checked here.
 */
function isSameSitePath(value: string): boolean {
  if (value.length > MAX_NEXT_LENGTH || !value.startsWith("/") || value.startsWith("//")) return false;
  for (const char of value) if (char <= " " || char > "~" || char === "\\") return false;
  const parsed = new URL(value, PARSE_BASE);
  return `${parsed.pathname}${parsed.search}${parsed.hash}` === value;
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
  if (problem?.kind === "locked") query.set("wait", String(problem.waitSeconds));
  const search = query.toString();
  return search === "" ? loginPath(locale) : `${loginPath(locale)}?${search}`;
}

/** What the password page says, from its error and wait: null for no marker, or one it does not know. */
export function loginProblem(error: string | null | undefined, wait: string | null | undefined): LoginProblem | null {
  if (error === "empty" || error === "password") return { kind: error };
  if (error !== "locked" || !/^\d{1,5}$/u.test(wait ?? "")) return null;
  const seconds = Number(wait);
  return seconds >= 1 && seconds <= MAX_WAIT_SECONDS ? { kind: "locked", waitSeconds: seconds } : null;
}
