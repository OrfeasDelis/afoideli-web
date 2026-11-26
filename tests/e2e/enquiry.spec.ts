// The whole path of an enquiry, in the browser. The site keeps no enquiry: each one is an email to the owner's address
// (lib/mail), by the owner's decision. Here the site's form runs on a production server of the spec's own, whose mail
// settings point at the fake mail server of tests/fixtures/fake-smtp.ts on this machine (no TLS, which the settings
// allow for a relay on this machine only). Greek and English, with the page's scripts and without them, a mail server
// that refuses, and the email the fake server received, read as the owner would. Each test comes from a network of its
// own (an X-Forwarded-For address in a /24 of its own, which the server reads as the front proxy would set it), so
// neither the per-address limit nor the per-network one, which the unit tests cover, stops the next test.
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

/** The headers a post leaves with when the browser sends no Referer: Playwright sets the host and the body's length. */
const WITHOUT_REFERER = new Set(["referer", "host", "content-length"]);

/**
 * A page of a browser of its own, from a network of its own; without scripts when asked, and, when asked, a browser that
 * sends no Referer (a privacy setting or an extension can make one): its posts are made again without the header.
 */
async function visitor(browser: Browser, options: { readonly scripts?: boolean; readonly referer?: boolean } = {}): Promise<Page> {
  address += 1;
  const context = await browser.newContext({
    baseURL: server.baseURL,
    javaScriptEnabled: options.scripts ?? true,
    extraHTTPHeaders: { "x-forwarded-for": `198.18.${address}.1` },
    // The page scrolls smoothly (styles/base.css), which keeps a control moving while Playwright scrolls to it again and
    // again; the site turns smooth scrolling off for reduced motion.
    reducedMotion: "reduce",
  });
  if (options.referer === false) {
    await context.route("**/*", async (route) => {
      const request = route.request();
      if (request.method() !== "POST") return route.continue();
      const headers = Object.fromEntries(Object.entries(await request.allHeaders()).filter(([name]) => !WITHOUT_REFERER.has(name)));
      return route.fulfill({ response: await route.fetch({ headers }) });
    });
  }
  return context.newPage();
}

async function open(page: Page, path: string, scripts = true): Promise<void> {
  await page.goto(path);
  if (scripts) await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
}

async function fill(page: Page, words: Messages, fields: { readonly name: string; readonly email: string; readonly message: string }): Promise<void> {
  const form = page.locator("#enquiry form");
  // A record's compact band shows its fields once a request type is chosen.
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
  // The record's own words from content, its brand before its name: the server writes what a request is about from the
  // site's records, never from words the visitor's post carries.
  expect(sent.body).toContain("Σχετικά με: Kronos Kore\r\n");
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
  // Without scripts the form sends the page's address from its own markup, which the server wrote, so that the email
  // does not depend on the browser's Referer.
  expect(sent.body).toContain(`Σελίδα: http://localhost:${PORT}/contact\r\n`);
  await page.context().close();
});

/** A page of each kind that has a form, with what the email names it «Σχετικά με» (a showroom's band attaches nothing). */
const RECORD_PAGES = [
  { kind: "brand", path: "/brands/effe", about: "Effe" },
  { kind: "showroom", path: "/showrooms/kolonaki", about: null },
  { kind: "collection", path: "/collections/kronos-kore", about: "Kronos Kore" },
  { kind: "product", path: "/products/fantini-nostromo-24028436", about: "Fantini Nostromo 24028436" },
] as const;

for (const { kind, path, about } of RECORD_PAGES) {
  for (const [lang, words] of [
    ["el", EL],
    ["en", EN],
  ] as const) {
    const at = lang === "el" ? path : `/en${path}`;
    test(`without scripts and without a Referer, a ${kind} page's form sends and the email names the page (${lang}, follow-up 1)`, async ({ browser }) => {
      const page = await visitor(browser, { scripts: false, referer: false });
      await open(page, at, false);
      const form = page.locator("#enquiry form");
      await expect(form.locator("input[type='hidden'][name='page']")).toHaveValue(at);
      const before = mail.received.length;
      await fill(page, words, { name: "Χωρίς Referer", email: "noreferer@example.com", message: "Χωρίς σενάρια, χωρίς Referer" });
      await page.waitForTimeout(3_200);
      await form.getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
      await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(words.site.enquiry.sentTitle ?? "");
      expect(mail.received).toHaveLength(before + 1);
      const body = lastMail().body;
      expect(body).toContain(`Σελίδα: http://localhost:${PORT}${at}\r\n`);
      if (about !== null) expect(body).toContain(`Σχετικά με: ${about}\r\n`);
      await page.context().close();
    });
  }
}

/** The taxonomy's Greek label for an entry of the category list: a category's, or a sub-category's after its category. */
function greekCategory(id: string): string {
  type Category = { readonly id: string; readonly label: { readonly el: string }; readonly subs: readonly { readonly id: string; readonly label: { readonly el: string } }[] };
  const categories = JSON.parse(readFileSync(fileURLToPath(new URL("../../content/taxonomy/categories.json", import.meta.url)), "utf8")) as readonly Category[];
  const own = categories.find((category) => category.id === id);
  if (own !== undefined) return own.label.el;
  const parent = categories.find((category) => category.subs.some((sub) => sub.id === id));
  const sub = parent?.subs.find((one) => one.id === id);
  if (parent === undefined || sub === undefined) throw new Error(`the taxonomy names no ${id}`);
  return `${parent.label.el} · ${sub.label.el}`;
}

test("Home's entry for a category that holds nothing opens Contact about it, and the email names it from the taxonomy (D-07)", async ({ browser }) => {
  const page = await visitor(browser);
  await open(page, "/en");
  const entry = page.locator("a[href*='/contact?'][href*='category=']").first();
  const href = (await entry.getAttribute("href")) ?? "";
  const id = new URL(href, server.baseURL).searchParams.get("category") ?? "";
  await entry.click();
  await expect(page).toHaveURL(/\/en\/contact\?type=info&category=[a-z0-9-]+#enquiry$/u);
  const form = page.locator("#enquiry form");
  await expect(form.getByRole("radio", { name: new RegExp(EN.tpl.enquiryForm.typeInfo ?? "", "u") })).toBeChecked();
  await expect(form.locator(`input[type='hidden'][name='category']`)).toHaveValue(id);
  const before = mail.received.length;
  await fill(page, EN, { name: "Category Visitor", email: "category@example.com", message: "What do you carry?" });
  await form.getByRole("button", { name: EN.tpl.enquiryForm.submit }).click();
  await expect(form.locator(".ad-notice[role='status']")).toContainText(EN.site.enquiry.sentTitle ?? "", ANSWER);
  expect(mail.received).toHaveLength(before + 1);
  expect(lastMail().body).toContain(`Αίτημα: Πληροφορίες\r\nΚατηγορία: ${greekCategory(id)}\r\n`);
  await page.context().close();
});

test("without the page's scripts Contact keeps the category its address names, and refuses one the site does not", async ({ browser }) => {
  const page = await visitor(browser, { scripts: false });
  await open(page, "/contact?type=info&category=enclosures", false);
  const before = mail.received.length;
  await fill(page, EL, { name: "Χωρίς Σενάρια", email: "enclosures@example.com", message: "Καμπίνες;" });
  await page.waitForTimeout(3_200);
  await page.locator("#enquiry form").getByRole("button", { name: EL.tpl.enquiryForm.submit }).click();
  await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(EL.site.enquiry.sentTitle ?? "");
  expect(mail.received).toHaveLength(before + 1);
  expect(lastMail().body).toContain(`Κατηγορία: ${greekCategory("enclosures")}\r\n`);
  // An id the category list does not hold presets nothing: the form has no category to send. Terrazzo is no entry: it
  // stands under Natural materials.
  for (const id of ["Καθρέπτες", "terrazzo"]) {
    await open(page, `/contact?type=info&category=${encodeURIComponent(id)}`, false);
    await expect(page.locator("#enquiry input[name='category']")).toHaveCount(0);
  }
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

for (const [lang, words, contact, href] of [
  ["el", EL, "/contact", "/collections/kronos-kore"],
  ["en", EN, "/en/contact", "/en/collections/kronos-kore"],
] as const) {
  test(`fifty copies of one item in the saved list are one chip, and one line in the email (${lang}, follow-up 2)`, async ({ browser }) => {
    const page = await visitor(browser);
    // The visitor's own storage: fifty entries under ids of their own, each the same page in the same words.
    const copies = Array.from({ length: 50 }, (_, index) => ({ id: `kore-copy-${index}`, kind: "collection", name: "Kore", brand: "Kronos", href }));
    await page.addInitScript((list) => window.localStorage.setItem("afoideli:saved-list:v1", JSON.stringify(list)), copies);
    await open(page, contact);
    const chip = page.locator("#enquiry .ad-chiprow").getByRole("button");
    await expect(chip).toHaveCount(1);
    await expect(chip).toContainText("Kronos Kore");
    await fill(page, words, { name: "Copies Visitor", email: "copies@example.com", message: "Copies" });
    const before = mail.received.length;
    await page.locator("#enquiry form").getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
    await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(words.site.enquiry.sentTitle ?? "", ANSWER);
    expect(mail.received).toHaveLength(before + 1);
    // The email, written in Greek for the owner, gives an item's Greek address, whichever language's page saved it.
    expect(lastMail().body).toContain(`Από τη λίστα επιλογών:\r\n- Kronos Kore (http://localhost:${PORT}/collections/kronos-kore)\r\nShowroom:`);
    await page.context().close();
  });
}

type Configurator = { readonly site: { readonly configurator: { readonly askAbout: string; readonly itaca: Readonly<Record<string, string>> } } };
const ITACA = "/collections/ceramica-cielo-itaca";

for (const [lang, words] of [
  ["el", EL],
  ["en", EN],
] as const) {
  const at = lang === "el" ? ITACA : `/en${ITACA}`;
  const configurator = (words as unknown as Configurator).site.configurator;

  test(`the configurator's own choice sends, and the email names exactly the selection made (${lang}, follow-up 3)`, async ({ browser }) => {
    const page = await visitor(browser);
    await open(page, `${at}?t=on-top&cc=ceramic-bl&o=without&a=none`);
    await page.locator("#configurator").getByRole("radio", { name: configurator.itaca.withOverflow ?? "" }).click();
    await expect(page).toHaveURL(/[?&]o=with(?:&|$)/u);
    const chosen = new URL(page.url());
    await page.locator("#configurator").getByRole("button", { name: configurator.askAbout }).click();
    const form = page.locator("#enquiry form");
    await expect(form.locator(".ad-chiprow").getByRole("button")).toHaveCount(2);
    await fill(page, words, { name: "Configurator Visitor", email: "configurator@example.com", message: "Itaca" });
    const before = mail.received.length;
    await form.getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
    await expect(form.locator(".ad-notice[role='status']")).toContainText(words.site.enquiry.sentTitle ?? "", ANSWER);
    expect(mail.received).toHaveLength(before + 1);
    // The selection at its Greek address, as the Greek email writes every page, whichever language's page it was made on.
    expect(lastMail().body).toMatch(new RegExp(`\\r\\nΕπιλογές:\\r\\n- Itaca · [^\\r]*Με υπερχείλιση[^\\r]* \\(http://localhost:${PORT}${ITACA}\\${chosen.search}\\)\\r\\n`, "u"));
    await page.context().close();
  });

  test(`a saved selection whose values the configurator's data does not hold is refused, and nothing is sent (${lang}, follow-up 3)`, async ({ browser }) => {
    const page = await visitor(browser);
    const invented = [{ id: "itaca-invented", kind: "selection", name: "Itaca", brand: "Ceramica Cielo", sel: "Lavabo", href: `${at}?t=EVIL&cc=PHISH&o=without&a=none` }];
    await page.addInitScript((list) => window.localStorage.setItem("afoideli:saved-list:v1", JSON.stringify(list)), invented);
    await open(page, lang === "el" ? "/contact" : "/en/contact");
    await expect(page.locator("#enquiry .ad-chiprow").getByRole("button")).toHaveCount(1);
    await fill(page, words, { name: "Invented Values", email: "invented@example.com", message: "Itaca" });
    const before = mail.received.length;
    await page.locator("#enquiry form").getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
    const notice = page.locator("#enquiry .ad-notice[role='status']");
    await expect(notice).toContainText(words.site.enquiry.notSentTitle ?? "", ANSWER);
    await expect(notice).toContainText((words.site.enquiry.unknownItem ?? "").split("{submit}")[0] ?? "");
    expect(mail.received).toHaveLength(before);
    await page.context().close();
  });
}

type RangeWords = { readonly ds: { readonly colour: string; readonly surface: string; readonly save: string } };

for (const [lang, words] of [
  ["el", EL],
  ["en", EN],
] as const) {
  const prefix = lang === "el" ? "" : "/en";
  const range = (words as unknown as RangeWords).ds;

  test(`two tile colours saved from Kore's band are two items, each named with its surface and code in the email (${lang})`, async ({ browser }) => {
    const page = await visitor(browser);
    await open(page, `${prefix}/collections/kronos-kore`);
    const band = page.locator("#range");
    for (const [colour, surface] of [["Kaolin", "GROOVE"], ["Forest", "GROOVE"]] as const) {
      await band.getByRole("radiogroup", { name: range.surface }).getByRole("radio", { name: surface }).click();
      await band.getByRole("radiogroup", { name: range.colour }).getByRole("radio", { name: new RegExp(`^${colour}`, "u") }).click();
      await band.getByRole("button", { name: new RegExp(`^${range.save}(?:: Kore ${colour} ${surface})?$`, "u") }).click();
    }
    await open(page, `${prefix}/contact`);
    const chips = page.locator("#enquiry .ad-chiprow").getByRole("button");
    await expect(chips).toHaveCount(2);
    await expect(chips.first()).toContainText("Kaolin · GROOVE · 5x30\u00a0cm - 2”x12” · 8\u00a0mm · KO007");
    await fill(page, words, { name: "Tile Visitor", email: "tiles@example.com", message: "Kore" });
    const before = mail.received.length;
    await page.locator("#enquiry form").getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
    await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(words.site.enquiry.sentTitle ?? "", ANSWER);
    expect(mail.received).toHaveLength(before + 1);
    // Each selection at its Greek address, as the Greek email writes every page, whichever language's page saved it.
    const at = `http://localhost:${PORT}/collections/kronos-kore`;
    expect(lastMail().body).toContain(
      `Από τη λίστα επιλογών:\r\n- Kronos Kore · Kaolin · GROOVE · 5x30\u00a0cm - 2”x12” · 8\u00a0mm · KO007 (${at}?col=kaolin&sur=groove)\r\n- Kronos Kore · Forest · GROOVE · 5x30\u00a0cm - 2”x12” · 8\u00a0mm · KO012 (${at}?col=forest&sur=groove)\r\nShowroom:`,
    );
    await page.context().close();
  });

  test(`a saved SensiTerre pair its code table rules out is refused, and nothing is sent (${lang})`, async ({ browser }) => {
    const page = await visitor(browser);
    const struck = [{ id: "sensiterre-cotone-grana-matte", kind: "selection", name: "SensiTerre Cotone Grana Matte - R10 + PTV", brand: "Florim", href: `${prefix}/collections/florim-sensiterre?col=cotone-grana&sur=matte-r10-ptv` }];
    await page.addInitScript((list) => window.localStorage.setItem("afoideli:saved-list:v1", JSON.stringify(list)), struck);
    await open(page, `${prefix}/contact`);
    await fill(page, words, { name: "Struck Pair", email: "struck@example.com", message: "SensiTerre" });
    const before = mail.received.length;
    await page.locator("#enquiry form").getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
    await expect(page.locator("#enquiry .ad-notice[role='status']")).toContainText(words.site.enquiry.notSentTitle ?? "", ANSWER);
    expect(mail.received).toHaveLength(before);
    await page.context().close();
  });
}

type SamplesWords = { readonly ds: { readonly colour: string; readonly surface: string; readonly requestSamples: string } };

for (const [lang, words] of [
  ["el", EL],
  ["en", EN],
] as const) {
  const prefix = lang === "el" ? "" : "/en";
  const ds = (words as unknown as SamplesWords).ds;

  test(`«request samples» on a tile band attaches the pair chosen at that moment, named in the email from the record (${lang}, wave 5)`, async ({ browser }) => {
    const page = await visitor(browser);
    await open(page, `${prefix}/collections/kronos-kore`);
    const band = page.locator("#range");
    await band.getByRole("radiogroup", { name: ds.colour }).getByRole("radio", { name: /^Kaolin/u }).click();
    await band.getByRole("radiogroup", { name: ds.surface }).getByRole("radio", { name: "GROOVE" }).click();
    // The visitor changes the colour before asking: the request follows the change.
    await band.getByRole("radiogroup", { name: ds.colour }).getByRole("radio", { name: /^Forest/u }).click();
    await band.getByRole("link", { name: ds.requestSamples }).click();
    const form = page.locator("#enquiry form");
    await expect(form.locator("input[name='type'][value='samples']")).toBeChecked();
    await expect(form.locator(".ad-chiprow").getByRole("button")).toHaveCount(2);
    await expect(form.locator(".ad-chiprow")).toContainText("Kronos Kore · Forest · GROOVE · 5x30\u00a0cm - 2”x12” · 8\u00a0mm · KO012");
    await fill(page, words, { name: "Samples Visitor", email: "samples@example.com", message: "Kore" });
    const before = mail.received.length;
    await form.getByRole("button", { name: words.tpl.enquiryForm.submit }).click();
    await expect(form.locator(".ad-notice[role='status']")).toContainText(words.site.enquiry.sentTitle ?? "", ANSWER);
    expect(mail.received).toHaveLength(before + 1);
    const body = lastMail().body;
    expect(body).toContain("Αίτημα: Δείγματα\r\nΣχετικά με: Kronos Kore\r\n");
    expect(body).toContain(`Επιλογές:\r\n- Kronos Kore · Forest · GROOVE · 5x30\u00a0cm - 2”x12” · 8\u00a0mm · KO012 (http://localhost:${PORT}/collections/kronos-kore?col=forest&sur=groove)\r\n`);
    await page.context().close();
  });

  test(`without scripts «request samples» on a tile band leads to the form with the collection alone (${lang}, wave 5)`, async ({ browser }) => {
    const page = await visitor(browser, { scripts: false });
    await open(page, `${prefix}/collections/kronos-kore`, false);
    await page.locator("#range").getByRole("link", { name: ds.requestSamples }).click();
    const form = page.locator("#enquiry form");
    await expect(form.locator("input[name='item']")).toHaveCount(1);
    await expect(form.locator("input[name='item']")).toHaveValue(JSON.stringify({ kind: "page" }));
    await page.context().close();
  });
}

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
