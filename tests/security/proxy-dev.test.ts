// proxy.ts under next dev (NODE_ENV "development", runtimeMode in lib/security/headers.ts) and in production. next dev
// names its chunks after the files they hold, and Next.js writes their addresses with escapes (%5B, %5D, %40): under next
// dev proxy.ts passes them on untouched, so that the pages hydrate and hot reload works; in production it refuses them,
// as it refuses every escaped file path. Every other escaped file path is refused in both modes. Each test imports
// proxy.ts afresh, since it reads NODE_ENV once, as a server process does.
import { getScriptNonceFromHeader } from "next/dist/server/app-render/get-script-nonce-from-header";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { contentSecurityPolicy, FILE_CONTENT_SECURITY_POLICY } from "@/lib/security/headers";
import { sha256Hex } from "@/lib/security/secrets";
import { answeredAtOnce } from "./answered-at-once";

const ORIGIN = "http://localhost:3000";

type Call = (path: string, headers?: Record<string, string>) => Response;

/** proxy.ts as a server process started with this NODE_ENV (and these other settings) would run it. */
async function proxyUnder(nodeEnv: string, env: Record<string, string> = {}): Promise<Call> {
  vi.resetModules();
  vi.stubEnv("NODE_ENV", nodeEnv);
  for (const [name, value] of Object.entries(env)) vi.stubEnv(name, value);
  const proxy = (await import("../../proxy.ts")).default;
  return (path, headers = {}) =>
    answeredAtOnce(proxy(new NextRequest(new URL(path, ORIGIN), { headers: { host: "localhost:3000", "x-forwarded-for": "203.0.113.10", ...headers } })));
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

/** Chunk addresses next dev writes in this site's pages: its HMR client, a scoped package's helpers, a stylesheet's chunk and a source map. */
const DEV_CHUNKS = [
  "/_next/static/chunks/%5Bturbopack%5D_browser_dev_hmr-client_hmr-client_ts_0fb9-gqu7_t97._.js",
  "/_next/static/chunks/node_modules_%40swc_helpers_cjs_1r9vbqwj2323d._.js",
  "/_next/static/chunks/%5Broot-of-the-server%5D__0l4r13lr2xywy._.js",
  "/_next/static/chunks/%5Broot-of-the-server%5D__0l4r13lr2xywy._.js.map",
];

/** Escaped file paths that answer 400 in production (tests/security/proxy.test.ts) and must still answer 400 under next dev. */
const REFUSED: readonly (readonly [string, string])[] = [
  ["an escaped letter in a folder's name", "/%6Dedia/kronos/kore/kore-p4-1.webp"],
  ["an escaped slash", "/media%2Fkronos/kore/kore-p4-1.webp"],
  ["an escaped dot", "/media/kronos/kore/kore-p4-1%2Ewebp.x"],
  ["an escape in a script's address", "/_next/static/chunks/%61.js"],
  ["escaped slashes that climb out of the build's folder", "/_next/static/chunks/..%2F..%2Fpackage.json"],
  ["escaped backslashes that climb out of the build's folder", "/_next/static/chunks/..%5C..%5Cpackage.json"],
  ["an escaped percent sign", "/_next/static/chunks/%255Bturbopack%255D_x.js"],
  ["a control character beside an escaped bracket", "/_next/static/chunks/%1B%5B31mx.js"],
  ["an escape in the build folder's own name", "/_next/st%61tic/chunks/%5Bturbopack%5D_x.js"],
  ["escaped brackets outside the build's folder", "/media/%5Bx%5D/kore-p4-1.webp"],
];

describe("proxy.ts under next dev", () => {
  it("runs in next dev's mode: a page takes next dev's policy, with a nonce of its own", async () => {
    const policy = (await proxyUnder("development"))("/collections/kronos-kore").headers.get("content-security-policy") ?? "";
    expect(policy).toBe(contentSecurityPolicy("development", getScriptNonceFromHeader(policy) ?? ""));
  });

  it.each(DEV_CHUNKS)("passes next dev's own chunk %s on untouched", async (path) => {
    const response = (await proxyUnder("development"))(path);
    expect(response.status).toBe(200);
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    // As every file the proxy passes: no page policy from it; next.config.ts's rule for /_next/static/ gives the file policy.
    expect(response.headers.get("content-security-policy")).toBeNull();
  });

  it.each(REFUSED)("still answers 400 to a file's path with %s, with the file policy", async (_label, path) => {
    const response = (await proxyUnder("development"))(path);
    expect(response.status).toBe(400);
    expect(response.headers.get("x-middleware-next")).toBeNull();
    expect(response.headers.get("content-security-policy")).toBe(FILE_CONTENT_SECURITY_POLICY);
  });

  it("asks for the site password before it passes a chunk, while one is set", async () => {
    const password = "a password of this test run only";
    const call = await proxyUnder("development", { SITE_ACCESS_PASSWORD_SHA256: sha256Hex(password) });
    const [chunk = ""] = DEV_CHUNKS;
    expect(call(chunk).status).toBe(401);
    expect(call(chunk, { authorization: `Basic ${btoa(`visitor:${password}`)}` }).headers.get("x-middleware-next")).toBe("1");
  });
});

describe("proxy.ts in production", () => {
  it.each(["production", "test"])("runs in production's mode with NODE_ENV %s: a page takes the production policy", async (nodeEnv) => {
    const policy = (await proxyUnder(nodeEnv))("/collections/kronos-kore").headers.get("content-security-policy") ?? "";
    expect(policy).toBe(contentSecurityPolicy("production", getScriptNonceFromHeader(policy) ?? ""));
  });

  it.each(DEV_CHUNKS)("answers 400 to next dev's chunk address %s, as to every escaped file path", async (path) => {
    const response = (await proxyUnder("production"))(path);
    expect(response.status).toBe(400);
    expect(response.headers.get("x-middleware-next")).toBeNull();
    expect(response.headers.get("content-security-policy")).toBe(FILE_CONTENT_SECURITY_POLICY);
  });

  it.each(REFUSED)("answers 400 to a file's path with %s, with the file policy", async (_label, path) => {
    const response = (await proxyUnder("production"))(path);
    expect(response.status).toBe(400);
    expect(response.headers.get("content-security-policy")).toBe(FILE_CONTENT_SECURITY_POLICY);
  });
});
