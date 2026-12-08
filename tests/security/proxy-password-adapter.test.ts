// proxy.ts with SITE_PASSWORD set, run through Next.js's own proxy adapter (next/dist/server/web/adapter.js) as next
// start and Vercel run it. The adapter writes a Location on the site's own host as its path alone
// (shared/lib/router/utils/relativize-url.js), so a redirect whose parsed path began with "//" would leave the site:
// "/.//evil.example" parses to the path "//evil.example", which a browser reads as another site's address. Whatever
// next an address carries, no Location the password page writes begins with "//" or names another host: after the
// right password, for a visitor with a session on either password page (where the language links lead), and for a
// page asked for without a session. The password is an obviously fake one of this test's own.
import { AsyncLocalStorage } from "node:async_hooks";
import type { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Next.js's server gives its runtime this global; the adapter's request store needs it.
(globalThis as { AsyncLocalStorage?: unknown }).AsyncLocalStorage ??= AsyncLocalStorage;

const SITE = "https://site.example.test";
const PASSWORD = "fake-password-of-this-test";

/**
 * Values of next that would lead elsewhere: dot segments, escaped dots, a data address of Next.js (which its proxy
 * adapter rewrites, dropping /_next/data/<build> and .json), a second slash, a backslash, another origin.
 */
const ELSEWHERE = [
  "/.//evil.example",
  "/..//evil.example",
  "/%2e//evil.example",
  "/%2E%2E//evil.example",
  "/a/../..//evil.example",
  "/.//evil.example/x?y=1",
  "/_next/data///evil.example.json",
  "/_next/data///evil.example/x.json",
  "/_next/data/abc//evil.example.json",
  "/en/_next/data///evil.example.json",
  "//evil.example",
  "/\\evil.example",
  "https://evil.example/",
];

type Proxy = (request: NextRequest) => Response | Promise<Response>;
type Adapter = (params: unknown) => Promise<{ readonly response: Response }>;

let proxy: Proxy;
let adapter: Adapter;

beforeEach(async () => {
  vi.resetModules();
  for (const [name, value] of Object.entries({ SITE_STAGE: "", SITE_PASSWORD: PASSWORD, SITE_ACCESS_PASSWORD_SHA256: "", SITE_ACCESS_SUPERVISOR_SHA256: "" })) vi.stubEnv(name, value);
  proxy = (await import("../../proxy.ts")).default;
  adapter = ((await import("next/dist/server/web/adapter.js")) as unknown as { adapter: Adapter }).adapter;
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** A request through the adapter, as the server hands it over: the site's host, an address of this test's own. */
async function run(path: string, init: { readonly method?: string; readonly headers?: Readonly<Record<string, string>>; readonly body?: string } = {}): Promise<Response> {
  const body = init.body === undefined ? undefined : new Blob([init.body]).stream();
  const request = {
    url: `${SITE}${path}`,
    method: init.method ?? "GET",
    headers: { host: new URL(SITE).host, "x-forwarded-for": "203.0.113.20", ...init.headers },
    nextConfig: {},
    body,
    signal: new AbortController().signal,
  };
  return (await adapter({ page: "/proxy", handler: proxy, request })).response;
}

/** The password page's form, posted from the page itself. */
const submit = (path: string, password = PASSWORD): Promise<Response> =>
  run(path, { method: "POST", body: `password=${encodeURIComponent(password)}`, headers: { "content-type": "application/x-www-form-urlencoded", "sec-fetch-site": "same-origin" } });

/** The Location an answer sends the browser to, checked to stay on the site: never "//…", never another host. */
function staysOnSite(response: Response): string {
  const location = response.headers.get("location") ?? "";
  expect(location, "a Location").not.toBe("");
  expect(location.startsWith("//"), location).toBe(false);
  expect(location.includes("\\"), location).toBe(false);
  expect(new URL(location, SITE).origin, location).toBe(SITE);
  return location;
}

async function session(): Promise<Readonly<Record<string, string>>> {
  const signedIn = await submit("/login");
  return { cookie: (signedIn.headers.get("set-cookie") ?? "").split(";")[0] ?? "" };
}

describe("through Next.js's own proxy adapter", () => {
  it("a Location on the site is written as its path, and the next a visitor carries is followed", async () => {
    const response = await submit(`/login?next=${encodeURIComponent("/collections/kronos-kore?x=1")}`);
    expect(response.status).toBe(303);
    expect(response.headers.get("location")).toBe("/collections/kronos-kore?x=1");
    expect(response.headers.get("set-cookie")).toMatch(/^__Host-site-session=/u);
  });

  it.each(ELSEWHERE)("the right password with next %s leads to Home in the page's language, on the site", async (next) => {
    const query = `?next=${encodeURIComponent(next)}`;
    expect(staysOnSite(await submit(`/login${query}`))).toBe("/");
    expect(staysOnSite(await submit(`/en/login${query}`))).toBe("/en");
  });

  it.each(ELSEWHERE)("a visitor with a session on either password page, next %s, is sent Home on the site", async (next) => {
    const headers = await session();
    const query = `?next=${encodeURIComponent(next)}`;
    const greek = await run(`/login${query}`, { headers });
    expect(greek.status).toBe(303);
    expect(staysOnSite(greek)).toBe("/");
    expect(staysOnSite(await run(`/en/login${query}`, { headers }))).toBe("/en");
  });

  it("a page asked for without a session leads to the password page on the site, whatever its query", async () => {
    for (const path of ["/contact?next=%2F.%2F%2Fevil.example", "/collections/kronos-kore?x=%2F..%2F%2Fevil", "/en/contact?next=..%2F%2Fevil.example"]) {
      const response = await run(path);
      expect(response.status, path).toBe(303);
      expect(staysOnSite(response), path).toMatch(/^\/(?:en\/)?login(?:\?|$)/u);
    }
  });

  it("the proxy checks every redirect of the gate once more: a location the gate should never decide goes Home", async () => {
    const elsewhere = "/_next/data///evil.example.json";
    vi.resetModules();
    vi.doMock("@/lib/security/password-gate", async (importOriginal) => {
      const original = await importOriginal<typeof import("@/lib/security/password-gate")>();
      const gate = {
        check: (request: { readonly method: string }) => (request.method === "POST" ? { kind: "submit", locale: "en", next: elsewhere } : { kind: "see-other", location: elsewhere }),
        submit: async () => ({ kind: "signed-in", location: elsewhere, cookie: "site-session=v1.0.x; Path=/" }),
      };
      return { ...original, passwordGateFromEnv: () => gate };
    });
    try {
      proxy = (await import("../../proxy.ts")).default;
      expect(staysOnSite(await run("/en/contact"))).toBe("/en");
      expect(staysOnSite(await run("/collections/kronos-kore"))).toBe("/");
      expect(staysOnSite(await submit("/en/login"))).toBe("/en");
    } finally {
      vi.doUnmock("@/lib/security/password-gate");
    }
  });

  it("a path that parses to a doubled slash is no page: refused, with no Location", async () => {
    for (const path of ["/.//evil.example", "/%2e//evil.example", "/en/..//evil.example", "/en/a/..//evil.example"]) {
      const response = await run(path);
      expect(response.status, path).toBe(401);
      expect(response.headers.get("location"), path).toBeNull();
    }
  });
});
