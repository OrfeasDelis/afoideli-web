// In the browser, by the owner's decision: the similar collections at a collection page's foot stand two across on a
// phone, on every collection page. At 390px and 320px, on a tile collection, a wall-panel line, a taps and a furniture
// collection, in Greek and in English: the cards stand in two equal columns, row by row; each name shows whole; each
// card has one link, on its name; each save toggle keeps the site's touch size; the line under the name is left to the
// collection's page; nothing scrolls sideways. A card alone in its row (one similar collection, or the last of three)
// spans the row with its words beside its photograph: since the content need not hold a collection with one or three
// similar collections, the test removes cards from a page's foot, which is what the server's page for fewer collections
// differs by (the same cards, the same grid; its class changes only at two,
// tests/templates/collection-similar-phones.test.tsx). Keyboard focus rings the card where nothing cuts the ring off.
// From the first breakpoint up the foot keeps its wider layout: two across at 761px and 1024px with the line, four at
// 1440px, one or two as horizontal cards. No colour literal appears in
// this file (npm run verify scans it).
import { expect, test, type Page } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

/** A tile collection and a wall-panel line (four similar each), a taps and a furniture collection (two each). */
const PAGES: readonly string[] = ["/collections/kronos-kore", "/collections/4design-arch", "/collections/fantini-nostromo", "/collections/inda-testadura", "/en/collections/kronos-kore", "/en/collections/inda-testadura"];

/** What a similar card measures: its box, its photograph's, its words', its name's, its save toggle's. */
interface CardBox {
  readonly card: Box;
  readonly media: Box;
  readonly body: Box;
  /** The name's box, whether a word of it runs past its box, and whether anything from it up to the card cuts it off. */
  readonly name: { readonly box: Box; readonly sideways: boolean; readonly clipped: boolean; readonly text: string };
  readonly save: Box;
  readonly links: number;
  readonly linkInName: boolean;
  readonly lineShown: boolean;
}

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The similar section's grid box, the gap between its columns, and each card's measures. */
async function measure(page: Page): Promise<{ readonly grid: Box; readonly gap: number; readonly touch: number; readonly cards: readonly CardBox[] }> {
  return page.evaluate(() => {
    const box = (element: Element): Box => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top + window.scrollY, width: rect.width, height: rect.height };
    };
    const grid = document.querySelector("#similar .fb-tile-similar__grid") as HTMLElement;
    const probe = document.createElement("div");
    probe.style.width = "var(--size-touch)";
    document.body.append(probe);
    const touch = probe.getBoundingClientRect().width;
    probe.remove();
    return {
      grid: box(grid),
      gap: Number.parseFloat(getComputedStyle(grid).columnGap),
      touch,
      cards: [...grid.children].map((card) => {
        const name = card.querySelector(".ad-card__name") as HTMLElement;
        const line = card.querySelector(".ad-card__desc");
        // Clipped: the name or a box between it and the card hides what runs past it, or the name is clamped to lines.
        // (A name's glyphs reach a pixel or two past its 1.1 line box at every width; nothing hides them.)
        const clips = (element: HTMLElement): boolean => getComputedStyle(element).overflowX !== "visible" || getComputedStyle(element).overflowY !== "visible";
        let clipped = getComputedStyle(name).webkitLineClamp !== "none";
        for (let element: HTMLElement | null = name; element !== null && element !== card; element = element.parentElement) clipped ||= clips(element);
        return {
          card: box(card),
          media: box(card.querySelector(".ad-card__media") as Element),
          body: box(card.querySelector(".ad-card__body") as Element),
          name: { box: box(name), sideways: name.scrollWidth > name.clientWidth, clipped, text: name.textContent ?? "" },
          save: box(card.querySelector(".ad-savebtn") as Element),
          links: card.querySelectorAll("a").length,
          linkInName: card.querySelector("a")?.closest(".ad-card__name") !== null,
          lineShown: line !== null && getComputedStyle(line).display !== "none",
        };
      }),
    };
  });
}

/** Keeps the first `count` cards of the page's similar collections: the page the server makes for that many. */
async function keepCards(page: Page, count: number): Promise<void> {
  await page.evaluate((keep) => {
    const grid = document.querySelector("#similar .fb-tile-similar__grid") as HTMLElement;
    for (const card of [...grid.children].slice(keep)) card.remove();
  }, count);
}

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1;

for (const width of [390, 320]) {
  for (const path of PAGES) {
    test(`${path} at ${width}px: the similar collections stand two across, each name whole, one link, the toggle at touch size`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await openHydrated(page, path);
      const { grid, gap, touch, cards } = await measure(page);
      const column = (grid.width - gap) / 2;

      expect(cards.length).toBeGreaterThanOrEqual(2);
      expect(cards.length % 2).toBe(0);
      for (const [index, card] of cards.entries()) {
        // Two equal columns, row by row: the first card of each row at the grid's left, the second a gap after it.
        expect(near(card.card.width, column)).toBe(true);
        expect(near(card.card.left, index % 2 === 0 ? grid.left : grid.left + column + gap)).toBe(true);
        if (index % 2 === 1) expect(near(card.card.top, cards[index - 1]?.card.top ?? -1)).toBe(true);
        // The photograph over the words, both the card's width.
        expect(near(card.media.width, column)).toBe(true);
        expect(card.body.top).toBeGreaterThanOrEqual(card.media.top + card.media.height - 1);
        // The name whole, inside its card; the one link on it; the toggle at the site's touch size, on the photograph.
        expect(card.name.text.trim().length).toBeGreaterThan(0);
        expect(card.name.sideways).toBe(false);
        expect(card.name.clipped).toBe(false);
        expect(card.name.box.left + card.name.box.width).toBeLessThanOrEqual(card.card.left + card.card.width + 1);
        expect(card.links).toBe(1);
        expect(card.linkInName).toBe(true);
        expect(card.save.width).toBeGreaterThanOrEqual(touch);
        expect(card.save.height).toBeGreaterThanOrEqual(touch);
        expect(card.save.left + card.save.width).toBeLessThanOrEqual(card.media.left + card.media.width);
        expect(card.lineShown).toBe(false);
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }

  for (const [path, count] of [
    ["/collections/fantini-nostromo", 1],
    ["/collections/kronos-kore", 3],
    ["/en/collections/inda-testadura", 1],
  ] as const) {
    test(`${path} at ${width}px with ${count} similar collection(s): the card alone in its row spans it, its words beside its photograph`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await openHydrated(page, path);
      await keepCards(page, count);
      const { grid, gap, cards } = await measure(page);
      const column = (grid.width - gap) / 2;
      const alone = cards.at(-1) as CardBox;

      expect(cards).toHaveLength(count);
      expect(near(alone.card.left, grid.left)).toBe(true);
      expect(near(alone.card.width, grid.width)).toBe(true);
      // The photograph keeps one column's width; the words take the second column, from the photograph's top.
      expect(near(alone.media.width, column)).toBe(true);
      expect(near(alone.body.left, grid.left + column + gap)).toBe(true);
      expect(near(alone.body.top, alone.media.top)).toBe(true);
      expect(alone.name.sideways).toBe(false);
      expect(alone.name.clipped).toBe(false);
      expect(alone.lineShown).toBe(false);
      if (count === 3) expect(alone.card.top).toBeGreaterThan((cards[0]?.card.top ?? 0) + (cards[0]?.card.height ?? 0));
    });
  }

  test(`at ${width}px keyboard focus rings a similar card's save toggle, then the card, where nothing cuts a ring off`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await openHydrated(page, "/collections/kronos-kore");
    // The showrooms' link stands just before the similar collections. The first card's save toggle, over its photograph,
    // comes before its name in the page's order: one Tab reaches the toggle, the next the name, whose ring is the card's.
    await page.locator("#showrooms a").focus();
    await page.keyboard.press("Tab");
    expect(await ringOf(page, "toggle")).toEqual({ focused: true, style: "solid", width: "2px", inWindow: true, cut: [] });
    await page.keyboard.press("Tab");
    expect(await ringOf(page, "card")).toEqual({ focused: true, style: "solid", width: "2px", inWindow: true, cut: [] });
  });
}

/**
 * The focus ring of the first similar card's save toggle, or of the card while its name has focus: whether that element
 * has focus, the ring's style and width, whether the ring lies inside the window, and the boxes that would cut it off.
 */
async function ringOf(page: Page, host: "toggle" | "card"): Promise<{ focused: boolean; style: string; width: string; inWindow: boolean; cut: readonly string[] }> {
  return page.evaluate((which) => {
    const card = document.querySelector("#similar .ad-card") as HTMLElement;
    const element = which === "card" ? card : (card.querySelector(".ad-savebtn") as HTMLElement);
    const focused = document.activeElement;
    const style = getComputedStyle(element);
    const rect = element.getBoundingClientRect();
    const reach = Number.parseFloat(style.outlineOffset) + Number.parseFloat(style.outlineWidth);
    const outer = { left: rect.left - reach, right: rect.right + reach, top: rect.top - reach, bottom: rect.bottom + reach };
    const cut: string[] = [];
    for (let parent = element.parentElement; parent !== null; parent = parent.parentElement) {
      const { overflowX, overflowY } = getComputedStyle(parent);
      if (overflowX === "visible" && overflowY === "visible") continue;
      const clip = parent.getBoundingClientRect();
      const sideways = overflowX !== "visible" && (outer.left < clip.left || outer.right > clip.right);
      const upright = overflowY !== "visible" && (outer.top < clip.top || outer.bottom > clip.bottom);
      if (sideways || upright) cut.push(parent.className);
    }
    return {
      focused: which === "card" ? focused !== null && card.contains(focused) && focused.closest(".ad-card__name") !== null : focused === element,
      style: style.outlineStyle,
      width: style.outlineWidth,
      inWindow: outer.left >= 0 && outer.right <= document.documentElement.clientWidth,
      cut,
    };
  }, host);
}

for (const width of [761, 1024]) {
  test(`from the first breakpoint, at ${width}px, the similar collections are as they were: two across with their line, or horizontal`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openHydrated(page, "/collections/kronos-kore");
    const four = await measure(page);
    expect(new Set(four.cards.map((card) => Math.round(card.card.left))).size).toBe(2);
    expect(four.cards.every((card) => card.lineShown && card.body.top >= card.media.top + card.media.height - 1)).toBe(true);
    await openHydrated(page, "/collections/fantini-nostromo");
    const two = await measure(page);
    for (const card of two.cards) {
      // Two similar collections stand as horizontal cards: the photograph 160px wide beside the words, which keep their
      // line.
      expect(near(card.media.width, 160)).toBe(true);
      expect(card.body.left).toBeGreaterThan(card.media.left + card.media.width);
      expect(card.lineShown).toBe(true);
    }
  });
}

test("at 1440px the similar collections stand four across with their line, as they were", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/kronos-kore");
  const { cards } = await measure(page);
  expect(cards).toHaveLength(4);
  expect(new Set(cards.map((card) => Math.round(card.card.top))).size).toBe(1);
  expect(cards.every((card) => card.lineShown)).toBe(true);
});
