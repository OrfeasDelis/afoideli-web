// The site's security headers (lib/security/headers.ts): the Content-Security-Policy that proxy.ts gives every page,
// with that response's own nonce, and the headers next.config.ts gives every response. The production policy is pinned
// whole, so that any relaxation shows as a change to this file: no production policy holds 'unsafe-eval', and no inline
// script runs without the nonce. Next.js reads the nonce from the request's policy and puts it on every script it
// renders (its CSP guide, "How nonces work in Next.js"), so the test asks Next's own parser to find it. No colour or font
// literal appears here: npm run verify scans this file too.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { getScriptNonceFromHeader } from "next/dist/server/app-render/get-script-nonce-from-header";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";
import {
  API_HEADERS,
  commonSecurityHeaders,
  CONTENT_SECURITY_POLICY,
  contentSecurityPolicy,
  createNonce,
  NEXT_NOT_FOUND_STYLE_HASH,
  runtimeMode,
  securityHeaderRules,
  type RuntimeMode,
} from "@/lib/security/headers";

/** Sixteen bytes 0 to 15 in base64: a nonce the test can write out. */
const NONCE = "AAECAwQFBgcICQoLDA0ODw==";

/** The production policy, directive by directive; lib/security/headers.ts gives the reason for every source. */
const PRODUCTION_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'nonce-${NONCE}' 'strict-dynamic'`,
  "style-src 'self'",
  "style-src-elem 'self' 'sha256-Z5XTK23DFuEMs0PwnyZDO9SWxemQ5HxcpVaBNuUJyWY='",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** next dev's policy: React's development build evaluates code, and the dev overlay writes <style> elements of its own. */
const DEVELOPMENT_POLICY = [
  "default-src 'self'",
  `script-src 'self' 'nonce-${NONCE}' 'strict-dynamic' 'unsafe-eval'`,
  "style-src 'self'",
  "style-src-elem 'self' 'unsafe-inline'",
  "style-src-attr 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "media-src 'none'",
  "object-src 'none'",
  "frame-src 'none'",
  "worker-src 'none'",
  "manifest-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

/** The browser features the site never uses, each turned off for the page and for anything it could embed. */
const PERMISSIONS = [
  "accelerometer", "autoplay", "browsing-topics", "camera", "captured-surface-control", "clipboard-read",
  "clipboard-write", "compute-pressure", "digital-credentials-get", "display-capture", "encrypted-media", "fullscreen",
  "gamepad", "geolocation", "gyroscope", "hid", "identity-credentials-get", "idle-detection", "keyboard-map", "local-fonts",
  "magnetometer", "microphone", "midi", "otp-credentials", "payment", "picture-in-picture", "publickey-credentials-create",
  "publickey-credentials-get", "screen-wake-lock", "serial", "storage-access", "usb", "window-management", "xr-spatial-tracking",
]
  .map((feature) => `${feature}=()`)
  .join(", ");

// No includeSubDomains and no preload: they would pin every subdomain of the owner's domain to HTTPS for two years the
// first time the site is seen over HTTPS; the owner adds them at the edge once every subdomain is on HTTPS.
const HSTS = { key: "Strict-Transport-Security", value: "max-age=63072000" };

/** The headers of every response but HSTS, in production and under next dev alike. */
const SHARED_HEADERS = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "Permissions-Policy", value: PERMISSIONS },
  { key: "X-DNS-Prefetch-Control", value: "off" },
];

const MODES: readonly RuntimeMode[] = ["production", "development"];

const directivesOf = (policy: string): readonly string[] =>
  policy
    .split(";")
    .map((directive) => directive.trim())
    .filter((directive) => directive !== "");

describe("the page policy", () => {
  it("is, in production, exactly the pinned policy", () => {
    expect(contentSecurityPolicy("production", NONCE)).toBe(PRODUCTION_POLICY);
  });

  it("adds, under next dev, only what next dev needs", () => {
    expect(contentSecurityPolicy("development", NONCE)).toBe(DEVELOPMENT_POLICY);
  });

  it("never holds 'unsafe-eval' in production, and lets no script run that does not carry the response's nonce", () => {
    const policy = contentSecurityPolicy("production", createNonce());
    expect(policy).not.toContain("unsafe-eval");
    const script = directivesOf(policy).filter((directive) => directive.startsWith("script-src"));
    expect(script).toHaveLength(1);
    expect(script[0]).not.toMatch(/unsafe-inline|unsafe-hashes|\*|https?:|data:|blob:/u);
    expect(script[0]).toContain("'strict-dynamic'");
    // The one 'unsafe-inline' left is the style attributes' (next/image and a few components write style="…").
    expect(directivesOf(policy).filter((directive) => directive.includes("'unsafe-inline'"))).toEqual(["style-src-attr 'unsafe-inline'"]);
  });

  it("names each directive once, and no wildcard source", () => {
    for (const mode of MODES) {
      const names = directivesOf(contentSecurityPolicy(mode, NONCE)).map((directive) => directive.split(" ")[0]);
      expect(new Set(names).size).toBe(names.length);
      expect(contentSecurityPolicy(mode, NONCE)).not.toMatch(/\s\*|https?:|blob:/u);
    }
  });

  it.each(MODES)("holds the nonce where Next.js reads it, in %s", (mode) => {
    expect(getScriptNonceFromHeader(contentSecurityPolicy(mode, NONCE))).toBe(NONCE);
  });

  it("admits the picture store's /media/ folder alone for images, only with MEDIA_BASE_URL set, and changes nothing else", () => {
    const store = "https://abc123.public.blob.vercel-storage.com";
    const withStore = contentSecurityPolicy("production", NONCE, store);
    expect(withStore).toBe(PRODUCTION_POLICY.replace("img-src 'self' data:", `img-src 'self' data: ${store}/media/`));
    expect(contentSecurityPolicy("production", NONCE, null)).toBe(PRODUCTION_POLICY);
    expect(contentSecurityPolicy("development", NONCE, store)).toBe(DEVELOPMENT_POLICY.replace("img-src 'self' data:", `img-src 'self' data: ${store}/media/`));
  });

  it.each([
    ["a directive smuggled in", "https://abc.example; script-src *"],
    ["a wildcard", "https://*.example"],
    ["a path", "https://abc.example/media"],
    ["plain http", "http://abc.example"],
    ["a quoted source", "'unsafe-inline'"],
  ])("refuses a picture store that is not an https origin: %s", (_label, store) => {
    expect(() => contentSecurityPolicy("production", NONCE, store)).toThrow(/the picture store must be an https origin/u);
  });

  it("refuses a nonce that is not base64, which could otherwise close the directive and open another", () => {
    expect(() => contentSecurityPolicy("production", "abc'; script-src *")).toThrow(/nonce/u);
    expect(() => contentSecurityPolicy("production", "")).toThrow(/nonce/u);
  });

  it("admits of inline <style> elements only Next.js's own 404 stylesheet, by its hash", () => {
    // The 404 Next.js renders itself (the preview route's, which no Not found page of the site stands above) writes this
    // one stylesheet from the client.
    const fallback = fileURLToPath(new URL("../../node_modules/next/dist/client/components/http-access-fallback/error-fallback.js", import.meta.url));
    const css = /__html: `([^`]*)`/u.exec(readFileSync(fallback, "utf8"))?.[1];
    expect(css).toBeDefined();
    expect(NEXT_NOT_FOUND_STYLE_HASH).toBe(`'sha256-${createHash("sha256").update(css ?? "").digest("base64")}'`);
  });

  it("is sent under the standard header name", () => {
    expect(CONTENT_SECURITY_POLICY).toBe("Content-Security-Policy");
  });
});

describe("a nonce", () => {
  it("is sixteen random bytes in base64", () => {
    expect(createNonce((bytes) => bytes.map((_, index) => index))).toBe(NONCE);
  });

  it("is new for every response", () => {
    const nonces = new Set(Array.from({ length: 64 }, () => createNonce()));
    expect(nonces.size).toBe(64);
    for (const nonce of nonces) expect(nonce).toMatch(/^[A-Za-z0-9+/]{22}==$/u);
  });
});

describe("the mode", () => {
  it.each([
    ["development", "development"],
    ["production", "production"],
    ["test", "production"],
    [undefined, "production"],
    ["", "production"],
  ] as const)("reads NODE_ENV %s as %s: only next dev relaxes anything", (nodeEnv, mode) => {
    expect(runtimeMode(nodeEnv)).toBe(mode);
  });
});

describe("the headers of every response", () => {
  it("are, in production, exactly these", () => {
    expect(commonSecurityHeaders("production")).toEqual([HSTS, ...SHARED_HEADERS]);
  });

  it("leave HSTS out under next dev, which serves plain http", () => {
    expect(commonSecurityHeaders("development")).toEqual(SHARED_HEADERS);
  });

  it("pin HTTPS for two years with subdomains, and never ask for the browsers' preload list: that is the owner's call", () => {
    expect(HSTS.value).not.toContain("preload");
    expect(commonSecurityHeaders("production").find((header) => header.key === HSTS.key)?.value).toBe(HSTS.value);
  });

  it("turn off the powerful features the site does not use, each once", () => {
    const value = commonSecurityHeaders("production").find((header) => header.key === "Permissions-Policy")?.value ?? "";
    const features = value.split(", ");
    for (const feature of features) expect(feature).toMatch(/^[a-z-]+=\(\)$/u);
    expect(new Set(features).size).toBe(features.length);
    for (const name of ["camera", "microphone", "geolocation", "payment", "usb", "serial", "hid", "display-capture"]) {
      expect(features).toContain(`${name}=()`);
    }
  });

  it("names no feature Chrome does not recognise, which it reports on every page", () => {
    const value = commonSecurityHeaders("production").find((header) => header.key === "Permissions-Policy")?.value ?? "";
    expect(value.split(", ")).not.toContain("bluetooth=()");
  });
});

describe("next.config.ts's header rules", () => {
  it.each(MODES)("give every path the common headers, /api its own policy, the media folders' files theirs, and every PDF a download, in %s", (mode) => {
    const file = [{ key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'; sandbox" }];
    expect(securityHeaderRules(mode)).toEqual([
      { source: "/:path*", headers: commonSecurityHeaders(mode) },
      {
        source: "/api/:path*",
        headers: [
          { key: "Content-Security-Policy", value: "default-src 'none'; frame-ancestors 'none'" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
      { source: "/media/:file*.:extension", headers: file },
      { source: "/categories/:file*.:extension", headers: file },
      { source: "/showrooms/:file*.:extension", headers: file },
      { source: "/floor-bath/:file*.:extension", headers: file },
      { source: "/brands/:file*.:extension", headers: file },
      { source: "/_next/static/media/:file*.:extension", headers: file },
      { source: "/_next/static/:path*", headers: file },
      { source: "/_next/image", headers: file },
      { source: "/robots.txt", headers: file },
      { source: "/sitemap.xml", headers: file },
      { source: "/:path*.pdf", headers: [{ key: "Content-Disposition", value: "attachment" }] },
    ]);
  });

  /** Whether Next.js would give a path the rule of a source. */
  const matches = (source: string, path: string): boolean => getPathMatch(source, { removeUnnamedParams: true, strict: true })(path) !== false;

  it.each([
    "/media/kronos/kore/kore-p4-1.webp",
    "/media/a/b/datasheet.pdf",
    "/brands/fantini.svg",
    "/categories/tiles/stone.webp",
    "/showrooms/peristeri/hero.jpg",
    "/floor-bath/logo-black.png",
    "/_next/static/media/logo.0a1b2c.svg",
  ])("give the file %s the file policy", (path) => {
    expect(securityHeaderRules("production").some((rule) => rule.headers.some((header) => header.value.includes("sandbox")) && matches(rule.source, path))).toBe(true);
  });

  // What Next.js answers under /_next/static/ for a file it does not have is an HTML page with inline scripts, and the
  // optimizer's refusals, robots.txt and the sitemap are documents of their own too: each gets the file policy, under
  // which, opened on its own, it loads nothing and runs nothing. On a script, a stylesheet or a font a page loads, the
  // header changes nothing: a policy applies to the document it comes with, and those are no documents.
  it.each([
    "/_next/static/chunks/0630dcc23t8v_.js",
    "/_next/static/chunks/doesnotexist.js",
    "/_next/static/chunks/3m3iw1ltmeuua.css",
    "/_next/static/media/Manrope_300-s.p.3_i-1chjk1p50.woff2",
    "/_next/static/BUILD_ID/_buildManifest.js",
    "/_next/image",
    "/robots.txt",
    "/sitemap.xml",
  ])("give %s, a file of the build or a route's, the file policy, whether it exists or not", (path) => {
    expect(securityHeaderRules("production").some((rule) => rule.headers.some((header) => header.value.includes("sandbox")) && matches(rule.source, path))).toBe(true);
  });

  it.each(["/brands", "/brands/kronos", "/categories/tiles", "/categories/tiles/stone", "/showrooms", "/showrooms/peristeri", "/media", "/collections/kronos-kore"])(
    "never give the page %s the file policy: its folder's name is also the address of pages",
    (path) => {
      expect(securityHeaderRules("production").some((rule) => rule.headers.some((header) => header.value.includes("sandbox")) && matches(rule.source, path))).toBe(false);
    },
  );

  it("make every PDF a download, wherever it is served from, and nothing else", () => {
    const pdf = securityHeaderRules("production").find((rule) => rule.headers.some((header) => header.key === "Content-Disposition"));
    for (const path of ["/media/a/b/sheet.pdf", "/_next/static/media/KoreMore.0a1b2c.pdf", "/x.PDF"]) expect(matches(pdf?.source ?? "", path)).toBe(true);
    for (const path of ["/media/a/b/photo.webp", "/collections/kronos-kore", "/a/pdf"]) expect(matches(pdf?.source ?? "", path)).toBe(false);
  });

  it("put the API's rule on every /api path and on no other, as Next.js matches a rule's source", () => {
    const api = getPathMatch("/api/:path*", { removeUnnamedParams: true, strict: true });
    for (const path of ["/api", "/api/agent/v1/status", "/api/agent/v1/changesets/cs-0123456789abcdef01234567/media/media/a/b/c.png"]) expect(api(path)).not.toBe(false);
    for (const path of ["/", "/apix", "/collections/kronos-kore", "/media/a/b/c.png"]) expect(api(path)).toBe(false);
  });

  it("give /api the very headers the API's own responses set, so that the two never disagree", async () => {
    const { success } = await import("@/lib/agent-api/envelope");
    const response = success({});
    for (const { key, value } of API_HEADERS) expect(response.headers.get(key)).toBe(value);
  });

  it("are new objects on every call, so that no caller can change another's", () => {
    const first = securityHeaderRules("production");
    first[0]?.headers.splice(0);
    expect(securityHeaderRules("production")[0]?.headers).toEqual(commonSecurityHeaders("production"));
  });
});
