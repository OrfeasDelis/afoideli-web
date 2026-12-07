import { join } from "node:path";
import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { redirectTable, redirectsIn, type RedirectTable } from "./lib/content/redirects";
import { parseSiteAccessEnv } from "./lib/env";
import { API_CONTENT_SECURITY_POLICY, CONTENT_SECURITY_POLICY, contentSecurityPolicy, createNonce, FILE_CONTENT_SECURITY_POLICY, runtimeMode } from "./lib/security/headers";
import { createHealthCheck, HEALTH_PATH, healthAnswer, healthDepsAt, healthRefusal, type HealthAnswer, type HealthCheck } from "./lib/security/health";
import { builtMediaBase } from "./lib/media-base";
import { isOptimizableImageAddress } from "./lib/security/images";
import { holdsRefusedEscape, isApiPath, isDottedPath, isFilePath, isReadablePath } from "./lib/security/paths";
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
 * The headers of this proxy's own answers about a file path (its 400s and 404s): plain text with the strict policy of
 * a file, set here since the path as written may match no header rule of next.config.ts.
 */
const ABOUT_A_FILE = { ...TEXT, [CONTENT_SECURITY_POLICY]: FILE_CONTENT_SECURITY_POLICY } as const;

/** A neutral realm: the challenge names nothing of the site. */
const CHALLENGE = 'Basic realm="Site", charset="UTF-8"';

let gate: SiteGate | null = null;

/**
 * The site password (lib/security/site-gate.ts), read once per server process from SITE_ACCESS_PASSWORD_SHA256 and
 * SITE_ACCESS_SUPERVISOR_SHA256 (lib/env.ts): with the first set, every path this runs for (all but /api) needs it. An
 * invalid value of either fails every request rather than leave the site open; no other setting is parsed here, so an
 * error in one of them does not close the site.
 */
function siteGate(): SiteGate {
  gate ??= siteGateFromEnv(parseSiteAccessEnv(process.env));
  return gate;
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
 * Answered before the site password, so that an uptime check needs none, and it says no more than up or down.
 */
async function healthy(method: string): Promise<NextResponse> {
  const refusal = healthRefusal(method);
  if (refusal !== null) return healthResponse(refusal);
  return healthResponse(healthAnswer(method, await healthCheck().verdict()));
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

/** The path decoded as Next.js would read it, or as it is when it cannot be decoded. */
function decodedOrSame(pathname: string): string {
  try {
    return decodeURIComponent(pathname);
  } catch {
    return pathname;
  }
}

/** Whether decoding the path gives an API path: the API is reached by its plain address only, never an escaped one. */
function isEscapedApiPath(pathname: string): boolean {
  try {
    return isApiPath(decodeURI(pathname));
  } catch {
    return false;
  }
}

/**
 * Next.js 16's request proxy (what earlier versions called middleware), run for every path but /api (config below): it
 * answers the health address, enforces the site password, applies the redirects, passes files on, refuses malformed
 * paths, and sends every page on through next-intl with a Content-Security-Policy of its own. The other security
 * headers come from next.config.ts (lib/security/headers.ts). Each page's policy carries a nonce of its own and goes
 * into the request as well: Next.js reads the nonce there and puts it on every script it renders (its CSP guide), and
 * next-intl hands the request's headers on to the page it rewrites to, so the policy is set before next-intl runs.
 */
export default function proxy(request: NextRequest): NextResponse | Promise<NextResponse> {
  const { pathname, searchParams } = request.nextUrl;
  // The health address, before the site password and any routing: what an uptime check reads.
  if (pathname === HEALTH_PATH) return healthy(request.method);
  const decision = siteGate().check({ method: request.method, pathname, searchParams, headers: request.headers });
  if (decision.kind !== "pass") return refused(decision);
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

export const config = {
  // Every path but the agent API's (/api, which answers JSON with its own keys and policy, lib/agent-api): the site
  // password covers pages, photographs, the image optimizer and Next.js's own files alike, the health address alone
  // excepted. Pages then go through next-intl and take the page policy; files pass untouched (isFilePath). With
  // MEDIA_BASE_URL set, the records' pictures are not the site's files but the public picture store's, which the
  // password does not cover: their addresses are predictable, and the committed picture list names every one.
  matcher: "/((?!api(?:/|$)).*)",
};
