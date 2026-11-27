// Scrolling the window in the end-to-end tests. Every page scrolls its window smoothly unless reduced motion is asked
// for (html's scroll-behavior in styles/base.css), a script's window.scrollTo included, so the window reaches the place
// asked for over several frames rather than at once. A spec that scrolls and then measures reads the window's place
// once the scroll has ended.
import type { Page } from "@playwright/test";

/** How long the window's smooth scroll is waited for; a window that has not arrived by then is read where it stands. */
const SCROLL_LIMIT_MS = 3_000;
/** How often the window's place is read while it scrolls: about once a frame. */
const STEP_MS = 16;

/**
 * Scrolls the window to `top` as a script does, waits until it stands there, and returns where it stands: `top` once
 * the smooth scroll has ended, or wherever it stopped if it never got there within the limit, for the spec to report.
 */
export async function scrollWindow(page: Page, top: number): Promise<number> {
  return page.evaluate(
    async ([to, limit, step]) => {
      window.scrollTo(0, to);
      const started = performance.now();
      while (window.scrollY !== to && performance.now() - started < limit) {
        await new Promise((resolve) => setTimeout(resolve, step));
      }
      return window.scrollY;
    },
    [top, SCROLL_LIMIT_MS, STEP_MS] as const,
  );
}
