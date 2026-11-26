// Home against the production build (in Chromium; in Firefox and WebKit too under npm run e2e:all). The opener starts
// at the very top of the window and the header lies over it with no ground, blur or line of its own, at a desktop and a
// phone width: a padding at the main's top would push the opener down and leave the header's paper-coloured words on a
// paper band. The line of brands on the ink band slides, stops under the pointer and from its button, and stands still
// under reduced motion. No colour literal appears in this file (npm run verify scans it): a computed colour is judged
// by its alpha channel only.
import { expect, test, type Locator } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

const WINDOWS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 },
] as const;

/** The brand line's button, as components/templates/home/BrandLine.tsx writes it. */
const PAUSE = "Παύση";
const PLAY = "Αναπαραγωγή";

/** The alpha channel of a computed colour: its fourth channel, or 1 for a colour written with three. */
function alphaOf(colour: string): number {
  if (colour === "transparent") return 0;
  const channels = colour.match(/[\d.]+/g) ?? [];
  return channels.length >= 4 ? Number(channels[3]) : 1;
}

for (const size of WINDOWS) {
  test(`the opener starts at the top of the window and the header lies over it (${size.name}, ${size.width}px)`, async ({ page }) => {
    await page.setViewportSize({ width: size.width, height: size.height });
    await openHydrated(page, "/");
    const hero = await page.locator(".fb-home-hero").boundingBox();
    expect(hero?.y).toBe(0);

    const header = page.locator("header.header");
    const look = await header.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        position: style.position,
        ground: style.backgroundColor,
        image: style.backgroundImage,
        blur: style.backdropFilter || style.getPropertyValue("-webkit-backdrop-filter") || "none",
        line: style.borderBottomColor,
      };
    });
    expect(look.position).toBe("absolute");
    expect(alphaOf(look.ground)).toBe(0);
    expect(look.image).toBe("none");
    expect(look.blur).toBe("none");
    expect(alphaOf(look.line)).toBe(0);

    const box = await header.boundingBox();
    expect(box?.y).toBe(0);
    expect((box?.height ?? Infinity) <= (hero?.height ?? 0)).toBe(true);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

/** The track's animation and its current offset. */
function motionOf(track: Locator): Promise<{ readonly name: string; readonly play: string; readonly transform: string }> {
  return track.evaluate((element) => {
    const style = getComputedStyle(element);
    return { name: style.animationName, play: style.animationPlayState, transform: style.transform };
  });
}

test.describe("the line of brands", () => {
  test("slides, and stops under the pointer and from its button", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHydrated(page, "/");
    // The viewport holds still while the track inside it moves: Playwright scrolls only to an element that is not moving.
    const viewport = page.locator(".fb-home-brands__viewport");
    const track = page.locator(".fb-home-brands__track");
    await viewport.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);

    const before = await motionOf(track);
    expect(before.name).not.toBe("none");
    expect(before.play).toBe("running");
    await expect.poll(async () => (await motionOf(track)).transform).not.toBe(before.transform);

    await viewport.hover();
    expect((await motionOf(track)).play).toBe("paused");
    await page.mouse.move(0, 0);
    expect((await motionOf(track)).play).toBe("running");

    await page.getByRole("button", { name: PAUSE }).click();
    expect((await motionOf(track)).play).toBe("paused");
    await page.getByRole("button", { name: PLAY }).click();
    expect((await motionOf(track)).play).toBe("running");
  });

  test("shows each linked brand whole when it takes focus", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHydrated(page, "/");
    const viewport = page.locator(".fb-home-brands__viewport");
    await viewport.scrollIntoViewIfNeeded();
    await page.mouse.move(0, 0);
    // Let the line move on first, so that some brands lie to the left of the box when focus reaches them.
    await page.waitForTimeout(2500);
    const links = page.getByRole("list", { name: "Brands" }).getByRole("link");
    const count = await links.count();
    expect(count).toBeGreaterThan(0);
    for (let index = 0; index < count; index += 1) {
      const link = links.nth(index);
      await link.focus();
      const shown = await link.evaluate((element) => {
        const box = element.getBoundingClientRect();
        const clip = element.closest(".fb-home-brands__viewport")?.getBoundingClientRect();
        return clip !== undefined && box.left >= clip.left - 1 && box.right <= clip.right + 1;
      });
      expect(shown).toBe(true);
    }
  });

  test("stands still under reduced motion, with no copy and no button", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.setViewportSize({ width: 1440, height: 900 });
    await openHydrated(page, "/");
    expect((await motionOf(page.locator(".fb-home-brands__track"))).name).toBe("none");
    await expect(page.locator(".fb-home-brands__line[aria-hidden='true']")).toBeHidden();
    await expect(page.getByRole("button", { name: PAUSE })).toHaveCount(0);
    // Every brand stands inside the window: the line wraps instead of running off its edge.
    const rights = await page
      .getByRole("list", { name: "Brands" })
      .getByRole("listitem")
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().right));
    expect(rights.length).toBeGreaterThan(0);
    for (const right of rights) expect(right).toBeLessThanOrEqual(1440);
  });
});
