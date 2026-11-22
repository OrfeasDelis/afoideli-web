// Round 17, wave 8 (BR-07, the owner's answer of 22 November: "The same ring as everywhere else"), in the browser: on the
// Brands page, a brand card reached by the keyboard draws the site's focus ring, a 2px solid ring in the focus colour at a
// 2px offset (CLAUDE.md 3 and 6), where Floor + Bath's own rule drew only a 1.09:1 tint (floor-bath.css,
// .brand-card:focus-visible { outline: none }). The ring is the hand-written layer's (styles/floor-bath/pages.css); the
// generated stylesheet stays untouched. Every linked card, at 1440px and 390px, in Greek and in English. No colour literal
// appears in this file (npm run verify scans it).
import { expect, test, type Page } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

interface Ring {
  readonly style: string;
  readonly width: string;
  readonly offset: string;
  readonly color: string;
  /** The focus colour token, resolved in the page. */
  readonly token: string;
}

/** The focused element's outline, and the focus ring's colour as the page resolves --color-focus-ring. */
async function ringOf(page: Page): Promise<Ring> {
  return page.evaluate(() => {
    const focused = document.activeElement as HTMLElement;
    const style = getComputedStyle(focused);
    const probe = document.createElement("div");
    probe.style.color = "var(--color-focus-ring)";
    document.querySelector(".ad-page")?.append(probe);
    const token = getComputedStyle(probe).color;
    probe.remove();
    return { style: style.outlineStyle, width: style.outlineWidth, offset: style.outlineOffset, color: style.outlineColor, token };
  });
}

/** Tabs from the top of the page until a linked brand card has focus; its address, or null when none takes it. */
async function tabToCard(page: Page, after: string | null): Promise<string | null> {
  for (let step = 0; step < 200; step += 1) {
    await page.keyboard.press("Tab");
    const href = await page.evaluate(() => {
      const focused = document.activeElement;
      return focused instanceof HTMLAnchorElement && focused.classList.contains("brand-card") ? focused.getAttribute("href") : null;
    });
    if (href !== null && href !== after) return href;
  }
  return null;
}

for (const path of ["/brands", "/en/brands"]) {
  for (const width of [1440, 390]) {
    test(`${path}: every linked brand card reached by the keyboard draws the 2px focus ring at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await openHydrated(page, path);
      const cards = await page.locator("main a.brand-card").count();
      expect(cards).toBeGreaterThan(0);
      let previous: string | null = null;
      for (let card = 0; card < cards; card += 1) {
        const href = await tabToCard(page, previous);
        expect(href, `card ${card + 1} of ${cards}`).not.toBeNull();
        const ring = await ringOf(page);
        expect(ring.style, String(href)).toBe("solid");
        expect(ring.width, String(href)).toBe("2px");
        expect(ring.offset, String(href)).toBe("2px");
        expect(ring.color, String(href)).toBe(ring.token);
        previous = href;
      }
    });
  }
}
