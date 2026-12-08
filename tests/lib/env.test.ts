// lib/env.ts: SITE_URL, SITE_STAGE (review by default), CONTENT_SOURCE (json) and DS_PREVIEW (on in review builds),
// validated with Zod, with one clear error that lists every invalid variable. Beside them, the agent API's and the site
// password's settings: SHA-256 digests only, never a key or a password, and the data folder.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnvError, getEnv, parseEnv, parseSiteAccessEnv } from "@/lib/env";

afterEach(() => {
  vi.unstubAllEnvs();
});

/** The settings of the agent API and of the site password, none set: the API is off and the site is open. */
const ACCESS_UNSET = {
  AGENT_API_KEY_SHA256: null,
  OWNER_API_KEY_SHA256: null,
  SITE_ACCESS_PASSWORD_SHA256: null,
  SITE_ACCESS_SUPERVISOR_SHA256: null,
  // The password page's setting (tests/lib/env-site-password.test.ts): none, so the site has no password page.
  SITE_PASSWORD: null,
  AGENT_DATA_DIR: null,
  // The picture store (lib/media-base.ts): none, so the site serves its pictures from public/media.
  MEDIA_BASE_URL: null,
  // The enquiries' mail account (tests/mail/env-mail.test.ts): none, so nothing is sent.
  MAIL: null,
} as const;

/** A digest the test computes, of a value that is no real key. */
const digestOf = (text: string): string => createHash("sha256").update(text).digest("hex");

describe("parseEnv", () => {
  it("defaults to the review stage, the JSON adapter and the preview route on", () => {
    expect(parseEnv({})).toEqual({ SITE_URL: null, SITE_STAGE: "review", CONTENT_SOURCE: "json", DS_PREVIEW: true, ...ACCESS_UNSET });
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
    expect(production).toEqual({ SITE_URL: "https://www.example.test", SITE_STAGE: "production", CONTENT_SOURCE: "json", DS_PREVIEW: false, ...ACCESS_UNSET });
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

describe("the agent API's and the site password's settings", () => {
  const DIGEST_NAMES = ["AGENT_API_KEY_SHA256", "OWNER_API_KEY_SHA256", "SITE_ACCESS_PASSWORD_SHA256", "SITE_ACCESS_SUPERVISOR_SHA256"] as const;

  it.each(DIGEST_NAMES)("reads %s as a SHA-256 digest, in lowercase and trimmed", (name) => {
    const digest = digestOf(name);
    expect(parseEnv({ [name]: digest })[name]).toBe(digest);
    expect(parseEnv({ [name]: ` ${digest.toUpperCase()}\n` })[name]).toBe(digest);
    expect(parseEnv({ [name]: "  " })[name]).toBeNull();
  });

  it.each(DIGEST_NAMES)("refuses %s when it is not a digest, and never repeats the value it was given", (name) => {
    // The mistake this guards against: the key or password itself pasted where its digest belongs.
    const pasted = "dGhpcy1pcy1ub3QtYS1yZWFsLWtleS1qdXN0LWEtdGVzdA";
    let message = "";
    try {
      parseEnv({ [name]: pasted });
    } catch (error) {
      message = (error as EnvError).message;
    }
    expect(message).toContain(`${name}: must be a SHA-256 digest`);
    expect(message).not.toContain(pasted);
  });

  it("refuses the same digest for the agent key and the owner key: one key cannot hold both roles", () => {
    const digest = digestOf("one key");
    expect(() => parseEnv({ AGENT_API_KEY_SHA256: digest, OWNER_API_KEY_SHA256: digest })).toThrow(/OWNER_API_KEY_SHA256: must differ from AGENT_API_KEY_SHA256/u);
  });

  it("keeps the data folder as given, trimmed, or null", () => {
    expect(parseEnv({ AGENT_DATA_DIR: " D:\\agent-data " }).AGENT_DATA_DIR).toBe("D:\\agent-data");
    expect(parseEnv({ AGENT_DATA_DIR: "" }).AGENT_DATA_DIR).toBeNull();
  });
});

describe("the picture store's origin, MEDIA_BASE_URL", () => {
  const STORE = "https://abc123.public.blob.vercel-storage.com";

  it("is null unset or empty, and the store's origin, trimmed, when it is one", () => {
    expect(parseEnv({ MEDIA_BASE_URL: "" }).MEDIA_BASE_URL).toBeNull();
    expect(parseEnv({ MEDIA_BASE_URL: `  ${STORE} ` }).MEDIA_BASE_URL).toBe(STORE);
  });

  it.each([
    ["with a trailing slash", `${STORE}/`],
    ["over http", "http://abc123.public.blob.vercel-storage.com"],
    ["with a path", `${STORE}/media`],
    ["with a query", `${STORE}?a=1`],
    ["with a user and a password", "https://owner:hunter2@abc123.public.blob.vercel-storage.com"],
  ])("fails closed %s, naming the variable and never its value", (_label, value) => {
    expect(() => parseEnv({ MEDIA_BASE_URL: value })).toThrow(EnvError);
    expect(() => parseEnv({ MEDIA_BASE_URL: value })).toThrow(/MEDIA_BASE_URL: must be the picture store's origin/u);
    try {
      parseEnv({ MEDIA_BASE_URL: value });
    } catch (error) {
      expect((error as Error).message).not.toContain(value);
      expect((error as Error).message).not.toContain("hunter2");
    }
  });
});

describe("parseSiteAccessEnv", () => {
  const digest = createHash("sha256").update("a password made by agent:keygen").digest("hex");

  it("reads the site password's two settings alone, whatever else of the environment is wrong", () => {
    expect(parseSiteAccessEnv({ SITE_STAGE: "production", SITE_ACCESS_PASSWORD_SHA256: digest.toUpperCase() })).toEqual({ SITE_ACCESS_PASSWORD_SHA256: digest, SITE_ACCESS_SUPERVISOR_SHA256: null, SITE_PASSWORD: null });
    expect(parseSiteAccessEnv({ SITE_STAGE: "production", SITE_URL: "not a url" })).toEqual({ SITE_ACCESS_PASSWORD_SHA256: null, SITE_ACCESS_SUPERVISOR_SHA256: null, SITE_PASSWORD: null });
  });

  it("fails closed on a password setting that is not a digest, naming it but never its value", () => {
    expect(() => parseSiteAccessEnv({ SITE_ACCESS_PASSWORD_SHA256: "the password itself" })).toThrow(EnvError);
    expect(() => parseSiteAccessEnv({ SITE_ACCESS_PASSWORD_SHA256: "the password itself" })).not.toThrow(/the password itself/u);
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
