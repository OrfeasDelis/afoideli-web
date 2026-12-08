import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { redirectTable, redirectsIn, type RedirectTable } from "./lib/content/redirects";
import { localeOfPath } from "./lib/content/routes";
import { parseSiteAccessEnv } from "./lib/env";
import { answersClosed, closedNow, NO_INDEX, ROBOTS_TAG } from "./lib/indexing";
import { switchStage } from "./lib/preview";
import { clientAddress, limitKeyOf } from "./lib/security/client-address";
import { API_CONTENT_SECURITY_POLICY, CONTENT_SECURITY_POLICY, contentSecurityPolicy, createNonce, FILE_CONTENT_SECURITY_POLICY, runtimeMode } from "./lib/security/headers";
import { createHealthCheck, HEALTH_PATH, healthAnswer, healthDepsAt, healthRefusal, type HealthAnswer, type HealthCheck } from "./lib/security/health";
import { builtMediaBase } from "./lib/media-base";
import { isOptimizableImageAddress } from "./lib/security/images";
import { redirectLocation } from "./lib/security/login-address";
import { readLoginForm } from "./lib/security/login-form";
import { passwordGateFromEnv, type PasswordDecision, type PasswordGate } from "./lib/security/password-gate";
import { decodedOrSame, holdsRefusedEscape, isApiPath, isDottedPath, isFilePath, isReadablePath } from "./lib/security/paths";
import { isHttpsRequest } from "./lib/security/session-cookie";
import { siteGateFromEnv, type GateDecision, type SiteGate } from "./lib/security/site-gate";

// Rewrites unprefixed paths to the Greek pages and redirects /el/… to the unprefixed path.
const handleI18nRouting = createMiddleware(routing);

/**
 * next dev relaxes, for what it needs, the page policy (lib/security/headers.ts) and the escapes a path of the build's
 * files may hold (lib/security/paths.ts); next build and next start never do.
 */
const MODE = runtimeMode(process.env.NODE_ENV);

const TEXT = { "Content-Type": "text/plain; charset=utf-8" } as const;

/**
 * The headers of this proxy's own answers about a file path (its 400s and 404s), and of the password page's refusals:
 * plain text with the strict policy of a file, set here since the path as written may match no header rule of
 * next.config.ts.
 */
const ABOUT_A_FILE = { ...TEXT, [CONTENT_SECURITY_POLICY]: FILE_CONTENT_SECURITY_POLICY } as const;

/** A neutral realm: the challenge names nothing of the site. */
const CHALLENGE = 'Basic realm="Site", charset="UTF-8"';

/** What the site's passwords make of every request, read once per server process. */
interface SiteAccess {
  /** The browser's own prompt (SITE_ACCESS_PASSWORD_SHA256), open when it is not set. */
  readonly basic: SiteGate;
  /** The password page (SITE_PASSWORD), or null when it is not set. */
  readonly page: PasswordGate | null;
  /** Whether every answer carries X-Robots-Tag: noindex, nofollow (lib/indexing.ts). */
  readonly closed: boolean;
}

let access: SiteAccess | null = null;

/**
 * The site's passwords (lib/security/site-gate.ts, password-gate.ts), read once per server process from
 * SITE_ACCESS_PASSWORD_SHA256, SITE_PASSWORD and SITE_ACCESS_SUPERVISOR_SHA256 (lib/env.ts): with either password set,
 * every path this runs for (all but /api) needs it; the two are never set together. An invalid value fails every request
 * rather than leave the site open; no other setting is parsed here, so an error in one of them does not close the site.
 * Whether the site may be indexed follows the build's stage and these settings.
 */
function siteAccess(): SiteAccess {
  if (access === null) {
    const env = parseSiteAccessEnv(process.env);
    access = { basic: siteGateFromEnv(env), page: passwordGateFromEnv(env), closed: answersClosed(switchStage(), env) };
  }
  return access;
}

/** The answer with X-Robots-Tag: noindex, nofollow when the site may not be indexed: every answer, files and refusals too. */
function tagged(response: NextResponse, closed: boolean): NextResponse {
  if (closed) response.headers.set(ROBOTS_TAG, NO_INDEX);
  return response;
}

let health: HealthCheck | null = null;

/** This server process's health check (lib/security/health.ts), whose verdict is reached on the first request for it. */
function healthCheck(): HealthCheck {
  health ??= createHealthCheck(healthDepsAt(process.cwd()));
  return health;
}

/** A health answer as a response: plain text, never cached, loading nothing; a HEAD's carries no body. */
function healthResponse(answer: HealthAnswer): NextResponse {
  const headers = { ...TEXT, "Cache-Control": "no-store", [CONTENT_SECURITY_POLICY]: API_CONTENT_SECURITY_POLICY, ...(answer.allow === undefined ? {} : { Allow: answer.allow }) };
  return new NextResponse(answer.body === "" ? null : answer.body, { status: answer.status, headers });
}

/**
 * The health address: 200 «ok» when this server process can serve its pages, else 503 and why, in one line.
 * Answered before the site password, so that an uptime check needs none, and it says no more than up or down. Its
 * X-Robots-Tag is read on its own (closedNow), since the passwords' settings may be the fault it reports.
 */
async function healthy(method: string): Promise<NextResponse> {
  const refusal = healthRefusal(method);
  const response = healthResponse(refusal ?? healthAnswer(method, await healthCheck().verdict()));
  return tagged(response, closedNow());
}

let moved: RedirectTable | null = null;

/**
 * The site's redirects (content/site/redirects.json, lib/content/redirects.ts), read once per server process, as the
 * content is. An invalid list fails every request rather than send visitors astray; content:check refuses it first.
 */
function redirects(): RedirectTable {
  moved ??= redirectTable(redirectsIn(join(process.cwd(), "content")));
  return moved;
}

/**
 * 308 to the page that took over an old address, under the API's policy, which lets nothing load. Next.js sends the
 * address relative to the request's own (next/dist/server/web/adapter.js), so the redirect holds behind a front proxy
 * that names another scheme.
 */
function redirected(request: NextRequest, to: string): NextResponse {
  const response = NextResponse.redirect(new URL(to, request.url), 308);
  response.headers.set(CONTENT_SECURITY_POLICY, API_CONTENT_SECURITY_POLICY);
  return response;
}

/** 401 with the Basic challenge, or 429 for an address locked out: plain text, never cached, loading nothing. */
function refused(decision: Exclude<GateDecision, { kind: "pass" }>): NextResponse {
  const headers = { ...TEXT, "Cache-Control": "no-store", [CONTENT_SECURITY_POLICY]: API_CONTENT_SECURITY_POLICY };
  if (decision.kind === "locked") {
    return new NextResponse("Too many attempts: try again later", { status: 429, headers: { ...headers, "Retry-After": String(decision.retryAfterSeconds) } });
  }
  return new NextResponse("Authentication required", { status: 401, headers: { ...headers, "WWW-Authenticate": CHALLENGE } });
}

type PlainStatus = 400 | 401 | 403 | 405 | 413 | 415;

/**
 * The password page's own plain answers, each in the words of its status. Its 401 names no challenge: a Basic one would
 * make the browser ask for a password over every refused photograph, and the password page is where to sign in.
 */
const PLAIN_ANSWERS: Readonly<Record<PlainStatus, string>> = {
  400: "Bad Request",
  401: "Authentication required: sign in at /login",
  403: "Forbidden",
  405: "Method Not Allowed",
  413: "Payload Too Large",
  415: "Unsupported Media Type",
};

/** A plain answer of the password page: never cached, loading nothing; a 405 names the methods a password page takes. */
function plainAnswer(status: PlainStatus): NextResponse {
  const allow: Readonly<Record<string, string>> = status === 405 ? { Allow: "GET, HEAD, POST" } : {};
  return new NextResponse(PLAIN_ANSWERS[status], { status, headers: { ...ABOUT_A_FILE, "Cache-Control": "no-store", ...allow } });
}

/**
 * 303 to a path of this site, never cached, loading nothing. Every redirect of the password page is written here, and
 * its location is checked once more as it is written (lib/security/login-address.ts, redirectLocation): a plain path of
 * the site, which Next.js's proxy adapter writes back as it is (its path alone), or Home in the language of the address
 * asked for. The gate decides no other, so this never changes a redirect it makes.
 */
function seeOther(request: NextRequest, location: string): NextResponse {
  const target = redirectLocation(location, localeOfPath(request.nextUrl.pathname));
  const response = NextResponse.redirect(new URL(target, request.url), 303);
  response.headers.set("Cache-Control", "no-store");
  response.headers.set(CONTENT_SECURITY_POLICY, FILE_CONTENT_SECURITY_POLICY);
  return response;
}

/** The password page's answer to a request it does not let go on, a submission aside. */
function passwordAnswer(request: NextRequest, decision: Exclude<PasswordDecision, { kind: "pass" | "submit" }>): NextResponse {
  if (decision.kind === "see-other") return seeOther(request, decision.location);
  return plainAnswer(decision.kind === "method" ? 405 : 401);
}

let saidBodyMissing = false;

/**
 * A submission to the password page: the form read here (lib/security/login-form.ts), the password checked by the gate,
 * then 303 on, with the session's cookie, or back to the page. A form that arrives without its password field is said in
 * the log once per server process: on Vercel, that is a project that keeps the request's body from the proxy.
 */
async function submitted(request: NextRequest, gate: PasswordGate, decision: Extract<PasswordDecision, { kind: "submit" }>): Promise<NextResponse> {
  const form = await readLoginForm(request);
  if (form.kind === "refused") {
    if (form.missing === true && !saidBodyMissing) {
      saidBodyMissing = true;
      console.error("password page: a submission arrived without its password field; on Vercel, the proxy needs the request's body: set neither skipMiddlewareRequestBody (vercel.json) nor VERCEL_SUPPORT_LARGE_REQUEST_BODY");
    }
    return plainAnswer(form.status);
  }
  const https = isHttpsRequest(request.nextUrl);
  const verdict = await gate.submit({ password: form.password, address: limitKeyOf(clientAddress(request.headers)), https, locale: decision.locale, next: decision.next });
  const response = seeOther(request, verdict.location);
  if (verdict.kind === "signed-in") response.headers.set("Set-Cookie", verdict.cookie);
  return response;
}

/**
 * A file of public/ or of the build (lib/security/paths.ts, isFilePath): passed on untouched, with no page policy and no
 * language handling; only a path written with an escape answers 400 (holdsRefusedEscape). No file's address in a build
 * needs one, and Next.js would resolve /%6Dedia/… to /media/… while matching next.config.ts's header rules against the
 * address as written, so the file would go out without its folder's policy (lib/security/headers.ts). Under next dev the
 * build's own chunk names hold escaped brackets and "@", which pass. The image optimizer answers 400 here to an
 * address it does not serve (lib/security/images.ts: the site's image folders, and with MEDIA_BASE_URL the picture
 * store's /media/ folder, the build's value), before Next.js reads it, logs it or fetches it: an address with an escape
 * sequence would otherwise reach the server's log as it is. Each 400 carries the file policy itself, since no header
 * rule need match the address as written.
 */
function passFile(pathname: string, searchParams: URLSearchParams): NextResponse {
  if (holdsRefusedEscape(MODE, pathname)) return new NextResponse("Bad Request", { status: 400, headers: ABOUT_A_FILE });
  if (pathname === "/_next/image" && !isOptimizableImageAddress(searchParams.get("url") ?? "", builtMediaBase())) {
    return new NextResponse("Bad Request", { status: 400, headers: ABOUT_A_FILE });
  }
  return NextResponse.next();
}

/**
 * The answer to an address that names no page and no file (a dotted path, lib/security/paths.ts): «Not Found» in plain
 * text, never cached, with the strict policy of a file, and no page rendered for it. Every browser asks for
 * /favicon.ico and bots probe /.env.local or /wp-login.php: the whole Not found page, with its frame and its search
 * list, would waste every first visit's bandwidth and cost a full page render per probe.
 */
function notFound(): NextResponse {
  return new NextResponse("Not Found", { status: 404, headers: { ...ABOUT_A_FILE, "Cache-Control": "no-store" } });
}

/** Whether decoding the path gives an API path: the API is reached by its plain address only, never an escaped one. */
function isEscapedApiPath(pathname: string): boolean {
  try {
    return isApiPath(decodeURI(pathname));
  } catch {
    return false;
  }
}

/** A request the passwords let go on: the redirects, the files, the dotted paths, then the pages through next-intl. */
function routed(request: NextRequest): NextResponse {
  const { pathname, searchParams } = request.nextUrl;
  // An old address listed in content/site/redirects.json leads to the page that took it over, before any routing.
  const to = redirects().lookup(pathname, request.nextUrl.search);
  if (to !== null) return redirected(request, to);
  // A file's path written with escapes (/%6Dedia/…) is a file's path too, and answers 400 in passFile.
  if (isFilePath(pathname) || isFilePath(decodedOrSame(pathname))) return passFile(pathname, searchParams);
  // Any other dotted path names no page and no file (/favicon.ico, /.env.local), written with escapes or not.
  if (isDottedPath(pathname) || isDottedPath(decodedOrSame(pathname))) return notFound();
  const policy = contentSecurityPolicy(MODE, createNonce(), builtMediaBase());
  // A path next-intl would decode into a broken address answers 400 here, rather than 500 further on (lib/security/paths.ts).
  if (!isReadablePath(pathname) || isEscapedApiPath(pathname)) {
    return new NextResponse("Bad Request", { status: 400, headers: { [CONTENT_SECURITY_POLICY]: policy, ...TEXT } });
  }
  request.headers.set(CONTENT_SECURITY_POLICY, policy);
  const response = handleI18nRouting(request);
  response.headers.set(CONTENT_SECURITY_POLICY, policy);
  return response;
}

/**
 * Next.js 16's request proxy (what earlier versions called middleware), run for every path but /api (config below): it
 * answers the health address, enforces the site password (the browser's own prompt, or the password page and its
 * session), applies the redirects, passes files on, refuses malformed paths, and sends every page on through next-intl
 * with a Content-Security-Policy of its own. While the site may not be indexed, every answer it makes or lets through
 * carries X-Robots-Tag: noindex, nofollow. The other security headers come from next.config.ts
 * (lib/security/headers.ts). Each page's policy carries a nonce of its own and goes into the request as well: Next.js
 * reads the nonce there and puts it on every script it renders (its CSP guide), and next-intl hands the request's
 * headers on to the page it rewrites to, so the policy is set before next-intl runs.
 */
export default function proxy(request: NextRequest): NextResponse | Promise<NextResponse> {
  const { pathname, searchParams } = request.nextUrl;
  // The health address, before the site password and any routing: what an uptime check reads.
  if (pathname === HEALTH_PATH) return healthy(request.method);
  const { basic, page, closed } = siteAccess();
  if (page !== null) {
    const decision = page.check({ method: request.method, pathname, searchParams, headers: request.headers, https: isHttpsRequest(request.nextUrl) });
    if (decision.kind === "submit") return submitted(request, page, decision).then((response) => tagged(response, closed));
    if (decision.kind !== "pass") return tagged(passwordAnswer(request, decision), closed);
  } else {
    const decision = basic.check({ method: request.method, pathname, searchParams, headers: request.headers });
    if (decision.kind !== "pass") return tagged(refused(decision), closed);
  }
  return tagged(routed(request), closed);
}

export const config = {
  // Every path but the agent API's (/api, which answers JSON with its own keys and policy, lib/agent-api): the site
  // password covers pages, photographs, the image optimizer and Next.js's own files alike, the health address alone
  // excepted (and, behind the password page, the few files that page needs). Pages then go through next-intl and take
  // the page policy; files pass untouched (isFilePath). With MEDIA_BASE_URL set, the records' pictures are not the
  // site's files but the public picture store's, which the password does not cover: their addresses are predictable, and
  // the committed picture list names every one.
  matcher: "/((?!api(?:/|$)).*)",
};
