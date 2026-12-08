// NEXT_SERVER_ACTIONS_ENCRYPTION_KEY: Next.js derives every Server Action's id from it and encrypts the values an
// action closes over with it (next/dist/build/index.js, server/app-render/encryption-utils.js). Unset, each build makes a
// key of its own (kept 14 days in .next/cache, so a release in a new folder makes a new one), the enquiry form's action
// gets a new id, and a form a visitor opened before the release cannot be sent after it. Set once in the environment
// file, for every build, the ids stay the same from release to release. lib/env.ts checks the key's form as Next.js
// needs it (32 bytes in base64, an AES-256 key) and never repeats it: it is a secret. It is no part of Env, so that no
// Env the site passes around holds it; the site reads it only through serverActionsKey, to derive the key that signs the
// enquiry forms' tokens (lib/mail/form-token.ts). .env.example documents every setting lib/env.ts validates, this one
// included, and none it does not.
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ENV_NAMES, EnvError, parseEnv, serverActionsKey } from "@/lib/env";

const NAME = "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY";
/** 32 bytes of this test's own, in base64: a key of the right form that is no real one. */
const KEY = Buffer.alloc(32, 0x5a).toString("base64");

function messageOf(value: string): string {
  try {
    parseEnv({ [NAME]: value });
  } catch (error) {
    if (error instanceof EnvError) return error.message;
    throw error;
  }
  return "";
}

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("the Server Actions key", () => {
  it("is accepted as 32 bytes in base64, trimmed, and is no part of the environment the site passes around", () => {
    expect(() => parseEnv({ [NAME]: KEY })).not.toThrow();
    expect(() => parseEnv({ [NAME]: ` ${KEY}\n` })).not.toThrow();
    expect(JSON.stringify(parseEnv({ [NAME]: KEY }))).not.toContain(KEY);
    expect(parseEnv({ [NAME]: KEY })).toEqual(parseEnv({}));
  });

  it("is optional: blank or unset, Next.js makes one for the build", () => {
    expect(() => parseEnv({ [NAME]: "" })).not.toThrow();
    expect(() => parseEnv({ [NAME]: "  " })).not.toThrow();
  });

  it.each([
    ["a password typed by hand", "correct horse battery staple"],
    ["a hexadecimal string", "ab".repeat(32)],
    ["16 bytes, too short for the key Next.js makes", Buffer.alloc(16, 1).toString("base64")],
    ["48 bytes", Buffer.alloc(48, 1).toString("base64")],
    ["base64url, which Next.js's decoder refuses", Buffer.alloc(32, 0xfb).toString("base64url")],
  ])("refuses %s, naming the setting and how to make one, never the value", (_label, value) => {
    const message = messageOf(value);
    expect(message).toContain(`${NAME}: must be 32 random bytes in base64`);
    expect(message).toContain("randomBytes(32)");
    expect(message).not.toContain(value);
  });
});

describe("serverActionsKey", () => {
  it("gives the key's 32 bytes, read from its base64 and trimmed, for the forms' token key alone", () => {
    expect(serverActionsKey({ [NAME]: KEY })).toEqual(Buffer.alloc(32, 0x5a));
    expect(serverActionsKey({ [NAME]: ` ${KEY}\n` })).toEqual(Buffer.alloc(32, 0x5a));
  });

  it("is null unset or blank: the forms then sign with a key of each server process's own", () => {
    expect(serverActionsKey({})).toBeNull();
    expect(serverActionsKey({ [NAME]: "  " })).toBeNull();
  });

  it("fails closed on a key of another form, naming the setting and never its value", () => {
    const value = Buffer.alloc(16, 1).toString("base64");
    expect(() => serverActionsKey({ [NAME]: value })).toThrow(EnvError);
    expect(() => serverActionsKey({ [NAME]: value })).toThrow(`${NAME}: must be 32 random bytes in base64`);
    try {
      serverActionsKey({ [NAME]: value });
    } catch (error) {
      expect((error as Error).message).not.toContain(value);
    }
  });

  it("reads the process's environment when given none", () => {
    vi.stubEnv(NAME, KEY);
    expect(serverActionsKey()).toEqual(Buffer.alloc(32, 0x5a));
    vi.stubEnv(NAME, "");
    expect(serverActionsKey()).toBeNull();
  });
});

describe(".env.example", () => {
  const listed = readFileSync(".env.example", "utf8")
    .split("\n")
    .map((line) => /^([A-Z][A-Z0-9_]*)=/u.exec(line)?.[1])
    .filter((name): name is string => name !== undefined);

  it("lists the Server Actions key, with no value", () => {
    expect(readFileSync(".env.example", "utf8")).toMatch(new RegExp(`^${NAME}=$`, "mu"));
  });

  it("lists every setting lib/env.ts validates but npm run serve's own, and nothing else", () => {
    expect(new Set(listed).size).toBe(listed.length);
    expect([...listed].sort()).toEqual(ENV_NAMES.filter((name) => name !== "SITE_ACCESS_SUPERVISOR_SHA256").sort());
  });
});
