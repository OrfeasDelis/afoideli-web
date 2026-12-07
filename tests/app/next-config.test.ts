// next.config.ts: next dev never writes into the project's rules. When next dev (Next.js 16.3.8) detects an AI coding
// agent, through AI_AGENT, CLAUDECODE, CLAUDE_CODE and the like, which agent sessions set, it appends a block of its own
// rules to CLAUDE.md and creates AGENTS.md, unless the configuration sets agentRules to false (next/dist/server/lib/
// start-server.js). CLAUDE.md holds the project's rules and changes only on the owner's word, and the preview route is
// meant to be viewed in next dev, so the option is pinned here on the configuration Next.js reads: the file's default
// export, after the next-intl plugin.
//
// The preview route's switch is the build's, so that a build made with the route off never serves it, whatever the
// server's environment says: the configuration hands DS_PREVIEW and SITE_STAGE to the build through `env`, as the
// build's environment gives them, so that Next.js writes their values where lib/preview.ts reads them, and a variable
// that is not set as "", which the switch reads as unset (Next.js would leave an undefined one to the server's
// environment). tests/e2e/ds-preview-off.spec.ts and ds-preview.spec.ts prove the built route against a server whose
// environment says the opposite. No colour or font literal appears here: npm run verify scans this file too.
import { afterEach, describe, expect, it, vi } from "vitest";
import { securityHeaderRules } from "@/lib/security/headers";
import { IMAGE_DEVICE_SIZES, IMAGE_SIZES, imageLocalPatterns } from "@/lib/security/images";
import nextConfig from "../../next.config.ts";

/** next.config.ts evaluated anew, in the environment the test has set. */
async function freshConfig(): Promise<typeof nextConfig> {
  vi.resetModules();
  const { default: config } = await import("../../next.config.ts");
  return config;
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("next.config.ts", () => {
  it("keeps next dev from writing agent rules into CLAUDE.md or creating AGENTS.md", () => {
    expect(nextConfig.agentRules).toBe(false);
  });

  it.each([
    ["the route off", { DS_PREVIEW: "false", SITE_STAGE: "review" }],
    ["the production stage", { DS_PREVIEW: "true", SITE_STAGE: "production" }],
  ])("hands the preview switch to the build, with %s, as the build's environment gives it", async (_label, switched) => {
    vi.stubEnv("DS_PREVIEW", switched.DS_PREVIEW);
    vi.stubEnv("SITE_STAGE", switched.SITE_STAGE);
    vi.stubEnv("MEDIA_BASE_URL", undefined);
    expect((await freshConfig()).env).toEqual({ ...switched, MEDIA_BASE_URL: "" });
  });

  it("hands a variable that is not set as an empty one, which the switch reads as unset", async () => {
    vi.stubEnv("DS_PREVIEW", undefined);
    vi.stubEnv("SITE_STAGE", undefined);
    vi.stubEnv("MEDIA_BASE_URL", undefined);
    expect((await freshConfig()).env).toEqual({ DS_PREVIEW: "", SITE_STAGE: "", MEDIA_BASE_URL: "" });
  });

  it("hands the picture store's origin to the build, checked, and lets the optimizer fetch from it alone", async () => {
    const store = "https://abc123.public.blob.vercel-storage.com";
    vi.stubEnv("MEDIA_BASE_URL", ` ${store} `);
    const config = await freshConfig();
    expect(config.env?.MEDIA_BASE_URL).toBe(store);
    expect(config.images?.remotePatterns).toEqual([{ protocol: "https", hostname: "abc123.public.blob.vercel-storage.com", port: "", pathname: "/media/**", search: "" }]);
  });

  it("stops a build on Vercel without MEDIA_BASE_URL, which would show no picture, naming the setting", async () => {
    vi.stubEnv("VERCEL", "1");
    vi.stubEnv("MEDIA_BASE_URL", undefined);
    await expect(freshConfig()).rejects.toThrow(/^MEDIA_BASE_URL is not set: on Vercel the site has no public\/media/u);
    vi.stubEnv("MEDIA_BASE_URL", "https://abc123.public.blob.vercel-storage.com");
    expect((await freshConfig()).env?.MEDIA_BASE_URL).toBe("https://abc123.public.blob.vercel-storage.com");
    vi.stubEnv("VERCEL", undefined);
    vi.stubEnv("MEDIA_BASE_URL", undefined);
    expect((await freshConfig()).env?.MEDIA_BASE_URL).toBe("");
  });

  it("stops the build at a value of MEDIA_BASE_URL that is not an https origin, naming the variable and never the value", async () => {
    vi.stubEnv("MEDIA_BASE_URL", "https://owner:hunter2@abc123.public.blob.vercel-storage.com/");
    await expect(freshConfig()).rejects.toThrow(/^MEDIA_BASE_URL must be the picture store's origin/u);
    await expect(freshConfig()).rejects.not.toThrow(/hunter2/u);
  });
});

// Every response carries the site's security headers (lib/security/headers.ts); the page's content security policy is
// proxy.ts's, since each page response needs a nonce of its own (tests/security/proxy.test.ts).
describe("next.config.ts's security headers", () => {
  it("names no framework in its responses", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it("gives every response the security headers of production, outside next dev", async () => {
    vi.stubEnv("NODE_ENV", "production");
    expect(await (await freshConfig()).headers?.()).toEqual(securityHeaderRules("production"));
  });

  it("gives every response next dev's set under next dev, which leaves HSTS out", async () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(await (await freshConfig()).headers?.()).toEqual(securityHeaderRules("development"));
  });
});

// The image optimizer serves only the site's own images, at the widths and the one quality the pages ask for
// (lib/security/images.ts, tests/security/images.test.ts): no remote image, no SVG through it, and an optimized file
// opened on its own is a download, never a page.
describe("next.config.ts's image optimizer", () => {
  const images = nextConfig.images ?? {};

  it("fetches no remote image without MEDIA_BASE_URL, and passes no SVG through", () => {
    expect(images.remotePatterns).toEqual([]);
    expect(images.dangerouslyAllowSVG).toBe(false);
    expect(images.contentDispositionType).toBe("attachment");
  });

  it("fetches only the site's own image folders, without a query", () => {
    expect(images.localPatterns).toEqual(imageLocalPatterns());
  });

  it("makes only the widths, the quality and the format the pages ask for", () => {
    expect(images.deviceSizes).toEqual([...IMAGE_DEVICE_SIZES]);
    expect(images.imageSizes).toEqual([...IMAGE_SIZES]);
    expect(images.qualities).toEqual([75]);
    expect(images.formats).toEqual(["image/webp"]);
  });

  it("keeps its disk cache within 500 MB rather than half the disk", () => {
    expect(images.maximumDiskCacheSize).toBe(500_000_000);
  });

  it("follows no redirect from a remote picture's address, which the remote pattern would not hold", () => {
    expect(images.maximumRedirects).toBe(0);
  });
});
