// The demo listing's filters (step 1.10): the facets the FilterBar preview offers over the demo's collections and the
// option ids each collection holds, as bundle.js's facetConfig(lang) and facetsFor(collection) give them, read from the
// demo data and the site's messages instead of bundle.js, which the site never loads. tests/parity/demo-views.test.ts
// proves both equal the system's own, in both languages and for every demo collection.
import type { FacetValues, FilterFacet, FilterOption } from "@/components/ui/FilterBar";
import { brandName, type DemoData, type Lang } from "./data";
import { millimetres } from "./props/format-matrix";
import { interfaceWord } from "./words";

/** A demo collection, as facetsFor reads it. */
export type DemoCollection = DemoData["collections"][number];

/** The options of each facet, in facetConfig's order: brands by id, then dictionary keys, then thicknesses in mm. */
const BRANDS = ["kronos", "florim"] as const;
const LOOKS = ["stone", "terracotta"] as const;
const APPLICATIONS = ["floor", "wall", "outdoor", "pool", "worktop"] as const;
const FORMAT_GROUPS = ["slab", "tile", "small", "brick"] as const;
const THICKNESSES = ["6", "8", "8.5", "9", "12", "20"] as const;

/** Options named by a group of messages' dictionary: ds.<group>.<id>. */
function wordOptions(lang: Lang, group: string, ids: readonly string[]): readonly FilterOption[] {
  return ids.map((id) => ({ id, label: interfaceWord(lang, `${group}.${id}`) }));
}

/** The demo listing's five facets in lang, in facetConfig's order: brand, look, use, format, thickness. */
export function demoFacetConfig(lang: Lang): readonly FilterFacet[] {
  const label = (id: string): string => interfaceWord(lang, `facets.${id}`);
  return [
    { id: "brand", label: label("brand"), options: BRANDS.map((id) => ({ id, label: brandName(id) })) },
    { id: "look", label: label("look"), options: wordOptions(lang, "looks", LOOKS) },
    { id: "app", label: label("app"), options: wordOptions(lang, "apps", APPLICATIONS) },
    { id: "group", label: label("group"), options: wordOptions(lang, "groups", FORMAT_GROUPS) },
    { id: "thk", label: label("thk"), options: THICKNESSES.map((id) => ({ id, label: millimetres(id, lang) })) },
  ];
}

/** The option ids a demo collection holds for each facet, as facetsFor gives them. */
export function demoFacetValues(collection: DemoCollection): FacetValues {
  return {
    brand: [collection.brand],
    look: collection.look ? [collection.look] : [],
    app: collection.applications ?? [],
    thk: (collection.thickness ?? []).map(String),
    group: collection.formatGroups ?? [],
  };
}
