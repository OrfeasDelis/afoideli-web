// The FilterBar's filtering, as pure functions over the listing (step 1.9; SITE_PLAN.md 3.3 and 3.9; FilterBar README;
// bundle.js bindFilters). The listing is already rendered: these decide which of its items show, what each option
// would leave, and in which order the items stand. OR inside a facet, AND across facets; an option's count reflects
// the other facets, so ticking it never contradicts its own number; a facet is offered only when the listing holds at
// least two of its values. Nothing here keeps state: a selection is replaced, never changed.

/** One option of a facet: the value items hold, and its label in the page's language. */
export interface FilterOption {
  readonly id: string;
  readonly label: string;
}

/** A facet, such as brand or collection, with its options in the order its popover lists them. */
export interface FilterFacet {
  /** Letters, digits and hyphens: it names the facet's popover. */
  readonly id: string;
  readonly label: string;
  readonly options: readonly FilterOption[];
}

/** The option ids an item holds, by facet id. An item with no value for a facet matches none of its options. */
export type FacetValues = Readonly<Record<string, readonly string[] | undefined>>;

/** What the filters read of an item of the listing. */
export interface FilterEntry {
  /** Unique in the listing. */
  readonly id: string;
  /** The A–Z key: the name the item's card shows. */
  readonly name: string;
  readonly values: FacetValues;
}

/** The ticked options by facet id, each list in its facet's option order; a facet with none ticked is absent. */
export type FilterSelection = Readonly<Record<string, readonly string[] | undefined>>;

/** The two orders the sort offers: the listing's own (the content's order, never popularity) and A–Z. */
export type SortOrder = "recommended" | "az";

/** A ticked option with its facet: one active-filter chip. */
export interface SelectedOption {
  readonly facet: FilterFacet;
  readonly option: FilterOption;
}

/** Nothing ticked, as every listing starts: filters keep no state in the address (SITE_PLAN.md 3.9). */
export const NO_SELECTION: FilterSelection = Object.freeze({});

/** A facet is worth offering from this many distinct values in the listing (SITE_PLAN.md 3.3, the system's rule). */
const MIN_FACET_VALUES = 2;

/** A facet's id names its popover (usePopoverGroup), which takes letters, digits and hyphens. */
const FACET_ID = /^[A-Za-z0-9-]+$/;

/** Whether the item holds one of the ticked options of every facet, leaving out `skipFacet` when it is given. */
export function matches(entry: FilterEntry, selection: FilterSelection, skipFacet?: string): boolean {
  return Object.entries(selection).every(([facetId, ticked]) => {
    if (facetId === skipFacet || ticked === undefined || ticked.length === 0) return true;
    return (entry.values[facetId] ?? []).some((value) => ticked.includes(value));
  });
}

/** The ids of the items the selection leaves, in the listing's order. */
export function visibleIds(entries: readonly FilterEntry[], selection: FilterSelection): ReadonlySet<string> {
  return new Set(entries.filter((entry) => matches(entry, selection)).map((entry) => entry.id));
}

/** How many items the option would leave: those the other facets leave that hold it. */
export function optionCount(entries: readonly FilterEntry[], selection: FilterSelection, facetId: string, optionId: string): number {
  return entries.filter((entry) => matches(entry, selection, facetId) && (entry.values[facetId] ?? []).includes(optionId)).length;
}

/** Whether the option is ticked. */
export function isTicked(selection: FilterSelection, facetId: string, optionId: string): boolean {
  return selection[facetId]?.includes(optionId) ?? false;
}

/** The selection with one option ticked or unticked; the facet's list keeps the facet's option order. */
export function withOption(selection: FilterSelection, facet: FilterFacet, optionId: string, ticked: boolean): FilterSelection {
  if (!facet.options.some((option) => option.id === optionId)) {
    throw new Error(`The facet ${facet.id} has no option ${optionId}`);
  }
  const others = withoutFacet(selection, facet.id);
  const options = facet.options
    .map((option) => option.id)
    .filter((id) => (id === optionId ? ticked : isTicked(selection, facet.id, id)));
  return options.length === 0 ? others : { ...others, [facet.id]: options };
}

/** The selection without any option of one facet, as its popover's «Επαναφορά» leaves it. */
export function withoutFacet(selection: FilterSelection, facetId: string): FilterSelection {
  return Object.fromEntries(Object.entries(selection).filter(([id]) => id !== facetId));
}

/**
 * A preset selection (a preview's applied listing) read against the facets offered, in their option order; throws on
 * a facet the listing does not offer or an option its facet does not have, which a page could never tick.
 */
export function selectionFor(selection: FilterSelection, facets: readonly FilterFacet[]): FilterSelection {
  return Object.entries(selection).reduce<FilterSelection>((result, [facetId, options]) => {
    const facet = facets.find((candidate) => candidate.id === facetId);
    if (facet === undefined) throw new Error(`The selection names the facet ${facetId}, which the listing does not offer`);
    return (options ?? []).reduce((next, optionId) => withOption(next, facet, optionId, true), result);
  }, NO_SELECTION);
}

/** The ticked options, as the chips show them: in the facets' order, then each facet's option order. */
export function selectedOptions(selection: FilterSelection, facets: readonly FilterFacet[]): readonly SelectedOption[] {
  return facets.flatMap((facet) =>
    facet.options.filter((option) => isTicked(selection, facet.id, option.id)).map((option) => ({ facet, option })),
  );
}

/** The facets worth offering: those of which the listing holds at least two values, in the order given. */
export function offeredFacets(facets: readonly FilterFacet[], entries: readonly FilterEntry[]): readonly FilterFacet[] {
  return facets.filter((facet) => {
    const options = new Set(facet.options.map((option) => option.id));
    const held = new Set(entries.flatMap((entry) => entry.values[facet.id] ?? []).filter((value) => options.has(value)));
    return held.size >= MIN_FACET_VALUES;
  });
}

/**
 * The items in the chosen order: the listing's own, or A–Z by name with the page language's collator. Equal names keep
 * the listing's order. The list given is left as it is.
 */
export function sortEntries<T extends FilterEntry>(entries: readonly T[], order: SortOrder, collator: Intl.Collator): readonly T[] {
  if (order === "recommended") return entries;
  return [...entries].sort((first, second) => collator.compare(first.name, second.name));
}

/** The first value that occurs twice, or undefined; one pass, since FilterBar checks its listing on every render. */
function repeated(values: readonly string[]): string | undefined {
  const seen = new Set<string>();
  for (const value of values) {
    if (seen.has(value)) return value;
    seen.add(value);
  }
  return undefined;
}

/**
 * Throws, naming what is wrong, unless every item and every facet has an id of its own, the options of each facet
 * too, and every facet id can name a popover. A listing that breaks these would show one card for two items, or tick
 * two options at once.
 */
export function checkListing(facets: readonly FilterFacet[], entries: readonly FilterEntry[]): void {
  const item = repeated(entries.map((entry) => entry.id));
  if (item !== undefined) throw new Error(`Two items of the listing share the id ${item}`);
  const facet = repeated(facets.map((candidate) => candidate.id));
  if (facet !== undefined) throw new Error(`Two facets share the id ${facet}`);
  for (const { id, options } of facets) {
    if (!FACET_ID.test(id)) throw new Error(`The facet id "${id}" may hold letters, digits and hyphens only`);
    const option = repeated(options.map((candidate) => candidate.id));
    if (option !== undefined) throw new Error(`Two options of the facet ${id} share the id ${option}`);
  }
}
