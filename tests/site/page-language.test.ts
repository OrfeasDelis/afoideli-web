// The page's language (round 17): Greek or English, read from the route's [locale] segment or from next-intl. Any other
// value is never taken for a language: a page and its metadata answer Not found (pageLocale), and code that is handed a
// language it cannot name fails at once (asLocale) rather than show a page in the wrong one.
import { describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
}));
vi.mock("next/navigation", () => navigation);

import { pageLocale } from "@/components/prototype/page-locale";
import { asLocale, isLocale, unitOf } from "@/components/site/i18n";
import { siteTranslator } from "@/components/prototype/messages";

describe("the page's language", () => {
  it("is Greek or English, and nothing else", () => {
    expect(isLocale("el")).toBe(true);
    expect(isLocale("en")).toBe(true);
    for (const other of ["", "EL", "En", "de", "el-GR", "constructor", "__proto__"]) expect(isLocale(other), other).toBe(false);
  });

  it("is read from a route's segment, and any other segment is Not found", () => {
    expect(pageLocale("el")).toBe("el");
    expect(pageLocale("en")).toBe("en");
    expect(() => pageLocale("fr")).toThrow(/404/);
    expect(() => pageLocale("EN")).toThrow(/404/);
    expect(navigation.notFound).toHaveBeenCalledTimes(2);
  });

  it("fails at once when code is handed a value that names no language", () => {
    expect(asLocale("en")).toBe("en");
    expect(() => asLocale("de")).toThrow(RangeError);
  });
});

describe("the server's translator", () => {
  it("reads a namespace of either file, and fails on a key that is missing rather than show the key", () => {
    expect(siteTranslator("el", "site.common")("home")).toBe("Αρχική");
    expect(siteTranslator("en", "site.common")("home")).toBe("Home");
    expect(siteTranslator("en")("site.common.home")).toBe("Home");
    expect(() => siteTranslator("en", "site.common")("no-such-key")).toThrow();
  });

  it("gives a count's unit, one and many, in each language", () => {
    expect(unitOf(siteTranslator("el", "site.units"), "collections")).toEqual({ one: "συλλογή", other: "συλλογές" });
    expect(unitOf(siteTranslator("en", "site.units"), "collections")).toEqual({ one: "collection", other: "collections" });
  });
});
