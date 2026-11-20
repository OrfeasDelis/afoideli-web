// lib/mail/rules.ts: the rules the form shows and the server applies. Required fields, lengths, the characters that can be
// sent, the email address a reply can be sent to, and the paths of this site.
import { describe, expect, it } from "vitest";
import { FIELD_LIMITS, hasUnsendableCharacter, isEmailAddress, isSitePath, textProblem } from "@/lib/mail/rules";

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

describe("isSitePath", () => {
  it("takes the site's own paths", () => {
    for (const path of ["/", "/contact", "/en/collections/kronos-kore", "/products/zucchetti-zox5515", "/collections/a%20b"]) expect(isSitePath(path)).toBe(true);
  });

  it("refuses another host, a backslash, a space, a control character, quotes and angle brackets", () => {
    for (const path of ["//evil.test", "/\\evil.test", "https://evil.test/", "evil", "/a b", "/a\tb", '/a"b', "/a'b", "/a<b", "/a>b", "/a`b", `/${"a".repeat(300)}`]) {
      expect(isSitePath(path)).toBe(false);
    }
  });
});
