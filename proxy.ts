import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { getEnv } from "./lib/env";
import { API_CONTENT_SECURITY_POLICY, CONTENT_SECURITY_POLICY, contentSecurityPolicy, createNonce, runtimeMode } from "./lib/security/headers";
import { isApiPath, isPagePath, isReadablePath } from "./lib/security/paths";
import { siteGateFromEnv, type GateDecision, type SiteGate } from "./lib/security/site-gate";

// Rewrites unprefixed paths to the Greek pages and redirects /el/… to the unprefixed path.
const handleI18nRouting = createMiddleware(routing);

/** next dev relaxes the page policy for what it needs (lib/security/headers.ts); next build and next start never do. */
const MODE = runtimeMode(process.env.NODE_ENV);

const TEXT = { "Content-Type": "text/plain; charset=utf-8" } as const;

/** A neutral realm: the challenge names nothing of the site. */
const CHALLENGE = 'Basic realm="Site", charset="UTF-8"';

let gate: SiteGate | null = null;

/**
 * The site password (lib/security/site-gate.ts), read from the validated environment once per server process: with
 * SITE_ACCESS_PASSWORD_SHA256 set, every path this runs for (all but /api) needs it. An invalid setting fails every
 * request rather than leave the site open.
 */
function siteGate(): SiteGate {
  gate ??= siteGateFromEnv(getEnv());
  return gate;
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
 * A file of public/ or of the build (a path with an extension, or under /_next): passed on untouched, with no page policy
 * and no language handling, as before the proxy ran for files at all; only a path written with an escape answers 400. No
 * file's address needs one, and Next.js would resolve /%6Dedia/… to /media/… while matching next.config.ts's header rules
 * against the address as written, so the file would go out without its folder's policy (lib/security/headers.ts).
 */
function passFile(pathname: string): NextResponse {
  return pathname.includes("%") ? new NextResponse("Bad Request", { status: 400, headers: TEXT }) : NextResponse.next();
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
 * Every page response this makes carries the page policy with a nonce of its own. The policy goes into the request as
 * well: Next.js reads the nonce there and puts it on every script it renders (its CSP guide), and next-intl hands the
 * request's headers on to the page it rewrites to, so the policy is set before next-intl runs.
 */
export default function proxy(request: NextRequest): NextResponse {
  const { pathname, searchParams } = request.nextUrl;
  const decision = siteGate().check({ method: request.method, pathname, searchParams, headers: request.headers });
  if (decision.kind !== "pass") return refused(decision);
  if (!isPagePath(pathname)) return passFile(pathname);
  const policy = contentSecurityPolicy(MODE, createNonce());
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
  // password covers pages, photographs, the image optimizer and Next.js's own files alike. Pages then go through next-intl
  // and take the page policy; files pass untouched (isPagePath).
  matcher: "/((?!api(?:/|$)).*)",
};
