// The templates' imports of the page wiring. components/templates and components/shell hold the templates and the
// shell, components/pages the page wiring; new code keeps the templates free of components/pages, so that the templates
// stay a layer below the wiring rather than knotted with it. The templates listed below import components/pages, and
// the list may only shrink: a pure helper moves out of components/pages (as the count and its unit did, to
// components/site/count-label.ts) and a template that needs it imports it from there. A template added to the list
// fails this test, and so does a listed one that imports none of it: move what it needs instead.
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const COMPONENTS = join(ROOT, "components");
const TEMPLATES = [join(COMPONENTS, "templates"), join(COMPONENTS, "shell")];

/** The templates that import components/pages; each leaves this list once what it imports has moved out. */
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

const IMPORT = /from\s+["']@\/components\/pages\//u;

describe("the templates' imports of components/pages (CN-12)", () => {
  it("come from the listed templates alone, and never for the count and its unit", () => {
    const importing = TEMPLATES.flatMap(sources)
      .filter((file) => IMPORT.test(readFileSync(file, "utf8")))
      .map((file) => relative(COMPONENTS, file).split(sep).join("/"))
      .sort();
    expect(importing).toEqual([...STILL_IMPORTING].sort());
    const counting = TEMPLATES.flatMap(sources).filter((file) => /["']@\/components\/pages\/count-label["']/u.test(readFileSync(file, "utf8")));
    expect(counting).toEqual([]);
  });
});
