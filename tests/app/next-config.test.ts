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
    expect((await freshConfig()).env).toEqual(switched);
  });

  it("hands a variable that is not set as an empty one, which the switch reads as unset", async () => {
    vi.stubEnv("DS_PREVIEW", undefined);
    vi.stubEnv("SITE_STAGE", undefined);
    expect((await freshConfig()).env).toEqual({ DS_PREVIEW: "", SITE_STAGE: "" });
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

  it("fetches no remote image and passes no SVG through", () => {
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
});
