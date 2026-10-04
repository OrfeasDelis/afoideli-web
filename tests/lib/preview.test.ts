// Step 1.9: the preview route's switch (SITE_PLAN.md 4.3: DS_PREVIEW is on in development and review builds). The
// route renders unless SITE_STAGE is production or DS_PREVIEW is "false"; an empty variable counts as unset, and any
// other value stops with the variable's name, so a mistyped switch never silently turns the route on or off.
import { describe, expect, it } from "vitest";
import { isPreviewEnabled } from "@/lib/preview";

describe("isPreviewEnabled", () => {
  it.each([
    ["nothing set: a review build, the default stage", {}],
    ["the review stage", { SITE_STAGE: "review" }],
    ["DS_PREVIEW true in review", { SITE_STAGE: "review", DS_PREVIEW: "true" }],
    ["empty variables, read as unset", { SITE_STAGE: "", DS_PREVIEW: "" }],
  ])("is on for %s", (_label, env) => {
    expect(isPreviewEnabled(env)).toBe(true);
  });

  it.each([
    ["the production stage", { SITE_STAGE: "production" }],
    ["the production stage, even with DS_PREVIEW true", { SITE_STAGE: "production", DS_PREVIEW: "true" }],
    ["DS_PREVIEW false", { DS_PREVIEW: "false" }],
    ["DS_PREVIEW false in review", { SITE_STAGE: "review", DS_PREVIEW: "false" }],
  ])("is off for %s", (_label, env) => {
    expect(isPreviewEnabled(env)).toBe(false);
  });

  it.each([
    ["DS_PREVIEW", { DS_PREVIEW: "off" }],
    ["DS_PREVIEW", { DS_PREVIEW: "0" }],
    ["SITE_STAGE", { SITE_STAGE: "staging" }],
  ])("refuses an unknown value of %s, naming it", (name, env) => {
    expect(() => isPreviewEnabled(env)).toThrow(name);
  });

  it("reads the process environment by default", () => {
    expect(isPreviewEnabled()).toBe(isPreviewEnabled({ SITE_STAGE: process.env.SITE_STAGE, DS_PREVIEW: process.env.DS_PREVIEW }));
  });
});
