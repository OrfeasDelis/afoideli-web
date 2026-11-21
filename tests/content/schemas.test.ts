// SITE_PLAN.md 2.8, Schemas: one strict Zod schema per stored type; unknown keys fail; a broken file is reported with
// the file name and the field path. Every case goes through checkContent, the pipeline both adapters and
// `npm run content:check` share, so each assertion is what an author would read.
import { describe, expect, it } from "vitest";
import { classifyFile } from "@/lib/content/schemas";
import { checkContent, InvalidJson } from "@/lib/content/sources/load";
import { contentFiles, removeIn, setIn, withFile, withoutFile } from "./fixtures";
import type { Files } from "./fixtures";

const COLLECTION = "collections/brand-a-collection-1.json";
const PRODUCT = "products/brand-a-product-1.json";

function problemsOf(files: Files): { file: string; path: string; rule: string }[] {
  return checkContent(files).problems.map(({ file, path, rule }) => ({ file, path, rule }));
}

describe("the fixtures", () => {
  it("are valid: the seed-shaped set in review, the published set in production", () => {
    expect(checkContent(contentFiles("review")).problems).toEqual([]);
    expect(checkContent(contentFiles("production"), { stage: "production" }).problems).toEqual([]);
  });
});

describe("content files", () => {
  it("are classified by folder and file name, and nothing else is a content file", () => {
    expect(classifyFile("site/settings.json")).toEqual({ kind: "settings" });
    expect(classifyFile("site/navigation.json")).toEqual({ kind: "navigation" });
    expect(classifyFile("site/redirects.json")).toEqual({ kind: "redirects" });
    expect(classifyFile("taxonomy/categories.json")).toEqual({ kind: "categories" });
    expect(classifyFile("pages/home.json")).toEqual({ kind: "page", key: "home" });
    expect(classifyFile("moodboard/story-1.json")).toEqual({ kind: "entity", type: "story", id: "story-1" });
    expect(classifyFile("products/brand-a-product-1.json")).toEqual({ kind: "entity", type: "product", id: "brand-a-product-1" });
    for (const file of ["pages/faq.json", "brands/nested/x.json", "brands/x.txt", "product/x.json", "site/other.json", "x.json"]) {
      expect(classifyFile(file), file).toBeNull();
    }
  });

  it("reports an unexpected file, invalid JSON and each missing required file, a page record being optional (round 17)", () => {
    let files = withFile(contentFiles(), "brand/brand-c.json", {});
    files = withFile(files, "brands/brand-c.json", new InvalidJson("Unexpected token } in JSON at position 9"));
    files = withoutFile(withoutFile(files, "site/navigation.json"), "site/settings.json");
    const problems = checkContent(files).problems;
    expect(problems.map(({ file, path, rule }) => ({ file, path, rule }))).toEqual([
      { file: "brand/brand-c.json", path: "", rule: "file" },
      { file: "brands/brand-c.json", path: "", rule: "file" },
      { file: "site/navigation.json", path: "", rule: "file" },
      { file: "site/settings.json", path: "", rule: "file" },
    ]);
    expect(problems[1]?.message).toContain("invalid JSON");
    expect(problems[2]?.message).toBe("required file is missing");
    expect(checkContent(withoutFile(contentFiles(), "pages/brands.json")).problems).toEqual([]);
  });

  it("does not run the integrity pass while a file fails its schema", () => {
    const files = setIn(setIn(contentFiles(), "brands/brand-a.json", ["summary"], 5), COLLECTION, ["brand"], "brand-x");
    expect(checkContent(files)).toMatchObject({ content: null, problems: [{ file: "brands/brand-a.json", path: "summary" }] });
  });
});

describe("schemas", () => {
  it("reject an unknown key at any depth, one problem per key", () => {
    let files = setIn(contentFiles(), COLLECTION, ["media", "hero", "credit"], "x");
    files = setIn(files, "brands/brand-b.json", ["kind"], "brand");
    expect(checkContent(files).problems).toEqual([
      { file: "brands/brand-b.json", path: "kind", rule: "schema", message: "unknown key" },
      { file: COLLECTION, path: "media.hero.credit", rule: "schema", message: "unknown key" },
    ]);
  });

  it("name a missing required field, an unknown value being null and never omitted", () => {
    let files = removeIn(contentFiles(), "brands/brand-a.json", ["summary"]);
    files = removeIn(files, COLLECTION, ["formats", "surface-1", 0, "thickness"]);
    expect(checkContent(files).problems).toEqual([
      { file: "brands/brand-a.json", path: "summary", rule: "schema", message: "required" },
      { file: COLLECTION, path: "formats.surface-1[0].thickness", rule: "schema", message: "required" },
    ]);
  });

  it("require the source of an image's cleared rights, and take one only with cleared rights", () => {
    const SOURCE = "The owner's statement of 2026-11-20 (D-02, I-01)";
    const cleared = setIn(setIn(contentFiles(), COLLECTION, ["media", "hero", "rights"], "cleared"), COLLECTION, ["media", "hero", "rightsSource"], SOURCE);
    expect(problemsOf(cleared)).toEqual([]);
    expect(problemsOf(setIn(contentFiles(), COLLECTION, ["media", "hero", "rights"], "cleared"))).toEqual([{ file: COLLECTION, path: "media.hero.rightsSource", rule: "schema" }]);
    expect(problemsOf(setIn(contentFiles(), COLLECTION, ["media", "hero", "rightsSource"], SOURCE))).toEqual([{ file: COLLECTION, path: "media.hero.rightsSource", rule: "schema" }]);
  });

  it("name a wrong type deep inside a list", () => {
    const files = setIn(contentFiles(), COLLECTION, ["technical", "rows", 1, "values", 0], 11);
    expect(problemsOf(files)).toEqual([{ file: COLLECTION, path: "technical.rows[1].values[0]", rule: "schema" }]);
  });

  it("require both languages in every Localized value", () => {
    const files = removeIn(contentFiles(), "brands/brand-a.json", ["summary", "en"]);
    expect(problemsOf(files)).toEqual([{ file: "brands/brand-a.json", path: "summary.en", rule: "schema" }]);
  });

  it("take Text as a non-empty string or both languages, and say so otherwise", () => {
    let files = setIn(contentFiles(), COLLECTION, ["colours", 0, "name"], { el: "Όνομα" });
    files = setIn(files, PRODUCT, ["downloads", 0, "label"], " ");
    const problems = checkContent(files).problems;
    expect(problems.map(({ path }) => path)).toEqual(["colours[0].name", "downloads[0].label"]);
    expect(problems[0]?.message).toBe("must be a string, or an object with el and en strings");
  });

  it("take a link target as a page, a record or an external http(s) address only", () => {
    let files = setIn(contentFiles(), "site/navigation.json", ["header", 0, "target"], { path: "/brands" });
    files = setIn(files, "site/navigation.json", ["header", 1, "target"], { external: "javascript:alert(1)" });
    files = setIn(files, "site/navigation.json", ["header", 2, "target"], { page: "faq" });
    const problems = checkContent(files).problems;
    expect(problems.map(({ file, path, rule }) => ({ file, path, rule }))).toEqual([
      { file: "site/navigation.json", path: "header[0].target", rule: "schema" },
      { file: "site/navigation.json", path: "header[1].target.external", rule: "schema" },
      { file: "site/navigation.json", path: "header[2].target", rule: "schema" },
    ]);
    expect(problems[2]?.message).toContain("{ page: home | brands | collections");
  });

  it("require the pixel size of an image that has a file, and a path under public/", () => {
    let files = setIn(contentFiles(), "brands/brand-a.json", ["media", "card", "src"], "/media/brands/brand-a/card.webp");
    files = setIn(files, "brands/brand-a.json", ["media", "hero", "src"], "https://cdn.example.test/hero.webp");
    files = setIn(files, PRODUCT, ["gallery", 0, "src"], "/media/../secret.webp");
    expect(problemsOf(files)).toEqual([
      { file: "brands/brand-a.json", path: "media.card.height", rule: "schema" },
      { file: "brands/brand-a.json", path: "media.card.width", rule: "schema" },
      { file: "brands/brand-a.json", path: "media.hero.src", rule: "schema" },
      { file: PRODUCT, path: "gallery[0].src", rule: "schema" },
    ]);
  });

  it("take a product finish's image as a whole, non-negative position, and refuse it on a collection colour", () => {
    // SITE_PLAN.md 3.6, item 13: a finish names its photograph by its position in the product's gallery.
    let files = setIn(contentFiles(), PRODUCT, ["finishes", 0, "image"], 0);
    files = setIn(files, PRODUCT, ["finishes", 1, "image"], -1);
    expect(problemsOf(files)).toEqual([{ file: PRODUCT, path: "finishes[1].image", rule: "schema" }]);

    files = setIn(contentFiles(), PRODUCT, ["finishes", 0, "image"], 1.5);
    files = setIn(files, PRODUCT, ["finishes", 1, "image"], "1");
    expect(problemsOf(files)).toEqual([
      { file: PRODUCT, path: "finishes[0].image", rule: "schema" },
      { file: PRODUCT, path: "finishes[1].image", rule: "schema" },
    ]);

    files = setIn(contentFiles(), COLLECTION, ["colours", 0, "image"], 0);
    expect(problemsOf(files)).toEqual([{ file: COLLECTION, path: "colours[0].image", rule: "schema" }]);
  });

  it("hold exactly five home tiles", () => {
    const files = removeIn(contentFiles(), "pages/home.json", ["tiles", "items", 4]);
    expect(problemsOf(files)).toEqual([{ file: "pages/home.json", path: "tiles.items", rule: "schema" }]);
  });

  it("let the home feature name a collection or a product, and a product's related entries name products", () => {
    let files = setIn(contentFiles(), "pages/home.json", ["feature", "subject"], { type: "brand", id: "brand-a" });
    files = setIn(files, PRODUCT, ["related", 0], { type: "collection", id: "brand-a-collection-1" });
    expect(problemsOf(files)).toEqual([
      { file: "pages/home.json", path: "feature.subject.type", rule: "schema" },
      { file: PRODUCT, path: "related[0].type", rule: "schema" },
    ]);
  });

  it("read each page file with the schema its name selects", () => {
    let files = removeIn(contentFiles(), "pages/home.json", ["opener"]);
    files = setIn(files, "pages/brands.json", ["blocks"], []);
    files = setIn(files, "pages/contact.json", ["key"], "about");
    expect(problemsOf(files)).toEqual([
      { file: "pages/brands.json", path: "blocks", rule: "schema" },
      { file: "pages/contact.json", path: "key", rule: "schema" },
      { file: "pages/home.json", path: "opener", rule: "schema" },
    ]);
  });

  it("keep closed lists closed and option ids in slug form", () => {
    let files = setIn(contentFiles(), PRODUCT, ["downloads", 0, "type"], "DOCX");
    files = setIn(files, COLLECTION, ["applications", 0], "ceiling");
    files = setIn(files, COLLECTION, ["colours", 1, "id"], "Colour 2");
    files = setIn(files, "showrooms/kolonaki.json", ["email"], "info-at-example");
    expect(problemsOf(files)).toEqual([
      { file: COLLECTION, path: "applications[0]", rule: "schema" },
      { file: COLLECTION, path: "colours[1].id", rule: "schema" },
      { file: PRODUCT, path: "downloads[0].type", rule: "schema" },
      { file: "showrooms/kolonaki.json", path: "email", rule: "schema" },
    ]);
  });

  it("validate the site files, the redirects and the categories", () => {
    let files = setIn(contentFiles(), "site/settings.json", ["company", "since"], 1990.5);
    files = withFile(files, "site/redirects.json", [{ from: "old-page", to: "/brands" }]);
    files = setIn(files, "taxonomy/categories.json", [0, "subs", 0, "el"], "Όψη πέτρας");
    expect(problemsOf(files)).toEqual([
      { file: "site/redirects.json", path: "[0].from", rule: "schema" },
      { file: "site/settings.json", path: "company.since", rule: "schema" },
      { file: "taxonomy/categories.json", path: "[0].subs[0].el", rule: "schema" },
    ]);
  });

  // A redirect's target is an address the browser follows: one that a URL parser reads as another host (a second slash,
  // a backslash, which it reads as a slash, or a tab or newline, which it drops) would make the site an open redirect.
  it.each([
    ["a protocol-relative address", "//example.com/x"],
    ["a backslash as the second slash", "/\\example.com/x"],
    ["a tab between the slashes", "/\t/example.com/x"],
    ["a newline between the slashes", "/\n/example.com/x"],
    ["another site", "https://example.com/x"],
    ["a script address", "javascript:alert(1)"],
  ])("refuse a redirect whose target is %s", (_label, to) => {
    const files = withFile(contentFiles(), "site/redirects.json", [{ from: "/old-page", to }]);
    expect(problemsOf(files)).toEqual([{ file: "site/redirects.json", path: "[0].to", rule: "schema" }]);
  });

  it("accept a redirect between two paths on this site", () => {
    expect(problemsOf(withFile(contentFiles(), "site/redirects.json", [{ from: "/old-page", to: "/brands#list" }]))).toEqual([]);
  });
});
