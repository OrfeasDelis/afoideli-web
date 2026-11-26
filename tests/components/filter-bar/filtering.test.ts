// components/ui/FilterBar/filtering.ts: the filter bar's filtering as pure functions, as the original design package
// describes it (design-system/vendor/components/FilterBar/README.md) and its bindFilters does (bundle.js). OR inside a
// facet and AND across facets; an option's count reflects the other facets, not its own; a facet is offered only when
// the listing holds at least two of its values; chips follow the facets' order, then the options'; A–Z sorts by name in
// the page's language and keeps the recommended order among equal names. The listing is made up for the test, its
// labels bracketed. No colour or font literal appears here: npm run verify scans tests too.
import { describe, expect, it } from "vitest";
import {
  checkListing,
  matches,
  NO_SELECTION,
  offeredFacets,
  optionCount,
  selectedOptions,
  selectionFor,
  sortEntries,
  visibleIds,
  withOption,
  withoutFacet,
  type FilterEntry,
  type FilterFacet,
} from "@/components/ui/FilterBar/filtering";

const BRAND: FilterFacet = {
  id: "brand",
  label: "[Brand]",
  options: [
    { id: "a", label: "[A]" },
    { id: "b", label: "[B]" },
    { id: "c", label: "[C, held by no item]" },
  ],
};

const USE: FilterFacet = {
  id: "use",
  label: "[Use]",
  options: [
    { id: "floor", label: "[Floors]" },
    { id: "wall", label: "[Walls]" },
    { id: "pool", label: "[Pools]" },
  ],
};

const ENTRIES: readonly FilterEntry[] = [
  { id: "one", name: "Kore", values: { brand: ["a"], use: ["floor", "wall"] } },
  { id: "two", name: "Ábside", values: { brand: ["a"], use: ["wall"] } },
  { id: "three", name: "crush", values: { brand: ["b"], use: ["floor"] } },
  { id: "four", name: "[no use]", values: { brand: ["b"] } },
];

const ids = (entries: readonly FilterEntry[]): readonly string[] => entries.map((entry) => entry.id);
const shown = (selection: Parameters<typeof visibleIds>[1]): readonly string[] => [...visibleIds(ENTRIES, selection)];

describe("matching a selection", () => {
  it("shows every item when nothing is ticked", () => {
    expect(shown(NO_SELECTION)).toEqual(["one", "two", "three", "four"]);
  });

  it("joins the options of one facet with OR", () => {
    expect(shown({ use: ["floor", "wall"] })).toEqual(["one", "two", "three"]);
  });

  it("joins facets with AND", () => {
    expect(shown({ brand: ["a"], use: ["floor"] })).toEqual(["one"]);
  });

  it("never matches an item that holds no value for a ticked facet", () => {
    expect(matches(ENTRIES[3], { use: ["floor", "wall", "pool"] })).toBe(false);
    expect(matches(ENTRIES[3], { brand: ["b"] })).toBe(true);
  });

  it("can leave one facet out, as an option's count does", () => {
    expect(matches(ENTRIES[2], { brand: ["a"], use: ["floor"] }, "brand")).toBe(true);
    expect(matches(ENTRIES[2], { brand: ["a"], use: ["floor"] })).toBe(false);
  });
});

describe("an option's count", () => {
  it("counts the items the other facets leave, that hold the option", () => {
    const selection = { brand: ["a"] };
    expect(optionCount(ENTRIES, selection, "brand", "b")).toBe(2);
    expect(optionCount(ENTRIES, selection, "use", "floor")).toBe(1);
    expect(optionCount(ENTRIES, selection, "use", "wall")).toBe(2);
    expect(optionCount(ENTRIES, selection, "use", "pool")).toBe(0);
  });

  it("is the number of items holding the option when nothing is ticked", () => {
    expect(optionCount(ENTRIES, NO_SELECTION, "brand", "a")).toBe(2);
    expect(optionCount(ENTRIES, NO_SELECTION, "brand", "c")).toBe(0);
  });
});

describe("changing the selection", () => {
  it("ticks options in the facet's own order and leaves the selection it was given as it was", () => {
    const first = withOption(NO_SELECTION, USE, "wall", true);
    const second = withOption(first, USE, "floor", true);
    expect(second).toEqual({ use: ["floor", "wall"] });
    expect(first).toEqual({ use: ["wall"] });
    expect(NO_SELECTION).toEqual({});
  });

  it("drops a facet once its last option is unticked, and ticking twice keeps one", () => {
    const ticked = withOption(withOption(NO_SELECTION, BRAND, "a", true), BRAND, "a", true);
    expect(ticked).toEqual({ brand: ["a"] });
    expect(withOption(ticked, BRAND, "a", false)).toEqual({});
  });

  it("refuses an option the facet does not have", () => {
    expect(() => withOption(NO_SELECTION, BRAND, "floor", true)).toThrow(/brand.*floor/);
  });

  it("clears one facet and keeps the others", () => {
    expect(withoutFacet({ brand: ["a"], use: ["wall"] }, "brand")).toEqual({ use: ["wall"] });
    expect(withoutFacet({ use: ["wall"] }, "brand")).toEqual({ use: ["wall"] });
  });
});

describe("a preset selection", () => {
  it("is read in the facets' option order", () => {
    expect(selectionFor({ use: ["wall", "floor"], brand: ["b"] }, [BRAND, USE])).toEqual({ brand: ["b"], use: ["floor", "wall"] });
    expect(selectionFor(NO_SELECTION, [BRAND, USE])).toEqual({});
  });

  it("refuses a facet the listing does not offer, and an option its facet does not have", () => {
    expect(() => selectionFor({ look: ["stone"] }, [BRAND, USE])).toThrow(/look/);
    expect(() => selectionFor({ use: ["roof"] }, [BRAND, USE])).toThrow(/use.*roof/);
  });
});

describe("the active filters", () => {
  it("follow the facets' order, then each facet's option order, whatever order they were ticked in", () => {
    const selection = withOption(withOption(withOption(NO_SELECTION, USE, "wall", true), BRAND, "b", true), USE, "floor", true);
    const chips = selectedOptions(selection, [BRAND, USE]).map(({ facet, option }) => `${facet.id}:${option.id}`);
    expect(chips).toEqual(["brand:b", "use:floor", "use:wall"]);
  });
});

describe("which facets are offered", () => {
  it("offers a facet only when the listing holds at least two of its values", () => {
    const single: FilterFacet = { ...BRAND, id: "single", options: [{ id: "a", label: "[A]" }, { id: "b", label: "[B]" }] };
    const entries: readonly FilterEntry[] = [
      { id: "x", name: "x", values: { brand: ["a"], single: ["a"] } },
      { id: "y", name: "y", values: { brand: ["b"], single: ["a"] } },
    ];
    expect(offeredFacets([BRAND, single], entries).map((facet) => facet.id)).toEqual(["brand"]);
  });

  it("counts only values that are options of the facet, and not the options that no item holds", () => {
    const entries: readonly FilterEntry[] = [
      { id: "x", name: "x", values: { use: ["floor", "[not an option]"] } },
      { id: "y", name: "y", values: { use: ["floor"] } },
    ];
    expect(offeredFacets([USE], entries)).toEqual([]);
    expect(offeredFacets([USE], ENTRIES)).toEqual([USE]);
  });
});

describe("sorting", () => {
  const collator = (locale: string): Intl.Collator => new Intl.Collator(locale, { sensitivity: "base" });

  it("keeps the recommended order, the listing's own", () => {
    expect(ids(sortEntries(ENTRIES, "recommended", collator("el")))).toEqual(["one", "two", "three", "four"]);
  });

  it("sorts A–Z by name, ignoring case and accents, and leaves the listing it was given as it was", () => {
    const listing = [...ENTRIES];
    expect(ids(sortEntries(listing, "az", collator("en")))).toEqual(["four", "two", "three", "one"]);
    expect(ids(listing)).toEqual(["one", "two", "three", "four"]);
  });

  it("keeps the recommended order among equal names", () => {
    const twins: readonly FilterEntry[] = [
      { id: "first", name: "Kore", values: {} },
      { id: "second", name: "kore", values: {} },
      { id: "third", name: "Alpha", values: {} },
    ];
    expect(ids(sortEntries(twins, "az", collator("el")))).toEqual(["third", "first", "second"]);
  });

  it("orders scripts as the page's language does: Greek names first on Greek pages, Latin first on English ones", () => {
    const mixed: readonly FilterEntry[] = [
      { id: "latin", name: "Zeta", values: {} },
      { id: "greek", name: "Άλφα", values: {} },
    ];
    expect(ids(sortEntries(mixed, "az", collator("el")))).toEqual(["greek", "latin"]);
    expect(ids(sortEntries(mixed, "az", collator("en")))).toEqual(["latin", "greek"]);
  });
});

describe("checking a listing", () => {
  it("accepts facets and items with ids of their own", () => {
    expect(() => checkListing([BRAND, USE], ENTRIES)).not.toThrow();
  });

  it("refuses two items with one id, which would show one card for two", () => {
    expect(() => checkListing([BRAND], [ENTRIES[0], { ...ENTRIES[1], id: "one" }])).toThrow(/item.*one/);
  });

  it("refuses two facets with one id, and two options of a facet with one id", () => {
    expect(() => checkListing([BRAND, { ...USE, id: "brand" }], ENTRIES)).toThrow(/facet.*brand/);
    const twice: FilterFacet = { ...BRAND, options: [...BRAND.options, { id: "a", label: "[A again]" }] };
    expect(() => checkListing([twice], ENTRIES)).toThrow(/option.*a/);
  });

  it("refuses a facet id the popover's address cannot carry: letters, digits and hyphens only", () => {
    expect(() => checkListing([{ ...BRAND, id: "brand:x" }], ENTRIES)).toThrow(/brand:x/);
    expect(() => checkListing([{ ...BRAND, id: "" }], ENTRIES)).toThrow(/facet/);
  });
});
