// proxy.ts: every response it makes carries the page policy with a nonce of its own, and the renderer is handed the same
// policy in the request, where Next.js reads the nonce to put it on every script it renders (its CSP guide). NextResponse
// hands request headers on as x-middleware-request-<name>. next-intl's routing is unchanged: an unprefixed path is
// rewritten to the Greek page, /el/… redirects to the unprefixed path. Under Vitest NODE_ENV is "test", which is
// production for the policy. No colour or font literal appears here: npm run verify scans this file too.
import { getScriptNonceFromHeader } from "next/dist/server/app-render/get-script-nonce-from-header";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { contentSecurityPolicy } from "@/lib/security/headers";
import proxy, { config } from "../../proxy.ts";

const ORIGIN = "http://localhost:3000";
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

  it("runs, as before, on every path but Next.js's own files and files with an extension", () => {
    expect(config.matcher).toBe("/((?!_next|_vercel|.*\\..*).*)");
  });
});
