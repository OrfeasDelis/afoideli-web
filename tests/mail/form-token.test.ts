// lib/mail/form-token.ts: the signed time a form was written. Too early before MIN_FILL_MS, good until a day, expired
// after; a token from another key, altered or forged reads as expired; the process's key is made once and shared. With
// NEXT_SERVER_ACTIONS_ENCRYPTION_KEY set, every server process signs with one key derived from it (HKDF-SHA256 under a
// fixed label), so that a form one of Vercel's instances wrote is taken by another; without it, each process's own key,
// as before. A server process is played here by a fresh copy of the module and a fresh process key. The actions keys are
// this test's own, of the right form and no real one.
import { createHmac } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { checkFormToken, formKey, issueFormToken, MAX_FORM_AGE_MS, processKey, siteFormKey } from "@/lib/mail/form-token";
import { MIN_FILL_MS } from "@/lib/mail/rules";

const ACTIONS_KEY = "NEXT_SERVER_ACTIONS_ENCRYPTION_KEY";
/** Two actions keys of this test's own: 32 bytes each, in base64, as lib/env.ts takes them. */
const ONE = Buffer.alloc(32, 0x31);
const OTHER = Buffer.alloc(32, 0x32);
const PROCESS_KEY = Symbol.for("afoideli.enquiry.form-key");

afterEach(() => {
  vi.unstubAllEnvs();
});

const KEY = Buffer.alloc(32, 1);
const T = Date.UTC(2026, 10, 21, 10, 0, 0);

describe("checkFormToken", () => {
  it("is early before the minimum time, good from it until a day has passed, expired after", () => {
    const token = issueFormToken(T, KEY);
    expect(checkFormToken(token, T, KEY)).toBe("early");
    expect(checkFormToken(token, T + MIN_FILL_MS - 1, KEY)).toBe("early");
    expect(checkFormToken(token, T + MIN_FILL_MS, KEY)).toBe("ok");
    expect(checkFormToken(token, T + MAX_FORM_AGE_MS, KEY)).toBe("ok");
    expect(checkFormToken(token, T + MAX_FORM_AGE_MS + 1, KEY)).toBe("expired");
  });

  it("reads a token of another key, an altered time or signature, or no token at all as expired", () => {
    const token = issueFormToken(T, KEY);
    const [time = "", signature = ""] = token.split(".");
    const later = T + 60_000;
    expect(checkFormToken(issueFormToken(T, Buffer.alloc(32, 2)), later, KEY)).toBe("expired");
    expect(checkFormToken(`${(T - 3_600_000).toString(36)}.${signature}`, later, KEY)).toBe("expired");
    expect(checkFormToken(`${time}.${signature.slice(0, -1)}${signature.endsWith("A") ? "B" : "A"}`, later, KEY)).toBe("expired");
    for (const forged of ["", "x", `${time}.`, `${time}.${signature}.extra`, `${time} .${signature}`]) expect(checkFormToken(forged, later, KEY)).toBe("expired");
  });

  it("holds the time and a signature only: nothing about the visitor", () => {
    expect(issueFormToken(T, KEY)).toMatch(/^[0-9a-z]+\.[A-Za-z0-9_-]{43}$/u);
  });

  it("makes the process's key once and shares it", () => {
    expect(processKey()).toBe(processKey());
    expect(processKey()).toHaveLength(32);
    expect(checkFormToken(issueFormToken(T), T + MIN_FILL_MS)).toBe("ok");
  });
});

describe("spent tokens", () => {
  it("takes a token once, until its day is over, and keeps at most its bound", async () => {
    const { createSpentTokens, isTokenShaped } = await import("@/lib/mail/form-token");
    const spent = createSpentTokens({ max: 2, maxAgeMs: 1000 });
    expect(spent.take("a", 0)).toBe(true);
    expect(spent.take("a", 10)).toBe(false);
    expect(spent.take("a", 1001)).toBe(true);
    expect(spent.take("b", 1002)).toBe(true);
    expect(spent.take("c", 1003)).toBe(true);
    // The bound dropped the oldest.
    expect(spent.take("a", 1004)).toBe(true);
    expect(isTokenShaped("x")).toBe(false);
    expect(isTokenShaped("")).toBe(false);
    expect(isTokenShaped(`mwq8iiwt.${"A".repeat(43)}`)).toBe(true);
  });
});

describe("the key a deployment signs with", () => {
  /** HKDF-SHA256 with an empty salt (RFC 5869), written out with HMAC: what the label gives a 32-byte key. */
  const hkdf = (key: Buffer, label: string): Buffer => {
    const prk = createHmac("sha256", Buffer.alloc(0)).update(key).digest();
    return createHmac("sha256", prk).update(Buffer.concat([Buffer.from(label), Buffer.from([1])])).digest();
  };

  it("is, with the Server Actions key, HKDF-SHA256 of it under a label of its own: never that key itself", () => {
    const derived = formKey(ONE);
    expect(derived).toEqual(hkdf(ONE, "afoideli-web/enquiry-form-token/v1"));
    expect(derived).toHaveLength(32);
    expect(derived.equals(ONE)).toBe(false);
    expect(formKey(ONE)).toEqual(derived);
    expect(formKey(OTHER).equals(derived)).toBe(false);
  });

  it("is, without it, this process's own key, as before", () => {
    expect(formKey(null)).toBe(processKey());
  });

  it("follows the server's environment", () => {
    vi.stubEnv(ACTIONS_KEY, ONE.toString("base64"));
    expect(siteFormKey()).toEqual(formKey(ONE));
    vi.stubEnv(ACTIONS_KEY, "");
    expect(siteFormKey()).toBe(processKey());
  });
});

describe("two server processes, or two of Vercel's instances", () => {
  /** A token written by one process, then checked by another, fresh one, each with the actions key it is given. */
  async function writtenThenSent(written: Buffer | null, sent: Buffer | null): Promise<string> {
    const run = async (key: Buffer | null) => {
      vi.resetModules();
      delete (globalThis as Record<symbol, unknown>)[PROCESS_KEY];
      vi.stubEnv(ACTIONS_KEY, key === null ? "" : key.toString("base64"));
      return import("@/lib/mail/form-token");
    };
    const token = (await run(written)).issueFormToken(T);
    return (await run(sent)).checkFormToken(token, T + MIN_FILL_MS);
  }

  it("take each other's forms when they share the Server Actions key", async () => {
    expect(await writtenThenSent(ONE, ONE)).toBe("ok");
  });

  it("do not without it, each signing with a key of its own, as before", async () => {
    expect(await writtenThenSent(null, null)).toBe("expired");
  });

  it("do not when their keys differ, or when only one has a key", async () => {
    expect(await writtenThenSent(ONE, OTHER)).toBe("expired");
    expect(await writtenThenSent(ONE, null)).toBe("expired");
    expect(await writtenThenSent(null, ONE)).toBe("expired");
  });
});
