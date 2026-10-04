// tpl.filterBar's arguments as FilterBar's props, and the system's filtered listing to compare it with (step 1.9). The
// template takes the facets (AfoiDeli.facetConfig: the demo listing's five) and two preview options for the sheet;
// FilterBar also takes the listing it filters, already rendered: each item's card, the values it holds for each facet
// and its name for A–Z, with the words of its count and of its empty state. The system has no template for a listing:
// its FilterBar preview builds one (listing() in preview.html), a box holding tpl.filterBar, a grid of the demo
// collections with their facets and rank, and the empty state; bindFilters then writes the counts as the page loads.
// systemListing builds that box in either language (the preview writes Greek only, and widens its grid to fit its
// frame, which withoutPreviewColumns undoes); FilterBar.test.tsx proves the two equal in Greek. The site's documented
// differences from the listing are in site-markup.ts. No colour or font literal appears here: npm run verify scans tests
// too.
import { createElement } from "react";
import * as z from "zod";
import { CollectionCard } from "@/components/ds/CollectionCard";
import type { FilterBarProps, FilterFacet, FilterItem } from "@/components/ds/FilterBar";
import {
  afoiDeli,
  demo,
  editMarkup,
  MESSAGES,
  mountSystemPage,
  systemWord,
  type AfoiDeliApi as SystemApi,
} from "../component-parity.ts";
import { collectionCardProps } from "./collection-card.ts";
import { Lang } from "./schemas.ts";

type DemoCollection = (typeof demo.collections)[number];

/** The system's Facet (components/index.d.ts), as facetConfig gives it and FilterBar takes it. */
const Facets = z.array(
  z.object({ id: z.string(), label: z.string(), options: z.array(z.object({ id: z.string(), label: z.string() })) }),
);

/** What facetsFor gives for a collection: the option ids it holds, by facet. */
const FacetValues = z.record(z.string(), z.array(z.string()));

const FilterBarArgs = z.tuple([
  z.strictObject({ lang: Lang, facets: z.unknown(), inlineSheet: z.boolean().optional(), sheetOpen: z.boolean().optional() }),
]);

/** The demo listing's facets in lang, as FilterBar takes them. */
export function demoFacets(lang: Lang): readonly FilterFacet[] {
  return Facets.parse(afoiDeli.facetConfig(lang));
}

/** The facets given as the template would take them, checked as FilterBar takes them. */
export function facetsOf(facets: unknown): readonly FilterFacet[] {
  return Facets.parse(facets);
}

/** The options the FilterBar preview gives each card (listing() in preview.html); facets and rank feed bindFilters. */
function cardOptions(lang: Lang, collection: DemoCollection, rank: number): Record<string, unknown> {
  return { lang, facets: afoiDeli.facetsFor(collection), rank, eager: true, swatches: false };
}

/** The listing's items as FilterBar takes them: each collection's card, the values it holds and its name, in order. */
export function listingItems(lang: Lang, collections: readonly DemoCollection[] = demo.collections): readonly FilterItem[] {
  return collections.map((collection, rank) => ({
    id: collection.id,
    name: collection.name,
    values: FacetValues.parse(afoiDeli.facetsFor(collection)),
    card: createElement(CollectionCard, collectionCardProps([collection, cardOptions(lang, collection, rank)])),
  }));
}

/** FilterBar's props over a listing of demo collections, with the words the collections index would give it. */
export function listingProps(
  lang: Lang,
  facets: readonly FilterFacet[],
  collections: readonly DemoCollection[] = demo.collections,
): FilterBarProps {
  const { ds } = MESSAGES[lang];
  return {
    facets,
    items: listingItems(lang, collections),
    grid: "collections",
    countUnit: { one: ds.collection1, other: ds.collections },
    emptyTitle: ds.emptyTitle,
    visitHref: "#",
  };
}

/** The sheet's preview options of tpl.filterBar's arguments: the system's inlineSheet and sheetOpen. */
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

/** What a listing is built from: the facets as the template takes them, the collections, and the sheet's options. */
export interface ListingOptions extends SheetOptions {
  readonly facets?: unknown;
  readonly collections?: readonly DemoCollection[];
  /** Builds the bar from tpl.filterSheet alone, with this id, as tpl.filterSheet's fixtures call it. */
  readonly sheetOnly?: string;
}

function template(api: SystemApi, name: string, ...args: readonly unknown[]): string {
  const html = api.tpl[name]?.(...args);
  if (typeof html !== "string") throw new Error(`AfoiDeli.tpl.${name} did not render markup`);
  return html;
}

/** The FilterBar preview's empty state (listing() in preview.html), in lang: the system's words and a visit link. */
function systemEmptyState(api: SystemApi, lang: Lang): string {
  const word = (key: string): string => api.esc(systemWord(lang, key));
  return (
    `<div class="ad-empty" data-ad-empty hidden style="margin-top:24px"><h3 class="ad-h3">${word("emptyTitle")}</h3>` +
    `<p class="ad-body-sm ad-measure">${word("emptyBody")}</p><div class="ad-btnrow">` +
    `<button type="button" class="ad-btn ad-btn--secondary" data-ad-clear>${word("clearAll")}</button>` +
    `<a class="ad-btn ad-btn--ghost" href="#">${api.icon("calendar")}<span>${word("visit")}</span></a></div></div>`
  );
}

/**
 * The FilterBar preview's listing in lang, before AfoiDeli.init: the box, tpl.filterBar (or tpl.filterSheet alone),
 * the grid of collection cards with their facets and rank, and the empty state. The grid keeps the system grid's own
 * columns, with the margin the preview and the category page give it.
 */
export function systemListing(api: SystemApi, lang: Lang, options: ListingOptions = {}): string {
  const config = { lang, facets: options.facets ?? api.facetConfig(lang), inlineSheet: options.inlineSheet, sheetOpen: options.sheetOpen };
  const bar = options.sheetOnly === undefined ? template(api, "filterBar", config) : template(api, "filterSheet", config, options.sheetOnly);
  const cards = (options.collections ?? demo.collections).map((collection, rank) =>
    template(api, "collectionCard", collection, { lang, facets: api.facetsFor(collection), rank, eager: true, swatches: false }),
  );
  return (
    `<div data-ad-filters data-lang="${lang}">${bar}` +
    `<div class="ad-grid ad-grid--collections" style="margin-top:24px" data-ad-items>${cards.join("")}</div>` +
    `${systemEmptyState(api, lang)}</div>`
  );
}

/** What a test does to the system's mounted listing, through the system's own DOM. */
export type SystemAction = (box: Element) => void;

/** The first element the selector finds in the box; throws, naming the selector, when there is none. */
function find<E extends Element>(box: Element, selector: string): E {
  const element = box.querySelector<E>(selector);
  if (element === null) throw new Error(`Nothing in the system's listing matches ${selector}`);
  return element;
}

/** Fires a bubbling event of the system's own window on its element, as the preview's tick() does. */
function fire(target: Element, type: string): void {
  const view = target.ownerDocument.defaultView;
  if (view === null) throw new Error("The system's element has no window");
  target.dispatchEvent(new view.Event(type, { bubbles: true }));
}

/** Where a box is ticked: in its facet's popover (the bar) or in the sheet. */
export interface TickOptions {
  readonly ticked?: boolean;
  readonly place?: "bar" | "sheet";
}

/** Ticks or unticks an option in the popovers (the bar) or the sheet, as the preview's tick() does: checked, change. */
export function tick(facet: string, option: string, { ticked = true, place = "bar" }: TickOptions = {}): SystemAction {
  return (box) => {
    const scope = place === "bar" ? ".ad-filterbar__facets" : ".ad-drawer";
    const input = find<HTMLInputElement>(box, `${scope} input[data-facet="${facet}"][value="${option}"]`);
    input.checked = ticked;
    fire(input, "change");
  };
}

/** Clicks the first element the selector finds, as a visitor's click reaches bindGlobal and bindFilters. */
export function click(selector: string): SystemAction {
  return (box) => find<HTMLElement>(box, selector).click();
}

/** Chooses a sort order in the select: its value, then change. */
export function sortBy(value: "rec" | "az"): SystemAction {
  return (box) => {
    const select = find<HTMLSelectElement>(box, "select");
    select.value = value;
    fire(select, "change");
  };
}

/**
 * The system's listing mounted in a page of its own (mountSystemPage) and initialised, after the actions: the markup of
 * the box's content, or of the part `read` picks. The page is closed, with its listeners, before this returns.
 */
export function mountedListing(
  lang: Lang,
  options: ListingOptions = {},
  actions: readonly SystemAction[] = [],
  read: (box: Element) => string = (box) => box.innerHTML,
): string {
  const page = mountSystemPage(lang, (_render, api) => systemListing(api, lang, options));
  try {
    const box = page.find("[data-ad-filters]");
    actions.forEach((act) => act(box));
    return read(box);
  } finally {
    page.close();
  }
}

/**
 * The FilterBar preview's listing without its widened grid: listing() sets the grid's --ad-cols (five, three or one)
 * to fit the preview's frame, where a page keeps the system grid's own columns. Throws unless the grid's style is
 * exactly that override, then the listing's margin.
 */
export function withoutPreviewColumns(html: string): string {
  return editMarkup(html, (fragment) => {
    const grid = fragment.querySelector(".ad-grid");
    const style = grid?.getAttribute("style") ?? "";
    if (grid === null || !/^--ad-cols:\d+;margin-top:24px$/.test(style)) {
      throw new Error(`Expected the preview's grid with its --ad-cols override, found ${JSON.stringify(style)}`);
    }
    grid.setAttribute("style", "margin-top:24px");
  });
}
