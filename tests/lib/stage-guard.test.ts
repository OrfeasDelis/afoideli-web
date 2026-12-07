// lib/stage-guard.ts: the build and the server running it must not disagree on the stage. A build made without
// SITE_STAGE and run with SITE_STAGE=production would keep the preview route public while the content ran at the
// production stage, so the site refuses to run when the stage or the preview switch it was built with differs from the
// server's, and says how to fix it. So it does when the picture store's origin it was built with (MEDIA_BASE_URL)
// differs from the server's.
import { afterEach, describe, expect, it, vi } from "vitest";
import { parseEnv } from "@/lib/env";
import { assertBuiltStage, StageMismatchError, stageMismatch } from "@/lib/stage-guard";

const PRODUCTION = { SITE_STAGE: "production", SITE_URL: "https://www.example.test" } as const;

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("stageMismatch", () => {
  it.each([
    ["a review build run in review", {}, {}],
    ["a review build run with the stage named", { SITE_STAGE: "" }, { SITE_STAGE: "review" }],
    ["a production build run in production", { SITE_STAGE: "production" }, PRODUCTION],
    ["a production build with the route off, run in production with it off", { SITE_STAGE: "production", DS_PREVIEW: "off" }, { ...PRODUCTION, DS_PREVIEW: "off" }],
    ["a review build with the route off, run with it off in other words", { DS_PREVIEW: "false" }, { DS_PREVIEW: "0" }],
  ])("finds nothing for %s", (_label, built, running) => {
    expect(stageMismatch(built, parseEnv(running))).toBeNull();
  });

  it("names a build made without the stage and run in production, and how to fix it", () => {
    const problem = stageMismatch({ SITE_STAGE: "", DS_PREVIEW: "" }, parseEnv(PRODUCTION));
    expect(problem).toContain("built for the review stage and runs in the production stage");
    expect(problem).toContain("SITE_STAGE=production");
  });

  it("names a production build run in review", () => {
    expect(stageMismatch({ SITE_STAGE: "production" }, parseEnv({}))).toContain("built for the production stage and runs in the review stage");
  });

  it("names a preview switch the server sets otherwise than the build", () => {
    expect(stageMismatch({ DS_PREVIEW: "off" }, parseEnv({}))).toContain("preview route off and runs with it on");
    expect(stageMismatch({}, parseEnv({ DS_PREVIEW: "off" }))).toContain("preview route on and runs with it off");
  });

  // The picture store's origin (MEDIA_BASE_URL, lib/media-base.ts): the optimizer's allowed host and the browser's code are
  // the build's, and the pages' addresses the server's, so the two must be one.
  it("finds nothing when the build and the server take their pictures from one place", () => {
    const store = "https://abc123.public.blob.vercel-storage.com";
    expect(stageMismatch({ MEDIA_BASE_URL: store }, parseEnv({ MEDIA_BASE_URL: store }))).toBeNull();
    expect(stageMismatch({ MEDIA_BASE_URL: "" }, parseEnv({}))).toBeNull();
    expect(stageMismatch({}, { SITE_STAGE: "review", DS_PREVIEW: true })).toBeNull();
  });

  it("names a picture store the server has and the build has not, the other way round, or another, and how to fix it", () => {
    const store = "https://abc123.public.blob.vercel-storage.com";
    const added = stageMismatch({ MEDIA_BASE_URL: "" }, parseEnv({ MEDIA_BASE_URL: store }));
    expect(added).toBe(
      `the site was built to show its pictures from its own public/media (MEDIA_BASE_URL unset) and runs to show them from ${store}: ` +
        "build it again with the server's MEDIA_BASE_URL, or run it with the build's",
    );
    expect(stageMismatch({ MEDIA_BASE_URL: store }, parseEnv({}))).toContain(`built to show its pictures from ${store} and runs to show them from its own public/media`);
    expect(stageMismatch({ MEDIA_BASE_URL: store }, parseEnv({ MEDIA_BASE_URL: "https://other.public.blob.vercel-storage.com" }))).toContain("runs to show them from https://other.");
  });
});

describe("assertBuiltStage", () => {
  it("throws a StageMismatchError that says the site refuses to run", () => {
    expect(() => assertBuiltStage({ SITE_STAGE: "" }, parseEnv(PRODUCTION))).toThrow(StageMismatchError);
    expect(() => assertBuiltStage({ SITE_STAGE: "" }, parseEnv(PRODUCTION))).toThrow(/^The site refuses to run: /u);
    expect(() => assertBuiltStage({}, parseEnv({ MEDIA_BASE_URL: "https://abc123.public.blob.vercel-storage.com" }))).toThrow(/^The site refuses to run: the site was built to show its pictures/u);
  });

  it("passes in the tests and scripts, where nothing is built in and the switch is the process's environment", () => {
    vi.stubEnv("SITE_STAGE", "production");
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect(() => assertBuiltStage()).not.toThrow();
  });
});
