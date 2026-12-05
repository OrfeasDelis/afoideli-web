// Against the production build (in Chromium; in Firefox and WebKit too under npm run e2e:all): a product whose record
// takes articles sold separately (a finish option with separate: true, a handle or a rosette its maker sells as an
// article of its own), by the owner's decision of 2026-12-05 («Own list, own choice»). The case is read from the records
// (records.ts), the first such product by file name, and the tests are skipped while no record takes one. On its sheet
// the articles stand as swatch groups of their own after the finishes and their status line, nothing chosen in them at
// first; choosing an article leaves the chosen finish, the stage's photograph and the status line as they are, and
// choosing a finish leaves the article; each group is a radio group whose first option holds the tab stop, whose arrow
// keys move and choose, and whose options draw the finishes' focus ring. Its collection page's cell and its listing's card
// count its own documented finishes alone; the listing's finish filter and the search's results page offer no article
// that no product of its category has for a finish of its own. The record's words and the page's are compared as shown
// (records.ts), whatever the typesetting does to them. The pages are the Greek ones; no page logs an error or scrolls
// sideways. The words come from the site's messages. No colour or font literal appears in this file: npm run
// verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";
import { productsWithSeparateOptions, shown, type SeparateCase } from "./records.ts";

const Messages = z.object({ site: z.object({ units: z.object({ finishes: z.object({ one: z.string(), other: z.string() }) }) }) });
const unit = Messages.parse(JSON.parse(readFileSync(fileURLToPath(new URL("../../messages/el.json", import.meta.url)), "utf8"))).site.units.finishes;
const counted = (count: number): string => `${count} ${count === 1 ? unit.one : unit.other}`;

const CASE: SeparateCase | undefined = productsWithSeparateOptions()[0];

/** The case, for the tests below, which are skipped while there is none. */
function theCase(): SeparateCase {
  if (CASE === undefined) throw new Error("no product record takes an article sold separately");
  return CASE;
}

/** The page's console errors and page errors from now on. */
function errorsOf(page: Page): readonly string[] {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  page.on("pageerror", (error) => errors.push(`page: ${error.message}`));
  return errors;
}

const options = (page: Page): Locator => page.locator("[data-block=options] .fb-product-options");
/** The sheet's option groups, in order: the finishes' first, the articles' last. */
const groups = (page: Page): Locator => options(page).locator(":scope > fieldset");
/** The index-th of the product's groups of articles, which are the block's last groups. */
async function articleGroup(page: Page, index: number): Promise<Locator> {
  return groups(page).nth((await groups(page).count()) - theCase().groups.length + index);
}
/**
 * A legend's own words and its choice, as the page writes them (the stylesheet sets them in capitals), read as the
 * records' words are (shown): the page's typesetting and its white space do not count.
 */
const legendOf = async (group: Locator): Promise<string> => shown(await group.locator("legend").evaluate((legend) => legend.firstChild?.textContent ?? ""));
const choiceOf = async (group: Locator): Promise<string> => shown(await group.locator("legend output").evaluate((output) => output.textContent ?? ""));
/** The stage's pictures, by file: none for a product without a photograph. */
const stageFiles = (page: Page): Promise<string> =>
  page.locator(".fb-product-stage img").evaluateAll((images) => images.map((image) => decodeURIComponent(image.getAttribute("src") ?? "")).join(" | "));
const status = (page: Page): Locator => page.locator("[data-block=options] p[role=status]");
/** The visible articles of a group that can be chosen. */
const choosable = (group: Locator): Locator => group.locator('[role="radio"]:visible:not([aria-disabled="true"])');

/** What a choice of an article must leave as it is: the chosen finishes, the stage and the status line. */
async function finishState(page: Page, finishGroups: number): Promise<readonly string[]> {
  const chosen = await groups(page)
    .evaluateAll((sets, count) => sets.slice(0, count).flatMap((set) => [...set.querySelectorAll('[role="radio"][aria-checked="true"]')].map((radio) => radio.textContent ?? "")), finishGroups);
  const line = (await status(page).count()) === 0 ? "" : await status(page).innerText();
  return [...chosen, await stageFiles(page), line];
}

test.describe("a product that takes articles sold separately", () => {
  test.skip(CASE === undefined, "no product record takes an article sold separately yet");

  test("draws each group of its articles as a swatch group of its own, after the finishes and their status line, nothing chosen", async ({ page }) => {
    const errors = errorsOf(page);
    const { page: path, groups: expectedGroups } = theCase();
    const count = expectedGroups.length;
    await openHydrated(page, path);
    const children = await options(page).evaluate((block) => [...block.children].map((child) => child.tagName.toLowerCase()));
    expect(children.slice(-count)).toEqual(Array(count).fill("fieldset"));
    if (children.includes("p")) expect(children.lastIndexOf("p")).toBeLessThan(children.length - count);
    for (const [index, expected] of expectedGroups.entries()) {
      const group = await articleGroup(page, index);
      expect(await legendOf(group)).toBe(expected.legend);
      expect(await choiceOf(group)).toBe("");
      await expect(group.locator('[role="radio"][aria-checked="true"]')).toHaveCount(0);
      // Each article with its name, as its record writes it, in the record's order.
      // A group without pictures writes «name · note» (NameOption); a swatch, the name over its note.
      const names = await group
        .locator('[role="radio"]')
        .evaluateAll((radios) => radios.map((radio) => (radio.querySelector(".ad-swatch__name")?.firstChild?.textContent ?? radio.textContent ?? "").split(" · ")[0] ?? ""));
      expect(names.map(shown)).toEqual(expected.articles.map((article) => article.name));
    }
    expect(errors).toEqual([]);
  });

  test("holds each group's own choice: the finish, the stage and the status line stay, and a finish chosen leaves the article", async ({ page }) => {
    const errors = errorsOf(page);
    const { page: path, groups: expectedGroups } = theCase();
    const count = expectedGroups.length;
    await openHydrated(page, path);
    const finishGroups = (await groups(page).count()) - count;
    const choices = async (): Promise<readonly string[]> => Promise.all(Array.from({ length: count }, async (_, index) => choiceOf(await articleGroup(page, index))));
    for (let index = 0; index < count; index += 1) {
      const group = await articleGroup(page, index);
      const article = choosable(group).first();
      if ((await article.count()) === 0) continue;
      const before = await finishState(page, finishGroups);
      await article.click();
      await expect(article).toHaveAttribute("aria-checked", "true");
      expect(expectedGroups[index]?.articles.map((item) => item.name)).toContain(await choiceOf(group));
      expect(await finishState(page, finishGroups)).toEqual(before);
      // Chosen again, the article still leaves the stage and the status line as they are.
      await article.click();
      expect(await finishState(page, finishGroups)).toEqual(before);
    }
    const other = groups(page).first().locator('[role="radio"][aria-checked="false"]:visible:not([aria-disabled="true"])').first();
    if (finishGroups > 0 && (await other.count()) > 0) {
      // The finish by its own words, since «not chosen» names another radio once it is chosen.
      const finish = groups(page).first().locator('[role="radio"]').filter({ hasText: (await other.textContent()) ?? "" }).first();
      const kept = await choices();
      await finish.click();
      await expect(finish).toHaveAttribute("aria-checked", "true");
      expect(await choices()).toEqual(kept);
    }
    expect(errors).toEqual([]);
  });

  test("gives each group a roving tab stop on its first article, arrow keys that move and choose, and the focus ring", async ({ page }) => {
    await openHydrated(page, theCase().page);
    const group = await articleGroup(page, 0);
    const articles = choosable(group);
    await expect(articles.first()).toHaveAttribute("tabindex", "0");
    expect(await group.locator('[role="radio"][tabindex="0"]').count()).toBe(1);
    if ((await articles.count()) < 2) return;
    await articles.first().focus();
    await page.keyboard.press("ArrowRight");
    await expect(articles.nth(1)).toBeFocused();
    await expect(articles.nth(1)).toHaveAttribute("aria-checked", "true");
    await expect(articles.nth(1)).toHaveAttribute("tabindex", "0");
    // The ring the finishes' options draw: a swatch rings its chip (styles/components/swatch.css), an option named
    // without a picture rings itself; solid, 2px, in the focus colour as the page resolves --color-focus-ring.
    const ring = await articles.nth(1).evaluate((radio) => {
      const style = getComputedStyle(radio.querySelector(".ad-swatch__chip") ?? radio);
      const probe = document.createElement("div");
      probe.style.color = "var(--color-focus-ring)";
      document.querySelector(".ad-page")?.append(probe);
      const token = getComputedStyle(probe).color;
      probe.remove();
      return { visible: radio.matches(":focus-visible"), style: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor === token };
    });
    expect(ring).toEqual({ visible: true, style: "solid", width: "2px", color: true });
  });

  test("is counted by its own finishes on its collection page's cell and its listing's card, which offer no article", async ({ page }) => {
    const errors = errorsOf(page);
    const { collectionPage, photographed, slug, own, articlesOnly, listing, page: path } = theCase();
    if (collectionPage !== null && photographed) {
      await openHydrated(page, collectionPage);
      const cell = page.locator(`li.fb-fit-cell[id="${slug}"]`);
      await expect(cell).toHaveCount(1);
      const named = (await cell.locator(".fb-fit-dots .ad-sr, .fb-fit-dots--count").allTextContents()).map(shown);
      for (const article of articlesOnly) expect(named).not.toContain(article);
      if (own.length > 0 && own.every((finish) => !finish.swatch)) await expect(cell.locator(".fb-fit-dots")).toHaveText(counted(own.length));
      if (own.some((finish) => finish.swatch)) await expect(cell.locator(".fb-fit-dot")).toHaveCount(Math.min(own.length, 4));
      if (own.length === 0) await expect(cell.locator(".fb-fit-dots")).toHaveCount(0);
    }
    if (listing !== null) {
      await openHydrated(page, listing);
      const card = page.locator(`article:has(a[href="${path}"])`).first();
      if (own.length > 0) await expect(card).toContainText(counted(own.length));
      const filters = (await page.locator('.ad-popover[role="group"] .ad-check__text').allTextContents()).map(shown);
      for (const article of articlesOnly) expect(filters).not.toContain(article);
    }
    expect(errors).toEqual([]);
  });

  test("is never found by an article alone on the search's results page", async ({ page }) => {
    const { articlesOnly, page: path } = theCase();
    for (const article of articlesOnly.slice(0, 3)) {
      await openHydrated(page, `/search?q=${encodeURIComponent(article)}`);
      await expect(page.locator(`main a[href="${path}"]`), article).toHaveCount(0);
    }
  });

  for (const width of [390, 1440]) {
    test(`does not scroll its page sideways at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openHydrated(page, theCase().page);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
});
