// Round 17, wave 9 (the owner's answer of 23 November to w8-edge question 1: "A notice of its own, as worded"), in the
// browser: a form whose page was opened before the site was updated. A new build names its Server Action anew (Next.js
// salts each action's id with the build's key), so the page still open in the browser posts an id the running server does
// not know; the server answers with Next.js's marker for an action it does not recognise, and Next.js's client turns that
// answer into an UnrecognizedActionError. The test makes the action unrecognised that way: the page posts as it would,
// and only the action id its post carries is changed to one of the same form that this build does not know, as a page of
// the previous build carries. The visitor then reads the title of a request not sent, then the owner's sentence, and
// nothing else: not the mail server's fault, which was the notice until now and is untrue here. The message stays in its
// field, to be copied. Greek on Contact, English on a record's compact band (the first collection of the records). Each
// visitor comes from a network of its own (an X-Forwarded-For address, as the enquiry spec sends). No colour literal
// appears in this file (npm run verify scans it).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { expect, test, type Browser, type Page } from "@playwright/test";
import { ROUTE_ANNOUNCER } from "./hydration.ts";
import { collectionRecords } from "./records.ts";

type Messages = {
  readonly tpl: { readonly enquiryForm: Readonly<Record<string, string>> };
  readonly site: { readonly enquiry: Readonly<Record<string, string>> };
};
const read = (lang: string): Messages => JSON.parse(readFileSync(fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url)), "utf8")) as Messages;
const WORDS = { el: read("el"), en: read("en") } as const;

/** The form waits out its minimum time before it sends (lib/mail/rules.ts): the notice may take that long. */
const ANSWER = { timeout: 15_000 } as const;

const FIRST_COLLECTION = collectionRecords()[0]?.slug ?? "";
const PAGES = [
  { lang: "el", path: "/contact" },
  { lang: "en", path: `/en/collections/${FIRST_COLLECTION}` },
] as const;

/** An action id of the same form as `id` that this build does not know: every hex digit after the first byte moved on by one. */
function previousBuildId(id: string): string {
  return id.slice(0, 2) + [...id.slice(2)].map((digit) => ((Number.parseInt(digit, 16) + 1) % 16).toString(16)).join("");
}

interface ActionPost {
  readonly sent: string;
  readonly status: number;
  readonly notFound: string | undefined;
}

let network = 70;

/**
 * A page of a browser of its own whose Server Action posts carry an id of the previous build; each post, as sent and as
 * answered, is kept in `posts`.
 */
async function pageOfThePreviousBuild(browser: Browser, posts: ActionPost[]): Promise<Page> {
  network += 1;
  const context = await browser.newContext({ extraHTTPHeaders: { "x-forwarded-for": `198.19.${network}.1` }, reducedMotion: "reduce" });
  await context.route("**/*", async (route) => {
    const request = route.request();
    const headers = await request.allHeaders();
    const action = headers["next-action"];
    if (request.method() !== "POST" || action === undefined) return route.continue();
    const sent = previousBuildId(action);
    const response = await route.fetch({ headers: { ...headers, "next-action": sent } });
    posts.push({ sent, status: response.status(), notFound: response.headers()["x-nextjs-action-not-found"] });
    return route.fulfill({ response });
  });
  return context.newPage();
}

test("the records hold a collection whose page has a compact band", () => {
  expect(FIRST_COLLECTION).not.toBe("");
});

for (const { lang, path } of PAGES) {
  test(`a form whose action the site no longer recognises says so, in the owner's words, and keeps the message (${lang}, ${path})`, async ({ browser }) => {
    const words = WORDS[lang];
    const posts: ActionPost[] = [];
    const page = await pageOfThePreviousBuild(browser, posts);
    await page.goto(path);
    await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
    const form = page.locator("#enquiry form");
    // A record's compact band (A-06) shows its fields once a request type is chosen.
    if (await form.locator(".site-enquiry__fields").isHidden()) await form.locator(".ad-choice").first().click();
    await form.getByLabel(words.tpl.enquiryForm.name ?? "", { exact: true }).fill("Ελένη Δοκιμή");
    await form.getByLabel(words.tpl.enquiryForm.email ?? "", { exact: true }).fill("eleni@example.com");
    await form.locator("textarea[name='message']").fill("Καλησπέρα, θα ήθελα δείγματα.");
    await form.locator("input[name='consent']").check();
    await form.getByRole("button", { name: words.tpl.enquiryForm.submit }).click();

    const notice = page.locator("#enquiry .ad-notice[role='status']");
    await expect(notice).toBeVisible(ANSWER);
    // The title as for any request not sent, then the owner's sentence, and nothing more.
    await expect(notice.locator("p")).toHaveText([words.site.enquiry.notSentTitle ?? "", words.site.enquiry.changed ?? ""]);
    await expect(notice).not.toContainText(words.site.enquiry.failed ?? "");
    await expect(notice).toBeFocused();
    await expect(form.locator("textarea[name='message']")).toHaveValue("Καλησπέρα, θα ήθελα δείγματα.");
    // The post reached this build, which did not recognise its action: the case of a page opened before an update.
    expect(posts).toHaveLength(1);
    expect(posts[0]?.notFound).toBe("1");
    await page.context().close();
  });
}
