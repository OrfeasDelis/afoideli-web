// Round 17, wave 8b (RD-09): npm run floor-bath:build leaves out the Floor + Bath rules no element of the site can carry
// (scripts/build-floor-bath.ts, change d). In the browser, on a page of every kind the site serves (Home, the indexes, a
// category, a brand, a showroom, a collection of every family the records hold, a product, the search's results, an address
// that is no page; Greek and English) and in the states those pages reach later (the menu open, the search open with its
// picks, the saved list open, every disclosure open, at a phone's width and a desktop's): every rule of the vendored
// stylesheet whose selector matches an element of the page, its states and pseudo-elements set aside, is one the generated
// file holds, word for word. The pages are derived from the records, never named. No colour literal appears in this file.
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Page } from "@playwright/test";
import { buildFloorBathCss, OUTPUT_PATH } from "../../scripts/build-floor-bath.ts";
import { parseCss, splitSelectors, type CssNode } from "../../scripts/lib/css-rules.ts";
import { openHydrated } from "./hydration.ts";
import { categoryIds, collectionRecords, showroomPages } from "./records.ts";

interface VendoredRule {
  readonly text: string;
  readonly selectors: readonly string[];
}

/** Every style rule of a stylesheet, inside its at-rules too, as its text and its selectors. */
function rulesOf(css: string): readonly VendoredRule[] {
  const walk = (nodes: readonly CssNode[]): readonly VendoredRule[] =>
    nodes.flatMap((node) => (node.kind === "rule" ? [{ text: css.slice(node.start, node.end), selectors: splitSelectors(node.selector) }] : walk(node.children)));
  return walk(parseCss(css));
}

const VENDORED = rulesOf(buildFloorBathCss(undefined, null));
const EMITTED = new Set(rulesOf(readFileSync(OUTPUT_PATH, "utf8")).map((rule) => rule.text));

const CONTENT = fileURLToPath(new URL("../../content/", import.meta.url));
const firstSlug = (folder: string): string => {
  const [file] = readdirSync(`${CONTENT}${folder}`).filter((name) => name.endsWith(".json")).sort();
  return (JSON.parse(readFileSync(`${CONTENT}${folder}/${file ?? ""}`, "utf8")) as { readonly slug: string }).slug;
};

/** One collection of each category the records hold, the first of each in file order. */
const FAMILY_PAGES = [...new Map(collectionRecords().map((record) => [record.category ?? "", `/collections/${record.slug}`])).values()];
const BRAND = firstSlug("brands");
const PAGES: readonly string[] = [
  "/",
  "/brands",
  "/collections",
  "/showrooms",
  "/contact",
  "/credits",
  `/categories/${categoryIds()[0] ?? ""}`,
  `/brands/${BRAND}`,
  showroomPages()[0] ?? "/showrooms",
  ...FAMILY_PAGES,
  `/products/${firstSlug("products")}`,
  `/search?q=${BRAND}`,
  "/search?q=zzzz",
  "/no-such-page",
  "/en",
  `/en${FAMILY_PAGES[0] ?? ""}`,
];

/** The indexes of the vendored rules one of whose selectors matches an element of the page, its states set aside. */
async function matchedRules(page: Page): Promise<readonly number[]> {
  return page.evaluate((rules) => {
    const STATES = /^(hover|focus|focus-visible|focus-within|active|visited|link|any-link|checked|indeterminate|target|placeholder-shown|disabled|enabled|read-only|read-write|required|optional|valid|invalid|user-invalid|user-valid|default|autofill|-webkit-autofill|popover-open|open|modal|fullscreen)$/u;
    const split = (list: string): string[] => {
      const parts: string[] = [];
      let depth = 0;
      let current = "";
      for (const ch of list) {
        if (ch === "(" || ch === "[") depth += 1;
        if (ch === ")" || ch === "]") depth -= 1;
        if (ch === "," && depth === 0) {
          parts.push(current);
          current = "";
        } else current += ch;
      }
      return [...parts, current].map((part) => part.trim()).filter((part) => part !== "");
    };
    // States, pseudo-elements and :not() taken out, so that what a selector needs of the page's elements is left.
    const relax = (selector: string): string => {
      let out = "";
      let at = 0;
      while (at < selector.length) {
        const ch = selector[at] ?? "";
        if (ch === "[") {
          const close = selector.indexOf("]", at);
          out += selector.slice(at, close + 1);
          at = close + 1;
        } else if (ch === ":") {
          const double = selector[at + 1] === ":";
          let end = at + (double ? 2 : 1);
          while (end < selector.length && /[-\w]/u.test(selector[end] ?? "")) end += 1;
          const name = selector.slice(at + (double ? 2 : 1), end).toLowerCase();
          let argument: string | null = null;
          if (selector[end] === "(") {
            let depth = 1;
            let close = end + 1;
            for (; close < selector.length && depth > 0; close += 1) {
              if (selector[close] === "(") depth += 1;
              else if (selector[close] === ")") depth -= 1;
            }
            argument = selector.slice(end + 1, close - 1);
            end = close;
          }
          const dropped = double || name === "before" || name === "after" || name === "not" || STATES.test(name);
          if (!dropped) out += argument !== null && /^(is|where|has|matches)$/u.test(name) ? `:${name}(${split(argument).map((part) => relax(part) || "*").join(", ")})` : selector.slice(at, end);
          at = end;
        } else {
          out += ch;
          at += 1;
        }
      }
      const trimmed = out.trim();
      return trimmed === "" || /[>+~]$/u.test(trimmed) ? `${trimmed} *`.trim() : trimmed;
    };
    const matches = (selector: string): boolean => {
      try {
        return document.querySelector(relax(selector)) !== null;
      } catch {
        return true;
      }
    };
    return rules.flatMap((selectors, index) => (selectors.some(matches) ? [index] : []));
  }, VENDORED.map((rule) => rule.selectors));
}

/** The rules the page's elements match that the generated stylesheet does not hold. */
async function missing(page: Page): Promise<readonly string[]> {
  return (await matchedRules(page)).map((index) => VENDORED[index]?.text ?? "").filter((text) => !EMITTED.has(text));
}

test.describe("the Floor + Bath rules the served pages use (RD-09)", () => {
  test("are emitted, every one, on a page of every kind", async ({ page }) => {
    test.setTimeout(240_000);
    expect(VENDORED.length).toBeGreaterThan(EMITTED.size);
    for (const path of PAGES) {
      await page.goto(path);
      expect(await missing(page), path).toEqual([]);
    }
  });

  for (const width of [390, 1440]) {
    test(`are emitted in the states the pages reach later, at ${width}px`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width, height: 900 });
      // Each state from a page of its own, so that none is left open under the next.
      await openHydrated(page, "/");
      await page.locator("#menu-toggle").click();
      await expect(page.locator(".menu-panel.open")).toBeVisible();
      if (width < 1051) await page.locator("#panel-search").pressSequentially(BRAND.slice(0, 3));
      expect(await missing(page), "the menu, open").toEqual([]);
      if (width >= 1051) {
        await openHydrated(page, "/");
        await page.locator(".hbtn--search").click();
        await page.locator("#header-search").pressSequentially(BRAND.slice(0, 3));
        expect(await missing(page), "the search, open").toEqual([]);
      }
      await openHydrated(page, "/");
      await page.locator(".hbtn[aria-haspopup=dialog]").click();
      expect(await missing(page), "the saved list, open").toEqual([]);
      for (const path of FAMILY_PAGES) {
        await openHydrated(page, path);
        await page.evaluate(() => document.querySelectorAll("details").forEach((details) => details.setAttribute("open", "")));
        expect(await missing(page), `${path}, its disclosures open`).toEqual([]);
      }
    });
  }
});
