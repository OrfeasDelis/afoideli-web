// Opening a page in the end-to-end tests (DECISIONS.md 1.5): React removes the nodes it did not render from the
// elements it hydrates, so a test that adds to the page, or clicks a client component, waits for hydration first.
// Next.js mounts its route announcer in an effect, which runs only once hydration has committed.
import type { Page } from "@playwright/test";

/**
 * Next.js's route announcer, a visually hidden live region that it places in <body> beside the layout's .ad-page once
 * hydration has committed.
 */
export const ROUTE_ANNOUNCER = "next-route-announcer";

/** Opens a page and waits until React has hydrated it. */
export async function openHydrated(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
}
