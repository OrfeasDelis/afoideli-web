// The templates' imports of the prototype's wiring (CLAUDE.md 5: "new code keeps templates free of components/prototype";
// round 17, wave 8, CN-12). components/templates and components/shell hold the templates and the shell,
// components/prototype the page wiring; the templates and the page wiring still import each other, but the list of
// templates that import components/prototype only shrinks: a pure helper moves out of components/prototype (the count and
// its unit, components/site/count-label.ts) and a template that needs it imports it from there. A template added to the
// list below fails this test: move what it needs instead.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const COMPONENTS = join(ROOT, "components");
const TEMPLATES = [join(COMPONENTS, "templates"), join(COMPONENTS, "shell")];

/** The templates that still import components/prototype, to leave this list one by one in the cleanup's second phase. */
const STILL_IMPORTING: readonly string[] = [
  "templates/collection/HeadParts.tsx",
  "templates/collection/ProductsSection.tsx",
  "templates/collection/RangeSection.tsx",
  "templates/collection/StandardLayout.tsx",
  "templates/collection/fittings/FittingsLayout.tsx",
  "templates/collection/kitchen/KitchenLayout.tsx",
  "templates/collection/model.ts",
  "templates/collection/shared/CollectionFoot.tsx",
  "templates/collection/tile/TileLayout.tsx",
  "templates/home/HomePage.tsx",
  "templates/home/ShowroomsSection.tsx",
  "templates/product/ProductSheet.tsx",
  "templates/product/SheetTitle.tsx",
  "templates/product/sheet-back.ts",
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
    const importing = TEMPLATES.flatMap(sources)
      .filter((file) => IMPORT.test(readFileSync(file, "utf8")))
      .map((file) => relative(COMPONENTS, file).split(sep).join("/"))
      .sort();
    expect(importing).toEqual([...STILL_IMPORTING].sort());
    const counting = TEMPLATES.flatMap(sources).filter((file) => /["']@\/components\/prototype\/count-label["']/u.test(readFileSync(file, "utf8")));
    expect(counting).toEqual([]);
  });
});
