// The global styles, against the production build (in Chromium; in Firefox and WebKit too under npm run e2e:all): the
// .ad-page shell, the container rules, the next/font Manrope face at every weight, and the component library's fixed
// drawers and toast on a scrolled page. Expected values are read at run time from the page itself (custom properties,
// the next/font variable, document.fonts), and the drawer and toast markup comes from the original design package's
// own templates (tests/fixtures/overlay-fixture.ts), so nothing the design defines is repeated here. No colour or font
// literal appears in this file: npm run verify scans it.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import type { Page } from "@playwright/test";
import { openHydrated, ROUTE_ANNOUNCER } from "./hydration.ts";
import { previewRouteBuilt } from "./preview-build.ts";
import { scrollWindow } from "./window-scroll.ts";

/** The custom property next/font sets on <html> for the Manrope face: `variable` in app/fonts.ts. */
const FONT_VARIABLE = "--font-manrope";

/** Prints the overlay markup. It runs as a separate Node process: jsdom cannot load in a Playwright worker (see there). */
const OVERLAY_FIXTURE = fileURLToPath(new URL("../fixtures/overlay-fixture.ts", import.meta.url));

const PAGES = [
  { lang: "el", path: "/" },
  { lang: "en", path: "/en" },
] as const;
// The tests that measure on the preview route, a page without the site's frame, skip on a build without the route.
const SHELL_NEEDS_PREVIEW = "The design system's shell is read on the preview route: a build made with DS_PREVIEW off has none";

// Next.js places its own elements in <body> beside the layout's .ad-page: scripts and an empty <div hidden> (its
// metadata boundary), neither displayed, and its route announcer (ROUTE_ANNOUNCER, hydration.ts). Nothing else may be
// displayed outside .ad-page.

// The component library's two container breakpoints, --layout-bp-md and --layout-bp-lg in styles/tokens.css.
const MD = 600;
const LG = 1024;
/** .ad-wrap's side padding in each band of the page container's width (styles/base.css, Layout): the layout margin
 * tokens, which read the page's side margin, --g. */
const BANDS = [
  { token: "--layout-margin-sm", widths: [390, MD - 1] },
  { token: "--layout-margin-md", widths: [MD, 768, LG - 1] },
  { token: "--layout-margin-lg", widths: [LG, 1440] },
] as const;

const WEIGHTS = [300, 400, 500, 600, 700] as const;
const SAMPLES = [
  { lang: "el", text: "Ξεσκεπάζω την ψυχοφθόρα βδελυγμία" },
  { lang: "en", text: "The quick brown fox jumps over the lazy dog" },
] as const;

const SPACER_HEIGHT = 4000;
const SCROLL_TO = 2000;
/** The fixture's fixed overlays and their panels, found by the hooks the original markup carries. */
const OVERLAYS = {
  "mobile navigation": "[data-ad-drawer]:has(.ad-navlist)",
  "mobile navigation panel": "[data-ad-drawer]:has(.ad-navlist) > .ad-drawer__panel",
  "saved list": "[data-ad-drawer]:has([data-ad-shortlist-list])",
  "saved list panel": "[data-ad-drawer]:has([data-ad-shortlist-list]) > .ad-drawer__panel",
  toast: "[data-ad-toast]",
} as const;

interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

interface OverlayLayout {
  readonly window: { readonly width: number; readonly height: number };
  readonly boxes: Readonly<Record<string, Box | null>>;
}

/** Whether a unicode-range value ("U+0-10FFFF", "U+370-3FF, U+1F00-1FFF", "U+4??") includes every character of text. */
function covers(unicodeRange: string, text: string): boolean {
  const ranges = unicodeRange.split(",").map((part) => {
    const [start = "", end = start] = part.trim().replace(/^u\+/i, "").split("-");
    return [parseInt(start.replace(/\?/g, "0"), 16), parseInt(end.replace(/\?/g, "f"), 16)] as const;
  });
  return Array.from(text).every((char) => {
    const code = char.codePointAt(0) ?? -1;
    return ranges.some(([from, to]) => code >= from && code <= to);
  });
}

/** The original open mobile navigation and saved list, and the toast as shown, rendered by bundle.js in jsdom. */
function overlayFixture(): string {
  return execFileSync(process.execPath, [OVERLAY_FIXTURE], { encoding: "utf8" });
}

async function measureOverlays(page: Page): Promise<OverlayLayout> {
  return page.evaluate((selectors) => {
    const boxes = Object.fromEntries(
      Object.entries(selectors).map(([name, selector]) => {
        const box = document.querySelector(selector)?.getBoundingClientRect();
        return [name, box ? { x: box.x, y: box.y, width: box.width, height: box.height } : null];
      }),
    );
    const root = document.documentElement;
    return { window: { width: root.clientWidth, height: root.clientHeight }, boxes };
  }, OVERLAYS);
}

for (const { lang, path } of PAGES) {
  test(`${lang}: body has no margin, and div.ad-page is its direct child and holds the page`, async ({ page }) => {
    await openHydrated(page, path);
    const shell = await page.evaluate(() => {
      const body = getComputedStyle(document.body);
      const root = document.querySelector("body > div.ad-page");
      return {
        margin: [body.marginTop, body.marginRight, body.marginBottom, body.marginLeft],
        roots: document.querySelectorAll(".ad-page").length,
        isChildOfBody: root !== null,
        holdsMain: Boolean(root?.querySelector("#main")),
        displayedOutside: Array.from(document.body.children)
          .filter((child) => child !== root && getComputedStyle(child).display !== "none")
          .map((child) => child.localName),
      };
    });
    expect(shell.margin, "body margin").toEqual(["0px", "0px", "0px", "0px"]);
    expect(shell.roots, "one .ad-page").toBe(1);
    expect(shell.isChildOfBody, "div.ad-page is a direct child of body").toBe(true);
    expect(shell.holdsMain, "#main is inside .ad-page").toBe(true);
    expect(
      shell.displayedOutside.filter((name) => name !== ROUTE_ANNOUNCER),
      "nothing but Next's route announcer is displayed outside .ad-page",
    ).toEqual([]);
  });
}

// Measured on the preview route's index, which carries the site's one stylesheet, styles/index.css, as every page does.
const SYSTEM_PAGE = "/ds-preview";

test("container rules switch at 600 and 1024px: .ad-wrap takes the layout margin tokens", async ({ page }) => {
  test.skip(previewRouteBuilt() !== "on", SHELL_NEEDS_PREVIEW);
  await openHydrated(page, SYSTEM_PAGE);
  const breakpoints = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return [root.getPropertyValue("--layout-bp-md").trim(), root.getPropertyValue("--layout-bp-lg").trim()];
  });
  expect(breakpoints, "the switch widths are the system's breakpoint tokens").toEqual([`${MD}px`, `${LG}px`]);
  await page.evaluate(() => {
    const wrap = document.createElement("div");
    wrap.className = "ad-wrap";
    wrap.id = "fixture-wrap";
    document.querySelector("body > div.ad-page")?.append(wrap);
  });
  for (const { token, widths } of BANDS) {
    for (const width of widths) {
      await page.setViewportSize({ width, height: 800 });
      const measured = await page.evaluate((name) => {
        const host = document.querySelector("body > div.ad-page");
        const wrap = document.getElementById("fixture-wrap");
        if (!host || !wrap) throw new Error("the .ad-wrap fixture is missing");
        const style = getComputedStyle(wrap);
        // The token's length at this width, read as a padding like the one it is compared with: a probe padded by the
        // token (it may be a clamp() of the window's width). A probe's width would not do: a box is laid out in whole
        // layout units, 1/64px, so that 3% of a 768px window, 23.04px, reads 23.0312px as a width.
        const probe = document.createElement("div");
        probe.style.paddingLeft = `var(${name})`;
        host.append(probe);
        const length = getComputedStyle(probe).paddingLeft;
        probe.remove();
        return {
          container: host.getBoundingClientRect().width,
          token: getComputedStyle(document.documentElement).getPropertyValue(name).trim() === "" ? "" : length,
          padding: [style.paddingLeft, style.paddingRight],
        };
      }, token);
      expect(measured.container, `.ad-page fills a ${width}px window`).toBe(width);
      expect(measured.token, `${token} is defined`).not.toBe("");
      expect(measured.padding, `.ad-wrap side padding at ${width}px is ${token}`).toEqual([measured.token, measured.token]);
    }
  }
});

test("Greek and Latin text in .ad-page renders in the next/font Manrope face at weights 300 to 700", async ({ page }) => {
  await openHydrated(page, "/");
  const result = await page.evaluate(
    async ({ weights, samples, variable }) => {
      const host = document.querySelector("body > div.ad-page");
      if (!host) throw new Error("no body > div.ad-page");
      const unquote = (name: string): string => name.trim().replace(/^(["'])(.*)\1$/, "$2");
      const firstFamily = (list: string): string => unquote(list.split(",")[0] ?? "");
      const blocks = weights.flatMap((weight) =>
        samples.map(({ lang, text }) => {
          const block = document.createElement("p");
          block.lang = lang;
          block.textContent = text;
          block.style.fontWeight = String(weight);
          host.append(block);
          return { weight, lang, text, block };
        }),
      );
      host.getBoundingClientRect(); // lays the text out, which starts loading the faces it needs
      await document.fonts.ready;
      const faces = Array.from(document.fonts);
      return {
        nextFontFace: firstFamily(getComputedStyle(document.documentElement).getPropertyValue(variable)),
        blocks: blocks.map(({ weight, lang, text, block }) => {
          const style = getComputedStyle(block);
          const family = firstFamily(style.fontFamily);
          return {
            weight,
            lang,
            text,
            family,
            computedWeight: style.fontWeight,
            faces: faces
              .filter((face) => unquote(face.family) === family)
              .map((face) => ({ weight: face.weight, status: face.status, unicodeRange: face.unicodeRange })),
          };
        }),
      };
    },
    { weights: [...WEIGHTS], samples: [...SAMPLES], variable: FONT_VARIABLE },
  );

  expect(result.nextFontFace, `${FONT_VARIABLE} on <html> names the next/font face`).not.toBe("");
  for (const block of result.blocks) {
    const label = `${block.lang} text at weight ${block.weight}`;
    expect(block.computedWeight, label).toBe(String(block.weight));
    expect(block.family, `${label}: its first family is the next/font face, not a fallback`).toBe(result.nextFontFace);
    const face = block.faces.find((candidate) => candidate.weight === String(block.weight) && candidate.status === "loaded");
    expect(face, `${label}: a loaded ${block.family} face of this weight`).toBeDefined();
    expect(covers(face?.unicodeRange ?? "", block.text), `${label}: the face's unicode-range covers the text`).toBe(true);
  }
});

// Measured on the preview route's index too: it has no site frame, so the component library's drawers and toast are
// the only overlays on it, where Home has the site's own header and menu panel (components/shell).
test("the original design package's drawers and toast stay fixed to the window when the page scrolls", async ({ page }) => {
  test.skip(previewRouteBuilt() !== "on", SHELL_NEEDS_PREVIEW);
  await openHydrated(page, SYSTEM_PAGE);
  await page.evaluate(
    ({ html, spacerHeight }) => {
      const host = document.querySelector("body > div.ad-page");
      if (!host) throw new Error("no body > div.ad-page");
      const spacer = document.createElement("div");
      spacer.style.height = `${spacerHeight}px`;
      host.append(spacer);
      host.insertAdjacentHTML("beforeend", html);
    },
    { html: overlayFixture(), spacerHeight: SPACER_HEIGHT },
  );
  // The drawers' slide-in and the toast's rise animations move the panels while they run: measure once they have
  // ended. Only the overlays' own, so that an animation that never ends elsewhere on a page (Home's line of brands)
  // cannot hold the test.
  await page.evaluate(async (selectors) => {
    const overlays = Object.values(selectors).flatMap((selector) => Array.from(document.querySelectorAll(selector)));
    const own = document.getAnimations().filter((animation) => {
      const target = animation.effect instanceof KeyframeEffect ? animation.effect.target : null;
      return target !== null && overlays.some((overlay) => overlay.contains(target));
    });
    await Promise.all(own.map((animation) => animation.finished));
  }, OVERLAYS);

  const before = await measureOverlays(page);
  const scrolled = await scrollWindow(page, SCROLL_TO);
  const after = await measureOverlays(page);

  for (const name of Object.keys(OVERLAYS)) expect(before.boxes[name], `${name} is in the fixture`).not.toBeNull();
  for (const name of ["mobile navigation", "saved list"]) {
    expect(before.boxes[name], `${name} covers the window`).toEqual({ x: 0, y: 0, ...before.window });
  }
  expect(before.boxes.toast?.height ?? 0, "the toast is shown").toBeGreaterThan(0);
  expect(scrolled, "the page scrolls").toBe(SCROLL_TO);
  expect(after.boxes, "every drawer, panel and the toast keep their place in the window").toEqual(before.boxes);
});
