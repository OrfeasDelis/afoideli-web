// proxy.ts and the health address (CD-06, lib/security/health.ts): /healthz is answered before the site password and
// before any routing, so that an uptime check needs no password and learns only whether the pages can be served: 200
// «ok», or 503 and one line of why. Plain text, never cached, loading nothing. GET and HEAD read it; any other method
// is refused; /healthz/ and /en/healthz are no health address. The verdict is reached once per server process.
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { sha256Hex } from "@/lib/security/secrets";

const ORIGIN = "http://localhost:3000";
const PASSWORD = "a password of this test run only";

type Proxy = (request: NextRequest) => Response | Promise<Response>;

async function freshProxy(env: Record<string, string> = {}): Promise<Proxy> {
  vi.resetModules();
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  return (await import("../../proxy.ts")).default;
}

const ask = (proxy: Proxy, path: string, method = "GET"): Promise<Response> =>
  Promise.resolve(proxy(new NextRequest(new URL(path, ORIGIN), { method, headers: { host: "localhost:3000", "x-forwarded-for": "203.0.113.10" } })));

beforeEach(() => {
  vi.stubEnv("SITE_STAGE", "");
  vi.stubEnv("DS_PREVIEW", "");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("the health address", () => {
  it("answers 200 «ok» for this checkout, whose content passes its check, in plain text that loads nothing", async () => {
    const response = await ask(await freshProxy(), "/healthz");
    expect(response.status).toBe(200);
    expect(await response.text()).toBe("ok");
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBeNull();
  }, 30_000);

  it("needs no site password, while every other address asks for it", async () => {
    const proxy = await freshProxy({ SITE_ACCESS_PASSWORD_SHA256: sha256Hex(PASSWORD) });
    expect((await ask(proxy, "/")).status).toBe(401);
    expect((await ask(proxy, "/healthz")).status).toBe(200);
  }, 30_000);

  it("answers 503 and why when the pages cannot be served, here for an invalid environment, and says so in the log once", async () => {
    const errors = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const proxy = await freshProxy({ SITE_STAGE: "staging" });
    for (let i = 0; i < 3; i += 1) {
      const response = await ask(proxy, "/healthz");
      expect(response.status).toBe(503);
      expect(await response.text()).toBe("unavailable: the server's environment is invalid");
    }
    expect(errors.mock.calls.filter(([line]) => String(line).startsWith("health:"))).toHaveLength(1);
    errors.mockRestore();
  });

  it("answers HEAD with the status alone, and any other method 405, naming GET and HEAD", async () => {
    const proxy = await freshProxy();
    const head = await ask(proxy, "/healthz", "HEAD");
    expect(head.status).toBe(200);
    expect(await head.text()).toBe("");
    const post = await ask(proxy, "/healthz", "POST");
    expect(post.status).toBe(405);
    expect(post.headers.get("allow")).toBe("GET, HEAD");
  }, 30_000);

  it.each(["/healthz/x", "/en/healthz", "/healthz.txt"])("leaves %s to the site's own addresses", async (path) => {
    const response = await ask(await freshProxy(), path);
    expect(await response.text()).not.toBe("ok");
  });
});
