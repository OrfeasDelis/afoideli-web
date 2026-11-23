// What a brand record says of its maker's mark (round 17, wave 9; the owner's «Move it into the brand's record»): `logo`
// holds one fact, `onInk`, false where the mark cannot stand in paper on an ink ground (Home's band writes that brand's
// name). The schema takes the property on a brand record alone, strict as every record type; listBrandMarks lists every
// brand record's mark, at both stages, a record the publish gate holds back included, since the logo files the marks
// describe are drawn at every stage; true where a record says nothing.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { checkContent } from "@/lib/content/sources/load";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const BRAND = "brands/brand-a.json";

function problemsOf(files: Files): { file: string; path: string; rule: string }[] {
  return checkContent(files).problems.map(({ file, path, rule }) => ({ file, path, rule }));
}

describe("a brand record's logo", () => {
  it("may say that the mark cannot stand on an ink ground, or that it can", () => {
    expect(problemsOf(setIn(contentFiles(), BRAND, ["logo"], { onInk: false }))).toEqual([]);
    expect(problemsOf(setIn(contentFiles(), BRAND, ["logo"], { onInk: true }))).toEqual([]);
  });

  it("holds that one fact and nothing else, as a yes or a no", () => {
    expect(problemsOf(setIn(contentFiles(), BRAND, ["logo"], {}))).toEqual([{ file: BRAND, path: "logo.onInk", rule: "schema" }]);
    expect(problemsOf(setIn(contentFiles(), BRAND, ["logo"], { onInk: "no" }))).toEqual([{ file: BRAND, path: "logo.onInk", rule: "schema" }]);
    expect(problemsOf(setIn(contentFiles(), BRAND, ["logo"], { onInk: false, colour: "red" }))).toEqual([{ file: BRAND, path: "logo.colour", rule: "schema" }]);
  });

  it("is a brand's alone", () => {
    const collection = "collections/brand-a-collection-1.json";
    expect(problemsOf(setIn(contentFiles(), collection, ["logo"], { onInk: false }))).toEqual([{ file: collection, path: "logo", rule: "schema" }]);
  });
});

/**
 * The published set with brand B held back, with its collection and product and the story that names it, and Home's page
 * naming brand A's collection alone (as tests/content/api.test.ts holds them back), so the production stage hides them.
 */
function heldBack(files: Files): Files {
  let held = files;
  for (const file of ["brands/brand-b.json", "collections/brand-b-collection-1.json", "products/brand-b-product-1.json", "moodboard/story-2.json"]) {
    held = setIn(held, file, ["status"], "review");
  }
  return setIn(held, "pages/home.json", ["collections", "items"], ["brand-a-collection-1"]);
}

describe("listBrandMarks", () => {
  it("lists every brand record's mark in the review stage, on ink where the record says nothing", async () => {
    const files = setIn(contentFiles(), "brands/brand-b.json", ["logo"], { onInk: false });
    const api = createContentApi(createMemorySource(files), { stage: "review" });
    expect([...(await api.listBrandMarks())].sort((a, b) => a.slug.localeCompare(b.slug))).toEqual([
      { slug: "brand-a", onInk: true },
      { slug: "brand-b", onInk: false },
    ]);
  });

  it("lists a brand the production stage holds back too, since its logo file is drawn at every stage", async () => {
    const files = setIn(heldBack(contentFiles("production")), "brands/brand-b.json", ["logo"], { onInk: false });
    const api = createContentApi(createMemorySource(files, { stage: "production" }), { stage: "production" });
    expect((await api.listBrands("el")).items.map((brand) => brand.slug)).toEqual(["brand-a"]);
    expect([...(await api.listBrandMarks())].sort((a, b) => a.slug.localeCompare(b.slug))).toEqual([
      { slug: "brand-a", onInk: true },
      { slug: "brand-b", onInk: false },
    ]);
  });
});
