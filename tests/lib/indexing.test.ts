// Whether search engines may index the site (round 17, R-29): only at the production stage, and only while the site
// password is off. The review stage, or the password on, keeps every page closed whatever else is set.
import { describe, expect, it } from "vitest";
import { indexableOrigin, isIndexable, type IndexingEnv } from "@/lib/indexing";

const DIGEST = "a".repeat(64);
const ORIGIN = "https://www.example.test";

const env = (overrides: Partial<IndexingEnv>): IndexingEnv => ({ SITE_STAGE: "review", SITE_URL: null, SITE_ACCESS_PASSWORD_SHA256: null, ...overrides });

describe("indexableOrigin", () => {
  it("gives the site's origin at the production stage with the password off", () => {
    expect(indexableOrigin(env({ SITE_STAGE: "production", SITE_URL: ORIGIN }))).toBe(ORIGIN);
  });

  it("gives nothing in the review stage, even with an origin and no password", () => {
    expect(indexableOrigin(env({ SITE_URL: ORIGIN }))).toBeNull();
    expect(indexableOrigin(env({}))).toBeNull();
  });

  it("gives nothing while the password is on, at either stage", () => {
    expect(indexableOrigin(env({ SITE_STAGE: "production", SITE_URL: ORIGIN, SITE_ACCESS_PASSWORD_SHA256: DIGEST }))).toBeNull();
    expect(indexableOrigin(env({ SITE_URL: ORIGIN, SITE_ACCESS_PASSWORD_SHA256: DIGEST }))).toBeNull();
  });

  it("gives nothing without an origin, which the production stage never runs without (lib/env.ts)", () => {
    expect(indexableOrigin(env({ SITE_STAGE: "production" }))).toBeNull();
  });
});

describe("isIndexable", () => {
  it("says the same as indexableOrigin", () => {
    expect(isIndexable(env({ SITE_STAGE: "production", SITE_URL: ORIGIN }))).toBe(true);
    expect(isIndexable(env({ SITE_STAGE: "production", SITE_URL: ORIGIN, SITE_ACCESS_PASSWORD_SHA256: DIGEST }))).toBe(false);
    expect(isIndexable(env({ SITE_URL: ORIGIN }))).toBe(false);
  });

  it("reads the process's environment when given none", () => {
    expect(isIndexable()).toBe(false);
  });
});
