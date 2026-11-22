// proxy.ts applies the site's redirects (content/site/redirects.json; round 17, R-31) before any routing: an address of
// the current site that the new one does not serve answers 308 to its new page, behind the site password like every
// other address, with a policy that lets it load nothing. Every other address goes on exactly as before. The list is read
// once per server process; here it is the test's own.
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";
import { answeredAtOnce } from "./answered-at-once";

vi.mock("@/lib/content/redirects", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/content/redirects")>()),
  redirectsIn: () => [
    { from: "/proionta/plakakia/", to: "/categories/tiles" },
    { from: "/?page_id=12", to: "/en/showrooms/peristeri" },
    { from: "/el/old-page", to: "/contact" },
    { from: "/proionta/plakakia.html", to: "/categories/tiles" },
  ],
}));

const ORIGIN = "http://localhost:3000";

async function proxyWith(env: Record<string, string> = {}): Promise<(path: string, headers?: Record<string, string>) => Response> {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const proxy = (await import("../../proxy.ts")).default;
  return (path, headers = {}) => answeredAtOnce(proxy(new NextRequest(new URL(path, ORIGIN), { headers: { host: "localhost:3000", "x-forwarded-for": "203.0.113.10", ...headers } })));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("proxy.ts and the site's redirects", () => {
  it("answers 308 to a listed address, leading to its new page, and lets the answer load nothing", async () => {
    const call = await proxyWith();
    const response = call("/proionta/plakakia/");
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/categories/tiles`);
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
  });

  it("matches the query of an address that has one, and drops the request's query otherwise", async () => {
    const call = await proxyWith();
    expect(call("/?page_id=12").headers.get("location")).toBe(`${ORIGIN}/en/showrooms/peristeri`);
    expect(call("/?page_id=13").status).not.toBe(308);
    expect(call("/proionta/plakakia/?utm_source=x").headers.get("location")).toBe(`${ORIGIN}/categories/tiles`);
  });

  it("applies an old address under /el/ before next-intl's own redirect", async () => {
    const call = await proxyWith();
    const response = call("/el/old-page");
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/contact`);
  });

  it("answers a dotted old address with its redirect, before the small Not found of an address that names nothing", async () => {
    const call = await proxyWith();
    expect(call("/proionta/plakakia.html").status).toBe(308);
    expect(call("/proionta/plakakia.html").headers.get("location")).toBe(`${ORIGIN}/categories/tiles`);
    expect(call("/proionta/other.html").status).toBe(404);
  });

  it("routes every other address as before", async () => {
    const call = await proxyWith();
    expect(call("/collections/kronos-kore").headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/collections/kronos-kore`);
    expect(call("/proionta/plakakia").headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/proionta/plakakia`);
    expect(call("/el/contact").status).toBe(307);
  });

  it("asks for the site password first while it is set, and redirects once it is given", async () => {
    const password = "a password of this test run only";
    const call = await proxyWith({ SITE_ACCESS_PASSWORD_SHA256: sha256Hex(password) });
    const refused = call("/proionta/plakakia/");
    expect(refused.status).toBe(401);
    expect(refused.headers.get("location")).toBeNull();
    const response = call("/proionta/plakakia/", { authorization: `Basic ${btoa(`visitor:${password}`)}` });
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(`${ORIGIN}/categories/tiles`);
  });
});
