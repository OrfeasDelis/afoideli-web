// proxy.ts and X-Robots-Tag (lib/indexing.ts): whenever the site may not be indexed, in the review stage or with either
// site password on, every answer the proxy makes or lets through carries X-Robots-Tag: noindex, nofollow: pages, the
// redirects, files, the image optimizer, its own 400s, 401s, 404s and 429s, the password page and the health address.
// At the production stage with no password nothing changes: no answer carries it. The stage is the build's (under
// Vitest, the process's SITE_STAGE); the passwords are read once per server process, the health address's on their own,
// since those settings may be the fault it reports. Passwords and digests are this test's own, obviously fake.
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";

const ORIGIN = "http://localhost:3000";
const TAG = "noindex, nofollow";
const BASIC = "a fake password of the browser's own prompt";

type Proxy = (request: NextRequest) => Response | Promise<Response>;

async function freshProxy(env: Record<string, string>): Promise<Proxy> {
  vi.resetModules();
  const settings = { SITE_STAGE: "", SITE_URL: "", SITE_PASSWORD: "", SITE_ACCESS_PASSWORD_SHA256: "", SITE_ACCESS_SUPERVISOR_SHA256: "", ...env };
  for (const [name, value] of Object.entries(settings)) vi.stubEnv(name, value);
  return (await import("../../proxy.ts")).default;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

const ask = (proxy: Proxy, path: string, headers: Record<string, string> = {}): Promise<Response> =>
  Promise.resolve(proxy(new NextRequest(new URL(path, ORIGIN), { headers: { host: "localhost:3000", "x-forwarded-for": "203.0.113.10", ...headers } })));

/** Answers of every kind the proxy gives an open site: a page, a redirect of next-intl's, files, its 400s and 404. */
const OPEN_ANSWERS: readonly (readonly [string, string])[] = [
  ["a page", "/collections/kronos-kore"],
  ["next-intl's redirect", "/el/contact"],
  ["a listed old address", "/collections/decor-walther-accessories"],
  ["a photograph", "/media/kronos/kore/kore-p4-1.webp"],
  ["the image optimizer", "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75"],
  ["the optimizer refusing", "/_next/image?url=%2Fcollections%2Fkronos-kore&w=640&q=75"],
  ["a build file", "/_next/static/chunks/a.js"],
  ["robots.txt", "/robots.txt"],
  ["a dotted path that names nothing", "/favicon.ico"],
  ["an escaped file path", "/%6Dedia/kronos/kore/kore-p4-1.webp"],
  ["a path that cannot be read", "/x%25y"],
];

describe("in the review stage", () => {
  it.each(OPEN_ANSWERS)("tags %s", async (_label, path) => {
    const proxy = await freshProxy({});
    expect((await ask(proxy, path)).headers.get("x-robots-tag")).toBe(TAG);
  });

  it("tags the health address", async () => {
    const proxy = await freshProxy({});
    expect((await ask(proxy, "/healthz")).headers.get("x-robots-tag")).toBe(TAG);
  }, 30_000);
});

describe("at the production stage", () => {
  const PRODUCTION = { SITE_STAGE: "production", SITE_URL: "https://www.example.test" };

  it.each(OPEN_ANSWERS)("with no password, leaves %s untagged, as before", async (_label, path) => {
    const proxy = await freshProxy(PRODUCTION);
    expect((await ask(proxy, path)).headers.get("x-robots-tag")).toBeNull();
  });

  it("with no password, leaves the health address untagged", async () => {
    const proxy = await freshProxy(PRODUCTION);
    expect((await ask(proxy, "/healthz")).headers.get("x-robots-tag")).toBeNull();
  }, 30_000);

  it("with the browser's own prompt, tags its 401 and 429, and every answer behind it", async () => {
    const proxy = await freshProxy({ ...PRODUCTION, SITE_ACCESS_PASSWORD_SHA256: sha256Hex(BASIC) });
    expect((await ask(proxy, "/")).headers.get("x-robots-tag")).toBe(TAG);
    const wrong = { authorization: `Basic ${btoa("x:fake-guess")}` };
    for (let i = 0; i < 10; i += 1) await ask(proxy, "/", wrong);
    const locked = await ask(proxy, "/", wrong);
    expect(locked.status).toBe(429);
    expect(locked.headers.get("x-robots-tag")).toBe(TAG);
    const right = await ask(proxy, "/collections/kronos-kore", { authorization: `Basic ${btoa(`x:${BASIC}`)}` });
    expect(right.headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/collections/kronos-kore`);
    expect(right.headers.get("x-robots-tag")).toBe(TAG);
    expect((await ask(proxy, "/healthz")).headers.get("x-robots-tag")).toBe(TAG);
  }, 30_000);

  it("with the password page, tags its redirects, its 401s and the page itself", async () => {
    const proxy = await freshProxy({ ...PRODUCTION, SITE_PASSWORD: "fake-password-of-this-test" });
    for (const path of ["/", "/media/kronos/kore/kore-p4-1.webp", "/login", "/_next/static/chunks/a.js", "/robots.txt"]) {
      expect((await ask(proxy, path)).headers.get("x-robots-tag"), path).toBe(TAG);
    }
  });

  it("tags the health address when the passwords' settings cannot be read, which closes every page anyway", async () => {
    const proxy = await freshProxy({ ...PRODUCTION, SITE_PASSWORD: "fake" });
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect((await ask(proxy, "/healthz")).headers.get("x-robots-tag")).toBe(TAG);
    expect(() => proxy(new NextRequest(new URL("/", ORIGIN)))).toThrow(/SITE_PASSWORD: must be at least 12 characters/u);
    vi.restoreAllMocks();
  }, 30_000);
});
