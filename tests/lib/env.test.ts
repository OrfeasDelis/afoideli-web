// lib/env.ts (SITE_PLAN.md 4.3): SITE_URL, SITE_STAGE (review by default), CONTENT_SOURCE (json) and DS_PREVIEW (on in
// review builds), validated with Zod, with one clear error that lists every invalid variable.
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnvError, getEnv, parseEnv } from "@/lib/env";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("parseEnv", () => {
  it("defaults to the review stage, the JSON adapter and the preview route on", () => {
    expect(parseEnv({})).toEqual({ SITE_URL: null, SITE_STAGE: "review", CONTENT_SOURCE: "json", DS_PREVIEW: true });
    expect(parseEnv({ SITE_STAGE: " ", SITE_URL: "", DS_PREVIEW: "" })).toEqual(parseEnv({}));
  });

  it("keeps the site's origin only, without a trailing slash", () => {
    expect(parseEnv({ SITE_URL: "https://www.example.test/" }).SITE_URL).toBe("https://www.example.test");
    expect(parseEnv({ SITE_URL: "http://localhost:3100" }).SITE_URL).toBe("http://localhost:3100");
  });

  it("reads DS_PREVIEW as on or off, and defaults it off in production", () => {
    expect(parseEnv({ DS_PREVIEW: "off" }).DS_PREVIEW).toBe(false);
    expect(parseEnv({ DS_PREVIEW: "ON" }).DS_PREVIEW).toBe(true);
    expect(parseEnv({ DS_PREVIEW: "0" }).DS_PREVIEW).toBe(false);
    expect(parseEnv({ DS_PREVIEW: "true" }).DS_PREVIEW).toBe(true);
    const production = parseEnv({ SITE_STAGE: "production", SITE_URL: "https://www.example.test" });
    expect(production).toEqual({ SITE_URL: "https://www.example.test", SITE_STAGE: "production", CONTENT_SOURCE: "json", DS_PREVIEW: false });
  });

  it("fails once, naming every invalid variable and what it must be", () => {
    const attempt = (): unknown => parseEnv({ SITE_STAGE: "staging", SITE_URL: "ftp://example.test", CONTENT_SOURCE: "wordpress", DS_PREVIEW: "maybe" });
    expect(attempt).toThrow(EnvError);
    let message = "";
    try {
      attempt();
    } catch (error) {
      message = (error as EnvError).message;
      expect((error as EnvError).issues).toHaveLength(4);
    }
    expect(message).toContain('SITE_STAGE: must be one of review, production (got "staging")');
    expect(message).toContain('SITE_URL: must be an http or https address (got "ftp://example.test")');
    expect(message).toContain("CONTENT_SOURCE: must be json");
    expect(message).toContain("DS_PREVIEW: must be on or off");
  });

  it("refuses a site address with a path, query or hash", () => {
    expect(() => parseEnv({ SITE_URL: "https://www.example.test/el" })).toThrow(/SITE_URL: must be the site's origin/);
    expect(() => parseEnv({ SITE_URL: "https://www.example.test/?a=1" })).toThrow(/SITE_URL/);
    expect(() => parseEnv({ SITE_URL: "not an address" })).toThrow(/SITE_URL/);
  });

  it("requires SITE_URL in production and keeps the preview route out of it", () => {
    expect(() => parseEnv({ SITE_STAGE: "production" })).toThrow(/SITE_URL: is required in the production stage/);
    expect(() => parseEnv({ SITE_STAGE: "production", SITE_URL: "https://www.example.test", DS_PREVIEW: "on" })).toThrow(
      /DS_PREVIEW: must be off in the production stage/,
    );
  });
});

describe("getEnv", () => {
  it("reads process.env on every call", () => {
    vi.stubEnv("SITE_STAGE", "production");
    vi.stubEnv("SITE_URL", "https://www.example.test");
    expect(getEnv().SITE_STAGE).toBe("production");
    vi.stubEnv("SITE_STAGE", "review");
    expect(getEnv().SITE_STAGE).toBe("review");
  });
});
