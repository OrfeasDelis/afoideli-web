// lib/env.ts, the mail account through which each enquiry goes as one email to the owner's inbox, nothing kept: none
// by default, so the forms send nothing; with SMTP_HOST, both addresses are required; the port and the protection take
// their defaults; the user and the password go together; no connection without TLS but to this machine; every rule
// names its variable, and no error repeats a mail setting's value.
import { describe, expect, it } from "vitest";
import { EnvError, isLoopbackHost, parseEnv } from "@/lib/env";

const ACCOUNT = {
  SMTP_HOST: "smtp.example.test",
  SMTP_USER: "site@afoideli.test",
  SMTP_PASSWORD: "[test] a password, with spaces",
  ENQUIRY_FROM: "site@afoideli.test",
  ENQUIRY_TO: "owner@afoideli.test, kolonaki@afoideli.test",
} as const;

function issues(source: Readonly<Record<string, string>>): readonly string[] {
  try {
    parseEnv(source);
  } catch (error) {
    if (error instanceof EnvError) return error.issues;
    throw error;
  }
  return [];
}

describe("the mail settings", () => {
  it("are absent by default and when every one is blank", () => {
    expect(parseEnv({}).MAIL).toBeNull();
    expect(parseEnv({ SMTP_HOST: " ", ENQUIRY_TO: "" }).MAIL).toBeNull();
  });

  it("take TLS on 465 by default, STARTTLS on another port, and keep the addresses as given", () => {
    expect(parseEnv(ACCOUNT).MAIL).toEqual({
      SMTP_HOST: "smtp.example.test",
      SMTP_PORT: 465,
      SMTP_SECURITY: "tls",
      SMTP_USER: "site@afoideli.test",
      SMTP_PASSWORD: "[test] a password, with spaces",
      ENQUIRY_FROM: "site@afoideli.test",
      ENQUIRY_TO: ["owner@afoideli.test", "kolonaki@afoideli.test"],
    });
    expect(parseEnv({ ...ACCOUNT, SMTP_PORT: "587" }).MAIL).toMatchObject({ SMTP_PORT: 587, SMTP_SECURITY: "starttls" });
    expect(parseEnv({ ...ACCOUNT, SMTP_SECURITY: "STARTTLS" }).MAIL).toMatchObject({ SMTP_PORT: 587, SMTP_SECURITY: "starttls" });
    expect(parseEnv({ ...ACCOUNT, SMTP_SECURITY: "tls", SMTP_PORT: "2465" }).MAIL).toMatchObject({ SMTP_PORT: 2465, SMTP_SECURITY: "tls" });
  });

  it("take no credentials for a relay on this machine, without TLS", () => {
    const relay = { SMTP_HOST: "127.0.0.1", SMTP_SECURITY: "none", ENQUIRY_FROM: "site@afoideli.test", ENQUIRY_TO: "owner@afoideli.test" };
    expect(parseEnv(relay).MAIL).toMatchObject({ SMTP_PORT: 25, SMTP_SECURITY: "none", SMTP_USER: null, SMTP_PASSWORD: null });
  });

  it.each([
    [{ ...ACCOUNT, SMTP_SECURITY: "none" }, "SMTP_SECURITY"],
    [{ ...ACCOUNT, SMTP_SECURITY: "ssl" }, "SMTP_SECURITY"],
    [{ ...ACCOUNT, SMTP_PORT: "70000" }, "SMTP_PORT"],
    [{ ...ACCOUNT, SMTP_PORT: "smtp" }, "SMTP_PORT"],
    [{ ...ACCOUNT, SMTP_HOST: "smtp.example.test/x" }, "SMTP_HOST"],
    [{ ...ACCOUNT, SMTP_PASSWORD: "" }, "SMTP_PASSWORD"],
    [{ ...ACCOUNT, SMTP_USER: "" }, "SMTP_USER"],
    [{ ...ACCOUNT, ENQUIRY_FROM: "" }, "ENQUIRY_FROM"],
    [{ ...ACCOUNT, ENQUIRY_FROM: "Site <site@afoideli.test>" }, "ENQUIRY_FROM"],
    [{ ...ACCOUNT, ENQUIRY_TO: "" }, "ENQUIRY_TO"],
    [{ ...ACCOUNT, ENQUIRY_TO: "owner@afoideli.test; other@afoideli.test" }, "ENQUIRY_TO"],
    [{ ...ACCOUNT, ENQUIRY_TO: "a@x.test, A@x.test" }, "ENQUIRY_TO"],
    [{ ...ACCOUNT, ENQUIRY_TO: "a@x.test,b@x.test,c@x.test,d@x.test,e@x.test,f@x.test" }, "ENQUIRY_TO"],
    [{ ENQUIRY_TO: "owner@afoideli.test" }, "ENQUIRY_TO"],
    [{ SMTP_PASSWORD: "left behind" }, "SMTP_PASSWORD"],
  ])("refuse %o, naming %s", (source, name) => {
    const found = issues(source);
    expect(found.some((issue) => issue.startsWith(`${name}:`))).toBe(true);
  });

  it("never repeat a mail setting's value in an error", () => {
    const secret = "[test] a password\u0000with a NUL";
    const found = issues({ ...ACCOUNT, SMTP_PASSWORD: secret, SMTP_SECURITY: "none", ENQUIRY_TO: "owner@afoideli.test;x" });
    expect(found.length).toBeGreaterThan(0);
    const text = found.join("\n");
    for (const value of [secret, "owner@afoideli.test", "smtp.example.test", "none"]) expect(text).not.toContain(`"${value}"`);
    expect(text).not.toContain("a password");
  });
});

describe("isLoopbackHost", () => {
  it("is this machine only", () => {
    for (const host of ["localhost", "LOCALHOST", "127.0.0.1", "127.8.9.10", "::1"]) expect(isLoopbackHost(host)).toBe(true);
    for (const host of ["smtp.example.test", "10.0.0.1", "128.0.0.1", "::2", "localhost.example.test"]) expect(isLoopbackHost(host)).toBe(false);
  });
});
