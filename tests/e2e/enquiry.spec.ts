// The whole path of an enquiry (step 8; D-04, R-26), in the browser: the site's form on a production server of the
// spec's own, whose mail settings point at the fake mail server of tests/fixtures/fake-smtp.ts on this machine (no TLS,
// which the settings allow for a relay on this machine only). Greek and English, with the page's scripts and without
// them, a mail server that refuses, and the email the fake server received, read as the owner would. Each test comes
// from an address of its own (X-Forwarded-For, which the server reads as the front proxy would set it), so the
// per-address limit, which the unit tests cover, does not stop the next test.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { bodyOf, decodeWords, headerOf } from "../../lib/mail/message.ts";
import { startFakeSmtp, type FakeSmtpServer } from "../fixtures/fake-smtp.ts";
import { ROUTE_ANNOUNCER } from "./hydration.ts";
import { startServer, type TestServer } from "./next-server.ts";

/** Ports 3101 and 3102 are the preview specs'; another run of this spec may name its own. */
const PORT = Number(process.env.E2E_ENQUIRY_PORT ?? "3103");
/** The form waits out its minimum time before it sends (lib/mail/rules.ts): a notice may take that long. */
const ANSWER = { timeout: 15_000 } as const;

type Messages = {
  readonly tpl: { readonly enquiryForm: Readonly<Record<string, string>> };
  readonly site: { readonly enquiry: Readonly<Record<string, string>> };
};
const read = (lang: string): Messages => JSON.parse(readFileSync(fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url)), "utf8")) as Messages;
const EL = read("el");
const EN = read("en");

let mail: FakeSmtpServer;
let server: TestServer;
let address = 10;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  mail = await startFakeSmtp();
  server = await startServer(PORT, {
    SMTP_HOST: "127.0.0.1",
    SMTP_PORT: String(mail.port),
    SMTP_SECURITY: "none",
    ENQUIRY_FROM: "site@afoideli.test",
    ENQUIRY_TO: "owner@afoideli.test",
    SITE_URL: `http://localhost:${PORT}`,
  });
});

test.afterAll(async () => {
  await server?.stop();
  await mail?.close();
});

/** A page of a browser of its own, from an address of its own; without scripts when asked. */
async function visitor(browser: Browser, options: { readonly scripts?: boolean } = {}): Promise<Page> {
  address += 1;
  const context = await browser.newContext({
    baseURL: server.baseURL,
    javaScriptEnabled: options.scripts ?? true,
    extraHTTPHeaders: { "x-forwarded-for": `198.51.100.${address}` },
    // The page scrolls smoothly (floor-bath.css), which keeps a control moving while Playwright scrolls to it again and
    // again; the site turns smooth scrolling off for reduced motion.
    reducedMotion: "reduce",
  });
  return context.newPage();
}

async function open(page: Page, path: string, scripts = true): Promise<void> {
  await page.goto(path);
  if (scripts) await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
}

async function fill(page: Page, words: Messages, fields: { readonly name: string; readonly email: string; readonly message: string }): Promise<void> {
  const form = page.locator("#enquiry form");
  // A record's compact band (A-06) shows its fields once a request type is chosen.
  if ((await form.locator(".site-enquiry__fields").isHidden()) === true) await form.locator(".ad-choice").first().click();
  await form.getByLabel(words.tpl.enquiryForm.name ?? "", { exact: true }).fill(fields.name);
  await form.getByLabel(words.tpl.enquiryForm.email ?? "", { exact: true }).fill(fields.email);
  await form.locator("textarea[name='message']").fill(fields.message);
  await form.locator("input[name='consent']").check();
}

/** The last message the fake mail server received: its headers as written and its body as the owner reads it. */
function lastMail(): { readonly to: readonly string[]; readonly replyTo: string | null; readonly subject: string; readonly body: string } {
  const received = mail.received.at(-1);
  if (received === undefined) throw new Error("the fake mail server received nothing");
  return { to: received.to, replyTo: headerOf(received.data, "Reply-To"), subject: decodeWords(headerOf(received.data, "Subject") ?? ""), body: bodyOf(received.data) };
}

test("a Greek collection page's form sends one email to the owner's address, in Greek, with what the visitor wrote", async ({ browser }) => {
  const page = await visitor(browser);
  await open(page, "/collections/kronos-kore");
  const before = mail.received.length;
  await fill(page, EL, { name: "Ελένη Δοκιμή", email: "eleni@example.com", message: "Καλησπέρα,\nθα ήθελα δείγματα." });
  await page.locator("#enquiry form").getByRole("button", { name: EL.tpl.enquiryForm.submit }).click();

  const notice = page.locator("#enquiry .ad-notice[role='status']");
  await expect(notice).toContainText(EL.site.enquiry.sentTitle ?? "", ANSWER);
  await expect(notice).toBeFocused();
  expect(mail.received).toHaveLength(before + 1);
  const sent = lastMail();
  expect(sent.to).toEqual(["owner@afoideli.test"]);
  expect(sent.replyTo).toBe("<eleni@example.com>");
  expect(sent.subject).toMatch(/^Αίτημα από τον ιστότοπο: /u);
  expect(sent.body).toContain("Σχετικά με: Kore\r\n");
  expect(sent.body).toContain(`Σελίδα: http://localhost:${PORT}/collections/kronos-kore\r\n`);
  expect(sent.body).toContain("Ονοματεπώνυμο: Ελένη Δοκιμή\r\n");
  expect(sent.body).toContain("Μήνυμα:\r\nΚαλησπέρα,\r\nθα ήθελα δείγματα.\r\n");
  expect(sent.body).toContain("Γλώσσα της σελίδας: Ελληνικά\r\n");
  await page.context().close();
});

test("an English page's form sends the same email, in Greek, naming English as the page's language", async ({ browser }) => {
  const page = await visitor(browser);
  await open(page, "/en/contact");
  await fill(page, EN, { name: "Jane Test", email: "jane@example.com", message: "Hello" });
  await page.locator("#enquiry form").getByRole("button", { name: EN.tpl.enquiryForm.submit }).click();

  await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(EN.site.enquiry.sentTitle ?? "", ANSWER);
  const sent = lastMail();
  expect(sent.replyTo).toBe("<jane@example.com>");
  expect(sent.body).toContain(`Σελίδα: http://localhost:${PORT}/en/contact\r\n`);
  expect(sent.body).toContain("Γλώσσα της σελίδας: Αγγλικά\r\n");
  await page.context().close();
});

test("says plainly that nothing was sent when the mail server refuses, with the phones and the email address", async ({ browser }) => {
  const page = await visitor(browser);
  await open(page, "/contact");
  const before = mail.received.length;
  mail.refuseNext("message", 554);
  await fill(page, EL, { name: "Ελένη Δοκιμή", email: "eleni@example.com", message: "Δοκιμή" });
  await page.locator("#enquiry form").getByRole("button", { name: EL.tpl.enquiryForm.submit }).click();

  const notice = page.locator("#enquiry .ad-notice[role='status']");
  await expect(notice).toContainText(EL.site.enquiry.notSentTitle ?? "", ANSWER);
  await expect(notice).toContainText(EL.site.enquiry.failed ?? "");
  await expect(notice.locator("a[href^='tel:']").first()).toBeVisible();
  await expect(notice.locator("a[href^='mailto:']")).toBeVisible();
  await expect(page.locator("#enquiry textarea[name='message']")).toHaveValue("Δοκιμή");
  expect(mail.received).toHaveLength(before);
  await page.context().close();
});

test("without the page's scripts the form still sends, and the page that answers opens at the form", async ({ browser }) => {
  const page = await visitor(browser, { scripts: false });
  await open(page, "/contact", false);
  const before = mail.received.length;
  await fill(page, EL, { name: "Χωρίς Σενάρια", email: "noscript@example.com", message: "Χωρίς JavaScript" });
  // The page was opened just now: wait out the form's minimum time, which nothing in the page can wait for without scripts.
  await page.waitForTimeout(3_200);
  await page.locator("#enquiry form").getByRole("button", { name: EL.tpl.enquiryForm.submit }).click();

  await expect(page).toHaveURL(/\/contact#enquiry$/u);
  await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(EL.site.enquiry.sentTitle ?? "");
  expect(mail.received).toHaveLength(before + 1);
  const sent = lastMail();
  expect(sent.replyTo).toBe("<noscript@example.com>");
  // Without scripts the form cannot send the page's address: the server reads it from the Referer of its own site.
  expect(sent.body).toContain(`Σελίδα: http://localhost:${PORT}/contact\r\n`);
  await page.context().close();
});

test("without the page's scripts a refused field comes back named, with what the visitor wrote kept", async ({ browser }) => {
  const page = await visitor(browser, { scripts: false });
  await open(page, "/en/contact", false);
  const before = mail.received.length;
  await page.locator("#enquiry form").getByLabel(EN.tpl.enquiryForm.email ?? "", { exact: true }).fill("jane@example.com");
  await page.waitForTimeout(3_200);
  await page.locator("#enquiry form").getByRole("button", { name: EN.tpl.enquiryForm.submit }).click();

  await expect(page.locator("#enquiry .ad-notice--error:not([role])")).toContainText(EN.tpl.enquiryForm.errorConsent ?? "");
  await expect(page.locator("#enquiry input[name='email']")).toHaveValue("jane@example.com");
  await expect(page.locator("#enquiry input[name='name']")).toHaveAttribute("aria-invalid", "true");
  expect(mail.received).toHaveLength(before);
  await page.context().close();
});

test("the saved list reaches the request: Contact attaches each saved item, and the email lists it with its page (R-27)", async ({ browser }) => {
  const page = await visitor(browser);
  await open(page, "/products/ceramica-cielo-enjoy-ejbi");
  await page.locator("[data-block='action']").getByRole("button", { name: /^Προσθήκη στη λίστα επιλογών/u }).click();
  await page.getByRole("button", { name: /^Λίστα/u }).first().click();
  const drawer = page.getByRole("dialog");
  await drawer.getByRole("link", { name: "Αίτημα για τις επιλογές" }).click();
  await page.waitForURL(/\/contact#enquiry$/u);
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });

  const chip = page.locator("#enquiry .ad-chiprow").getByRole("button");
  await expect(chip).toHaveCount(1);
  await expect(chip).toContainText("Back to wall one hole bidet");
  await fill(page, EL, { name: "Ελένη Λίστα", email: "list@example.com", message: "Για τη λίστα μου" });
  await page.locator("#enquiry form").getByRole("button", { name: EL.tpl.enquiryForm.submit }).click();

  await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(EL.site.enquiry.sentTitle ?? "", ANSWER);
  const sent = lastMail();
  expect(sent.body).toContain(`Από τη λίστα επιλογών:\r\n- Ceramica Cielo Back to wall one hole bidet (http://localhost:${PORT}/products/ceramica-cielo-enjoy-ejbi)\r\n`);
  await page.context().close();
});

test("a record's band is compact: closed, it is what the request is about and the four types; the head's link lands on it open (A-06)", async ({ browser }) => {
  const page = await visitor(browser);
  await page.setViewportSize({ width: 1440, height: 900 });
  await open(page, "/products/fantini-nostromo-24028436");
  const band = page.locator("#enquiry");
  await expect(band.locator(".site-enquiry__fields")).toBeHidden();
  await expect(band.locator(".ad-choice")).toHaveCount(4);
  const closed = await band.boundingBox();
  expect(closed?.height ?? 0).toBeLessThan(340);

  await page.locator("main a[href='#enquiry']").first().click();
  await expect(band.locator("input[name='type'][value='info']")).toBeChecked();
  await expect(band.locator("input[name='type'][value='info']")).toBeFocused();
  await expect(band.locator(".site-enquiry__fields")).toBeVisible();
  await expect(band.getByLabel(EL.tpl.enquiryForm.name ?? "", { exact: true })).toBeVisible();
  await page.context().close();
});

test("without the page's scripts the compact band opens on a request type chosen", async ({ browser }) => {
  const page = await visitor(browser, { scripts: false });
  await open(page, "/collections/kronos-kore", false);
  const band = page.locator("#enquiry");
  await expect(band.locator(".site-enquiry__fields")).toBeHidden();
  await band.locator(".ad-choice").nth(1).click();
  await expect(band.locator(".site-enquiry__fields")).toBeVisible();
  await page.context().close();
});
