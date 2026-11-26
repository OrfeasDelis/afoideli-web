// A listing's filters from what its items hold: every facet's options are the values the listed records actually hold,
// in the order they first appear, and a facet is offered only when the listing holds at least two values for it, as
// the content rules on filters require. Pure: the listings name the facets and give each item's options with their
// labels in the page's language, so the same records give the same filters in Greek and in English.
import type { FacetValues, FilterFacet, FilterOption } from "@/components/ui/FilterBar";

/** What one item of a listing holds for each facet, by facet id: its options, each with its label in the page's language. */
export type ItemOptions = Readonly<Record<string, readonly FilterOption[]>>;

/** A facet a listing may offer: its id (letters, digits and hyphens) and its name in the page's language. */
export interface FacetName {
  readonly id: string;
  readonly label: string;
}

/** The listing's facets, in the order named: each with the options its items hold, first appearance first; none with fewer than two. */
export function facetsFrom(names: readonly FacetName[], items: readonly ItemOptions[]): readonly FilterFacet[] {
  return names.flatMap(({ id, label }) => {
    const options = new Map<string, string>();
    for (const item of items) for (const option of item[id] ?? []) if (!options.has(option.id)) options.set(option.id, option.label);
    return options.size < 2 ? [] : [{ id, label, options: [...options].map(([optionId, optionLabel]) => ({ id: optionId, label: optionLabel })) }];
  });
}

/** The option ids an item holds for each facet, as FilterBar reads them. */
export function valuesFrom(options: ItemOptions): FacetValues {
  return Object.fromEntries(Object.entries(options).map(([facet, list]) => [facet, list.map((option) => option.id)]));
}

/** An option's id from the text it names: no accents, lower case, one sigma, single spaces; so «Matt Black» and «matt black» are one option. */
export function optionId(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("el").replace(/ς/gu, "σ").replace(/\s+/gu, " ").trim();
}

/** An option whose id is its text's (optionId) and whose label is the text as the record writes it. */
export function textOption(text: string): FilterOption {
  return { id: optionId(text), label: text };
}
