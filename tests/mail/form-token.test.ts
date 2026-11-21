// lib/mail/form-token.ts: the signed time a form was written. Too early before MIN_FILL_MS, good until a day, expired
// after; a token from another key, altered or forged reads as expired; the process's key is made once and shared.
import { describe, expect, it } from "vitest";
import { checkFormToken, issueFormToken, MAX_FORM_AGE_MS, processKey } from "@/lib/mail/form-token";
import { MIN_FILL_MS } from "@/lib/mail/rules";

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

describe("spent tokens (finding 3 of the security review)", () => {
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
