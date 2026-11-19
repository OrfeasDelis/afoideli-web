import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "./i18n/routing";
import { CONTENT_SECURITY_POLICY, contentSecurityPolicy, createNonce, runtimeMode } from "./lib/security/headers";
import { isReadablePath } from "./lib/security/paths";

// Rewrites unprefixed paths to the Greek pages and redirects /el/… to the unprefixed path.
const handleI18nRouting = createMiddleware(routing);

/** next dev relaxes the page policy for what it needs (lib/security/headers.ts); next build and next start never do. */
const MODE = runtimeMode(process.env.NODE_ENV);

/**
 * Every response this makes carries the page policy with a nonce of its own. The policy goes into the request as well:
 * Next.js reads the nonce there and puts it on every script it renders (its CSP guide), and next-intl hands the request's
 * headers on to the page it rewrites to, so the policy is set before next-intl runs.
 */
export default function proxy(request: NextRequest): NextResponse {
  const policy = contentSecurityPolicy(MODE, createNonce());
  // A path next-intl would decode into a broken address answers 400 here, rather than 500 further on (lib/security/paths.ts).
  if (!isReadablePath(request.nextUrl.pathname)) {
    return new NextResponse("Bad Request", { status: 400, headers: { [CONTENT_SECURITY_POLICY]: policy, "Content-Type": "text/plain; charset=utf-8" } });
  }
  request.headers.set(CONTENT_SECURITY_POLICY, policy);
  const response = handleI18nRouting(request);
  response.headers.set(CONTENT_SECURITY_POLICY, policy);
  return response;
}

export const config = {
  // Every path except the agent API (/api, which answers JSON with its own keys and policy, lib/agent-api), Next
  // internals and files with an extension (sitemap.xml, robots.txt, media).
  matcher: "/((?!api(?:/|$)|_next|_vercel|.*\\..*).*)",
};
