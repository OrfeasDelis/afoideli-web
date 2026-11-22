// The templates' imports of the prototype's wiring (CLAUDE.md 5: "new code keeps templates free of components/prototype";
// round 17, wave 8, CN-12). components/floor-bath holds the templates and the shell, components/prototype the page wiring;
// the first two still import each other, but the list of templates that import components/prototype only shrinks: a pure
// helper moves out of components/prototype (the count and its unit, components/site/count-label.ts) and a template that
// needs it imports it from there. A template added to the list below fails this test: move what it needs instead.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const TEMPLATES = join(ROOT, "components", "floor-bath");

/** The templates that still import components/prototype, to leave this list one by one in the cleanup's second phase. */
const STILL_IMPORTING: readonly string[] = [
  "collection/HeadParts.tsx",
  "collection/ProductsSection.tsx",
  "collection/RangeSection.tsx",
  "collection/StandardLayout.tsx",
  "collection/fittings/FittingsLayout.tsx",
  "collection/kitchen/KitchenLayout.tsx",
  "collection/model.ts",
  "collection/shared/CollectionFoot.tsx",
  "collection/tile/TileLayout.tsx",
  "home/HomePage.tsx",
  "home/ShowroomsSection.tsx",
  "product/ProductSheet.tsx",
  "product/SheetTitle.tsx",
  "product/sheet-back.ts",
];

function sources(dir: string): readonly string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx?$/u.test(entry.name) ? [path] : [];
  });
}

const IMPORT = /from\s+["']@\/components\/prototype\//u;

describe("the templates' imports of components/prototype (CN-12)", () => {
  it("come from the listed templates alone, and never for the count and its unit", () => {
    const importing = sources(TEMPLATES)
      .filter((file) => IMPORT.test(readFileSync(file, "utf8")))
      .map((file) => relative(TEMPLATES, file).split(sep).join("/"))
      .sort();
    expect(importing).toEqual([...STILL_IMPORTING].sort());
    const counting = sources(TEMPLATES).filter((file) => /["']@\/components\/prototype\/count-label["']/u.test(readFileSync(file, "utf8")));
    expect(counting).toEqual([]);
  });
});
