// proxy.ts: every response it makes carries the page policy with a nonce of its own, and the renderer is handed the same
// policy in the request, where Next.js reads the nonce to put it on every script it renders (its CSP guide). NextResponse
// hands request headers on as x-middleware-request-<name>. next-intl's routing is unchanged: an unprefixed path is
// rewritten to the Greek page, /el/… redirects to the unprefixed path. Under Vitest NODE_ENV is "test", which is
// production for the policy. No colour or font literal appears here: npm run verify scans this file too.
import * as pageStaticInfo from "next/dist/build/analysis/get-page-static-info";
import { getScriptNonceFromHeader } from "next/dist/server/app-render/get-script-nonce-from-header";
import { getMiddlewareRouteMatcher } from "next/dist/shared/lib/router/utils/middleware-route-matcher";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/security/headers";
import proxy, { config } from "../../proxy.ts";

const ORIGIN = "http://localhost:3000";

/** Next.js's own compiler of a proxy's matcher, which its type declarations leave out. */
const { getMiddlewareMatchers } = pageStaticInfo as unknown as {
  getMiddlewareMatchers: (matcher: string, nextConfig: object) => Parameters<typeof getMiddlewareRouteMatcher>[0];
};
/** The request header the renderer receives, as NextResponse encodes it. */
const HANDED_ON_POLICY = "x-middleware-request-content-security-policy";

function call(path: string): Response {
  return proxy(new NextRequest(new URL(path, ORIGIN)));
}

function nonceOf(response: Response): string | undefined {
  return getScriptNonceFromHeader(response.headers.get("content-security-policy") ?? "");
}

describe("proxy.ts", () => {
  it("gives a page the page policy with a nonce, and hands the renderer the same policy", () => {
    const response = call("/collections/kronos-kore");
    const policy = response.headers.get("content-security-policy");
    const nonce = nonceOf(response);
    expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/u);
    expect(policy).toBe(contentSecurityPolicy("production", nonce ?? ""));
    expect(response.headers.get(HANDED_ON_POLICY)).toBe(policy);
  });

  it("keeps next-intl's routing: an unprefixed path is the Greek page's", () => {
    expect(call("/collections/kronos-kore").headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/collections/kronos-kore`);
    expect(call("/").headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el`);
  });

  it("keeps next-intl's redirect of /el/… to the unprefixed path, and puts the policy on it too", () => {
    const response = call("/el/contact");
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/contact`);
    expect(nonceOf(response)).toBeDefined();
  });

  it("uses a new nonce for every response", () => {
    const nonces = new Set(Array.from({ length: 20 }, () => nonceOf(call("/contact"))));
    expect(nonces.size).toBe(20);
  });

  it("runs, as before, on every path but the agent API, Next.js's own files and files with an extension", () => {
    expect(config.matcher).toBe("/((?!api(?:/|$)|_next|_vercel|.*\\..*).*)");
  });

  // Next.js compiles the matcher and tests a request's path, and its decoded form, against it (resolve-routes.js); the
  // same functions answer here which paths reach proxy.ts at all.
  const runsOn = (path: string): boolean => {
    const matches = getMiddlewareRouteMatcher(getMiddlewareMatchers(config.matcher, {}));
    return matches(path, { headers: {} } as never, {});
  };

  it.each(["/api", "/api/", "/api/agent/v1/status", "/api/agent/v1/changesets/cs-0123456789abcdef01234567/content/brands/x.json", "/api/anything"])(
    "leaves %s to the agent API: no language handling, no page policy",
    (path) => {
      expect(runsOn(path)).toBe(false);
    },
  );

  it.each(["/", "/collections/kronos-kore", "/apix", "/api-docs", "/el/contact", "/en"])("still runs on %s", (path) => {
    expect(runsOn(path)).toBe(true);
  });

  it.each(["/media/kronos/kore/kore-p4-1.webp", "/_next/static/chunks/a.js", "/_next/image", "/robots.txt"])("still leaves %s alone", (path) => {
    expect(runsOn(path)).toBe(false);
  });

  // next-intl decodes the path (decodeURI) before it rewrites or redirects: "%25" becomes a lone "%", and the address it
  // then hands on is one Next.js answers with 500 (/x%25y), or one it redirects the visitor to (/el/x%25y). A path that
  // cannot be decoded at all (an escape that is no UTF-8) ended in 500 too. Such a path is the visitor's error: 400.
  it.each([
    ["an escaped percent sign, which decoding turns into a broken escape", "/x%25y"],
    ["the same under the Greek prefix, which next-intl would redirect to the broken address", "/el/x%25y"],
    ["an escape that is no UTF-8", "/collections/%C0%AF"],
    ["a lone percent sign", "/collections/%"],
  ])("answers 400 to a path with %s, before any routing, with the page policy", (_label, path) => {
    const response = call(path);
    expect(response.status).toBe(400);
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("location")).toBeNull();
    expect(nonceOf(response)).toBeDefined();
  });

  it.each([
    ["an escaped letter", "/collections/kr%6Fnos-kore", `${ORIGIN}/el/collections/kronos-kore`],
    ["an escaped space", "/x%20y", `${ORIGIN}/el/x%20y`],
  ])("routes a path with %s as before", (_label, path, rewrite) => {
    expect(call(path).headers.get("x-middleware-rewrite")).toBe(rewrite);
  });
});
