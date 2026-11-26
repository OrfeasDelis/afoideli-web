// tpl.filterBar's arguments as FilterBar's props. The template takes the facets (the package's facetConfig: the demo
// listing's five, facets.ts) and two preview options for the sheet; FilterBar also takes the listing it filters,
// already rendered: each item's card, the values it holds for each facet (facetsFor) and its name for A–Z, with the
// words of its count and of its empty state. The package has no template for a listing: its FilterBar preview builds
// one (listing() in preview.html), a grid of the demo collections with their facets and rank, each card loaded eagerly
// and without its colour strip, as here.
import { createElement } from "react";
import * as z from "zod";
import { CollectionCard } from "@/components/ui/CollectionCard";
import type { FilterBarProps, FilterFacet, FilterItem } from "@/components/ui/FilterBar";
import { demo, type Lang } from "../data";
import { demoFacetConfig, demoFacetValues, type DemoCollection } from "../facets";
import { Lang as LangOption } from "../schemas";
import { interfaceWord } from "../words";
import { collectionCardProps } from "./collection-card";

/** The package's Facet (design-system/vendor/components/index.d.ts), as facetConfig gives it and FilterBar takes it. */
const Facets = z.array(
  z.object({ id: z.string(), label: z.string(), options: z.array(z.object({ id: z.string(), label: z.string() })) }),
);

const FilterBarArgs = z.tuple([
  z.strictObject({ lang: LangOption, facets: z.unknown(), inlineSheet: z.boolean().optional(), sheetOpen: z.boolean().optional() }),
]);

/** The demo listing's facets in lang, as FilterBar takes them. */
export function demoFacets(lang: Lang): readonly FilterFacet[] {
  return demoFacetConfig(lang);
}

/** The facets given as the template would take them, checked as FilterBar takes them. */
export function facetsOf(facets: unknown): readonly FilterFacet[] {
  return Facets.parse(facets);
}

/** The options the FilterBar preview gives each card (listing() in preview.html): eager, without the colour strip. */
function cardOptions(lang: Lang): Record<string, unknown> {
  return { lang, eager: true, swatches: false };
}

/** The listing's items as FilterBar takes them: each collection's card, the values it holds and its name, in order. */
export function listingItems(lang: Lang, collections: readonly DemoCollection[] = demo.collections): readonly FilterItem[] {
  return collections.map((collection) => ({
    id: collection.id,
    name: collection.name,
    values: demoFacetValues(collection),
    card: createElement(CollectionCard, collectionCardProps([collection, cardOptions(lang)])),
  }));
}

/** FilterBar's props over a listing of demo collections, with the words the collections index would give it. */
export function listingProps(
  lang: Lang,
  facets: readonly FilterFacet[],
  collections: readonly DemoCollection[] = demo.collections,
): FilterBarProps {
  return {
    facets,
    items: listingItems(lang, collections),
    grid: "collections",
    countUnit: { one: interfaceWord(lang, "collection1"), other: interfaceWord(lang, "collections") },
    emptyTitle: interfaceWord(lang, "emptyTitle"),
    visitHref: "#",
  };
}

/** The sheet's preview options of tpl.filterBar's arguments: the package's inlineSheet and sheetOpen. */
export interface SheetOptions {
  readonly inlineSheet?: boolean;
  readonly sheetOpen?: boolean;
}

/** The language, the facets and the sheet's options of one call of tpl.filterBar(cfg) or tpl.filterSheet(cfg, id). */
export function filterBarConfig(args: readonly unknown[]): { readonly lang: Lang; readonly facets: unknown } & SheetOptions {
  const [config] = FilterBarArgs.parse(args.slice(0, 1));
  return config;
}

/** FilterBar's props for one call of tpl.filterBar({ lang, facets, inlineSheet, sheetOpen }), over the demo listing. */
export function filterBarProps(args: readonly unknown[]): FilterBarProps {
  const { lang, facets, inlineSheet, sheetOpen } = filterBarConfig(args);
  return { ...listingProps(lang, facetsOf(facets)), inlineSheet, sheetOpen };
}
