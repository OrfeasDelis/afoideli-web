// Round 17, wave 8 (BR-22, the owner's answer of 22 November: "Two across on phones, like the similar collections"), in the
// browser: below 761px every listing of collection cards (the Collections index, the category, brand and space pages) stands
// two across, as the similar collections at a collection page's foot have since wave 6. Each card keeps its photograph, its
// maker, its name and its counts; its line is left to the collection's page; a card alone in its last row spans the row with
// its words beside its photograph; each card keeps one link, on its name, and its save toggle at the touch size; nothing
// scrolls sideways. From 761px the listings are as they were: their line shown, two across to 1023px, three from 1024px.
// The pages are derived from the site (the taxonomy, the brands index, Home's spaces), never named. No colour literal
// appears in this file (npm run verify scans it).
import { expect, test, type Page } from "@playwright/test";
import { openHydrated } from "./hydration.ts";
import { categoryIds } from "./records.ts";

interface Box {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

interface CardMeasure {
  readonly card: Box;
  readonly media: Box;
  readonly body: Box;
  readonly name: { readonly sideways: boolean; readonly clipped: boolean };
  readonly save: Box | null;
  readonly links: number;
  readonly linkInName: boolean;
  readonly lineShown: boolean;
}

interface GridMeasure {
  readonly grid: Box;
  readonly gap: number;
  readonly cards: readonly CardMeasure[];
}

/** Every grid of collection cards in the page's main, with each visible card's measures, and the touch size. */
async function measure(page: Page): Promise<{ readonly grids: readonly GridMeasure[]; readonly touch: number; readonly over: number }> {
  return page.evaluate(() => {
    const box = (element: Element): Box => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top + window.scrollY, width: rect.width, height: rect.height };
    };
    const probe = document.createElement("div");
    probe.style.width = "var(--size-touch)";
    document.querySelector(".ad-page")?.append(probe);
    const touch = probe.getBoundingClientRect().width;
    probe.remove();
    const grids = [...document.querySelectorAll("main .ad-grid--collections")]
      .filter((grid) => grid.querySelector(":scope > .ad-card") !== null)
      .map((grid) => ({
        grid: box(grid),
        gap: Number.parseFloat(getComputedStyle(grid).columnGap),
        cards: [...grid.querySelectorAll(":scope > .ad-card")]
          .filter((card) => (card as HTMLElement).offsetParent !== null)
          .map((card) => {
            const name = card.querySelector(".ad-card__name") as HTMLElement;
            const line = card.querySelector(".ad-card__desc");
            const save = card.querySelector(".ad-savebtn");
            const clips = (element: HTMLElement): boolean => getComputedStyle(element).overflowX !== "visible" || getComputedStyle(element).overflowY !== "visible";
            let clipped = getComputedStyle(name).webkitLineClamp !== "none";
            for (let element: HTMLElement | null = name; element !== null && element !== card; element = element.parentElement) clipped ||= clips(element);
            return {
              card: box(card),
              media: box(card.querySelector(".ad-card__media") as Element),
              body: box(card.querySelector(".ad-card__body") as Element),
              name: { sideways: name.scrollWidth > name.clientWidth, clipped },
              save: save === null ? null : box(save),
              links: card.querySelectorAll("a").length,
              linkInName: card.querySelector("a")?.closest(".ad-card__name") !== null,
              lineShown: line !== null && getComputedStyle(line).display !== "none",
            };
          }),
      }));
    return { grids, touch, over: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  });
}

/** The listing pages: the Collections index, every category of the taxonomy, every brand page and every space Home links. */
async function listingPages(page: Page): Promise<readonly string[]> {
  await openHydrated(page, "/brands");
  const brands = await page.locator("main a.brand-card").evaluateAll((links) => links.map((link) => link.getAttribute("href") ?? ""));
  await openHydrated(page, "/");
  const spaces = await page.locator("main a[href^='/spaces/']").evaluateAll((links) => [...new Set(links.map((link) => link.getAttribute("href") ?? ""))]);
  return ["/collections", ...categoryIds().map((id) => `/categories/${id}`), ...brands, ...spaces].filter((path) => path !== "");
}

const near = (a: number, b: number): boolean => Math.abs(a - b) <= 1.5;

/** The phone layout of one grid: pairs of half-width cards, a lone last card across the row with its words beside its photograph. */
function expectTwoAcross({ grid, gap, cards }: GridMeasure, touch: number, where: string): void {
  const column = (grid.width - gap) / 2;
  cards.forEach((card, index) => {
    const label = `${where}, card ${index + 1} of ${cards.length}`;
    const lone = index === cards.length - 1 && cards.length % 2 === 1;
    expect(card.lineShown, label).toBe(false);
    expect(card.links, label).toBe(1);
    expect(card.linkInName, label).toBe(true);
    expect(card.name.sideways, label).toBe(false);
    expect(card.name.clipped, label).toBe(false);
    if (card.save !== null) {
      expect(card.save.width, label).toBeGreaterThanOrEqual(touch - 0.5);
      expect(card.save.height, label).toBeGreaterThanOrEqual(touch - 0.5);
    }
    if (lone) {
      expect(near(card.card.width, grid.width), label).toBe(true);
      expect(near(card.media.width, column), label).toBe(true);
      expect(card.body.left, label).toBeGreaterThanOrEqual(card.media.left + card.media.width);
      expect(near(card.body.top, card.media.top), label).toBe(true);
    } else {
      expect(near(card.card.width, column), label).toBe(true);
      expect(near(card.card.left, index % 2 === 0 ? grid.left : grid.left + column + gap), label).toBe(true);
      // The pair of a row starts on one line.
      if (index % 2 === 1) expect(near(card.card.top, cards[index - 1]?.card.top ?? Number.NaN), label).toBe(true);
    }
  });
}

test("below 761px every listing of collection cards stands two across, the line left to the collection's page", async ({ page }) => {
  test.setTimeout(240_000);
  const pages = await listingPages(page);
  expect(pages.length).toBeGreaterThan(3);
  let grids = 0;
  for (const width of [390, 320, 600, 760]) {
    await page.setViewportSize({ width, height: 844 });
    for (const path of width === 390 ? pages : pages.filter((_, index) => index % 3 === 0)) {
      await openHydrated(page, path);
      const measured = await measure(page);
      expect(measured.over, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      for (const grid of measured.grids) {
        grids += 1;
        expectTwoAcross(grid, measured.touch, `${path} at ${width}px`);
      }
    }
  }
  expect(grids).toBeGreaterThan(0);
});

test("the English listings stand two across on a phone too", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ["/en/collections", ...categoryIds().map((id) => `/en/categories/${id}`)]) {
    await openHydrated(page, path);
    const measured = await measure(page);
    expect(measured.over, path).toBeLessThanOrEqual(0);
    for (const grid of measured.grids) expectTwoAcross(grid, measured.touch, path);
  }
});

test("from 761px the listings are as they were: the line shown, two across, then three from 1024px", async ({ page }) => {
  for (const [width, across] of [
    [761, 2],
    [1024, 3],
    [1440, 3],
  ] as const) {
    await page.setViewportSize({ width, height: 900 });
    await openHydrated(page, "/collections");
    const { grids } = await measure(page);
    const [grid] = grids;
    expect(grid, `${width}px`).toBeDefined();
    if (grid === undefined) continue;
    const first = grid.cards.slice(0, across + 1);
    for (const card of first) expect(card.lineShown, `${width}px`).toBe(true);
    const row = first.filter((card) => near(card.card.top, first[0]?.card.top ?? Number.NaN));
    expect(row, `${width}px`).toHaveLength(across);
  }
});
