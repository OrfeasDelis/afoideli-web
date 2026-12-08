// lib/security/login-address.ts: the password page's addresses. /login in Greek and /en/login in English; where to come
// back to (next), carried as a same-site path and never anywhere else: it begins with one "/", holds printable ASCII
// only, no backslash, at most 1,024 characters, is what the address parser leaves as it is (no dot segment, which a
// redirect resolves: "/.//evil.example" would leave as "//evil.example", another site), and is no password page;
// anything else gives way to Home in the page's language. A refused password comes back with what went wrong (error)
// and, while its address is locked out, how long to wait (wait), never with the password.
import { describe, expect, it } from "vitest";
import { acceptedNext, loginAddress, loginLocale, loginPath, loginProblem, MAX_NEXT_LENGTH, pathLocale, returnPath, safeNext } from "@/lib/security/login-address";

describe("the password page's addresses", () => {
  it("are /login in Greek and /en/login in English", () => {
    expect([loginPath("el"), loginPath("en")]).toEqual(["/login", "/en/login"]);
    expect([loginLocale("/login"), loginLocale("/en/login")]).toEqual(["el", "en"]);
  });

  it.each(["/", "/en", "/el/login", "/login/x", "/en/login/x", "/loginx", "/LOGIN", "/en/en/login"])("are not %s", (path) => {
    expect(loginLocale(path)).toBeNull();
  });

  it("put a page in the language of its address: English under /en, Greek elsewhere", () => {
    expect(["/", "/collections/kronos-kore", "/el/contact", "/enx", "/x/en"].map(pathLocale)).toEqual(["el", "el", "el", "el", "el"]);
    expect(["/en", "/en/", "/en/collections/kronos-kore"].map(pathLocale)).toEqual(["en", "en", "en"]);
  });
});

describe("where the password page sends a visitor once in", () => {
  it.each(["/", "/en", "/collections/kronos-kore", "/en/search?q=%CE%B1+b&x=1", "/x%25y", "/a%2Fb", "/~a!$&'()*+,;=:@-._b", "/en/brands/kronos?x=1#y"])("is %s, a same-site path", (path) => {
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

  it("carries what went wrong, and how long to wait while locked out, never a password", () => {
    expect(loginAddress("el", "/x", { kind: "password" })).toBe("/login?next=%2Fx&error=password");
    expect(loginAddress("el", null, { kind: "empty" })).toBe("/login?error=empty");
    expect(loginAddress("en", "/en/x", { kind: "locked", waitSeconds: 120 })).toBe("/en/login?next=%2Fen%2Fx&error=locked&wait=120");
  });
});

describe("what the password page says, from its query", () => {
  it("knows an empty password, a wrong one, and a lock-out with its time", () => {
    expect(loginProblem("empty", null)).toEqual({ kind: "empty" });
    expect(loginProblem("password", undefined)).toEqual({ kind: "password" });
    expect(loginProblem("locked", "60")).toEqual({ kind: "locked", waitSeconds: 60 });
    expect(loginProblem("locked", "86400")).toEqual({ kind: "locked", waitSeconds: 86_400 });
  });

  it.each([
    ["no marker", null, null],
    ["a marker it does not know", "other", null],
    ["a lock-out without its time", "locked", null],
    ["a lock-out of no time", "locked", "0"],
    ["a lock-out longer than a day", "locked", "86401"],
    ["a lock-out time that is no whole number", "locked", "1.5"],
    ["a lock-out time written another way", "locked", "1e3"],
  ])("says nothing for %s", (_label, error, wait) => {
    expect(loginProblem(error, wait)).toBeNull();
  });
});
