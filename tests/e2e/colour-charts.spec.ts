// In the browser, on every collection page whose record holds colour charts: each chart's picture is a link to the
// chart's own file, by the owner's decision, so that a chart can be read at full size; pressed, by the pointer or by the
// keyboard, it opens the file in the same tab at the file's size, and the browser's back button returns to the page.
// The link draws the site's focus ring, and the ring shows whole in the window's pixels on all four sides: on a phone
// the row scrolls, and a box that scrolls cuts off what stands past its edge; the frame inside the link is drawn over
// whatever stands inside its edge. The pages are derived from the records, in Greek and in English.
// No colour literal appears in this file (npm run verify scans it): the ring's colour is read from the page.
import { expect, test, type Locator, type Page } from "@playwright/test";
import sharp from "sharp";
import { openHydrated } from "./hydration.ts";
import { collectionsWithCharts } from "./records.ts";
import { windowAtRest } from "./window-scroll.ts";

const PAGES = collectionsWithCharts();

test("the records hold colour charts to test", () => {
  expect(PAGES.length).toBeGreaterThan(0);
});

for (const path of PAGES) {
  for (const address of [path, `/en${path}`]) {
    test(`${address}: a chart pressed opens its own file at full size, and back returns to the page`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await openHydrated(page, address);
      const links = page.locator("section#charts figure a");
      const count = await links.count();
      expect(count).toBeGreaterThan(0);
      expect(count).toBe(await page.locator("section#charts figure").count());
      const href = (await links.first().getAttribute("href")) ?? "";
      expect(href).toMatch(/\.(webp|png|jpe?g)$/u);
      await links.first().click();
      await page.waitForURL((url) => url.pathname === href);
      const natural = await page.evaluate(() => {
        const image = document.querySelector("img");
        return image === null ? null : { width: image.naturalWidth, height: image.naturalHeight };
      });
      expect(natural?.width ?? 0).toBeGreaterThan(400);
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${address}$`, "u"));
    });
  }
}

type Side = "top" | "right" | "bottom" | "left";

/** How far past or inside a box's edge a ring may stand and still be found: the site's ring reaches 4px (2px at 2px). */
const REACH = 6;

/**
 * Which sides of the focused link show its ring in the window's pixels: for each side, a line of pixels parallel to the edge,
 * within REACH of it either way, of which nine tenths or more are the ring's colour (read from the page, within 12 levels).
 * The keyboard's move to the link scrolls the window smoothly, so the window first comes to rest: a smooth scroll still
 * under way would move the link between the reading of its box and the screenshot.
 */
async function ringShows(page: Page, link: Locator): Promise<Record<Side, boolean>> {
  await windowAtRest(page);
  await link.evaluate((element) => element.scrollIntoView({ block: "center", inline: "nearest", behavior: "instant" }));
  const box = await link.boundingBox();
  if (box === null) throw new Error("the chart's link has no box");
  const levels = (await link.evaluate((element) => getComputedStyle(element).outlineColor)).match(/\d+/gu)?.map(Number) ?? [];
  const clip = { x: Math.floor(box.x) - REACH - 1, y: Math.floor(box.y) - REACH - 1, width: Math.ceil(box.width) + 2 * REACH + 2, height: Math.ceil(box.height) + 2 * REACH + 2 };
  const { data, info } = await sharp(await page.screenshot({ clip })).raw().toBuffer({ resolveWithObject: true });
  const ring = (x: number, y: number): boolean => {
    const at = (y * info.width + x) * info.channels;
    return [0, 1, 2].every((channel) => Math.abs((data[at + channel] ?? -99) - (levels[channel] ?? 99)) <= 12);
  };
  const share = (points: readonly (readonly [number, number])[]): number => points.filter(([x, y]) => ring(x, y)).length / points.length;
  // The box's edges in the clip, and the middle four fifths of each side, away from the corners.
  const left = Math.round(box.x) - clip.x;
  const top = Math.round(box.y) - clip.y;
  const right = left + Math.round(box.width) - 1;
  const bottom = top + Math.round(box.height) - 1;
  const span = (from: number, to: number): number[] => Array.from({ length: Math.round((to - from) * 0.8) }, (_, i) => Math.round(from + (to - from) * 0.1) + i);
  const across = span(left, right);
  const down = span(top, bottom);
  const offsets = Array.from({ length: 2 * REACH + 1 }, (_, i) => i - REACH);
  const found = (lines: (offset: number) => (readonly [number, number])[]): boolean => offsets.some((offset) => share(lines(offset)) >= 0.9);
  return {
    top: found((d) => across.map((x) => [x, top + d] as const)),
    right: found((d) => down.map((y) => [right + d, y] as const)),
    bottom: found((d) => across.map((x) => [x, bottom + d] as const)),
    left: found((d) => down.map((y) => [left + d, y] as const)),
  };
}

for (const width of [390, 1440]) {
  test(`at ${width}px a chart is reached by the keyboard, shows the 2px ring whole, and Enter opens it`, async ({ page }) => {
    const [path] = PAGES;
    test.skip(path === undefined, "no record holds colour charts");
    await page.setViewportSize({ width, height: 900 });
    await openHydrated(page, path ?? "/");
    const link = page.locator("section#charts figure a").first();
    await link.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(link).toBeFocused();
    const style = await link.evaluate((element) => ({ style: getComputedStyle(element).outlineStyle, width: getComputedStyle(element).outlineWidth }));
    expect(style).toEqual({ style: "solid", width: "2px" });
    expect(await ringShows(page, link)).toEqual({ top: true, right: true, bottom: true, left: true });
    const href = (await link.getAttribute("href")) ?? "";
    await page.keyboard.press("Enter");
    await page.waitForURL((url) => url.pathname === href);
  });
}
