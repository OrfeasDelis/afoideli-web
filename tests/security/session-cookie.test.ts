// lib/security/session-cookie.ts: the password page's session cookie, named and set for the way the visitor came. Over
// HTTPS it is __Host-site-session, Secure, for this host alone; over plain http (the owner's computer, review-site.bat on
// localhost) site-session, which a browser keeps there. Always HttpOnly, SameSite=Lax, Path=/ and thirty days. HTTPS is
// what Next.js made of the request: the address it hands the proxy is https when the connection is TLS or the
// X-Forwarded-Proto of the proxy in front names https (Vercel, a reverse proxy). A Cookie header is read by name.
import { describe, expect, it } from "vitest";
import { cookieValue, isHttpsRequest, sessionCookie, sessionCookieName } from "@/lib/security/session-cookie";

const TOKEN = `v1.1999999999.${"A".repeat(43)}`;

describe("the session cookie", () => {
  it("is __Host-site-session over HTTPS, Secure, for this host and every path, thirty days, out of scripts' reach", () => {
    expect(sessionCookieName(true)).toBe("__Host-site-session");
    expect(sessionCookie(TOKEN, true)).toBe(`__Host-site-session=${TOKEN}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure`);
  });

  it("is site-session over plain http, where a browser would refuse a Secure cookie", () => {
    expect(sessionCookieName(false)).toBe("site-session");
    expect(sessionCookie(TOKEN, false)).toBe(`site-session=${TOKEN}; Path=/; Max-Age=2592000; HttpOnly; SameSite=Lax`);
  });

  it("names no Domain, so that no other host is sent it", () => {
    for (const https of [true, false]) expect(sessionCookie(TOKEN, https)).not.toMatch(/domain=/iu);
  });
});

describe("isHttpsRequest", () => {
  it("is whether the address Next.js gives the proxy is https", () => {
    expect(isHttpsRequest(new URL("https://site.example.test/login"))).toBe(true);
    expect(isHttpsRequest(new URL("http://localhost:3000/login"))).toBe(false);
  });
});

describe("cookieValue", () => {
  it("reads a cookie by its name, among others, the first of that name", () => {
    expect(cookieValue(`a=1; site-session=${TOKEN}; b=2`, "site-session")).toBe(TOKEN);
    expect(cookieValue(`__Host-site-session=${TOKEN}`, "__Host-site-session")).toBe(TOKEN);
    expect(cookieValue("site-session=first; site-session=second", "site-session")).toBe("first");
    expect(cookieValue("site-session=a=b", "site-session")).toBe("a=b");
  });

  it("is null without the cookie, without a Cookie header, or for a name that only ends the same", () => {
    expect(cookieValue(null, "site-session")).toBeNull();
    expect(cookieValue("", "site-session")).toBeNull();
    expect(cookieValue(`__Host-site-session=${TOKEN}`, "site-session")).toBeNull();
    expect(cookieValue("other=1; site-session", "site-session")).toBeNull();
  });
});
