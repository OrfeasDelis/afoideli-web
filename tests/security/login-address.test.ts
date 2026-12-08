// lib/security/login-address.ts: the password page's addresses. /login in Greek and /en/login in English; where to come
// back to (next), carried as a same-site path and never anywhere else: it begins with one "/", holds printable ASCII
// only, no backslash, at most 1,024 characters, is what the address parser leaves as it is (no dot segment, which a
// redirect resolves: "/.//evil.example" would leave as "//evil.example", another site), and is no password page;
// anything else gives way to Home in the page's language. A refused password comes back with what went wrong (error:
// empty, password, or locked while its address is locked out), never with the password.
import { describe, expect, it } from "vitest";
import { acceptedNext, isPlainSitePath, loginAddress, loginLocale, loginProblem, MAX_NEXT_LENGTH, redirectLocation, returnPath, safeNext } from "@/lib/security/login-address";

describe("the password page's addresses", () => {
  it("are read back as /login in Greek and /en/login in English", () => {
    expect([loginLocale("/login"), loginLocale("/en/login")]).toEqual(["el", "en"]);
  });

  it.each(["/", "/en", "/el/login", "/login/x", "/en/login/x", "/loginx", "/LOGIN", "/en/en/login"])("are not %s", (path) => {
    expect(loginLocale(path)).toBeNull();
  });
});

describe("where the password page sends a visitor once in", () => {
  it.each([
    "/",
    "/en",
    "/collections/kronos-kore",
    "/en/search?q=%CE%B1+b&x=1",
    "/x%25y",
    "/a%2Fb",
    "/~a!$&'()*+,;=:@-._b",
    "/en/brands/kronos?x=1#y",
    "/en/search?q=http://a.example/c",
    "/%2F%2Fevil.example",
    "/x/_nextx/y",
  ])("is %s, a same-site path", (path) => {
    expect(acceptedNext(path)).toBe(path);
    expect(safeNext(path, "en")).toBe(path);
  });

  it.each([
    ["nothing", undefined],
    ["null", null],
    ["an empty value", ""],
    ["a relative path", "collections"],
    ["another site", "https://evil.example/"],
    ["another site without a scheme", "//evil.example/x"],
    ["a backslash", "/\\evil.example"],
    ["a backslash further on", "/a\\b"],
    ["a scheme", "javascript:alert(1)"],
    ["a tab, which an address loses", "/\t/evil.example"],
    ["a line break", "/a\nb"],
    ["a space", "/a b"],
    ["a letter outside ASCII", "/κ"],
    ["a DEL", "/a\u007fb"],
    ["the password page itself", "/login"],
    ["the English password page with a query", "/en/login?next=%2Fx"],
    ["a dot segment before a second slash", "/.//evil.example"],
    ["two dots before a second slash", "/..//evil.example"],
    ["an escaped dot before a second slash", "/%2e//evil.example"],
    ["escaped dots in capitals before a second slash", "/%2E%2E//evil.example"],
    ["a segment and two dots before a second slash", "/a/../..//evil.example"],
    ["two dots inside the path", "/a/../b"],
    ["a dot inside the path", "/x/./y"],
    ["escaped dots that lead to the password page", "/a/%2e%2e/login"],
    ["a character the address parser escapes", '/a"b'],
    ["a query character the address parser escapes", "/x?q=it's"],
    ["an empty query", "/x?"],
    ["a data address of Next.js with no build, which its proxy rewrites to another site", "/_next/data///evil.example.json"],
    ["a data address of Next.js with no build and a page below", "/_next/data///evil.example/x.json"],
    ["a data address of Next.js with a build", "/_next/data/abc//evil.example.json"],
    ["a data address of Next.js under a language", "/en/_next/data///evil.example.json"],
    ["any _next segment, where no page lives", "/_next/static/chunks/a.js"],
    ["a _next segment alone", "/_next"],
    ["an empty segment inside the path", "/a//b"],
    ["an empty segment at the end", "/a//"],
    ["a path one character too long", `/${"a".repeat(MAX_NEXT_LENGTH)}`],
  ])("gives way to Home for %s", (_label, value) => {
    expect(acceptedNext(value)).toBeNull();
    expect(safeNext(value, "el")).toBe("/");
    expect(safeNext(value, "en")).toBe("/en");
  });

  it("takes a path of 1,024 characters", () => {
    const path = `/${"a".repeat(MAX_NEXT_LENGTH - 1)}`;
    expect(MAX_NEXT_LENGTH).toBe(1024);
    expect(acceptedNext(path)).toBe(path);
  });
});

describe("the address a redirect of the gate is written with", () => {
  it("is the location decided when it is a plain path of the site, whatever its length", () => {
    const long = `/login?next=${encodeURIComponent(`/${"a".repeat(MAX_NEXT_LENGTH - 1)}`)}&error=password`;
    for (const location of ["/", "/en", "/collections/kronos-kore?x=1", "/en/login?next=%2Fen%2Fcontact&error=locked", long]) {
      expect(isPlainSitePath(location), location).toBe(true);
      expect(redirectLocation(location, "en")).toBe(location);
    }
  });

  it.each(["/_next/data///evil.example.json", "/.//evil.example", "//evil.example", "/a//b", "https://evil.example/", "/\\evil.example", "/κ", ""])(
    "is Home in the page's language for anything else, %s",
    (location) => {
      expect(isPlainSitePath(location)).toBe(false);
      expect(redirectLocation(location, "el")).toBe("/");
      expect(redirectLocation(location, "en")).toBe("/en");
    },
  );
});

describe("where to come back to", () => {
  it("is the path asked for, and its query without Next.js's _rsc", () => {
    expect(returnPath("/collections/kronos-kore", new URLSearchParams())).toBe("/collections/kronos-kore");
    expect(returnPath("/en/search", new URLSearchParams("q=a b&_rsc=1x2y"))).toBe("/en/search?q=a+b");
    expect(returnPath("/contact", new URLSearchParams("_rsc=abc"))).toBe("/contact");
  });
});

describe("the password page's address with what it carries", () => {
  it("carries where to return, unless it is that language's Home", () => {
    expect(loginAddress("el", "/collections/kronos-kore")).toBe("/login?next=%2Fcollections%2Fkronos-kore");
    expect(loginAddress("en", "/en/search?q=a+b")).toBe("/en/login?next=%2Fen%2Fsearch%3Fq%3Da%2Bb");
    expect(loginAddress("el", "/")).toBe("/login");
    expect(loginAddress("en", "/en")).toBe("/en/login");
    expect(loginAddress("en", "/")).toBe("/en/login?next=%2F");
    expect(loginAddress("el", null)).toBe("/login");
  });

  it("carries what went wrong, never a password, and no time to wait: the right password passes at once", () => {
    expect(loginAddress("el", "/x", { kind: "password" })).toBe("/login?next=%2Fx&error=password");
    expect(loginAddress("el", null, { kind: "empty" })).toBe("/login?error=empty");
    expect(loginAddress("en", "/en/x", { kind: "locked" })).toBe("/en/login?next=%2Fen%2Fx&error=locked");
  });
});

describe("what the password page says, from its query", () => {
  it("knows an empty password, a wrong one, and a wrong one from an address locked out", () => {
    expect(loginProblem("empty")).toEqual({ kind: "empty" });
    expect(loginProblem("password")).toEqual({ kind: "password" });
    expect(loginProblem("locked")).toEqual({ kind: "locked" });
  });

  it.each([
    ["no marker", null],
    ["nothing", undefined],
    ["a marker it does not know", "other"],
    ["a marker in capitals", "LOCKED"],
  ])("says nothing for %s", (_label, error) => {
    expect(loginProblem(error)).toBeNull();
  });
});
