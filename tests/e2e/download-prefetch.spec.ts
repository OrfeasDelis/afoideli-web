// In the browser: a file offered for download is fetched only when the visitor asks for it. Next.js prefetches a Link
// once it scrolls into view, so a document's «Λήψη» written as a Link makes a phone that scrolls past it download the
// whole file in the background (9,894,907 bytes of one PDF, measured); the Button writes a download as a plain <a
// download> instead (components/ui/Button/Button.tsx). Every hosted file the review stage offers is on the Downloads
// page of the preview route and on the sample product pages, all through the same component: the test scrolls the
// preview's list into view, waits, and expects no request for the file until its link is pressed. No colour literal
// appears in this file (npm run verify scans it).
import { expect, test } from "@playwright/test";
import { openHydrated } from "./hydration.ts";

test("a document's download link fetches nothing before it is pressed", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const fetched: string[] = [];
  page.on("request", (request) => {
    if (/\.(pdf|dwg|dxf|zip|3ds)(\?|$)/i.test(new URL(request.url()).pathname + new URL(request.url()).search)) fetched.push(request.url());
  });
  await openHydrated(page, "/ds-preview/downloads");
  const links = page.locator("a.ad-download__action[download]");
  expect(await links.count()).toBeGreaterThan(0);
  for (const link of await links.all()) await link.scrollIntoViewIfNeeded();
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(1500);
  expect(fetched).toEqual([]);
  // Pressed, the link downloads its file.
  const [download] = await Promise.all([page.waitForEvent("download"), links.first().click()]);
  expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
});
