// lib/content/taxonomy.ts (round 17, R-11): the categories every listing, menu, trail and title names, read from
// content/taxonomy/categories.json in the page's language. Synchronous, so that a trail or a title can name a category
// where no await is possible, and read once per server process for each content folder, as the JSON adapter reads the rest.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { categoryIn, taxonomyIn } from "@/lib/content/taxonomy";

const CONTENT = join(import.meta.dirname, "..", "..", "content");
const made: string[] = [];

function folder(categories: unknown): string {
  const dir = mkdtempSync(join(tmpdir(), "taxonomy-"));
  made.push(dir);
  mkdirSync(join(dir, "taxonomy"));
  writeFileSync(join(dir, "taxonomy", "categories.json"), JSON.stringify(categories));
  return dir;
}

afterEach(() => {
  for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe("the taxonomy", () => {
  it("is the file's categories, in its order, with their labels in the page's language", () => {
    const file = JSON.parse(readFileSync(join(CONTENT, "taxonomy", "categories.json"), "utf8")) as { id: string; label: { el: string; en: string } }[];
    const el = taxonomyIn(CONTENT, "el");
    const en = taxonomyIn(CONTENT, "en");
    expect(el.map((category) => category.id)).toEqual(file.map((category) => category.id));
    expect(el.map((category) => category.label)).toEqual(file.map((category) => category.label.el));
    expect(en.map((category) => category.label)).toEqual(file.map((category) => category.label.en));
    expect(categoryIn(CONTENT, "accessories", "el")?.label).toBe("Αξεσουάρ");
    expect(categoryIn(CONTENT, "accessories", "en")?.label).toBe("Accessories");
  });

  it("gives each sub-category its label in both languages and says which labels are proposed", () => {
    const tiles = categoryIn(CONTENT, "tiles", "el");
    expect(tiles?.subs.find((sub) => sub.id === "stone")).toEqual({ id: "stone", label: "Όψη πέτρας", proposed: true });
    expect(tiles?.subs.find((sub) => sub.id === "bricklane")).toEqual({ id: "bricklane", label: "Bricklane", proposed: false });
    expect(categoryIn(CONTENT, "sanitary", "en")?.subs.map((sub) => sub.label)).toEqual(["Toilets and bidets", "Washbasins", "Bathtubs"]);
  });

  // Wave 5 (2026-11-21): the owner's two new families. The labels are proposed until he confirms them. Wave 6 (his answer of
  // 2026-11-22): real terrazzo lives under Natural materials («Φυσικό terrazzo»), and the tile look «Όψη terrazzo» stays
  // under Πλακάκια for tiles that imitate it.
  it("holds the owner's new families, Natural materials with its two parts and Wall panels, their labels proposed", () => {
    expect(categoryIn(CONTENT, "natural-materials", "el")).toEqual({
      id: "natural-materials",
      label: "Φυσικά υλικά",
      proposed: true,
      subs: [
        { id: "natural-terrazzo", label: "Φυσικό terrazzo", proposed: true },
        { id: "surfaces", label: "Επιφάνειες", proposed: true },
      ],
    });
    expect(categoryIn(CONTENT, "natural-materials", "en")?.subs.map((sub) => sub.label)).toEqual(["Natural terrazzo", "Surfaces"]);
    expect(categoryIn(CONTENT, "wall-panels", "el")).toEqual({ id: "wall-panels", label: "Πάνελ τοίχου", proposed: true, subs: [] });
    expect(categoryIn(CONTENT, "wall-panels", "en")?.label).toBe("Wall panels");
    expect(categoryIn(CONTENT, "tiles", "el")?.subs.find((sub) => sub.id === "terrazzo")?.label).toBe("Όψη terrazzo");
  });

  it("answers undefined for an id the file does not hold, an inherited name included", () => {
    expect(categoryIn(CONTENT, "garden", "el")).toBeUndefined();
    expect(categoryIn(CONTENT, "constructor", "en")).toBeUndefined();
  });

  it("reads a folder once, and each folder of its own", () => {
    const dir = folder([{ id: "tiles", label: { el: "Πλακάκια", en: "Tiles" }, subs: [] }]);
    expect(taxonomyIn(dir, "en").map((category) => category.label)).toEqual(["Tiles"]);
    writeFileSync(join(dir, "taxonomy", "categories.json"), JSON.stringify([{ id: "tiles", label: { el: "Άλλο", en: "Other" }, subs: [] }]));
    expect(taxonomyIn(dir, "en").map((category) => category.label)).toEqual(["Tiles"]);
    expect(taxonomyIn(CONTENT, "en")[0]?.label).toBe("Tiles");
  });

  it("is frozen, so no caller can change what another reads", () => {
    const categories = taxonomyIn(CONTENT, "el");
    expect(Object.isFrozen(categories)).toBe(true);
    expect(Object.isFrozen(categories[0]?.subs)).toBe(true);
  });

  // CD-01 (wave 8): a trail, a title and the menu ask for a category's label many times on every page; the labels of a
  // folder in a language are mapped once per process and given again, not mapped and frozen anew on every lookup.
  it("maps a folder's labels in a language once, and gives the same list again", () => {
    expect(taxonomyIn(CONTENT, "el")).toBe(taxonomyIn(CONTENT, "el"));
    expect(taxonomyIn(CONTENT, "en")).not.toBe(taxonomyIn(CONTENT, "el"));
    expect(categoryIn(CONTENT, "tiles", "el")).toBe(categoryIn(CONTENT, "tiles", "el"));
  });

  it("names the file and the field when the file fails its schema, and the folder when it has none", () => {
    expect(() => taxonomyIn(folder([{ id: "Tiles", label: { el: "Πλακάκια" }, subs: [] }]), "el")).toThrow(/taxonomy\/categories\.json/u);
    const empty = mkdtempSync(join(tmpdir(), "taxonomy-"));
    made.push(empty);
    expect(() => taxonomyIn(empty, "el")).toThrow(/taxonomy\/categories\.json/u);
  });
});
