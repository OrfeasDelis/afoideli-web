// lib/security/secrets.ts: the environment holds only the SHA-256 digests of the site password and of the agent API keys
// (lib/env.ts). A presented secret is hashed, and its digest is compared in constant time with every configured one.
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { isSha256Hex, matchDigest, randomSecret, sameDigest, SECRET_BYTES, sha256Hex } from "@/lib/security/secrets";

const digestOf = (text: string): string => createHash("sha256").update(text, "utf8").digest("hex");

describe("sha256Hex", () => {
  it("is the lowercase hexadecimal SHA-256 of the text's UTF-8 bytes", () => {
    expect(sha256Hex("")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
    expect(sha256Hex("κωδικός")).toBe(digestOf("κωδικός"));
    expect(sha256Hex("κωδικός")).toMatch(/^[0-9a-f]{64}$/u);
  });
});

describe("isSha256Hex", () => {
  it("accepts 64 lowercase hexadecimal digits only", () => {
    expect(isSha256Hex(digestOf("x"))).toBe(true);
    expect(isSha256Hex(digestOf("x").toUpperCase())).toBe(false);
    expect(isSha256Hex(digestOf("x").slice(1))).toBe(false);
    expect(isSha256Hex(`${digestOf("x")}0`)).toBe(false);
    expect(isSha256Hex(`${digestOf("x").slice(1)}g`)).toBe(false);
    expect(isSha256Hex("")).toBe(false);
  });
});

describe("sameDigest", () => {
  it("tells equal digests from different ones", () => {
    expect(sameDigest(digestOf("a"), digestOf("a"))).toBe(true);
    expect(sameDigest(digestOf("a"), digestOf("b"))).toBe(false);
  });

  it("is false, never an error, when either side is not a digest", () => {
    expect(sameDigest(digestOf("a"), "")).toBe(false);
    expect(sameDigest("abc", "abc")).toBe(false);
    expect(sameDigest(digestOf("a").toUpperCase(), digestOf("a").toUpperCase())).toBe(false);
  });
});

describe("matchDigest", () => {
  const digests = [digestOf("agent secret"), digestOf("owner secret")];

  it("gives the position of the digest the secret hashes to", () => {
    expect(matchDigest("agent secret", digests)).toBe(0);
    expect(matchDigest("owner secret", digests)).toBe(1);
  });

  it("is -1 for any other secret, for an empty list, and for a list holding something that is not a digest", () => {
    expect(matchDigest("agent secret ", digests)).toBe(-1);
    expect(matchDigest("", digests)).toBe(-1);
    expect(matchDigest("agent secret", [])).toBe(-1);
    expect(matchDigest("agent secret", ["agent secret"])).toBe(-1);
  });

  it("gives the first position when two digests are the same", () => {
    expect(matchDigest("x", [digestOf("x"), digestOf("x")])).toBe(0);
  });
});

describe("randomSecret", () => {
  it("is 32 random bytes in base64url by default: 43 characters", () => {
    expect(SECRET_BYTES).toBe(32);
    const secret = randomSecret();
    expect(secret).toMatch(/^[A-Za-z0-9_-]{43}$/u);
    expect(Buffer.from(secret, "base64url")).toHaveLength(32);
  });

  it("is new on every call", () => {
    expect(new Set(Array.from({ length: 50 }, () => randomSecret())).size).toBe(50);
  });

  it("takes another length", () => {
    expect(Buffer.from(randomSecret(16), "base64url")).toHaveLength(16);
  });
});
