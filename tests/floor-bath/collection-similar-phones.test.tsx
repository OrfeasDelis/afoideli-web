// @vitest-environment jsdom
// Round 17, wave 6: the similar collections at a collection page's foot stand two across on phones, on every layout that
// offers them (the owner, 22 November 2026: "Two across, on every collection page"). Below 761px each card is half the
// page's column: its picture is fetched for that slot, it keeps its one link on its name and its save toggle, and it
// leaves its line to the collection's own page; a card alone in its row (one similar collection, or the last of an odd
// number) sets its words beside its photograph, as A-21's horizontal cards do from 761px. From 761px nothing changes: the
// slots and the rules there are as before. The stylesheet's part is read from its file, as collection-page.test.tsx reads
// a rule; the browser proves the columns (tests/e2e/similar-phones.spec.ts). The standard template offers no similar
// collections, so it has none to lay out.
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/floor-bath/collection";
import { SIMILAR_FEW_SIZES, SIMILAR_SIZES } from "@/components/floor-bath/collection/shared/model";
import type { CollectionView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { collection, FITTINGS, FURNITURE, KITCHEN, TILE } from "./collection-fixtures";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** A phone's column of similar cards: half the page's column (its margins 18px each, the gap 10px). */
const PHONE_SLOT = "calc(50vw - 23px)";

const render = (view: CollectionView, similar: readonly CollectionView[], locale: Lang = "el") =>
  renderClient(<CollectionPage collection={view} similar={similar} />, { locale });

/** Up to four other collections of the page's own category, as the route gives them. */
const others = (view: CollectionView, count: number): readonly CollectionView[] =>
  Array.from({ length: count }, (_, index) => {
    const slug = `other-${index + 1}`;
    return collection({ id: slug, slug, name: `Συλλογή ${index + 1}`, category: view.category, href: `/collections/${slug}`, colours: view.colours });
  });

describe("the similar collections' pictures", () => {
  it("are fetched for half the page's column below 761px, and for the slots they had from 761px", () => {
    expect(SIMILAR_SIZES).toBe(`(min-width: 1560px) 351px, (min-width: 1051px) 23vw, (min-width: 761px) 47vw, ${PHONE_SLOT}`);
    expect(SIMILAR_FEW_SIZES).toBe(`(min-width: 761px) 160px, ${PHONE_SLOT}`);
  });
});

describe.each([
  ["tile", TILE],
  ["fittings", FITTINGS],
  ["kitchen", KITCHEN],
] as const)("the %s layout's similar collections", (_, view) => {
  it.each([1, 2, 3, 4])("lay %i card(s) for two across on a phone, each with one link on its name and its save toggle", (count) => {
    const { container } = render(view, others(view, count));
    const similar = container.querySelector("#similar") as HTMLElement;
    const grid = similar.querySelector(".fb-tile-similar__grid") as HTMLElement;
    const cards = [...grid.children];

    expect(cards).toHaveLength(count);
    // One or two stand as A-21's horizontal cards from 761px; more stand four across from 1051px. Unchanged.
    expect(grid.classList.contains("fb-tile-similar__grid--few")).toBe(count <= 2);
    for (const [index, card] of cards.entries()) {
      expect(card).toHaveClass("ad-card", "ad-card--collection");
      expect(card.querySelector("img")).toHaveAttribute("sizes", count <= 2 ? SIMILAR_FEW_SIZES : SIMILAR_SIZES);
      const links = card.querySelectorAll("a");
      expect(links).toHaveLength(1);
      expect(links[0]?.closest(".ad-card__name")).not.toBeNull();
      expect(links[0]).toHaveAttribute("href", `/collections/other-${index + 1}`);
      expect(links[0]).toHaveTextContent(`Συλλογή ${index + 1}`);
      expect(within(card as HTMLElement).getByRole("button", { name: new RegExp(`Συλλογή ${index + 1}`, "u") })).toHaveAttribute("aria-pressed", "false");
      // The line stays in the markup: only a phone's stylesheet leaves it to the collection's page.
      expect(card.querySelector(".ad-card__desc")).toHaveTextContent("Μία πρόταση δοκιμής.");
    }
  });

  it("are the same cards in English", () => {
    const el = render(view, others(view, 3)).container.querySelector("#similar") as HTMLElement;
    const greek = [...el.querySelectorAll("img")].map((image) => image.getAttribute("sizes"));
    cleanup();
    const en = render(view, others(view, 3), "en").container.querySelector("#similar") as HTMLElement;

    expect(within(en).getByRole("heading", { level: 2 })).toHaveTextContent("Similar collections");
    expect([...en.querySelectorAll("img")].map((image) => image.getAttribute("sizes"))).toEqual(greek);
    expect([...en.querySelectorAll(".ad-card__name a")].map((link) => link.getAttribute("href"))).toEqual(["/en/collections/other-1", "/en/collections/other-2", "/en/collections/other-3"]);
  });
});

describe("the standard template", () => {
  it("offers no similar collections, so it has none to lay out", () => {
    const { container } = render(FURNITURE, others(FURNITURE, 2));
    expect(container.querySelector(".fb-collection-head")).not.toBeNull();
    expect(container.querySelector("#similar, .fb-tile-similar")).toBeNull();
  });
});

// ---------------------------------------------------------------- the stylesheet

interface CssRule {
  /** The media condition the rule sits under, "" at the top level. */
  readonly media: string;
  /** Its selectors, each with its spaces collapsed. */
  readonly selectors: readonly string[];
  readonly declarations: Readonly<Record<string, string>>;
}

/** A Floor + Bath stylesheet's rules, each with the media condition it sits under (its comments removed). */
function rulesOf(file: string): readonly CssRule[] {
  const css = readFileSync(join(import.meta.dirname, "..", "..", "styles", "floor-bath", file), "utf8").replace(/\/\*[\s\S]*?\*\//gu, "");
  const found: CssRule[] = [];
  const media: string[] = [];
  let start = 0;
  for (let index = 0; index < css.length; index++) {
    if (css[index] === "{") {
      const prelude = css.slice(start, index).trim();
      if (prelude.startsWith("@media")) {
        media.push(prelude.slice("@media".length).trim());
        start = index + 1;
        continue;
      }
      const end = css.indexOf("}", index);
      const declarations = Object.fromEntries(
        css
          .slice(index + 1, end)
          .split(";")
          .map((line) => line.trim())
          .filter((line) => line.includes(":"))
          .map((line) => [line.slice(0, line.indexOf(":")).trim(), line.slice(line.indexOf(":") + 1).trim()]),
      );
      found.push({ media: media.at(-1) ?? "", selectors: prelude.split(",").map((selector) => selector.trim().replace(/\s+/gu, " ")), declarations });
      index = end;
      start = end + 1;
    } else if (css[index] === "}") {
      media.pop();
      start = index + 1;
    }
  }
  return found;
}

const RULES = rulesOf("collection-tile.css");
/** The declarations every rule for this selector under this media condition gives, in the file's order. */
const declared = (media: string, selector: string): Readonly<Record<string, string>> =>
  Object.assign({}, ...RULES.filter((rule) => rule.media === media && rule.selectors.includes(selector)).map((rule) => rule.declarations));

const PHONE = "(max-width: 760px)";
const FIRST = "(min-width: 761px)";
const SECOND = "(min-width: 1051px)";
const ALONE = ".site-frame .fb-tile-similar__grid > .ad-card:last-child:nth-child(odd)";

describe("the similar collections' stylesheet", () => {
  it("lays the cards two across below the first breakpoint, as a phone's first rule", () => {
    expect(declared("", ".fb-tile-similar__grid")).toMatchObject({ display: "grid", "grid-template-columns": "repeat(2, minmax(0, 1fr))", gap: "var(--s-row) var(--fb-c-gap)" });
  });

  it("leaves a card's line to the collection's page on a phone, and sets a card alone in its row beside its words", () => {
    expect(declared(PHONE, ".site-frame .fb-tile-similar .ad-card__desc")).toEqual({ display: "none" });
    expect(declared(PHONE, ALONE)).toEqual({
      "grid-column": "1 / -1",
      display: "grid",
      "grid-template-columns": "repeat(2, minmax(0, 1fr))",
      "column-gap": "var(--fb-c-gap)",
      "align-items": "start",
    });
    expect(declared(PHONE, `${ALONE} .ad-card__body`)).toEqual({ "padding-top": "0" });
  });

  it("keeps every other rule of the similar collections where it stood, from the first breakpoint up", () => {
    const similar = RULES.filter((rule) => rule.selectors.some((selector) => selector.includes("fb-tile-similar")));
    expect(similar.map((rule) => rule.media).filter((media) => ![FIRST, SECOND].includes(media))).toEqual(["", "", PHONE, PHONE, PHONE]);
    expect(declared(FIRST, ".fb-tile-similar__grid")).toEqual({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" });
    expect(declared(FIRST, ".site-frame .fb-tile-similar__grid.fb-tile-similar__grid--few")).toEqual({ "grid-template-columns": "repeat(2, minmax(0, 1fr))" });
    expect(declared(FIRST, ".site-frame .fb-tile-similar__grid--few .ad-card")).toEqual({
      display: "grid",
      "grid-template-columns": "10rem minmax(0, 1fr)",
      "column-gap": "var(--fb-c-gap)",
      "align-items": "start",
    });
    expect(declared(FIRST, ".site-frame .fb-tile-similar__grid--few .ad-card__body")).toEqual({ "padding-top": "0" });
    expect(declared(SECOND, ".fb-tile-similar__grid")).toEqual({ "grid-template-columns": "repeat(4, minmax(0, 1fr))" });
  });
});
