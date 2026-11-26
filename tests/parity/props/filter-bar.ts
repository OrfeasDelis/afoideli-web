// The original design package's filtered listing, to compare FilterBar with. The original has no template for a
// listing: its FilterBar preview builds one (listing() in preview.html), a box holding tpl.filterBar, a grid of the
// demo collections with their facets and rank, and the empty state; bindFilters then writes the counts as the page
// loads. systemListing builds that box in either language (the preview writes Greek only, and widens its grid to fit
// its frame, which withoutPreviewColumns undoes); FilterBar.test.tsx proves the two equal in Greek. The props adapter,
// with the demo listing's facets, is components/ds-preview/demo/props/filter-bar.ts; the site's deliberate differences
// from the listing are in site-markup.ts. No colour or font literal appears here: npm run verify scans tests too.
import type { DemoCollection } from "@/components/ds-preview/demo/facets";
import type { SheetOptions } from "@/components/ds-preview/demo/props/filter-bar";
import {
  demo,
  editMarkup,
  mountSystemPage,
  systemWord,
  type AfoiDeliApi as SystemApi,
  type Lang,
} from "../component-parity.ts";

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

/** The FilterBar preview's empty state (listing() in preview.html), in lang: the original's words and a visit link. */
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
 * the grid of collection cards with their facets and rank, and the empty state. The grid keeps the original grid's own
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

/** What a test does to the original's mounted listing, through the DOM of the original's own window. */
export type SystemAction = (box: Element) => void;

/** The first element the selector finds in the box; throws, naming the selector, when there is none. */
function find<E extends Element>(box: Element, selector: string): E {
  const element = box.querySelector<E>(selector);
  if (element === null) throw new Error(`Nothing in the system's listing matches ${selector}`);
  return element;
}

/** Fires a bubbling event of the original's own window on its element, as the preview's tick() does. */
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
 * The original's listing mounted in a page of its own (mountSystemPage) and initialised, after the actions: the markup
 * of the box's content, or of the part `read` picks. The page is closed, with its listeners, before this returns.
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
 * to fit the preview's frame, where a page keeps the original grid's own columns. Throws unless the grid's style is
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
