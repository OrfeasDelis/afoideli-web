// proxy.ts: every response it makes carries the page policy with a nonce of its own, and the renderer is handed the same
// policy in the request, where Next.js reads the nonce to put it on every script it renders (its CSP guide). NextResponse
// hands request headers on as x-middleware-request-<name>. next-intl's routing is left as next-intl does it: an
// unprefixed path is rewritten to the Greek page, /el/… redirects to the unprefixed path. Under Vitest NODE_ENV is
// "test", which is production for the policy. No colour or font literal appears here: npm run verify scans this file
// too.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import * as pageStaticInfo from "next/dist/build/analysis/get-page-static-info";
import { getScriptNonceFromHeader } from "next/dist/server/app-render/get-script-nonce-from-header";
import { getMiddlewareRouteMatcher } from "next/dist/shared/lib/router/utils/middleware-route-matcher";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseMediaManifest } from "@/lib/content/sources/media-manifest";
import { contentSecurityPolicy } from "@/lib/security/headers";
import { isFilePath } from "@/lib/security/paths";
import { sha256Hex } from "@/lib/security/secrets";
import proxy, { config } from "../../proxy.ts";
import { answeredAtOnce } from "./answered-at-once";

const ORIGIN = "http://localhost:3000";

/** Next.js's own compiler of a proxy's matcher, which its type declarations leave out. */
const { getMiddlewareMatchers } = pageStaticInfo as unknown as {
  getMiddlewareMatchers: (matcher: string, nextConfig: object) => Parameters<typeof getMiddlewareRouteMatcher>[0];
};
/** The request header the renderer receives, as NextResponse encodes it. */
const HANDED_ON_POLICY = "x-middleware-request-content-security-policy";

function call(path: string): Response {
  return answeredAtOnce(proxy(new NextRequest(new URL(path, ORIGIN))));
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

  it("runs on every path but the agent API's", () => {
    expect(config.matcher).toBe("/((?!api(?:/|$)).*)");
  });

  // Next.js compiles a matcher and tests a request's path, and its decoded form, against it (resolve-routes.js); the same
  // functions answer here which paths reach proxy.ts at all, and which a matcher for pages alone would send it.
  const matcherOf = (matcher: string) => {
    const matches = getMiddlewareRouteMatcher(getMiddlewareMatchers(matcher, {}));
    return (path: string): boolean => matches(path, { headers: {} } as never, {});
  };
  const runsOn = matcherOf(config.matcher);
  /**
   * A matcher for pages alone, which leaves out Next.js's own paths and every dotted one: each path it takes is a page,
   * and gets the language handling and the page policy from proxy.ts, which runs for files too.
   */
  const ranOnBefore = matcherOf("/((?!_next|_vercel|.*\\..*).*)");

  it.each(["/api", "/api/", "/api/agent/v1/status", "/api/agent/v1/changesets/cs-0123456789abcdef01234567/content/brands/x.json", "/api/anything"])(
    "leaves %s to the agent API: no language handling, no page policy",
    (path) => {
      expect(runsOn(path)).toBe(false);
    },
  );

  const PATHS = [
    "/",
    "/collections/kronos-kore",
    "/el/contact",
    "/en",
    "/apix",
    "/api-docs",
    "/brands",
    "/brands/kronos",
    "/categories/tiles/stone",
    "/x%20y",
    "/collections/kr%6Fnos-kore",
    "/media/kronos/kore/kore-p4-1.webp",
    "/brands/fantini.svg",
    "/_next/static/chunks/a.js",
    "/_next/image",
    "/_nextish",
    "/_vercel/insights",
    "/robots.txt",
    "/sitemap.xml",
    "/favicon.ico",
    "/a.b/c",
  ];

  it.each(PATHS)("runs on %s, a page or a file", (path) => {
    expect(runsOn(path)).toBe(true);
  });

  /** The paths among PATHS that are files: Next.js's own, an image folder's, or a route's (app/robots.ts, app/sitemap.ts). */
  const FILES = new Set(["/media/kronos/kore/kore-p4-1.webp", "/brands/fantini.svg", "/_next/static/chunks/a.js", "/_next/image", "/_vercel/insights", "/robots.txt", "/sitemap.xml"]);
  /** The dotted paths among PATHS that are no file: they name nothing and get the small Not found (proxy-not-found.test.ts). */
  const NOWHERE = new Set(["/favicon.ico", "/a.b/c"]);

  it.each(PATHS)("gives %s the language handling and the page policy unless it is a file, or names nothing", (path) => {
    const response = call(path);
    const handled = nonceOf(response) !== undefined;
    expect(isFilePath(path)).toBe(FILES.has(path));
    expect(handled).toBe(!FILES.has(path) && !NOWHERE.has(path));
    if (NOWHERE.has(path)) expect(response.status).toBe(404);
    // The image optimizer without the address of an image it serves answers 400 (below).
    if (path === "/_next/image") expect(response.status).toBe(400);
    else if (FILES.has(path)) {
      expect(response.headers.get("x-middleware-next")).toBe("1");
      expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    }
  });

  it("counts as a page, with the page policy, every path a matcher for pages alone takes, and gives a dotted path that is no file the small Not found", () => {
    for (const path of PATHS) if (ranOnBefore(path)) expect(isFilePath(path)).toBe(false);
    for (const path of ["/nope.html", "/products/a.b", "/favicon.ico", "/x.js"]) {
      const response = call(path);
      expect(response.status).toBe(404);
      expect(nonceOf(response)).toBeUndefined();
    }
  });

  it("finds every file of public/ and every picture of the picture list under an image folder, whose header rule gives its policy even when it is missing", () => {
    const files = readdirSync("public", { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile())
      .map((entry) => `/${relative("public", join(entry.parentPath, entry.name)).split(sep).join("/")}`);
    const listed = parseMediaManifest(readFileSync(join("generated", "media-manifest.json"), "utf8")).files.map((entry) => entry.path);
    const paths = [...new Set([...files, ...listed])];
    expect(paths.length).toBeGreaterThan(100);
    for (const path of paths) expect(isFilePath(path), path).toBe(true);
  });

  it("knows every route of app/ that answers a dotted address", () => {
    const routes = readdirSync("app", { recursive: true }).map(String).filter((file) => /(?:^|[\\/])(?:robots|sitemap|manifest|icon|apple-icon|opengraph-image|twitter-image|favicon)\.[a-z]+$/u.test(file));
    expect(routes.map((file) => file.split(sep).join("/")).sort()).toEqual(["robots.ts", "sitemap.ts"]);
    expect(isFilePath("/robots.txt")).toBe(true);
    // The sitemap, which the site password covers as it covers robots.txt (below).
    expect(isFilePath("/sitemap.xml")).toBe(true);
  });

  it.each([
    ["a photograph of an image folder", "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75", "pass"],
    ["an escape sequence in the address", "/_next/image?url=%2Fmedia%2F%1B%5B31mx.webp&w=640&q=75", 400],
    ["a page's address", "/_next/image?url=%2Fcollections%2Fkronos-kore&w=640&q=75", 400],
    ["no address", "/_next/image?w=640&q=75", 400],
    ["another site", "/_next/image?url=https%3A%2F%2Fevil.example%2Fa.png&w=640&q=75", 400],
  ])("answers the image optimizer for %s as it should", (_label, path, expected) => {
    const response = call(path);
    if (expected === "pass") expect(response.headers.get("x-middleware-next")).toBe("1");
    else {
      expect(response.status).toBe(expected);
      expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'; sandbox");
    }
  });

  describe("with MEDIA_BASE_URL set", () => {
    const STORE = "https://abc123.public.blob.vercel-storage.com";
    beforeEach(() => vi.stubEnv("MEDIA_BASE_URL", STORE));
    afterEach(() => vi.unstubAllEnvs());

    it.each([
      ["a picture of the store's /media/ folder", `/_next/image?url=${encodeURIComponent(`${STORE}/media/kronos/kore/kore-p4-1.webp`)}&w=640&q=75`, "pass"],
      ["a photograph of the site's own image folder", "/_next/image?url=%2Fbrands%2Ffantini.svg&w=640&q=75", "pass"],
      ["another folder of the store", `/_next/image?url=${encodeURIComponent(`${STORE}/private/a.webp`)}&w=640&q=75`, 400],
      ["a climbing path in the store", `/_next/image?url=${encodeURIComponent(`${STORE}/media/../a.webp`)}&w=640&q=75`, 400],
      ["a query on the store's picture", `/_next/image?url=${encodeURIComponent(`${STORE}/media/a.webp?x=1`)}&w=640&q=75`, 400],
      ["another host that begins as the store's", `/_next/image?url=${encodeURIComponent("https://abc123.public.blob.vercel-storage.com.evil.example/media/a.webp")}&w=640&q=75`, 400],
      ["the store over http", `/_next/image?url=${encodeURIComponent("http://abc123.public.blob.vercel-storage.com/media/a.webp")}&w=640&q=75`, 400],
    ])("answers the image optimizer for %s as it should", (_label, path, expected) => {
      const response = call(path);
      if (expected === "pass") expect(response.headers.get("x-middleware-next")).toBe("1");
      else expect(response.status).toBe(expected);
    });

    it("admits the store's /media/ folder for a page's images, and no other", () => {
      const response = call("/collections/kronos-kore");
      expect(response.headers.get("content-security-policy")).toBe(contentSecurityPolicy("production", nonceOf(response) ?? "", STORE));
      expect(response.headers.get("content-security-policy")).toContain(`img-src 'self' data: ${STORE}/media/;`);
    });
  });

  it("refuses the store's address at the optimizer, and admits no other origin for images, without MEDIA_BASE_URL", () => {
    expect(call(`/_next/image?url=${encodeURIComponent("https://abc123.public.blob.vercel-storage.com/media/a.webp")}&w=640&q=75`).status).toBe(400);
    expect(call("/collections/kronos-kore").headers.get("content-security-policy")).toContain("img-src 'self' data:;");
  });

  it.each([
    ["an escaped letter in a folder's name", "/%6Dedia/kronos/kore/kore-p4-1.webp"],
    ["an escaped slash", "/media%2Fkronos/kore/kore-p4-1.webp"],
    ["an escaped dot", "/media/kronos/kore/kore-p4-1%2Ewebp.x"],
    ["an escape in a script's address", "/_next/static/chunks/%61.js"],
  ])("answers 400 to a file's path with %s, which would reach the file without its folder's header rule", (_label, path) => {
    const response = call(path);
    expect(response.status).toBe(400);
    expect(response.headers.get("x-middleware-next")).toBeNull();
    // No header rule matches the path as written, so the answer carries the file policy itself.
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'; sandbox");
  });

  it("answers 400 to an escaped address of the API, which is reached by its plain address only", () => {
    expect(call("/%61pi/agent/v1/status").status).toBe(400);
    expect(call("/%61pi").status).toBe(400);
  });

  // next-intl decodes the path (decodeURI) before it rewrites or redirects: "%25" becomes a lone "%", and the address it
  // then hands on is one Next.js answers with 500 (/x%25y), or one it redirects the visitor to (/el/x%25y). A path that
  // cannot be decoded at all (an escape that is no UTF-8) would end in 500 too. Such a path is the visitor's error, so
  // it answers 400.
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
  ])("routes a path with %s as any other", (_label, path, rewrite) => {
    expect(call(path).headers.get("x-middleware-rewrite")).toBe(rewrite);
  });
});

// With SITE_ACCESS_PASSWORD_SHA256 set (lib/security/site-gate.ts): every path the proxy runs for needs the password;
// with it, everything goes on exactly as without the setting. The password is this test run's own.
describe("proxy.ts with the site password", () => {
  const PASSWORD = "a password of this test run only";
  const authorization = `Basic ${btoa(`visitor:${PASSWORD}`)}`;
  let gated: (request: NextRequest) => Response | Promise<Response>;

  beforeEach(async () => {
    vi.resetModules();
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", sha256Hex(PASSWORD));
    gated = (await import("../../proxy.ts")).default;
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  const send = (path: string, headers: Record<string, string> = {}): Response =>
    answeredAtOnce(gated(new NextRequest(new URL(path, ORIGIN), { headers: { host: "localhost:3000", "x-forwarded-for": "203.0.113.10", ...headers } })));

  it.each([
    "/",
    "/collections/kronos-kore",
    "/media/kronos/kore/kore-p4-1.webp",
    "/brands/fantini.svg",
    "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75",
    "/_next/static/chunks/a.js",
    "/robots.txt",
    "/sitemap.xml",
    "/x%25y",
    "/favicon.ico",
  ])("answers 401 to %s without the password, with the Basic challenge, never cached", (path) => {
    const response = send(path);
    expect(response.status).toBe(401);
    expect(response.headers.get("www-authenticate")).toBe('Basic realm="Site", charset="UTF-8"');
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-security-policy")).toBe("default-src 'none'; frame-ancestors 'none'");
    expect(response.headers.get("x-middleware-rewrite")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBeNull();
  });

  it("serves a page with the password exactly as without the setting: rewritten, with its own nonce policy", () => {
    const response = send("/collections/kronos-kore", { authorization });
    expect(response.headers.get("x-middleware-rewrite")).toBe(`${ORIGIN}/el/collections/kronos-kore`);
    expect(nonceOf(response)).toMatch(/^[A-Za-z0-9+/]{22}==$/u);
  });

  it("passes a photograph and the optimizer with the password, untouched", () => {
    for (const path of ["/media/kronos/kore/kore-p4-1.webp", "/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75"]) {
      expect(send(path, { authorization }).headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("lets the optimizer's own header-less fetch of the photograph through after an authenticated optimizer request", () => {
    const internal = () => answeredAtOnce(gated(new NextRequest(new URL("/media/kronos/kore/kore-p4-1.webp", ORIGIN))));
    expect(internal().status).toBe(401);
    send("/_next/image?url=%2Fmedia%2Fkronos%2Fkore%2Fkore-p4-1.webp&w=640&q=75", { authorization });
    expect(internal().headers.get("x-middleware-next")).toBe("1");
    expect(internal().status).toBe(401);
  });

  it("answers a wrong password 429 with the time to wait once an address is locked out, and lets the right one through", () => {
    for (let i = 0; i < 10; i += 1) expect(send("/", { authorization: `Basic ${btoa("visitor:wrong")}` }).status).toBe(401);
    const locked = send("/", { authorization: `Basic ${btoa("visitor:wrong")}` });
    expect(locked.status).toBe(429);
    expect(locked.headers.get("retry-after")).toBe("60");
    expect(send("/", { authorization }).status).toBe(200);
    expect(send("/").status).toBe(401);
  });
});
