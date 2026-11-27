// The breadcrumb in the browser (components/shell/Breadcrumb, styles/shell/breadcrumb.css), on a product page, read
// from the records (records.ts), whose trail runs from Home through the product's category and collection to the
// product. From 1051px the trail draws every item, each after a «›» but the first. To 1050px it draws «…», the parent
// and the current page; «…», used from the keyboard or with the mouse, shows the rest. The expanded trail is then the
// wide one, every item in its order after its «›», without «…», at every width. Focus does not go with the button: it
// moves on to the first item the button revealed, with its ring when the keyboard used it and, in Chromium, without
// one after a click. The words come from the site's messages. No colour or font literal appears in this file: npm run
// verify scans it.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Locator, type Page } from "@playwright/test";
import * as z from "zod";
import { openHydrated } from "./hydration.ts";
import { productPages } from "./records.ts";

const Messages = z.object({ site: z.object({ shell: z.object({ breadcrumb: z.string(), breadcrumbMore: z.string() }) }) });
const MESSAGES = fileURLToPath(new URL("../../messages/el.json", import.meta.url));
const WORDS = Messages.parse(JSON.parse(readFileSync(MESSAGES, "utf8"))).site.shell;

const HEIGHT = 900;
/** A window from which the trail draws every item (above 1050px, styles/shell/breadcrumb.css). */
const WIDE = 1440;
/** A phone's window and a tablet's, where the trail folds. */
const NARROW = [390, 900] as const;
/** More Tab presses than the page has stops before its breadcrumb. */
const TAB_LIMIT = 100;

/** An item of the trail as the page draws it: its words, and what its ::before draws (the «›», or none). */
interface DrawnItem {
  readonly text: string;
  readonly separator: string;
}

/** The items of the trail that the page draws, in their order. */
function drawnItems(trail: Locator): Promise<readonly DrawnItem[]> {
  return trail.locator("li").evaluateAll((items) =>
    items
      .filter((item) => item.checkVisibility())
      .map((item) => ({ text: (item.textContent ?? "").trim(), separator: getComputedStyle(item, "::before").content })),
  );
}

/** Presses Tab from the top of the page until the control has focus, as a keyboard reaches it. */
async function tabTo(page: Page, control: Locator): Promise<void> {
  for (let step = 0; step < TAB_LIMIT; step += 1) {
    await page.keyboard.press("Tab");
    if (await control.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error(`Tab did not reach the control in ${TAB_LIMIT} presses`);
}

const [PRODUCT] = productPages();

for (const width of NARROW) {
  for (const way of ["keyboard", "mouse"] as const) {
    test(`at ${width}px, «…» used with the ${way} shows every item of the trail, as from 1051px, and hands focus to the first one it revealed`, async ({
      page,
      browserName,
    }) => {
      expect(PRODUCT, "a product record").toBeDefined();
      await page.setViewportSize({ width: WIDE, height: HEIGHT });
      await openHydrated(page, PRODUCT ?? "");
      const trail = page.getByRole("navigation", { name: WORDS.breadcrumb, exact: true });
      const more = trail.getByRole("button", { name: WORDS.breadcrumbMore, exact: true });

      // The wide trail: Home, the category, the collection and the product, each after a «›» but the first.
      const whole = await drawnItems(trail);
      await expect(more).toBeHidden();
      expect(whole.length, "a trail with an item above the parent").toBeGreaterThanOrEqual(3);
      expect(whole[0]?.separator, "the first item draws no «›»").toBe("none");
      const separator = whole[1]?.separator ?? "";
      expect(separator, "the next ones draw one").not.toBe("none");
      expect(whole.slice(1).map((item) => item.separator)).toEqual(whole.slice(1).map(() => separator));

      // Folded: «…», then the parent and the current page as the wide trail draws them.
      await page.setViewportSize({ width, height: HEIGHT });
      await expect(more).toBeVisible();
      const folded = await drawnItems(trail);
      expect(folded, "the folded trail").toHaveLength(3);
      expect(folded.slice(1), "the parent and the current page").toEqual(whole.slice(-2));
      const firstRevealed = trail.getByRole("link", { name: whole[0]?.text ?? "", exact: true });
      await expect(firstRevealed).toBeHidden();

      if (way === "keyboard") {
        await tabTo(page, more);
        await page.keyboard.press("Enter");
      } else {
        await more.click();
      }

      await expect(more, "«…» goes once the trail is expanded").toBeHidden();
      expect(await drawnItems(trail), "the expanded trail is the wide one").toEqual(whole);
      await expect(firstRevealed, "focus moves on to the first item the button revealed").toBeFocused();
      // The ring shows when the keyboard used the button. After a click Chromium draws none; the other engines have
      // heuristics of their own for focus a script moves, so a click's case is read in Chromium only.
      const ring = await firstRevealed.evaluate((link) => link.matches(":focus-visible"));
      if (way === "keyboard") expect(ring, "the focus ring shows when the keyboard used the button").toBe(true);
      else if (browserName === "chromium") expect(ring, "no focus ring after a click").toBe(false);

      // Expanded, the trail draws the same at every width.
      await page.setViewportSize({ width: WIDE, height: HEIGHT });
      expect(await drawnItems(trail), "the expanded trail from 1051px").toEqual(whole);
      await expect(more).toBeHidden();
    });
  }
}
