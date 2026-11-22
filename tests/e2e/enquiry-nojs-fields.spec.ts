// Round 17, wave 8 (BR-16; the owner's answer of 22 November: "fields first, then the time"), in the browser without
// scripts: a form sent empty at once is answered with what is missing, where the answer was only «Στάλθηκε πολύ γρήγορα…»,
// below the fold with no field marked. The page lands on the form, the error summary stands in view at its top with a link
// to each field, and each field is marked. The answer comes before the mail settings are read, so this runs against any
// server. Each visitor comes from a network of its own (an X-Forwarded-For address, as the enquiry spec sends), so the
// per-address limit, which the unit tests cover, stops no test. Greek and English. No colour literal appears in this file
// (npm run verify scans it).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Browser, type Page } from "@playwright/test";

type Messages = {
  readonly tpl: { readonly enquiryForm: Readonly<Record<string, string>> };
  readonly site: { readonly enquiry: Readonly<Record<string, string>> };
};
const read = (lang: string): Messages => JSON.parse(readFileSync(fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url)), "utf8")) as Messages;
const WORDS = { el: read("el"), en: read("en") } as const;

let network = 40;

async function visitor(browser: Browser, width: number): Promise<Page> {
  network += 1;
  const context = await browser.newContext({
    javaScriptEnabled: false,
    viewport: { width, height: 900 },
    extraHTTPHeaders: { "x-forwarded-for": `198.19.${network}.1` },
    reducedMotion: "reduce",
  });
  return context.newPage();
}

for (const lang of ["el", "en"] as const) {
  for (const width of [1440, 390]) {
    test(`without scripts, a form sent empty at once says what is missing, in view (${lang}, ${width}px)`, async ({ browser, baseURL }) => {
      const words = WORDS[lang];
      const page = await visitor(browser, width);
      await page.goto(`${baseURL}${lang === "el" ? "" : "/en"}/contact`);
      await Promise.all([page.waitForLoadState("load"), page.locator("#enquiry form button[type='submit']").click()]);
      await page.waitForLoadState("load");
      const summary = page.getByText(words.tpl.enquiryForm.errorSummaryTitle ?? "", { exact: true });
      await expect(summary).toBeVisible();
      await expect(summary).toBeInViewport();
      for (const field of ["name", "email", "consent"]) await expect(page.locator(`#enquiry form [name='${field}']`)).toHaveAttribute("aria-invalid", "true");
      const early = (words.site.enquiry.early ?? "").split(".")[0] ?? "";
      await expect(page.getByText(early)).toHaveCount(0);
      await page.context().close();
    });
  }
}
