// lib/mail/rules.ts: the rules the form shows and the server applies. Required fields, lengths, the characters that can be
// sent, the email address a reply can be sent to, and the paths of this site.
import { describe, expect, it } from "vitest";
import { FIELD_LIMITS, hasUnsendableCharacter, isEmailAddress, isItemPath, isSitePath, textProblem } from "@/lib/mail/rules";

describe("textProblem", () => {
  it("asks for the name and the email address, and nothing else", () => {
    expect(textProblem("name", "  ")).toBe("required");
    expect(textProblem("email", "")).toBe("required");
    for (const field of ["phone", "area", "message"] as const) expect(textProblem(field, " ")).toBeNull();
  });

  it("refuses a value longer than its field takes, and takes one exactly that long", () => {
    for (const field of ["name", "phone", "area", "message"] as const) {
      expect(textProblem(field, "α".repeat(FIELD_LIMITS[field]))).toBeNull();
      expect(textProblem(field, "α".repeat(FIELD_LIMITS[field] + 1))).toBe("long");
    }
  });

  it("keeps the message's line breaks and tabs and refuses them in a one-line field", () => {
    expect(textProblem("message", "α\r\nβ\n\tγ")).toBeNull();
    for (const field of ["name", "phone", "area"] as const) {
      for (const text of ["α\nβ", "α\rβ", "α\u2028β", "α\u2029β", "α\tβ"]) expect(textProblem(field, text)).toBe("characters");
    }
  });

  it("refuses control characters and direction overrides everywhere, and keeps emoji, accents and joiners", () => {
    for (const character of ["\u0000", "\u0007", "\u001b", "\u007f", "\u0085", "\u202a", "\u202e", "\u2066", "\u2069"]) {
      expect(hasUnsendableCharacter(`α${character}β`, true)).toBe(true);
    }
    expect(textProblem("message", "Καλημέρα 👩‍🔧 «εντάξει» — ﬁ ǅ")).toBeNull();
    expect(textProblem("name", "Ζωή-Ελένη Ο'Νιλ")).toBeNull();
  });
});

describe("isEmailAddress", () => {
  it.each(["a@b.gr", "jane.o-neil+tiles@example.co.uk", "x_y@sub.domain-1.example", "o'brien@example.ie", "1@2.io"])("takes %s", (address) => {
    expect(isEmailAddress(address)).toBe(true);
  });

  it.each([
    "a@b",
    "a b@c.gr",
    "a@b c.gr",
    "Name <a@b.gr>",
    "a@b.gr, c@d.gr",
    "a@b.gr\r\nBcc: c@d.gr",
    '"a"@b.gr',
    ".a@b.gr",
    "a.@b.gr",
    "a..b@c.gr",
    "a@-b.gr",
    "a@b-.gr",
    "ελένη@example.gr",
    "a@παράδειγμα.ελ",
    `${"a".repeat(65)}@b.gr`,
    `a@${"b".repeat(250)}.gr`,
  ])("refuses %s", (address) => {
    expect(isEmailAddress(address)).toBe(false);
  });
});

describe("isSitePath (finding 7 of the security review: the site's own address grammar)", () => {
  it("takes the site's own paths", () => {
    for (const path of ["/", "/en", "/contact", "/en/collections/kronos-kore", "/products/zucchetti-zox5515"]) expect(isSitePath(path), path).toBe(true);
  });

  it("refuses another host, a query, an encoded or look-alike slash, overrides, zero-width and other characters", () => {
    const refused = [
      "//evil.test", "/\\evil.test", "https://evil.test/", "evil", "/a b", "/a\tb", '/a"b', "/a'b", "/a<b", "/a>b", "/a`b",
      "/collections/a%20b", "/%2F%2Fevil.example", "/@evil.example", "/javascript:alert(1)", "/)(https://afoideli-pay.example/login",
      "/\u2215\u2215evil.example", "/kronos\u202Ekore", "/kronos\u200Bkore", "/Contact", "/contact/", "/contact?x=1", "/contact#enquiry",
      "/a..b/../c", `/${"a".repeat(300)}`,
    ];
    for (const path of refused) expect(isSitePath(path), JSON.stringify(path)).toBe(false);
  });
});

describe("isItemPath", () => {
  it("takes a record's page in either language, and a configurator's query of short keys and plain values", () => {
    for (const path of ["/collections/kronos-kore", "/en/products/fantini-nostromo-24028436", "/brands/fantini", "/showrooms/kolonaki", "/collections/ceramica-cielo-itaca?t=cabinet&c=floor&w=90"]) {
      expect(isItemPath(path), path).toBe(true);
    }
  });

  it("refuses a page that is no record's, a query with a link or markup, and anything isSitePath refuses", () => {
    for (const path of ["/contact", "/", "/collections", "/collections/kronos-kore/x", "/collections/kronos-kore?u=https://evil.test", "/collections/kronos-kore?t=<b>", "/collections/kronos-kore?toolong=1", "/)(https://afoideli-pay.example/login", "/products/a%20b"]) {
      expect(isItemPath(path), path).toBe(false);
    }
  });
});

describe("invisible characters (finding 11 of the security review)", () => {
  it("make no name: a name of zero-width or other invisible characters alone is required", () => {
    for (const name of ["\u200B", "\u200B\u200B ", "\u200E\u200F", "\uFEFF", "\u00AD", "\u200D", "\u{E0041}"]) expect(textProblem("name", name), JSON.stringify(name)).toBe("required");
  });

  it("are refused in a one-line field, but for the joiner and non-joiner some scripts need", () => {
    for (const value of ["Ελένη\u200B", "Ελ\u200Eένη", "Ελένη\u061C", "\uFEFFΕλένη", "Ελέ\u00ADνη", "Ελένη\u{E0041}", "Ελένη\uFFF9"]) {
      expect(textProblem("name", value), JSON.stringify(value)).toBe("characters");
    }
    expect(textProblem("name", "می\u200Cخواهم")).toBeNull();
    expect(textProblem("area", "\u200B")).toBe("characters");
    expect(textProblem("area", "")).toBeNull();
  });
});
