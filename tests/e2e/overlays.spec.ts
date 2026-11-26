// Against the production build (in Chromium; in Firefox and WebKit too under npm run e2e:all): the component library's
// overlays on the preview route's overlays page (components/ds-preview/OverlaysPreview.tsx) stay fixed to the window on
// a scrolled page, as global-styles.spec.ts proves for the original design package's own markup. Each drawer is opened
// from its real button at a phone's width, where the header shows its menu button and the listing its «Φίλτρα» button:
// the mobile navigation, the search drawer, the saved list and the filter sheet. Each is a modal dialog over the whole
// window with the page behind inert; the drawer and its panel keep their boxes when the window scrolls 2000px; Escape
// closes it and focus returns to its button. The toast, raised by a card's save toggle, keeps its box too. The route is
// never indexed and answers Not found for a page it does not have. The expected words come from the site's messages. No
// colour or font literal appears in this file: npm run verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";

const PAGES = [
  { lang: "el", path: "/ds-preview/overlays" },
  { lang: "en", path: "/en/ds-preview/overlays" },
] as const;

/** A phone's window: below 600px, where the menu button and the sheet's «Φίλτρα» button show (styles/base.css and the components' sheets). */
const PHONE = { width: 390, height: 844 } as const;
const SCROLL_TO = 2000;

const Messages = z.object({
  ds: z.object({
    save: z.string(),
    removeFrom: z.string(),
    addedToast: z.string(),
    menu: z.string(),
    search: z.string(),
    shortlist: z.string(),
    filters: z.string(),
  }),
});
type Words = z.infer<typeof Messages>["ds"];

/** The site's words in the page's language, from messages/<lang>.json. */
function words(lang: "el" | "en"): Words {
  const file = fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url));
  return Messages.parse(JSON.parse(readFileSync(file, "utf8"))).ds;
}

/** A drawer of the component library: its button and the dialog it opens share one name, in the page's language. */
const DRAWERS = [
  { drawer: "mobile navigation", name: (ds: Words): string => ds.menu },
  { drawer: "search drawer", name: (ds: Words): string => ds.search },
  { drawer: "saved list", name: (ds: Words): string => ds.shortlist },
  { drawer: "filter sheet", name: (ds: Words): string => ds.filters },
] as const;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface DrawerLayout {
  readonly window: { readonly width: number; readonly height: number };
  readonly drawer: Box;
  readonly panel: Box | null;
}

/** The drawer's box, its panel's, and the window's size. */
async function layoutOf(dialog: Locator): Promise<DrawerLayout> {
  return dialog.evaluate((drawer) => {
    const box = (element: Element): Box => {
      const { x, y, width, height } = element.getBoundingClientRect();
      return { x, y, width, height };
    };
    const panel = drawer.querySelector(":scope > .ad-drawer__panel");
    const root = document.documentElement;
    return { window: { width: root.clientWidth, height: root.clientHeight }, drawer: box(drawer), panel: panel ? box(panel) : null };
  });
}

/** The toast's box, or null when the page has none. */
async function toastBox(page: Page): Promise<Box | null> {
  return page.evaluate(() => {
    const toast = document.querySelector(".ad-toast")?.getBoundingClientRect();
    return toast ? { x: toast.x, y: toast.y, width: toast.width, height: toast.height } : null;
  });
}

/**
 * Waits until the drawers' slide-in and the toast's rise animations, and a card's hover zoom, have ended: they move
 * what they animate. An animation cancelled on the way, such as a hover transition under the pointer when the page behind turns
 * inert (WebKit rejects its `finished` with an AbortError), moves nothing any more and counts as ended.
 */
async function settle(page: Page): Promise<void> {
  await page.evaluate(async () => {
    const ended = (): undefined => undefined;
    await Promise.all(document.getAnimations().map((animation) => animation.finished.then(ended, ended)));
  });
}

/** Scrolls the window, as a script can while a modal drawer locks the page's own scrolling, and reads where it is. */
async function scrollWindow(page: Page, top: number): Promise<number> {
  return page.evaluate((to) => {
    window.scrollTo(0, to);
    return window.scrollY;
  }, top);
}

for (const { lang, path } of PAGES) {
  for (const { drawer, name } of DRAWERS) {
    test(`${lang}: the ${drawer}, opened from its button, covers the window and stays fixed to it when the page scrolls`, async ({
      page,
    }) => {
      const label = name(words(lang));
      await page.setViewportSize(PHONE);
      await openHydrated(page, path);
      const opener = page.getByRole("button", { name: label, exact: true });
      await opener.click();
      const dialog = page.getByRole("dialog", { name: label, exact: true });
      await expect(dialog).toBeVisible();
      await expect(dialog).toHaveAttribute("aria-modal", "true");
      // The page behind is inert: the header among it. The main is entered instead of marked, since it holds the
      // listing's polite result count, a live region the page lock leaves out so that it is still announced
      // (components/ui/behaviour/page-lock.ts).
      await expect(page.locator("header.ad-header"), "the page behind is inert while the drawer is open").toHaveAttribute("inert", "");
      await settle(page);

      const before = await layoutOf(dialog);
      const scrolled = await scrollWindow(page, SCROLL_TO);
      const after = await layoutOf(dialog);

      expect(before.drawer, "the drawer covers the window").toEqual({ x: 0, y: 0, ...before.window });
      expect(before.panel?.height ?? 0, "its panel is shown").toBeGreaterThan(0);
      expect(scrolled, "the page scrolls").toBe(SCROLL_TO);
      expect(after, "the drawer and its panel keep their place in the window").toEqual(before);

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(opener, "focus returns to the button that opened the drawer").toBeFocused();
    });
  }

  test(`${lang}: a card's save toggle raises the page's toast, which stays fixed to the window when the page scrolls`, async ({
    page,
  }) => {
    const ds = words(lang);
    await openHydrated(page, path);

    // Once saved, the toggle is pressed and its name offers to remove the item.
    await page.getByRole("button", { name: `${ds.save}: Kore` }).click();
    await expect(page.getByRole("button", { name: `${ds.removeFrom}: Kore` })).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByRole("status").filter({ has: page.locator(".ad-toast") })).toHaveText(`${ds.addedToast}: Kore`);
    await expect(page.locator(".ad-toast")).toBeVisible();
    // The toast rises into place, and the card under the pointer zooms its image: measure once both have ended. The
    // toast shows for 2.6 s, far longer than the measurement takes.
    await settle(page);

    const before = await toastBox(page);
    const scrolled = await scrollWindow(page, SCROLL_TO);
    const after = await toastBox(page);

    expect(before?.height ?? 0, "the toast is shown").toBeGreaterThan(0);
    expect(scrolled, "the page scrolls").toBe(SCROLL_TO);
    expect(after, "the toast keeps its place in the window").toEqual(before);
  });
}

test("the preview route is never indexed and answers Not found for a page it does not have", async ({ page }) => {
  await page.goto(PAGES[0].path);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  const missing = await page.request.get("/ds-preview/no-such-preview");
  expect(missing.status()).toBe(404);
});
