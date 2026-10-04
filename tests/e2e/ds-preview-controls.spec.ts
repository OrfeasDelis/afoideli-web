// Step 1.10 (CLAUDE.md, section 4: every control works or states its limitation next to it; SITE_PLAN.md 4.7), in
// Chromium against the production build, in Greek and in English: on every page of the preview route, each control a
// visitor can act on (tests/e2e/control-probe.ts: a button, a native checkbox or radio, or an element of a clickable
// ARIA role, drawn, enabled, and not an option already chosen) is clicked as a visitor clicks it, or, where something
// covers it, pressed with Enter, as the keyboard reaches it. That must change something: the page (an attribute, a
// node or a text; an image's own attributes do not count), the address, a field's value or check, or where focus is.
// A control that changes nothing must be stated: a sentence in its part of the page or the next quotes one of its names
// and says that here it does nothing (tests/app/control-statement.ts). Links are not clicked: where each leads is
// checked by tests/app/preview-links.ts.
//
// Each control is acted on at the first of two widths that draws it, 390 and 1440px: the header's menu button shows
// only below 1024px and its navigation only from 1024px, and no component reads the window's width. A popover that the
// page opens as it loads (the SiteHeader preview's products panel, the FilterBar preview's «Χρήση») closes on a click
// anywhere outside it, which would pass for the effect of any control. So while a control is expanded as the page
// opens, the controls inside the popover are acted on as the page opens, and every other control after a click on the
// page's h1 has closed it. After an action that changed something, the next control is acted on in the page loaded
// anew. One engine is enough: what a control does is the page's code, and ds-preview.spec.ts renders every page in all
// three. So playwright.config.ts runs this file in a Chromium project of its own, "controls", which the three browser
// projects leave out, with at most three workers: it loads its pages hundreds of times, and with more of its tests at
// once, the other specs, which share the machine and the server, ran past their timeouts. No colour or font literal
// appears in this file: npm run verify scans it.
import { expect, test, type Page } from "@playwright/test";
import { PREVIEW_CATALOGUE } from "../../components/ds-preview/catalogue.ts";
import { controlStatement } from "../app/control-statement.ts";
import { CONTROLS, listControls, receivesClick, settle, startWatch, stopWatch, type ControlView } from "./control-probe.ts";
import { ROUTE_ANNOUNCER } from "./hydration.ts";

test.describe.configure({ mode: "parallel" });

const WIDTHS = [390, 1440] as const;
const HEIGHT = 900;
/** The page has settled once nothing in it has changed for this long; it is waited for no longer than the limit. */
const QUIET_MS = 200;
const SETTLE_LIMIT_MS = 5_000;
/** How long an action has to change something: React commits a click's update well within it. */
const WATCH_MS = 200;
const CLICK_TIMEOUT_MS = 5_000;
/** The page is loaded anew after every action that changes something; the FilterBar preview has the most controls. */
const PAGE_TIMEOUT_MS = 600_000;

/** A control that is expanded, as the button of a popover the page opens as it loads. */
const EXPANDED = '[aria-expanded="true"]';

/** The page as it opens, or after a click on its h1, which closes a popover the page opens as it loads. */
type Start = "opened" | "after-heading";

/**
 * Loads the page anew, lets it settle and lists its controls; for "after-heading", first clicks its h1 while a control
 * is expanded. Hydration is waited for, not the images: no control waits for one.
 */
async function open(page: Page, path: string, start: Start): Promise<readonly ControlView[]> {
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
  await page.evaluate(settle, [QUIET_MS, SETTLE_LIMIT_MS] as const);
  const heading = page.locator("main h1");
  if (start === "after-heading" && (await page.locator(EXPANDED).count()) > 0 && (await heading.count()) > 0) {
    await heading.first().click();
    await page.evaluate(settle, [QUIET_MS, SETTLE_LIMIT_MS] as const);
  }
  return page.evaluate(listControls, CONTROLS);
}

/** Acts on the control as a visitor does, with the mouse, or with Enter where something covers it; whether that changed anything. */
async function changes(page: Page, view: ControlView): Promise<boolean> {
  const control = page.locator(CONTROLS).nth(view.index);
  const reachable = await control.evaluate(receivesClick);
  if (!reachable) await control.focus();
  const address = page.url();
  await control.evaluate(startWatch);
  if (reachable) await (view.throughLabel ? control.locator("xpath=ancestor::label[1]") : control).click({ timeout: CLICK_TIMEOUT_MS });
  else await page.keyboard.press("Enter");
  await page.waitForTimeout(WATCH_MS);
  return page.url() !== address || page.evaluate(stopWatch);
}

interface Step {
  readonly view: ControlView;
  readonly start: Start;
}

/** The controls to act on at the window's width, each with its page: inside a popover the page opens, as it opens; the rest after the h1. */
async function plan(page: Page, path: string): Promise<readonly Step[]> {
  const opened = await open(page, path, "opened");
  const afterHeading = await open(page, path, "after-heading");
  const later = new Set(afterHeading.filter((view) => view.clickable).map((view) => view.index));
  return [
    ...opened.filter((view) => view.clickable && !later.has(view.index)).map((view) => ({ view, start: "opened" as const })),
    ...afterHeading.filter((view) => view.clickable).map((view) => ({ view, start: "after-heading" as const })),
  ];
}

/** Acts on each control in turn, loading the page anew after an action that changed something; those that changed nothing and say nothing. */
async function silentAmong(page: Page, path: string, steps: readonly Step[]): Promise<readonly string[]> {
  const silent: string[] = [];
  let state: Start | "changed" = "changed";
  for (const { view, start } of steps) {
    if (state !== start) await open(page, path, start);
    state = (await changes(page, view)) ? "changed" : start;
    if (state === "changed") continue;
    const { names, quoted } = await page.locator(CONTROLS).nth(view.index).evaluate(controlStatement);
    if (quoted.length === 0) silent.push(`«${names.join("» / «")}» (control ${view.index}) does nothing and says nothing next to it`);
  }
  return silent;
}

/** The page's controls that change nothing and say nothing next to it, each acted on at the first width that draws it. */
async function silentControls(page: Page, path: string): Promise<readonly string[]> {
  const silent: string[] = [];
  const acted = new Set<number>();
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: HEIGHT });
    const steps = (await plan(page, path)).filter(({ view }) => !acted.has(view.index));
    for (const { view } of steps) acted.add(view.index);
    silent.push(...(await silentAmong(page, path, steps)).map((finding) => `${finding}, at ${width}px`));
  }
  return silent;
}

/** The control that `selector` finds first, as the page lists it now. */
async function controlAt(page: Page, selector: string): Promise<ControlView> {
  const index = await page.locator(CONTROLS).evaluateAll((controls, target) => controls.findIndex((control) => control.matches(target)), selector);
  if (index < 0) throw new Error(`No control matches ${selector}`);
  return { index, clickable: true, throughLabel: false };
}

const LANGUAGES = [
  { lang: "el", prefix: "" },
  { lang: "en", prefix: "/en" },
] as const;

const PAGES = [{ name: "index", segment: "" }, ...PREVIEW_CATALOGUE.map(({ name }) => ({ name, segment: `/${name}` }))];

test("tells an action that changes something from one that changes nothing", async ({ page }) => {
  // The Button preview's first primary button shows the default state, and nothing stands behind it.
  await open(page, "/ds-preview/button", "after-heading");
  expect(await changes(page, await controlAt(page, ".ad-btn--primary"))).toBe(false);
  // The Shortlist preview's «Not saved» toggle saves Pierre Vive; a saved item's remove button removes itself.
  await open(page, "/ds-preview/shortlist", "after-heading");
  expect(await changes(page, await controlAt(page, ".ad-state .ad-savebtn"))).toBe(true);
  await open(page, "/ds-preview/shortlist", "after-heading");
  expect(await changes(page, await controlAt(page, ".ad-shortlist__item button"))).toBe(true);
});

for (const { lang, prefix } of LANGUAGES) {
  for (const { name, segment } of PAGES) {
    const path = `${prefix}/ds-preview${segment}`;
    test(`${name} (${lang}): every control works or says next to it that here it does nothing`, async ({ page }) => {
      test.setTimeout(PAGE_TIMEOUT_MS);
      expect(await silentControls(page, path), path).toEqual([]);
    });
  }
}
