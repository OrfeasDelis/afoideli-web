// lib/indexing.ts: whether search engines may index the site: only at the production stage, and only while neither site
// password is on (the browser's own prompt, SITE_ACCESS_PASSWORD_SHA256, or the password page, SITE_PASSWORD). The
// review stage, or a password, keeps every page closed whatever else is set; and then every answer of the site carries
// X-Robots-Tag: noindex, nofollow (proxy.ts, lib/agent-api/index.ts), decided from the stage the build was made with and
// the passwords the server runs with, and closed too when those cannot be read.
import { afterEach, describe, expect, it, vi } from "vitest";
import { answersClosed, closedNow, indexableOrigin, isIndexable, NO_INDEX, passwordOn, ROBOTS_TAG, type IndexingEnv } from "@/lib/indexing";

const DIGEST = "a".repeat(64);
const PASSWORD = "fake-password-of-this-test";
const ORIGIN = "https://www.example.test";

const env = (overrides: Partial<IndexingEnv>): IndexingEnv => ({ SITE_STAGE: "review", SITE_URL: null, SITE_ACCESS_PASSWORD_SHA256: null, SITE_PASSWORD: null, ...overrides });

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("indexableOrigin", () => {
  it("gives the site's origin at the production stage with both passwords off", () => {
    expect(indexableOrigin(env({ SITE_STAGE: "production", SITE_URL: ORIGIN }))).toBe(ORIGIN);
  });

  it("gives nothing in the review stage, even with an origin and no password", () => {
    expect(indexableOrigin(env({ SITE_URL: ORIGIN }))).toBeNull();
    expect(indexableOrigin(env({}))).toBeNull();
  });

  it("gives nothing while either password is on, at either stage", () => {
    for (const password of [{ SITE_ACCESS_PASSWORD_SHA256: DIGEST }, { SITE_PASSWORD: PASSWORD }]) {
      expect(indexableOrigin(env({ SITE_STAGE: "production", SITE_URL: ORIGIN, ...password }))).toBeNull();
      expect(indexableOrigin(env({ SITE_URL: ORIGIN, ...password }))).toBeNull();
    }
  });

  it("gives nothing without an origin, which the production stage never runs without (lib/env.ts)", () => {
    expect(indexableOrigin(env({ SITE_STAGE: "production" }))).toBeNull();
  });
});

describe("isIndexable", () => {
  it("says the same as indexableOrigin", () => {
    expect(isIndexable(env({ SITE_STAGE: "production", SITE_URL: ORIGIN }))).toBe(true);
    expect(isIndexable(env({ SITE_STAGE: "production", SITE_URL: ORIGIN, SITE_ACCESS_PASSWORD_SHA256: DIGEST }))).toBe(false);
    expect(isIndexable(env({ SITE_STAGE: "production", SITE_URL: ORIGIN, SITE_PASSWORD: PASSWORD }))).toBe(false);
    expect(isIndexable(env({ SITE_URL: ORIGIN }))).toBe(false);
  });

  it("reads the process's environment when given none", () => {
    expect(isIndexable()).toBe(false);
  });
});

describe("passwordOn", () => {
  it("is whether either password is set", () => {
    expect(passwordOn({ SITE_ACCESS_PASSWORD_SHA256: null, SITE_PASSWORD: null })).toBe(false);
    expect(passwordOn({ SITE_ACCESS_PASSWORD_SHA256: DIGEST, SITE_PASSWORD: null })).toBe(true);
    expect(passwordOn({ SITE_ACCESS_PASSWORD_SHA256: null, SITE_PASSWORD: PASSWORD })).toBe(true);
  });
});

describe("the X-Robots-Tag of every answer", () => {
  it("is noindex, nofollow", () => {
    expect([ROBOTS_TAG, NO_INDEX]).toEqual(["X-Robots-Tag", "noindex, nofollow"]);
  });

  it("is due in the review stage, and at the production stage while either password is on", () => {
    const none = { SITE_ACCESS_PASSWORD_SHA256: null, SITE_PASSWORD: null };
    expect(answersClosed("review", none)).toBe(true);
    expect(answersClosed("production", none)).toBe(false);
    expect(answersClosed("production", { ...none, SITE_PASSWORD: PASSWORD })).toBe(true);
    expect(answersClosed("production", { ...none, SITE_ACCESS_PASSWORD_SHA256: DIGEST })).toBe(true);
  });

  it("is read from the build's stage and the server's passwords, now", () => {
    vi.stubEnv("SITE_STAGE", "production");
    expect(closedNow({})).toBe(false);
    expect(closedNow({ SITE_PASSWORD: PASSWORD })).toBe(true);
    expect(closedNow({ SITE_ACCESS_PASSWORD_SHA256: DIGEST })).toBe(true);
    vi.stubEnv("SITE_STAGE", "review");
    expect(closedNow({})).toBe(true);
  });

  it("is due when the passwords' settings cannot be read, which fails every page closed anyway", () => {
    vi.stubEnv("SITE_STAGE", "production");
    expect(closedNow({ SITE_PASSWORD: "fake" })).toBe(true);
    expect(closedNow({ SITE_PASSWORD: PASSWORD, SITE_ACCESS_PASSWORD_SHA256: DIGEST })).toBe(true);
  });

  it("reads the process's environment when given none", () => {
    vi.stubEnv("SITE_STAGE", "production");
    vi.stubEnv("SITE_PASSWORD", "");
    vi.stubEnv("SITE_ACCESS_PASSWORD_SHA256", "");
    expect(closedNow()).toBe(false);
    vi.stubEnv("SITE_PASSWORD", PASSWORD);
    expect(closedNow()).toBe(true);
  });
});
