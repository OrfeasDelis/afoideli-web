// lib/security/session-token.ts: what the password page's cookie holds once the right password was given. Stateless: a
// version, an expiry thirty days on, and an HMAC-SHA256 over the two with a key derived from the password, so that any
// server process holding the password can check it and nothing is kept on the server; changing the password ends every
// session. A token of another shape or length, one past its expiry or one made with another key is refused, the MAC
// compared in constant time. Every password here is an obviously fake one of the test's own.
import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { mintSession, SESSION_SECONDS, sessionKey, verifySession } from "@/lib/security/session-token";

const KEY = sessionKey("fake-password-of-this-test");
const NOW = Date.UTC(2026, 11, 8, 12, 0, 0);
const DAY_MS = 24 * 60 * 60 * 1000;
const BASE64URL = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
/** A MAC's length of base64url text, made of one letter. */
const MAC = "A".repeat(43);

describe("a session token", () => {
  it("is the version, the expiry in seconds and the MAC, in 57 characters a cookie carries as they are", () => {
    const token = mintSession(KEY, NOW);
    expect(token).toMatch(/^v1\.\d{10}\.[A-Za-z0-9_-]{43}$/u);
    expect(token).toHaveLength(57);
    expect(Number(token.split(".")[1])).toBe(Math.floor(NOW / 1000) + SESSION_SECONDS);
  });

  it("lasts thirty days", () => {
    expect(SESSION_SECONDS).toBe(2_592_000);
    const token = mintSession(KEY, NOW);
    expect(verifySession(KEY, token, NOW)).toBe(true);
    expect(verifySession(KEY, token, NOW + 30 * DAY_MS - 1000)).toBe(true);
    expect(verifySession(KEY, token, NOW + 30 * DAY_MS)).toBe(false);
  });

  it("is refused under another key: changing the password ends every session", () => {
    const token = mintSession(KEY, NOW);
    expect(verifySession(sessionKey("another-fake-password-of-this-test"), token, NOW)).toBe(false);
  });

  it("derives the same key from the same password in every process, under a fixed label, never the password itself", () => {
    const again = sessionKey("fake-password-of-this-test");
    expect(again.equals(KEY)).toBe(true);
    expect(KEY).toHaveLength(32);
    expect(KEY.equals(Buffer.from("fake-password-of-this-test").subarray(0, 32))).toBe(false);
    expect(verifySession(again, mintSession(KEY, NOW), NOW)).toBe(true);
  });

  it("cannot be lengthened: a changed expiry breaks its MAC", () => {
    const token = mintSession(KEY, NOW);
    const [version, expiry, mac] = token.split(".");
    const later = `${version}.${Number(expiry) + 86_400}.${mac}`;
    expect(verifySession(KEY, later, NOW)).toBe(false);
  });

  it("is refused for a MAC written another way, even one that decodes to the same bytes", () => {
    const token = mintSession(KEY, NOW);
    // The last base64url character carries two spare bits: flipping one gives a text that decodes to the same 32 bytes.
    const value = BASE64URL.indexOf(token.at(-1) ?? "A");
    const sibling = `${token.slice(0, -1)}${BASE64URL[value ^ 1] ?? ""}`;
    expect(Buffer.from(sibling.slice(14), "base64url").equals(Buffer.from(token.slice(14), "base64url"))).toBe(true);
    expect(verifySession(KEY, sibling, NOW)).toBe(false);
  });

  it("is checked by the MAC over its own text, the version included", () => {
    const expiry = Math.floor(NOW / 1000) + 60;
    const mac = (text: string): string => createHmac("sha256", KEY).update(text).digest("base64url");
    expect(verifySession(KEY, `v1.${expiry}.${mac(`v1.${expiry}`)}`, NOW)).toBe(true);
    expect(verifySession(KEY, `v1.${expiry}.${mac(`v2.${expiry}`)}`, NOW)).toBe(false);
    expect(verifySession(KEY, `v2.${expiry}.${mac(`v2.${expiry}`)}`, NOW)).toBe(false);
  });

  it.each([
    ["nothing", undefined],
    ["an empty value", ""],
    ["another version", `v2.1999999999.${MAC}`],
    ["a shorter expiry, at the same length", `v1.199999999.${MAC}A`],
    ["a MAC of another alphabet", `v1.1999999999.${MAC.slice(1)}+`],
    ["a token a character too long", `v1.1999999999.${MAC}A`],
    ["a very long value", "v1.".padEnd(4096, "A")],
    ["a well-formed token of no key, in its time", `v1.1999999999.${MAC}`],
  ])("refuses %s", (_label, token) => {
    expect(verifySession(KEY, token, NOW)).toBe(false);
  });
});
