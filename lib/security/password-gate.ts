// The site's own password page (docs/agent-api.md, "The site password"): SITE_PASSWORD, the password itself, which the
// owner makes with npm run agent:keygen -- --password-page and types into the host's settings (lib/env.ts). proxy.ts
// runs this for every path but /api, before any page, as the other site password's gate (lib/security/site-gate.ts, the
// browser's own prompt), which is never set with it. Pure decisions with an injected clock and wait; proxy.ts makes
// them answers.
//
// Without a session, a page (lib/security/paths.ts, isPagePath) is answered with a redirect to the password page of its
// language, carrying where to come back to (lib/security/login-address.ts); every other request (a file, the image
// optimizer, any other method) is refused. Only what the password page itself needs passes without a session: its two
// addresses, Next.js's scripts and styles (BUILD_CODE), the fonts and the logo lockups the page shows (PAGE_MEDIA), and
// robots.txt. The build's other media need a session like any file: the catalogue's photographs and documents that
// components import are served from the build's media folder too. A session is a cookie that holds a signed token
// (lib/security/session-token.ts, session-cookie.ts): stateless, so it holds across Vercel's instances and restarts
// alike, thirty days long, and ended for everyone by a change of the password.
//
// A submission (a POST to a password page, which proxy.ts reads, lib/security/login-form.ts) with the right password
// always opens a session, from any address and during any lock-out, as with the browser's own prompt. The password is
// compared by its SHA-256, in constant time, both sides in Unicode's composed form, so that accents typed either way
// match, and the typed one without the spaces and line breaks around it, which the setting drops too (lib/env.ts), so
// that a password pasted with a space after it still opens. A wrong one counts towards the lock-out of its address
// (FAILED_AUTHENTICATION, a guard of its own): ten in fifteen minutes lock it out for a minute, doubling, and while it
// is locked out the page says so, and its wrong passwords are counted no more. Every refused submission waits
// REFUSAL_DELAY_MS before its answer.
//
// Neither limits guessing, on one server process or on Vercel's many: every password is checked, the right one first
// and answered at once, so the lock-out changes only the words of a wrong answer, the wait delays only wrong answers,
// and guesses sent side by side never wait for one another. What protects the site is a password nobody can guess: a
// generated one, never one a person chooses, however long; the 12 characters lib/env.ts asks for are a floor only. The
// one thing that can slow guessing is a rate limit at the host's edge (on Vercel, a Firewall rule on POST /login and
// POST /en/login), shared by every instance.
//
// npm run serve's one-time credentials (SITE_ACCESS_SUPERVISOR_SHA256, over HTTP Basic) pass, for its checks of a new
// server process; and the image optimizer's own fetch of a photograph, which carries no cookie, passes once after an
// optimizer request for it that passed (lib/security/optimizer-grants.ts).
import type { Locale } from "../content/constants.ts";
import { localeOfPath } from "../content/routes.ts";
import type { Env } from "../env.ts";
import { acceptedNext, loginAddress, loginLocale, returnPath, safeNext, type LoginProblem } from "./login-address.ts";
import { createOptimizerGrants } from "./optimizer-grants.ts";
import { isPagePath } from "./paths.ts";
import { createFailureGuard, FAILED_AUTHENTICATION } from "./rate-limit.ts";
import type { Clock } from "./rate-limit.ts";
import { sameDigest, sha256Hex } from "./secrets.ts";
import { cookieValue, sessionCookie, sessionCookieName } from "./session-cookie.ts";
import { mintSession, sessionKey, verifySession } from "./session-token.ts";
import { basicPassword } from "./site-gate.ts";

/** How long every refused submission waits before its answer: a second, which a visitor who mistyped hardly notices. */
export const REFUSAL_DELAY_MS = 1000;

/** Next.js's scripts and styles, which pass without a session: Turbopack's chunks folder, and webpack's styles folder. */
const BUILD_CODE: readonly string[] = ["/_next/static/chunks/", "/_next/static/css/"];
/**
 * The password page's own files in the build's media folder, which pass without a session: the fonts (app/fonts.ts), by
 * their extension, and the logo lockups the page shows on its light ground (components/ui/Logo), by their name and
 * extension, which no photograph or document can have. A file there gets its name and a content hash.
 */
const PAGE_MEDIA = /^\/_next\/static\/media\/(?:[^/]+\.woff2|afoideli-logo-(?:gr|en)-ink\.[\w-]+\.svg)$/u;
/** robots.txt, which passes too, so that a crawler reads that it may index nothing. */
const ROBOTS = "/robots.txt";
const READS: ReadonlySet<string> = new Set(["GET", "HEAD"]);

export interface PasswordGateOptions {
  /** The password, as SITE_PASSWORD gives it. */
  readonly password: string;
  /** npm run serve's one-time digest (SITE_ACCESS_SUPERVISOR_SHA256), for its checks of a new server process. */
  readonly supervisorDigest?: string | null;
  readonly now?: Clock;
  readonly grantMs?: number;
  /** How long a refused submission waits: REFUSAL_DELAY_MS unless given. */
  readonly delayMs?: number;
  readonly sleep?: (ms: number) => Promise<void>;
}

/** A request as the gate reads it; `https`, whether the visitor came over HTTPS (session-cookie.ts, isHttpsRequest). */
export interface PasswordRequest {
  readonly method: string;
  readonly pathname: string;
  readonly searchParams: URLSearchParams;
  readonly headers: Headers;
  readonly https: boolean;
}

export type PasswordDecision =
  /** Goes on as without the setting. */
  | { readonly kind: "pass" }
  /** 303 to a path of this site: to the password page, or from it to where a visitor with a session was going. */
  | { readonly kind: "see-other"; readonly location: string }
  /** 401: no session, and no page to send the visitor from. */
  | { readonly kind: "refuse" }
  /** 405: a password page takes GET, HEAD and POST. */
  | { readonly kind: "method" }
  /** A submission to the password page of `locale`, to go on to `next` once in: proxy.ts reads it and calls submit. */
  | { readonly kind: "submit"; readonly locale: Locale; readonly next: string };

export interface Submission {
  readonly password: string;
  /** The key the lock-out counts the client's address under (lib/security/client-address.ts, limitKeyOf). */
  readonly address: string;
  readonly https: boolean;
  readonly locale: Locale;
  /** Where to go once in, as the decision gave it. */
  readonly next: string;
}

export type SubmissionVerdict =
  /** 303 to `location`, setting `cookie`. */
  | { readonly kind: "signed-in"; readonly location: string; readonly cookie: string }
  /** 303 back to the password page, which says what went wrong. */
  | { readonly kind: "refused"; readonly location: string };

export interface PasswordGate {
  check(request: PasswordRequest): PasswordDecision;
  submit(submission: Submission): Promise<SubmissionVerdict>;
}

const PASS: PasswordDecision = { kind: "pass" };
const REFUSE: PasswordDecision = { kind: "refuse" };
const METHOD: PasswordDecision = { kind: "method" };
const EMPTY: LoginProblem = { kind: "empty" };
const WRONG: LoginProblem = { kind: "password" };
const LOCKED: LoginProblem = { kind: "locked" };

const pause = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** Whether the path is one of the few the password page needs, which pass without a session. */
function isOpen(pathname: string): boolean {
  return BUILD_CODE.some((folder) => pathname.startsWith(folder)) || PAGE_MEDIA.test(pathname) || pathname === ROBOTS;
}

export function createPasswordGate(options: PasswordGateOptions): PasswordGate {
  const password = options.password.normalize("NFC");
  const digest = sha256Hex(password);
  const key = sessionKey(password);
  const now = options.now ?? Date.now;
  const delayMs = options.delayMs ?? REFUSAL_DELAY_MS;
  const sleep = options.sleep ?? pause;
  const supervisor = options.supervisorDigest ?? null;
  const guard = createFailureGuard({ ...FAILED_AUTHENTICATION, now });
  const grants = createOptimizerGrants({ now, grantMs: options.grantMs });

  /** A request that may go on; an optimizer request also lets the optimizer's own fetch of its photograph through. */
  const passed = (request: PasswordRequest): PasswordDecision => {
    if (request.pathname === "/_next/image") grants.grant(request.searchParams.get("url"));
    return PASS;
  };

  /** npm run serve's one-time credentials, over Basic. */
  const isSupervisor = (request: PasswordRequest): boolean => {
    const credentials = basicPassword(request.headers.get("authorization"));
    if (supervisor === null || !credentials) return false;
    return sameDigest(sha256Hex(credentials), supervisor);
  };

  const hasSession = (request: PasswordRequest): boolean =>
    verifySession(key, cookieValue(request.headers.get("cookie"), sessionCookieName(request.https)), now());

  /** A password page: shown without a session, left for where the visitor was going with one; a POST is a submission. */
  const atLogin = (request: PasswordRequest, locale: Locale): PasswordDecision => {
    const method = request.method.toUpperCase();
    const next = safeNext(request.searchParams.get("next"), locale);
    if (method === "POST") return { kind: "submit", locale, next };
    if (!READS.has(method)) return METHOD;
    return hasSession(request) ? { kind: "see-other", location: next } : PASS;
  };

  /** A wrong password: the lock-out's answer while its address is locked out (not counted), else counted. */
  const wrongFrom = (address: string): LoginProblem => {
    if (guard.lockedFor(address) > 0) return LOCKED;
    guard.fail(address);
    return WRONG;
  };

  return {
    check(request) {
      if (request.headers.get("host") === null) return request.method.toUpperCase() === "GET" && grants.take(request.pathname) ? PASS : REFUSE;
      if (isSupervisor(request)) return passed(request);
      const login = loginLocale(request.pathname);
      if (login !== null) return atLogin(request, login);
      if (hasSession(request)) return passed(request);
      if (isOpen(request.pathname)) return PASS;
      if (!READS.has(request.method.toUpperCase()) || !isPagePath(request.pathname)) return REFUSE;
      const { pathname, searchParams } = request;
      return { kind: "see-other", location: loginAddress(localeOfPath(pathname), acceptedNext(returnPath(pathname, searchParams))) };
    },

    async submit(submission) {
      const given = submission.password.trim().normalize("NFC");
      if (given !== "" && sameDigest(sha256Hex(given), digest)) {
        guard.succeed(submission.address);
        return { kind: "signed-in", location: submission.next, cookie: sessionCookie(mintSession(key, now()), submission.https) };
      }
      const problem = given === "" ? EMPTY : wrongFrom(submission.address);
      await sleep(delayMs);
      return { kind: "refused", location: loginAddress(submission.locale, submission.next, problem) };
    },
  };
}

/** The gate the environment sets: none without SITE_PASSWORD; npm run serve's one-time digest beside it. */
export function passwordGateFromEnv(env: Pick<Env, "SITE_PASSWORD" | "SITE_ACCESS_SUPERVISOR_SHA256">): PasswordGate | null {
  if (env.SITE_PASSWORD === null) return null;
  return createPasswordGate({ password: env.SITE_PASSWORD, supervisorDigest: env.SITE_ACCESS_SUPERVISOR_SHA256 });
}
