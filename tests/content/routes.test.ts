// SITE_PLAN.md 1.1 and 1.3: every address is built by lib/content/routes.ts. Greek unprefixed, English under /en, no
// trailing slash; one function switches language (query and hash dropped); enquiry links carry the type and showroom
// as a query and end at #enquiry. routes.ts is pure, so client components may import it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { routing } from "@/i18n/routing";
import { DEFAULT_LOCALE, LOCALES, PAGE_KEYS } from "@/lib/content/constants";
import {
  ENQUIRY_ANCHOR,
  alternatesFor,
  contactPath,
  localizePath,
  pagePath,
  pathFor,
  storyPath,
  switchLocalePath,
} from "@/lib/content/routes";

const ROOT = join(import.meta.dirname, "..", "..");

describe("languages", () => {
  it("are the ones next-intl routes, Greek first and unprefixed", () => {
    expect(LOCALES).toEqual(routing.locales);
    expect(DEFAULT_LOCALE).toBe(routing.defaultLocale);
  });
});

describe("page and record paths", () => {
  it("serve Greek at the root and English under /en, without a trailing slash", () => {
    expect(pagePath("home", "el")).toBe("/");
    expect(pagePath("home", "en")).toBe("/en");
    expect(pagePath("collections", "el")).toBe("/collections");
    expect(pagePath("collections", "en")).toBe("/en/collections");
    expect(PAGE_KEYS.map((key) => pagePath(key, "el"))).toEqual([
      "/",
      "/brands",
      "/collections",
      "/products",
      "/moodboard",
      "/showrooms",
      "/about",
      "/contact",
    ]);
  });

  it("put each record under its type's segment, by slug", () => {
    expect(pathFor("brand", "brand-a", "el")).toBe("/brands/brand-a");
    expect(pathFor("collection", "brand-a-collection-1", "en")).toBe("/en/collections/brand-a-collection-1");
    expect(pathFor("product", "brand-a-product-1", "el")).toBe("/products/brand-a-product-1");
    expect(pathFor("showroom", "kolonaki", "en")).toBe("/en/showrooms/kolonaki");
  });

  it("refuse anything that is not a slug", () => {
    expect(() => pathFor("brand", "../admin", "el")).toThrow(RangeError);
    expect(() => pathFor("product", "Brand-A", "en")).toThrow(/not a slug/);
    expect(() => storyPath("story 1", "el")).toThrow(RangeError);
  });

  it("place a story on the Moodboard page, since stories have no route of their own", () => {
    expect(storyPath("story-1", "el")).toBe("/moodboard#story-1");
    expect(storyPath("story-1", "en")).toBe("/en/moodboard#story-1");
  });

  it("localize any path without language prefix, query or trailing slash", () => {
    expect(localizePath("/brands/", "en")).toBe("/en/brands");
    expect(localizePath("brands", "el")).toBe("/brands");
    expect(localizePath("", "en")).toBe("/en");
    expect(localizePath("//evil.example.test/x", "el")).toBe("/evil.example.test/x");
  });
});

describe("switchLocalePath", () => {
  it("keeps the page and drops query and hash", () => {
    expect(switchLocalePath("/", "en")).toBe("/en");
    expect(switchLocalePath("/en", "el")).toBe("/");
    expect(switchLocalePath("/en/brands/brand-a?x=1#y", "el")).toBe("/brands/brand-a");
    expect(switchLocalePath("/brands/brand-a#enquiry", "en")).toBe("/en/brands/brand-a");
    expect(switchLocalePath("/en/products/", "en")).toBe("/en/products");
  });

  it("reads /el/… as the Greek page it redirects to, and leaves look-alike segments alone", () => {
    expect(switchLocalePath("/el/products", "el")).toBe("/products");
    expect(switchLocalePath("/el", "en")).toBe("/en");
    expect(switchLocalePath("/english", "en")).toBe("/en/english");
  });
});

describe("enquiry links", () => {
  it("lead to Contact with the request type and showroom as a query, ending at #enquiry", () => {
    expect(ENQUIRY_ANCHOR).toBe("#enquiry");
    expect(contactPath("el")).toBe("/contact#enquiry");
    expect(contactPath("el", { type: "samples" })).toBe("/contact?type=samples#enquiry");
    expect(contactPath("en", { type: "showroom", showroom: "kolonaki" })).toBe("/en/contact?type=showroom&showroom=kolonaki#enquiry");
    expect(contactPath("en", { showroom: "peristeri" })).toBe("/en/contact?showroom=peristeri#enquiry");
  });

  it("refuse a request type outside the four and a showroom that is not an id", () => {
    expect(() => contactPath("el", { type: "order" as never })).toThrow(RangeError);
    expect(() => contactPath("el", { showroom: "Kolonaki & co" })).toThrow(RangeError);
  });
});

describe("alternates", () => {
  it("name the Greek and English addresses, x-default being the Greek one", () => {
    expect(alternatesFor("/")).toEqual({ el: "/", en: "/en", "x-default": "/" });
    expect(alternatesFor("/products/brand-a-product-1")).toEqual({
      el: "/products/brand-a-product-1",
      en: "/en/products/brand-a-product-1",
      "x-default": "/products/brand-a-product-1",
    });
  });
});

describe("purity", () => {
  it("routes.ts imports only the pure constants, and constants.ts imports nothing", () => {
    const specifiers = (file: string): string[] =>
      [...readFileSync(join(ROOT, "lib", "content", file), "utf8").matchAll(/\bfrom\s+["']([^"']+)["']|\bimport\s*\(?\s*["']([^"']+)["']/g)].map(
        (m) => m[1] ?? m[2] ?? "",
      );
    expect(new Set(specifiers("routes.ts"))).toEqual(new Set(["./constants.ts"]));
    expect(specifiers("constants.ts")).toEqual([]);
  });
});
