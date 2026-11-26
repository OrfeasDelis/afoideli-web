// The layouts of five families (sanitary ware, accessories, radiators, wellness, kitchens), in the browser: each
// record's collection page takes its family's layout by its category, has one h1 and does not scroll sideways on a
// phone, in Greek and in English; the parts that act once the page has hydrated act (the finishes past twelve, the
// choice of a finish named as a pair); a radiator's accessories without a photograph are listed by name. No colour
// literal appears in this file (npm run verify scans it).
import { expect, test, type APIRequestContext } from "@playwright/test";
import { openHydrated } from "./hydration.ts";
import { collectionRecords } from "./records.ts";

/** Each family's collections, with the class of the layout its category gives it. */
const COLLECTIONS: readonly (readonly [string, string])[] = [
  ["/collections/ceramica-cielo-itaca", "fb-collection--fittings"],
  ["/collections/ceramica-cielo-enjoy", "fb-collection--fittings"],
  ["/collections/ceramica-flaminia-app", "fb-collection--fittings"],
  ["/collections/decor-walther-brownie", "fb-collection--fittings"],
  ["/collections/decor-walther-stone", "fb-collection--fittings"],
  ["/collections/decor-walther-crystal", "fb-collection--fittings"],
  ["/collections/tubes-terre", "fb-collection--tile"],
  ["/collections/effe-yoku", "fb-collection--tile"],
  ["/collections/scavolini-poetica", "fb-collection--kitchen"],
];

for (const [path, layout] of COLLECTIONS) {
  for (const address of [path, `/en${path}`]) {
    test(`${address} takes its family's layout, has one h1 and does not scroll sideways at 390px`, async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await openHydrated(page, address);
      await expect(page.locator(`main.${layout}`)).toHaveCount(1);
      await expect(page.locator("h1")).toHaveCount(1);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test("sanitary ware lists twelve finishes in its head and shows the rest in place on «Εμφάνιση όλων»", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/ceramica-cielo-itaca");
  const rest = page.locator(".fb-fit-finishes__rest");
  const more = page.locator(".fb-fit-finishes").getByRole("button", { name: "Εμφάνιση όλων (27)" });
  await expect(rest).toBeHidden();
  await more.click();
  await expect(rest).toBeVisible();
  await expect(more).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator(".fb-fit-finishes li")).toHaveCount(27);
});

test("a finish named as a pair is chosen one part at a time, and a pair the maker does not list is asked for", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/products/decor-walther-accessories-kr-tab");
  const readout = page.locator(".fb-product-axes__readout");
  await expect(readout).toHaveText("Crystal clear / Chrome · 0942456");
  const [glass, handle] = [page.locator(".fb-product-axes [role='radiogroup']").nth(0), page.locator(".fb-product-axes [role='radiogroup']").nth(1)];
  await handle.getByRole("radio", { name: "Matte Black" }).click();
  await expect(readout).toHaveText("Crystal clear / Matte Black · 0942756");
  await glass.getByRole("radio", { name: /^Pink/u }).click();
  await expect(readout).toHaveText("Pink / Matte Black · Κατόπιν ερωτήματος");
  // The arrow keys move the choice within a part, as the component library's radio groups do.
  await glass.getByRole("radio", { checked: true }).press("ArrowRight");
  await expect(glass.getByRole("radio", { checked: true })).toHaveText(/^Purple/u);
});

test("a radiator's products without a photograph are listed by name under their group's cells, with no empty frame", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/tubes-terre");
  const products = page.locator("#products");
  // Every product of the record is a cell with its photograph or a line of its name; no frame stands empty.
  await expect(products.locator(".ad-media--empty")).toHaveCount(0);
  await expect(products.locator(".fb-fit-cell, .fb-line")).toHaveCount(11);
  await expect(products.locator(".fb-fit-cell:not(:has(img))")).toHaveCount(0);
  // A group with some photographs: its lines stand under its cells, inside the group.
  await expect(page.locator("#products-other .fb-fit-grid + .fb-lines .fb-line").first()).toBeVisible();
});

/** Scrolls the page through so its lazy pictures load, then waits for every picture to finish. */
async function loadAllPictures(page: import("@playwright/test").Page): Promise<void> {
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += 500) {
      window.scrollTo(0, y);
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
    const pending = [...document.images].filter((img) => !img.complete);
    const settled = pending.map(
      (img) =>
        new Promise((resolve) => {
          img.addEventListener("load", resolve, { once: true });
          img.addEventListener("error", resolve, { once: true });
        }),
    );
    await Promise.race([Promise.all(settled), new Promise((resolve) => setTimeout(resolve, 8000))]);
    window.scrollTo(0, 0);
  });
}

for (const width of [390, 1024, 1440]) {
  test(`a card's count of finishes is read in full under its words, never over its picture, at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await openHydrated(page, "/collections/tubes-terre");
    await loadAllPictures(page);
    const counts = page.locator("#products .fb-fit-dots--count");
    expect(await counts.count()).toBeGreaterThan(0);
    const overlaps = await counts.evaluateAll((nodes) =>
      nodes.map((node) => {
        const cell = node.closest(".fb-fit-cell") as HTMLElement;
        const text = node.getBoundingClientRect();
        const picture = cell.querySelector("img")?.getBoundingClientRect();
        const box = cell.getBoundingClientRect();
        const crosses = picture !== undefined && text.top < picture.bottom && text.bottom > picture.top && text.left < picture.right && text.right > picture.left;
        const inside = text.left >= box.left && text.right <= box.right && text.top >= box.top && text.bottom <= box.bottom;
        return { crosses, inside, clipped: node.scrollWidth > node.clientWidth };
      }),
    );
    for (const overlap of overlaps) expect(overlap).toEqual({ crosses: false, inside: true, clipped: false });
  });
}

test("a large, light product on white keeps its own white ground; a dark one and the taps' and sanitary packshots stay multiplied", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/tubes-terre");
  await loadAllPictures(page);
  const frame = (name: string) => page.locator(".fb-fit-cell", { hasText: name }).locator(".ad-media--contain");
  await expect(frame("WI-FI Thermostat Matt WHITE")).toHaveAttribute("data-light", "");
  await expect(frame("WI-FI Thermostat Matt BLACK")).not.toHaveAttribute("data-light", "");
  for (const path of ["/collections/fantini-nostromo", "/collections/zucchetti-octo-x", "/collections/ceramica-flaminia-app", "/collections/ceramica-cielo-itaca"]) {
    await openHydrated(page, path);
    await loadAllPictures(page);
    await expect(page.locator(".ad-media--contain > img").first()).toBeVisible();
    await expect(page.locator(".ad-media[data-light]")).toHaveCount(0);
  }
});

test("SensiTerre's colours band: every colour shows its picture in one frame, a colour the surface does not offer marked so", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/florim-sensiterre");
  await loadAllPictures(page);
  const slabs = page.locator("#range .fb-tile-slabs .ad-swatch");
  await expect(slabs).toHaveCount(16);
  await expect(page.locator("#range .fb-tile-slabs .ad-swatch__chip:not(:has(img))")).toHaveCount(0);
  const heights = await page.locator("#range .fb-tile-slabs .ad-swatch__chip").evaluateAll((chips) => chips.map((chip) => Math.round(chip.getBoundingClientRect().height)));
  expect(new Set(heights).size).toBe(1);
  // Cotone Grana is made in the Grana surfaces only: under the first surface it is struck through and says so in words.
  const grana = slabs.filter({ hasText: "Cotone Grana" });
  await expect(grana).toHaveClass(/ad-swatch--unavailable/u);
  await expect(grana).toHaveAttribute("aria-disabled", "true");
  await expect(grana).toContainText("Όχι σε Matte - R10 + PTV");
  // Choosing a Grana surface moves the choice to a colour it offers, and offers the Grana colours.
  await page.locator("#range [role='radiogroup']").last().getByRole("radio", { name: /^Matte - R10$/u }).click();
  await expect(slabs.filter({ hasText: "Cotone Grana" })).not.toHaveClass(/ad-swatch--unavailable/u);
  await expect(page.locator("#range .fb-tile-slabs .ad-swatch[aria-checked='true']")).not.toHaveClass(/ad-swatch--unavailable/u);
});

test("Itaca's eighteen cards read as one set: every render contained on the card's ground", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/ceramica-cielo-itaca");
  await expect(page.locator("#products .fb-fit-cell")).toHaveCount(18);
  await expect(page.locator("#products .fb-fit-cell .ad-media:not(.ad-media--contain)")).toHaveCount(0);
});

test("a tile collection's product without a picture is a line of its name under the cards, never an empty frame", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/kronos-pierre-vive");
  await loadAllPictures(page);
  const products = page.locator("#products");
  await expect(products.locator(".ad-media--empty")).toHaveCount(0);
  await expect(products.locator(".fb-collection-grid + .fb-lines .fb-line")).toHaveCount(1);
  await expect(products.locator(".fb-collection-grid .ad-card:not(:has(img))")).toHaveCount(0);
});

/** The computed blend of a product sheet's main picture, after every picture has loaded. */
async function stageBlend(page: import("@playwright/test").Page, path: string): Promise<string> {
  await openHydrated(page, path);
  await loadAllPictures(page);
  const picture = page.locator(":is(.fb-product-figure .ad-media--contain, .site-gallery--contain .ad-gallery__stage) img").first();
  await expect(picture).toBeVisible();
  return picture.evaluate((img) => getComputedStyle(img).mixBlendMode);
}

test("a white product keeps its own white ground on its own page too; tap and sanitary packshots there stay multiplied (A-04)", async ({ page }) => {
  test.setTimeout(150_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  expect(await stageBlend(page, "/products/tubes-terre-wi-fi-thermostat-matt-white")).toBe("normal");
  expect(await stageBlend(page, "/products/tubes-terre-wi-fi-thermostat-matt-black")).toBe("multiply");
  for (const path of ["/products/fantini-nostromo-5002e903wf", "/products/ceramica-flaminia-app-ap62a", "/products/zucchetti-r96545", "/products/ceramica-cielo-enjoy-ejbi"]) {
    expect(await stageBlend(page, path)).toBe("multiply");
    // Every thumbnail of a contained gallery stays multiplied as well.
    const thumbs = await page.locator(".site-gallery--contain .ad-gallery__thumb img").evaluateAll((imgs) => imgs.map((img) => getComputedStyle(img).mixBlendMode));
    expect(thumbs.every((blend) => blend === "multiply")).toBe(true);
  }
});

/** A product group as a collection page's markup gives it: its id, and the columns it takes (0: the whole row). */
interface GroupMark {
  readonly id: string;
  readonly span: number;
}

/**
 * The first collection page, in the records' order, whose products stand in two groups of one column each, one after the
 * other, the first at the start of a row (the first group, or after a group that takes the whole row): two such groups fit
 * one row at every width. Found in each page's own markup, so that the test follows the records: a group's width
 * changes as its products gain photographs.
 */
async function smallPair(request: APIRequestContext): Promise<{ path: string; first: string; second: string } | undefined> {
  for (const record of collectionRecords()) {
    const path = `/collections/${record.slug}`;
    const html = await (await request.get(path)).text();
    const groups: readonly GroupMark[] = [...html.matchAll(/<section class="fb-fit-group((?: [^"]*)?)" id="([^"]+)"/gu)].map((match) => ({
      id: match[2] ?? "",
      span: Number(/\bfb-fit-group--span-(\d)\b/u.exec(match[1] ?? "")?.[1] ?? 0),
    }));
    const at = groups.findIndex((group, index) => group.span === 1 && groups[index + 1]?.span === 1 && (index === 0 || groups[index - 1]?.span === 0));
    const [first, second] = [groups[at], groups[at + 1]];
    if (first !== undefined && second !== undefined) return { path, first: first.id, second: second.id };
  }
  return undefined;
}

test("small groups stand side by side in one row, in the page's order (q-small-groups)", async ({ page, request }) => {
  test.setTimeout(120_000);
  const pair = await smallPair(request);
  test.skip(pair === undefined, "no collection page holds two groups of one column one after the other");
  for (const width of [1440, 1024, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await openHydrated(page, pair?.path ?? "/");
    const boxes = await page.locator("#products .fb-fit-group").evaluateAll((groups) =>
      groups.map((group) => {
        const box = group.getBoundingClientRect();
        return { id: group.id, top: Math.round(box.top + window.scrollY), left: Math.round(box.left), width: Math.round(box.width) };
      }),
    );
    // The page's order is the reading order: each group starts below the one before it, or beside it in the same row.
    for (let index = 1; index < boxes.length; index++) {
      const [before, after] = [boxes[index - 1], boxes[index]];
      expect(after.top > before.top || (after.top === before.top && after.left > before.left)).toBe(true);
    }
    // The two small groups, one column each, share a row.
    const first = boxes.find((box) => box.id === pair?.first);
    const second = boxes.find((box) => box.id === pair?.second);
    expect(first, `${width}px`).toBeDefined();
    expect(second?.top, `${width}px`).toBe(first?.top);
    expect(second?.left ?? 0, `${width}px`).toBeGreaterThan(first?.left ?? 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
  }
});

test("a group shows its first eight products, then «Εμφάνιση όλων (n)», which opens in place (q-tall)", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openHydrated(page, "/collections/ceramica-cielo-itaca");
  const basins = page.locator("#products-basin");
  await expect(basins.locator(".fb-fit-cell:visible")).toHaveCount(8);
  const summary = basins.locator("summary");
  await expect(summary).toHaveText("Εμφάνιση όλων (11)");
  await summary.click();
  await expect(basins.locator(".fb-fit-cell:visible")).toHaveCount(11);
  await summary.press("Enter");
  await expect(basins.locator(".fb-fit-cell:visible")).toHaveCount(8);
});

test("the fold works without scripts, and a link to a folded product opens it", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  await page.goto("/collections/ceramica-cielo-itaca");
  const basins = page.locator("#products-basin");
  await expect(basins.locator(".fb-fit-cell:visible")).toHaveCount(8);
  await basins.locator("summary").click();
  await expect(basins.locator(".fb-fit-cell:visible")).toHaveCount(11);
  const folded = await page.locator("#products-basin details .fb-fit-cell").first().getAttribute("id");
  await page.goto(`/collections/ceramica-cielo-itaca#${folded}`);
  await expect(page.locator(`[id="${folded}"]`)).toBeVisible();
  await expect(page.locator("#products-basin details")).toHaveAttribute("open", "");
  await context.close();
});
