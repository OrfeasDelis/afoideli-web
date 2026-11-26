// components/ui/Search/search-index.ts, the search panel's index: which entries a query finds, and how they are
// grouped, as the original design package's Search describes it (design-system/vendor/components/Search/README.md)
// and its bindSearch does (bundle.js). Every token of the folded query must appear in the folded name, line and extra
// words of an entry; at most twelve entries are shown, in the index's order, grouped by kind in the order the kinds
// first appear among them. Checked against the original's own search, typed into in both languages, on the same data
// (system-search.ts: the original's index without the groups the site lacks). The site's own search fields match
// through lib/search (tests/search). No colour or font literal appears here: npm run verify scans tests too.
import { JSDOM } from "jsdom";
import { afterAll, describe, expect, it } from "vitest";
import {
  findEntries,
  groupEntries,
  MAX_RESULTS,
  prepareSearchIndex,
  type SearchEntry,
} from "@/components/ui/Search/search-index";
import { queryTokens } from "@/components/ui/Search/search-text";
import { LANGS, type Lang } from "../../parity/component-parity.ts";
import { groupTitle, mountSystemSearch, siteSearchIndex, type SystemSearchPage } from "./system-search.ts";

/**
 * Queries in each language: accents left out, a brand, two words, a type, capitals, nothing to find, and some that find
 * more than twelve. A capital Σ at the end of a word is left out here: the original finds nothing for it
 * (search-text.test.ts).
 */
const QUERIES: Readonly<Record<Lang, readonly string[]>> = {
  el: ["πετρα", "Πέτρας", "kronos", "florim", "pierre vive", "pierre  vestige", "νιπτηρας", "ΝΙΠΤΉΡΕ", "ψηφιδωτο", "Calacatta", "e", " kore "],
  en: ["stone", "kronos", "Florim", "pierre vive", "washbasin", "mosaic", "decorative tile", "Calacatta", "a"],
};

/** What the original's search shows for a query: each group's title, and the name and line of each result. */
interface Shown {
  readonly groups: readonly string[];
  readonly results: readonly string[];
}

function shownBy(html: string): Shown {
  const panel = JSDOM.fragment(html);
  return {
    groups: [...panel.querySelectorAll(".ad-search__group")].map((group) => group.getAttribute("aria-label") ?? ""),
    results: [...panel.querySelectorAll(".ad-search__option")].map(
      (option) => `${option.querySelector(".ad-search__name")?.textContent ?? ""} | ${option.querySelector(".ad-search__meta")?.textContent ?? ""}`,
    ),
  };
}

const pages = new Map<Lang, SystemSearchPage>();

/** The original's search in lang, mounted once per language and typed into for each query. */
function systemShows(lang: Lang, query: string): Shown {
  const page = pages.get(lang) ?? mountSystemSearch(lang, (render) => render("searchPanel", { lang }));
  pages.set(lang, page);
  page.type(query);
  return shownBy(page.panel());
}

afterAll(() => {
  for (const page of pages.values()) page.close();
});

const describeResult = (entry: SearchEntry): string => `${entry.name} | ${entry.meta}`;

describe.each(LANGS)("finding entries in %s", (lang) => {
  const prepared = prepareSearchIndex(siteSearchIndex(lang));

  it.each(QUERIES[lang])("finds and groups what the original design package's search shows for «%s», in its order", (query) => {
    const groups = groupEntries(findEntries(prepared, queryTokens(query)));
    const shown = systemShows(lang, query);
    expect(groups.map((group) => groupTitle(group.kind, lang))).toEqual(shown.groups);
    expect(groups.flatMap((group) => group.entries).map(describeResult)).toEqual(shown.results);
  });
});

describe("findEntries", () => {
  const prepared = prepareSearchIndex(siteSearchIndex("el"));

  it("finds nothing without a token", () => {
    expect(findEntries(prepared, [])).toEqual([]);
  });

  it("shows at most twelve entries, the first twelve that match", () => {
    const tokens = queryTokens("kronos");
    const matching = prepared.filter(({ haystack }) => haystack.includes(tokens[0] ?? "")).map(({ entry }) => entry);
    expect(MAX_RESULTS).toBe(12);
    expect(matching.length).toBeGreaterThan(MAX_RESULTS);
    expect(findEntries(prepared, tokens)).toEqual(matching.slice(0, MAX_RESULTS));
  });

  it("finds an entry by its extra words, which the index may give unfolded", () => {
    const entry: SearchEntry = { kind: "product", name: "Highline", meta: "Kronos", href: "/products/highline", image: null, extra: "Νιπτήρας με ΈΠΙΠΛΟ" };
    const found = findEntries(prepareSearchIndex([entry]), queryTokens("επιπλο νιπτηρας"));
    expect(found).toEqual([entry]);
  });

  it("finds with a capital Σ at the end of a word what the small letters find", () => {
    expect(findEntries(prepared, queryTokens("ΝΙΠΤΗΡΑΣ"))).toEqual(findEntries(prepared, queryTokens("νιπτηρας")));
    expect(findEntries(prepared, queryTokens("ΝΙΠΤΗΡΑΣ"))).not.toEqual([]);
  });
});

describe("groupEntries", () => {
  const entry = (kind: SearchEntry["kind"], name: string): SearchEntry => ({ kind, name, meta: "", href: "#", image: null, extra: "" });

  it("groups by kind in the order the kinds first appear, each with the position of its first entry", () => {
    const found = [entry("collection", "A"), entry("product", "B"), entry("collection", "C"), entry("brand", "D")];
    expect(groupEntries(found)).toEqual([
      { kind: "collection", start: 0, entries: [found[0], found[2]] },
      { kind: "product", start: 2, entries: [found[1]] },
      { kind: "brand", start: 3, entries: [found[3]] },
    ]);
  });

  it("has no group for no entry", () => {
    expect(groupEntries([])).toEqual([]);
  });
});
