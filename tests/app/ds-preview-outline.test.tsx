// Step 1.10: each preview page names what its system preview names, in the same order (SITE_PLAN.md 4.4, Done-when:
// every difference from the system is recorded in that file). A preview's outline is the titles of its demonstrations
// (.ad-demo-title), the labels of the states it documents (.ad-state__label) and the labels of its device frames
// (.ad-frame__label). The system's own preview (design-system/vendor/components/<Name>/preview.html) runs in jsdom after
// bundle.js (tests/parity/previews.ts) and the page renders as the server renders it, in each language. The system's
// outline is edited only by the differences SITE_PLAN.md 4.7 records, listed below, and must then equal the page's:
// a page that loses a section, a state or a stress case, gains one, or retitles one fails here. Each edit throws when
// the system's outline no longer holds what it changes, so the list cannot go stale. tests/app/filter-bar-preview.test.tsx
// adds the gaps above the FilterBar page's titles. No colour or font literal appears here: npm run verify scans this
// file too.
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { languageName } from "@/components/ds-preview/parts";
import { findPreview, PREVIEWS, type PreviewName } from "../../components/ds-preview/index.ts";
import { routing, type Locale } from "../../i18n/routing.ts";
import { renderPreview } from "../parity/previews.ts";
import { renderReact } from "../parity/render-react.tsx";

/** What an outline names, by the class that marks it in a preview. */
const PARTS = [
  ["ad-demo-title", "title"],
  ["ad-state__label", "state"],
  ["ad-frame__label", "frame"],
] as const;

const OUTLINE = PARTS.map(([name]) => `.${name}`).join(", ");

/** What an element of an outline names: a title, a state or a frame. */
function partOf(element: Element): string {
  const part = PARTS.find(([name]) => element.classList.contains(name));
  if (part === undefined) throw new Error(`<${element.tagName.toLowerCase()} class="${element.className}"> is not part of an outline`);
  return part[1];
}

/**
 * A markup's outline, in document order: each line says what it names, then the text («title: Empty»). A run of
 * spaces, tabs or line breaks reads as one space; a non-breaking space stays as it is.
 */
function outlineOf(html: string): readonly string[] {
  return [...JSDOM.fragment(html).querySelectorAll(OUTLINE)].map(
    (element) => `${partOf(element)}: ${(element.textContent ?? "").replace(/[ \t\r\n]+/g, " ").trim()}`,
  );
}

/** An edit of the system's outline, for a page in one language: one difference SITE_PLAN.md 4.7 records. */
type Difference = (outline: readonly string[], locale: Locale) => readonly string[];

/** Where the outline holds this line, once; throws otherwise, so that an edit never outlives what it changes. */
function lineOf(outline: readonly string[], line: string): number {
  const at = outline.indexOf(line);
  if (at < 0 || outline.lastIndexOf(line) !== at) throw new Error(`The system's outline holds no single line "${line}"`);
  return at;
}

/** The outline with one line read as another. */
function replaced(outline: readonly string[], from: string, to: string): readonly string[] {
  const at = lineOf(outline, from);
  return outline.map((line, index) => (index === at ? to : line));
}

/** The outline without these lines. */
function without(outline: readonly string[], ...lines: readonly string[]): readonly string[] {
  const gone = new Set(lines.map((line) => lineOf(outline, line)));
  return outline.filter((_line, index) => !gone.has(index));
}

/** 4.7, Throughout: every cell is in the page's language, so a title that names its cells' language names the page's. */
const titlesNameThePageLanguage: Difference = (outline, locale) =>
  outline.map((line) => (line.startsWith("title: ") ? line.replace(/\b(?:Greek|English)\b/g, languageName(locale)) : line));

/** 4.7, Logo: each page shows its own language's two lockups, of the preview's four. */
const ownLockupsOnly: Difference = (outline, locale) =>
  locale === "el"
    ? without(outline, "state: Latin, ink on paper (EN pages)", "state: Latin, paper on ink")
    : without(outline, "state: Greek, ink on paper (default on GR pages)", "state: Greek, paper on ink");

/** 4.7, Search: on the English page the first query is «stone», which the English index finds. */
const englishFirstQuery: Difference = (outline, locale) =>
  locale === "el" ? outline : replaced(outline, "state: Typing «πετρα» (no accent) finds «πέτρα»", "state: Typing «stone» finds the stone looks");

/** 4.7, SiteHeader: the preview's English row is in the page's language and lockup. */
const rowInThePageLockup: Difference = (outline, locale) => {
  const language = languageName(locale);
  const lockup = locale === "el" ? "Greek" : "Latin";
  return replaced(outline, `title: ${language} (Latin lockup, same structure)`, `title: ${language} (${lockup} lockup, same structure)`);
};

/** Each page's differences from its preview's outline, after those of every page (4.7, Throughout). */
const PAGE_DIFFERENCES: Readonly<Partial<Record<PreviewName, readonly Difference[]>>> = {
  logo: [ownLockupsOnly],
  search: [englishFirstQuery],
  "site-header": [rowInThePageLockup],
};

/** The outline the page must have: the system preview's, edited by the differences 4.7 records for the page. */
function expectedOutline(name: PreviewName, component: string, locale: Locale): readonly string[] {
  const differences = [titlesNameThePageLanguage, ...(PAGE_DIFFERENCES[name] ?? [])];
  return differences.reduce((outline, difference) => difference(outline, locale), outlineOf(renderPreview(component)));
}

function pageOutline(name: PreviewName, locale: Locale): readonly string[] {
  const preview = findPreview(name);
  if (preview === undefined) throw new Error(`No preview page ${name}`);
  const { Page } = preview;
  return outlineOf(renderReact(<Page locale={locale} />, { locale }));
}

/** The pages that reproduce a system preview, each with the component whose preview it reproduces. */
const COMPONENT_PAGES = PREVIEWS.filter(({ group }) => group !== "Fixtures").map(({ name, title }) => [name, title] as const);

describe.each(routing.locales)("the preview pages' outlines in %s", (locale) => {
  it.each(COMPONENT_PAGES)("%s names what %s's preview names, in its order", (name, component) => {
    expect(pageOutline(name, locale)).toEqual(expectedOutline(name, component, locale));
  });
});

describe("the outlines compared", () => {
  it("hold the system previews' titles, states and frames", () => {
    const counts = PARTS.map(([, part]) =>
      COMPONENT_PAGES.flatMap(([, component]) => outlineOf(renderPreview(component))).filter((line) => line.startsWith(`${part}: `)),
    ).map((lines) => lines.length);
    expect(counts.every((count) => count > 0)).toBe(true);
  });
});
