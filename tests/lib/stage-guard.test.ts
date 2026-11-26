// lib/stage-guard.ts: the build and the server running it must not disagree on the stage. A build made without
// SITE_STAGE and run with SITE_STAGE=production would keep the preview route public while the content ran at the
// production stage, so the site refuses to run when the stage or the preview switch it was built with differs from the
// server's, and says how to fix it.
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
});

describe("assertBuiltStage", () => {
  it("throws a StageMismatchError that says the site refuses to run", () => {
    expect(() => assertBuiltStage({ SITE_STAGE: "" }, parseEnv(PRODUCTION))).toThrow(StageMismatchError);
    expect(() => assertBuiltStage({ SITE_STAGE: "" }, parseEnv(PRODUCTION))).toThrow(/^The site refuses to run: /u);
  });

  it("passes in the tests and scripts, where nothing is built in and the switch is the process's environment", () => {
    vi.stubEnv("SITE_STAGE", "production");
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect(() => assertBuiltStage()).not.toThrow();
  });
});
