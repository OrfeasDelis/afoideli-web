// lib/env.ts: SITE_PASSWORD, the password of the site's own password page (lib/security/password-gate.ts), made by
// npm run agent:keygen -- --password-page, typed by the owner into the host's settings and held by the server as it is.
// Unset or blank, there is no password page. Set, it is one line of 12 to 256 characters, the spaces and line breaks
// around it dropped as around every setting: 12 is a floor only, since nothing slows guessing and only a password nobody
// can guess protects the site, which a too short one is told. An
// invalid value fails closed, in parseEnv and in the proxy's narrow parseSiteAccessEnv alike, naming the variable and
// never repeating the value; and SITE_PASSWORD with SITE_ACCESS_PASSWORD_SHA256 is invalid: one password at a time. Every
// password here is an obviously fake one of the test's own.
import { createHash } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { EnvError, parseEnv, parseSiteAccessEnv, passwordPageOn, SITE_PASSWORD_MAX, SITE_PASSWORD_MIN, sitePasswordProblem } from "@/lib/env";

const FAKE = "fake-password-of-this-test";
const DIGEST = createHash("sha256").update("a password made by agent:keygen, fake").digest("hex");

/** The message of the error a parse throws, or "" when it throws none. */
function failure(parse: () => unknown): string {
  try {
    parse();
  } catch (error) {
    expect(error).toBeInstanceOf(EnvError);
    return (error as EnvError).message;
  }
  return "";
}

const PARSERS = [
  ["parseEnv", (source: Record<string, string>) => parseEnv(source).SITE_PASSWORD],
  ["parseSiteAccessEnv", (source: Record<string, string>) => parseSiteAccessEnv(source).SITE_PASSWORD],
] as const;

describe.each(PARSERS)("SITE_PASSWORD read by %s", (_name, read) => {
  it("is null unset, empty or blank: the site then has no password page", () => {
    expect(read({})).toBeNull();
    expect(read({ SITE_PASSWORD: "" })).toBeNull();
    expect(read({ SITE_PASSWORD: " \t\n " })).toBeNull();
  });

  it("is kept as given, the spaces and line breaks around it dropped, as around every setting", () => {
    expect(read({ SITE_PASSWORD: FAKE })).toBe(FAKE);
    expect(read({ SITE_PASSWORD: `  ${FAKE}\r\n` })).toBe(FAKE);
    // Spaces inside it are part of it.
    expect(read({ SITE_PASSWORD: "fake words of a pass phrase" })).toBe("fake words of a pass phrase");
  });

  it("counts characters, not bytes: twelve Greek letters are enough, eleven are not", () => {
    expect(read({ SITE_PASSWORD: "ψεύτικοςκωδι" })).toBe("ψεύτικοςκωδι");
    expect(failure(() => read({ SITE_PASSWORD: "ψεύτικοςκωδ" }))).toContain(`SITE_PASSWORD: must be at least ${SITE_PASSWORD_MIN} characters`);
  });

  it("takes 12 to 256 characters", () => {
    expect(read({ SITE_PASSWORD: "x".repeat(SITE_PASSWORD_MIN) })).toBe("x".repeat(12));
    expect(read({ SITE_PASSWORD: "x".repeat(SITE_PASSWORD_MAX) })).toHaveLength(256);
    expect(failure(() => read({ SITE_PASSWORD: "x".repeat(SITE_PASSWORD_MIN - 1) }))).toContain("SITE_PASSWORD: must be at least 12 characters");
    expect(failure(() => read({ SITE_PASSWORD: "x".repeat(SITE_PASSWORD_MAX + 1) }))).toContain("SITE_PASSWORD: must be at most 256 characters");
  });

  it.each([
    ["a line break inside it", `${FAKE}\nsecond line`],
    ["a tab inside it", `${FAKE}\tafter a tab`],
    ["a NUL inside it", `${FAKE}\0after a nul`],
    ["a line separator inside it", `${FAKE}\u2028after it`],
  ])("fails closed with %s: it must be one line", (_label, value) => {
    const message = failure(() => read({ SITE_PASSWORD: value }));
    expect(message).toContain("SITE_PASSWORD: must be one line");
    expect(message).not.toContain(FAKE);
  });

  it("never repeats the value it refuses, short or long", () => {
    for (const value of ["fake-short", `${FAKE}-${"y".repeat(300)}`]) {
      const message = failure(() => read({ SITE_PASSWORD: value }));
      expect(message).toContain("SITE_PASSWORD");
      expect(message).not.toContain(value);
      expect(message).not.toContain(value.slice(0, 8));
    }
  });

  it("is invalid beside SITE_ACCESS_PASSWORD_SHA256: the site takes one password at a time", () => {
    const message = failure(() => read({ SITE_PASSWORD: FAKE, SITE_ACCESS_PASSWORD_SHA256: DIGEST }));
    expect(message).toContain("SITE_PASSWORD: is set together with SITE_ACCESS_PASSWORD_SHA256");
    expect(message).not.toContain(FAKE);
    expect(message).not.toContain(DIGEST);
  });

  it("sits beside npm run serve's one-time digest, which serves either password", () => {
    expect(read({ SITE_PASSWORD: FAKE, SITE_ACCESS_SUPERVISOR_SHA256: DIGEST })).toBe(FAKE);
  });
});

describe("SITE_PASSWORD among the other settings", () => {
  it("is never echoed, even when another invalid setting is", () => {
    const message = failure(() => parseEnv({ SITE_PASSWORD: "fake", SITE_STAGE: "staging" }));
    expect(message).toContain('SITE_STAGE: must be one of review, production (got "staging")');
    expect(message).toContain("SITE_PASSWORD: must be at least 12 characters");
    expect(message).not.toMatch(/got "fake"/u);
  });

  it("is read by the proxy's parser alone, whatever else of the environment is wrong", () => {
    expect(parseSiteAccessEnv({ SITE_PASSWORD: FAKE, SITE_STAGE: "staging", SITE_URL: "not a url" })).toEqual({
      SITE_ACCESS_PASSWORD_SHA256: null,
      SITE_ACCESS_SUPERVISOR_SHA256: null,
      SITE_PASSWORD: FAKE,
    });
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("passwordPageOn", () => {
  it("says whether the password page is on: SITE_PASSWORD set, blank counting as unset", () => {
    expect(passwordPageOn({ SITE_PASSWORD: FAKE })).toBe(true);
    expect(passwordPageOn({ SITE_PASSWORD: "  " })).toBe(false);
    expect(passwordPageOn({})).toBe(false);
  });

  it("reads the process's environment when given none, and fails closed on an invalid one", () => {
    vi.stubEnv("SITE_PASSWORD", FAKE);
    expect(passwordPageOn()).toBe(true);
    vi.stubEnv("SITE_PASSWORD", "");
    expect(passwordPageOn()).toBe(false);
    expect(() => passwordPageOn({ SITE_PASSWORD: "fake" })).toThrow(EnvError);
  });
});

describe("sitePasswordProblem", () => {
  it("says what is wrong in words that never hold the value, or null", () => {
    expect(sitePasswordProblem(FAKE)).toBeNull();
    expect(sitePasswordProblem("fake")).toMatch(/^must be at least 12 characters: make it with npm run agent:keygen -- --password-page, /u);
    expect(sitePasswordProblem("fake")).toContain("only a password nobody can guess protects the site");
    expect(sitePasswordProblem("fake")).not.toMatch(/fake|length is what protects/u);
  });
});
