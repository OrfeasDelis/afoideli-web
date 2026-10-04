// The system's search as the tests of the Search port read it (step 1.9; Search README; bundle.js: norm, searchIndex,
// tpl.searchPanel, tpl.searchDrawer and bindSearch). The system matches a query against AfoiDeli.searchIndex(lang): the
// demo's collections, models and decors, the kitchen programme, the categories and the brands. The site's index holds
// brands, collections and products only (SITE_PLAN.md 2.11, getSearchIndex; step 3's SearchEntry), so the tests give
// both sides the same data: the system's index without its kitchen and category groups, the system's own entries
// otherwise. A page of the system's search is mounted with its behaviour (the shared mountSystemPage), typed into and
// keyed through as a visitor would, and read back as markup; close() ends its window and the timers in it.
import * as z from "zod";
import type { SearchEntry, SearchKind } from "@/components/ds/Search";
import {
  afoiDeli,
  mountSystemPage,
  registeredText,
  type Lang,
  type SystemPage,
  type SystemPrepare,
  type SystemRender,
} from "../../parity/component-parity.ts";

/** An entry of AfoiDeli.searchIndex: its group's title, the name, the line under it, a thumbnail and folded extra words. */
const SystemEntry = z.object({
  group: z.string().min(1),
  name: z.string().min(1),
  meta: z.string(),
  image: z.string().optional(),
  extra: z.string(),
});
export type SystemEntry = z.infer<typeof SystemEntry>;

const SystemIndex = z.array(SystemEntry);

/** The register's key of each result group the site's search has, by the kind of record it holds. */
const GROUP_KEYS: Readonly<Record<SearchKind, string>> = {
  brand: "template:searchPanel:groupBrands",
  collection: "template:searchPanel:groupCollections",
  product: "template:searchPanel:groupModels",
};
const KINDS: readonly SearchKind[] = ["brand", "collection", "product"];

/** A bundle's AfoiDeli.searchIndex, checked. */
function indexFunction(api: object): (lang: Lang) => readonly SystemEntry[] {
  const searchIndex: unknown = Reflect.get(api, "searchIndex");
  if (typeof searchIndex !== "function") throw new Error("AfoiDeli.searchIndex is not a function");
  return (lang) => SystemIndex.parse(Reflect.apply(searchIndex, api, [lang]));
}

/** The system's own fold for matching, AfoiDeli.norm: tonos and final sigma ignored, lower case. */
export function systemNorm(text: string): string {
  const norm: unknown = Reflect.get(afoiDeli, "norm");
  if (typeof norm !== "function") throw new Error("AfoiDeli.norm is not a function");
  const folded: unknown = Reflect.apply(norm, afoiDeli, [text]);
  if (typeof folded !== "string") throw new Error("AfoiDeli.norm returned no string");
  return folded;
}

/** The system's search index in lang, as bindSearch reads it. */
export function systemSearchIndex(lang: Lang): readonly SystemEntry[] {
  return indexFunction(afoiDeli)(lang);
}

/** The title of the result group that holds one kind of record, as the system writes it in lang. */
export function groupTitle(kind: SearchKind, lang: Lang): string {
  return registeredText(GROUP_KEYS[kind], lang);
}

/** The kind of record a system entry stands for on the site, or undefined for a group the site's search lacks. */
function kindOf(entry: SystemEntry, lang: Lang): SearchKind | undefined {
  return KINDS.find((kind) => groupTitle(kind, lang) === entry.group);
}

/** Whether the site's search has the system entry's group: brands, collections, and models and decors (products). */
export function isSiteEntry(entry: SystemEntry, lang: Lang): boolean {
  return kindOf(entry, lang) !== undefined;
}

/**
 * The system's index as the site's search takes it (SearchEntry): the entries of the three groups the site has, in the
 * system's order, each with the system's own words, its thumbnail or null, and "#" for its page, as the system links
 * every result.
 */
export function siteSearchIndex(lang: Lang): readonly SearchEntry[] {
  return systemSearchIndex(lang).flatMap((entry): SearchEntry[] => {
    const kind = kindOf(entry, lang);
    if (kind === undefined) return [];
    return [{ kind, name: entry.name, meta: entry.meta, href: "#", image: entry.image || null, extra: entry.extra }];
  });
}

/** The system's hint under an empty field, which the site leaves out until the client confirms it (DECISIONS.md 1.6). */
export function systemHint(lang: Lang): string {
  return registeredText("template:searchPanel:hint", lang);
}

/** A mounted page of the system's search. */
export interface SystemSearchPage {
  /** The search panel's markup (.ad-search), its field's value written into its value attribute. */
  panel(): string;
  /** Everything mounted, the drawer around the panel included, the field's value written as in panel(). */
  html(): string;
  /** Types the query into the field, as one input event. */
  type(query: string): void;
  /** Presses a key in the field. */
  key(key: string): void;
  /** Clicks the clear button. */
  clear(): void;
  close(): void;
}

/**
 * An element's markup with each field's current value written into its value attribute. A field typed into keeps its
 * value as a property; React also writes it into the attribute of a controlled field, the system does not. Both sides
 * of a comparison are read this way, so that the value counts once, as the visitor sees it.
 */
export function markupWithFieldValues(root: Element): string {
  const template = root.ownerDocument.createElement("template");
  template.innerHTML = root.outerHTML;
  const copy = template.content.firstElementChild;
  if (copy === null) throw new Error("The markup did not copy as an element");
  const values = [...root.querySelectorAll("input")].map((field) => field.value);
  copy.querySelectorAll("input").forEach((field, index) => field.setAttribute("value", values[index] ?? ""));
  return copy.outerHTML;
}

/**
 * The page's search on the site's groups of the system's index, and the scroll bindSearch asks for: it scrolls the
 * active option into view, and jsdom lays nothing out and has no scrollIntoView.
 */
const onSiteGroups: SystemPrepare = (api, window) => {
  const fullIndex = indexFunction(api);
  Reflect.set(api, "searchIndex", (indexLang: Lang) => fullIndex(indexLang).filter((entry) => isSiteEntry(entry, indexLang)));
  if (typeof window.HTMLElement.prototype.scrollIntoView !== "function") window.HTMLElement.prototype.scrollIntoView = () => undefined;
};

/** The page's search field; the page is closed when it has none, or another element. */
function searchField(page: SystemPage): HTMLInputElement {
  try {
    const input = page.find("[data-ad-search-input]");
    if (input instanceof page.window.HTMLInputElement) return input;
    throw new Error("The system's search field is not the input tpl.searchPanel writes");
  } catch (error) {
    page.close();
    throw error;
  }
}

/**
 * Mounts the system's markup (tpl.searchPanel or tpl.searchDrawer, which `markup` renders in the page's window) in a
 * page whose language is lang, with the search behaviour bound to the site's groups of the system's index.
 */
export function mountSystemSearch(lang: Lang, markup: (render: SystemRender) => string): SystemSearchPage {
  const page = mountSystemPage(lang, markup, onSiteGroups);
  const { window } = page;
  const input = searchField(page);
  return {
    panel: () => markupWithFieldValues(page.find(".ad-search")),
    html: () => markupWithFieldValues(page.find(":scope > *")),
    type: (query) => {
      input.value = query;
      input.dispatchEvent(new window.Event("input", { bubbles: true }));
    },
    key: (key) => {
      input.dispatchEvent(new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    },
    clear: () => page.click("[data-ad-search-clear]"),
    close: page.close,
  };
}
