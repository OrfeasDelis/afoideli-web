// The site's own password page (SITE_PASSWORD), in the browser and by request, on a production server of the spec's own
// against the build. A page without a session leads to the password page of its language, carrying where to come back
// to; a wrong password comes back to it with the error summary in focus, with scripts and without; the right one sets
// the session's cookie and leads on, never to another site; a file without a session answers 401; ten wrong passwords
// from an address lock it out, and the page says so plainly; without a session the build's media answer 401 but the
// page's fonts and logo, and the page loads with nothing failing; every answer of the proxy and the API carries
// X-Robots-Tag, and the browser loads nothing from another host. Beside it, the browser's own prompt
// (SITE_ACCESS_PASSWORD_SHA256) works as before, and without SITE_PASSWORD the password page's addresses answer the
// site's own Not found page, in its frame. Each test comes from an address of its own (X-Forwarded-For, which a bare
// next start believes), so that no test's wrong passwords count against another's. The passwords are obviously fake
// ones of this spec's own. Ports 3110 and 3111, or E2E_PASSWORD_PORT and the one after it.
import { expect, test, type APIRequestContext, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ROUTE_ANNOUNCER } from "./hydration.ts";
import { startServer, type TestServer } from "./next-server.ts";

const PORT = Number(process.env.E2E_PASSWORD_PORT ?? "3110");
const BASIC_PORT = PORT + 1;
const PASSWORD = "fake-password-of-the-browser-test";
const BASIC = "a fake password of the browser's own prompt";
const TAG = "noindex, nofollow";
const PHOTO = "/floor-bath/logo-black.png";
const OPTIMIZED = `/_next/image?url=${encodeURIComponent(PHOTO)}&w=640&q=75`;

type LoginWords = Readonly<Record<"title" | "lead" | "password" | "submit" | "errorEmpty" | "errorPassword" | "errorLocked", string>>;
type Messages = {
  readonly site: { readonly login: LoginWords; readonly notFound: { readonly title: string } };
  readonly tpl: { readonly enquiryForm: { readonly errorSummaryTitle: string } };
};
const read = (lang: string): Messages => JSON.parse(readFileSync(fileURLToPath(new URL(`../../messages/${lang}.json`, import.meta.url)), "utf8")) as Messages;
const EL = read("el");
const EN = read("en");

let server: TestServer;
let address = 10;

test.describe.configure({ mode: "serial" });

test.beforeAll(async () => {
  server = await startServer(PORT, { SITE_PASSWORD: PASSWORD });
});

test.afterAll(async () => {
  await server?.stop();
});

/** The next address of this spec's own, for one visitor. */
function nextAddress(): string {
  address += 1;
  return `198.18.${address}.1`;
}

/** A browser of its own, from an address of its own, with scripts or without. */
async function visitor(browser: Browser, scripts = true): Promise<{ readonly context: BrowserContext; readonly page: Page }> {
  const context = await browser.newContext({ baseURL: server.baseURL, javaScriptEnabled: scripts, extraHTTPHeaders: { "x-forwarded-for": nextAddress() }, reducedMotion: "reduce" });
  return { context, page: await context.newPage() };
}

/** Requests of their own, from an address of their own, that follow no redirect. */
async function requests(playwright: { readonly request: { newContext: (options: object) => Promise<APIRequestContext> } }, baseURL = server.baseURL): Promise<APIRequestContext> {
  return playwright.request.newContext({ baseURL, extraHTTPHeaders: { "x-forwarded-for": nextAddress() }, maxRedirects: 0 });
}

/** A submission of the password page's form as the page's own browser sends it. */
function submit(api: APIRequestContext, path: string, password: string, headers: Record<string, string> = {}) {
  return api.post(path, { form: { password }, headers: { origin: server.baseURL, ...headers }, maxRedirects: 0 });
}

async function signIn(page: Page, password: string): Promise<void> {
  await page.getByLabel(EL.site.login.password, { exact: true }).or(page.getByLabel(EN.site.login.password, { exact: true })).fill(password);
  await page.locator("form button[type='submit']").click();
}

test("a page without a session leads to the password page of its language, which carries where to come back to", async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await page.goto("/collections/kronos-kore");
  await expect(page).toHaveURL(`${server.baseURL}/login?next=%2Fcollections%2Fkronos-kore`);
  await expect(page.locator("h1")).toHaveText(EL.site.login.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "el");
  await page.goto("/en/brands");
  await expect(page).toHaveURL(`${server.baseURL}/en/login?next=%2Fen%2Fbrands`);
  await expect(page.locator("h1")).toHaveText(EN.site.login.title);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("form")).toHaveAttribute("action", "/en/login?next=%2Fen%2Fbrands");
  await expect(page.locator("header, footer, nav")).toHaveCount(0);
  await context.close();
});

test("a wrong password comes back with the summary in focus, the right one sets the session's cookie and leads on, with scripts", async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await page.goto("/collections/kronos-kore");
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
  await signIn(page, "fake-but-wrong-password");
  await expect(page).toHaveURL(`${server.baseURL}/login?next=%2Fcollections%2Fkronos-kore&error=password`);
  await expect(page.locator(".ad-notice--error")).toBeFocused();
  await expect(page.locator(".ad-notice--error")).toContainText(EL.tpl.enquiryForm.errorSummaryTitle);
  const field = page.locator("#login-password");
  await expect(field).toHaveAttribute("aria-invalid", "true");
  await expect(page.locator("#login-password-error")).toHaveText(EL.site.login.errorPassword);
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
  await page.locator(".ad-notice--error a").click();
  await expect(field).toBeFocused();
  await signIn(page, PASSWORD);
  await expect(page).toHaveURL(`${server.baseURL}/collections/kronos-kore`);
  await expect(page.locator("h1")).not.toHaveText(EL.site.login.title);
  const cookie = (await context.cookies()).find((one) => one.name === "site-session");
  expect(cookie).toMatchObject({ httpOnly: true, sameSite: "Lax", secure: false, path: "/" });
  expect((cookie?.expires ?? 0) * 1000 - Date.now()).toBeGreaterThan(29.9 * 24 * 3600 * 1000);
  expect((await context.cookies()).filter((one) => one.name.includes("session"))).toHaveLength(1);
  // The session opens the site's files and the image optimizer as well.
  expect((await context.request.get(PHOTO)).status()).toBe(200);
  expect((await context.request.get(OPTIMIZED)).status()).toBe(200);
  // Back on the password page with a session: on to where the visitor was going.
  await page.goto("/en/login?next=%2Fen%2Fcontact");
  await expect(page).toHaveURL(`${server.baseURL}/en/contact`);
  await context.close();
});

test("the same without scripts: the summary takes focus as the page loads, and the form still posts", async ({ browser }) => {
  const { context, page } = await visitor(browser, false);
  await page.goto("/en/contact");
  await expect(page).toHaveURL(`${server.baseURL}/en/login?next=%2Fen%2Fcontact`);
  await page.locator("form button[type='submit']").click();
  await expect(page).toHaveURL(`${server.baseURL}/en/login?next=%2Fen%2Fcontact&error=empty`);
  await expect(page.locator(".ad-notice--error")).toBeFocused();
  await expect(page.locator("#login-password-error")).toHaveText(EN.site.login.errorEmpty);
  await signIn(page, PASSWORD);
  await expect(page).toHaveURL(`${server.baseURL}/en/contact`);
  await context.close();
});

test("the language links lead between the two password pages, carrying where the visitor was going", async ({ browser }) => {
  const { context, page } = await visitor(browser);
  await page.goto("/login?next=%2Fcontact");
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
  await page.getByRole("link", { name: "English" }).click();
  await expect(page).toHaveURL(`${server.baseURL}/en/login?next=%2Fcontact`);
  await expect(page.locator("h1")).toHaveText(EN.site.login.title);
  await expect(page.getByRole("link", { name: "English" })).toHaveAttribute("aria-current", "true");
  await context.close();
});

test("a next that names another site leads home instead, whatever its form", async ({ browser, playwright }) => {
  const { context, page } = await visitor(browser);
  await page.goto("/login?next=https%3A%2F%2Fevil.example%2F");
  await expect(page.locator("form")).toHaveAttribute("action", "/login");
  await signIn(page, PASSWORD);
  await expect(page).toHaveURL(`${server.baseURL}/`);
  await context.close();
  const api = await requests(playwright);
  const elsewhere = [
    "//evil.example/x",
    "/\\evil.example",
    "https://evil.example",
    "/\t/evil.example",
    "/.//evil.example",
    "/..//evil.example",
    "/%2e//evil.example",
    "/%2E%2E//evil.example",
    "/a/../..//evil.example",
    "/_next/data///evil.example.json",
    "/_next/data///evil.example/x.json",
  ];
  for (const next of elsewhere) {
    const answer = await submit(api, `/login?next=${encodeURIComponent(next)}`, PASSWORD);
    expect(answer.status(), next).toBe(303);
    expect(answer.headers().location, next).toBe("/");
  }
  // With a session, on either password page (where the language links lead): Home, on the site.
  for (const next of elsewhere) {
    for (const [path, home] of [["/login", "/"], ["/en/login", "/en"]] as const) {
      const answer = await api.get(`${path}?next=${encodeURIComponent(next)}`);
      expect(answer.status(), `${path} ${next}`).toBe(303);
      expect(answer.headers().location, `${path} ${next}`).toBe(home);
    }
  }
  await api.dispose();
});

test("a file without a session answers 401 in plain text; the build's files and robots.txt need none", async ({ playwright }) => {
  const api = await requests(playwright);
  for (const path of [PHOTO, OPTIMIZED, "/sitemap.xml", "/favicon.ico"]) {
    const answer = await api.get(path);
    expect(answer.status(), path).toBe(401);
    expect(answer.headers()["content-type"]).toBe("text/plain; charset=utf-8");
    expect(answer.headers()["cache-control"]).toBe("no-store");
    expect(answer.headers()["www-authenticate"]).toBeUndefined();
    expect(await answer.text()).toBe("Authentication required: sign in at /login");
  }
  const login = await (await api.get("/login")).text();
  const script = /\/_next\/static\/[^"]+\.js/u.exec(login)?.[0] ?? "";
  expect((await api.get(script)).status()).toBe(200);
  const robots = await api.get("/robots.txt");
  expect(robots.status()).toBe(200);
  expect(await robots.text()).toContain("Disallow: /");
  expect((await api.post("/contact", { data: "x=1", headers: { "content-type": "application/x-www-form-urlencoded" } })).status()).toBe(401);
  await api.dispose();
});

/** The build's media the password page loads without a session: the fonts, and the logo lockups on its light ground. */
const PAGE_MEDIA = (name: string): boolean => /^[^/]+\.woff2$/u.test(name) || /^afoideli-logo-(?:gr|en)-ink\.[\w-]+\.svg$/u.test(name);

test("without a session, every file of the build's media folder answers 401 but the page's fonts and logo", async ({ playwright }) => {
  const media = readdirSync(fileURLToPath(new URL("../../.next/static/media/", import.meta.url)));
  expect(media.filter(PAGE_MEDIA).length).toBeGreaterThanOrEqual(3);
  expect(media.filter((name) => !PAGE_MEDIA(name)).length).toBeGreaterThan(0);
  const api = await requests(playwright);
  for (const name of media) {
    const answer = await api.get(`/_next/static/media/${name}`);
    expect(answer.status(), name).toBe(PAGE_MEDIA(name) ? 200 : 401);
  }
  await api.dispose();
});

test("the password page loads, styled, with its logo and font, no part of the Not found view, and no request of it fails", async ({ browser }) => {
  for (const path of ["/login", "/en/login"]) {
    const { context, page } = await visitor(browser);
    const failed: string[] = [];
    page.on("requestfailed", (request) => failed.push(`${request.url()}: ${request.failure()?.errorText ?? "failed"}`));
    page.on("response", (response) => {
      if (response.status() >= 400) failed.push(`${response.url()}: ${response.status()}`);
    });
    await page.goto(path);
    await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
    await page.waitForLoadState("networkidle");
    expect(failed, path).toEqual([]);
    expect(await page.locator("img.ad-logo").evaluate((image) => (image as HTMLImageElement).complete && (image as HTMLImageElement).naturalWidth > 0), path).toBe(true);
    expect(await page.evaluate(async () => (await document.fonts.ready, [...document.fonts].some((face) => face.status === "loaded")))).toBe(true);
    // The site's stylesheet is applied: the page's text is set in Manrope, which no browser default gives.
    expect(await page.locator(".ad-page").evaluate((element) => getComputedStyle(element).fontFamily), path).toMatch(/manrope/iu);
    // No part of the site's Not found view rides in the page or its payload: no page head, no assist block.
    const html = await (await context.request.get(path)).text();
    expect(html, path).not.toMatch(/fb-page-hero|ad-assist/u);
    await context.close();
  }
});

test("every answer of the proxy and the API carries X-Robots-Tag: noindex, nofollow, before the password and after it", async ({ playwright }) => {
  const api = await requests(playwright);
  const tagOf = async (path: string): Promise<string | undefined> => (await api.get(path)).headers()["x-robots-tag"];
  for (const path of ["/", "/collections/kronos-kore", "/login", "/en/login", PHOTO, OPTIMIZED, "/robots.txt", "/healthz", "/api/agent/v1/status", "/favicon.ico"]) {
    expect(await tagOf(path), path).toBe(TAG);
  }
  const signedIn = await submit(api, "/login", PASSWORD);
  expect(signedIn.headers()["x-robots-tag"]).toBe(TAG);
  expect((await submit(api, "/login", "fake-but-wrong-password")).headers()["x-robots-tag"]).toBe(TAG);
  for (const path of ["/", "/collections/kronos-kore", PHOTO, OPTIMIZED, "/sitemap.xml"]) expect(await tagOf(path), `${path} with a session`).toBe(TAG);
  await api.dispose();
});

test("over HTTPS the session's cookie is __Host-site-session, Secure", async ({ playwright }) => {
  const api = await requests(playwright);
  const answer = await submit(api, "/en/login", PASSWORD, { "x-forwarded-proto": "https", origin: `https://localhost:${PORT}` });
  expect(answer.status()).toBe(303);
  expect(answer.headers()["set-cookie"]).toMatch(/^__Host-site-session=v1\.\d{10}\.[\w-]{43}; Path=\/; Max-Age=2592000; HttpOnly; SameSite=Lax; Secure$/u);
  await api.dispose();
});

test("a form posted from another site is refused, and its password never checked", async ({ playwright }) => {
  const api = await requests(playwright);
  const answer = await submit(api, "/login", PASSWORD, { origin: "https://evil.example" });
  expect(answer.status()).toBe(403);
  expect(answer.headers()["set-cookie"]).toBeUndefined();
  await api.dispose();
});

test("ten wrong passwords from an address lock it out, and the page says so plainly; the right password still passes", async ({ browser, playwright }) => {
  // Every refused submission waits a second before its answer.
  test.setTimeout(60_000);
  const api = await requests(playwright);
  const from = { "x-forwarded-for": nextAddress() };
  for (let i = 0; i < 10; i += 1) expect((await submit(api, "/login", `fake-guess-${i}`, from)).headers().location).toBe("/login?error=password");
  const locked = await submit(api, "/login", "fake-guess-10", from);
  expect(locked.headers().location).toBe("/login?error=locked");
  const context = await browser.newContext({ baseURL: server.baseURL, extraHTTPHeaders: from });
  const page = await context.newPage();
  await page.goto(locked.headers().location ?? "");
  await expect(page.locator("#login-password-error")).toHaveText(EL.site.login.errorLocked);
  await expect(page.locator(".ad-notice--error")).toBeFocused();
  await signIn(page, PASSWORD);
  await expect(page).toHaveURL(`${server.baseURL}/`);
  await context.close();
  await api.dispose();
});

test("the browser loads nothing from another host, on the password page or behind it", async ({ browser }) => {
  const { context, page } = await visitor(browser);
  const elsewhere: string[] = [];
  page.on("request", (request) => {
    if (!request.url().startsWith(server.baseURL) && !request.url().startsWith("data:")) elsewhere.push(request.url());
  });
  await page.goto("/login");
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
  await signIn(page, PASSWORD);
  await expect(page).toHaveURL(`${server.baseURL}/`);
  await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
  await page.goto("/collections/kronos-kore");
  await page.waitForLoadState("networkidle");
  expect(elsewhere).toEqual([]);
  expect(await page.locator("script[src]").evaluateAll((scripts) => scripts.map((script) => (script as HTMLScriptElement).src).filter((src) => !src.startsWith(location.origin)))).toEqual([]);
  await context.close();
});

test("without SITE_PASSWORD the password page answers the site's own Not found page, and the review stage still tags every answer", async ({ browser, playwright }) => {
  const api = await playwright.request.newContext({ baseURL: "http://localhost:3100", maxRedirects: 0 });
  for (const path of ["/login", "/en/login"]) {
    const answer = await api.get(path);
    expect(answer.status(), path).toBe(404);
    expect(answer.headers()["x-robots-tag"]).toBe(TAG);
  }
  expect((await api.get("/collections/kronos-kore")).headers()["x-robots-tag"]).toBe(TAG);
  await api.dispose();
  // The site's Not found page, inside its frame and in the address's language, as at any address the site does not serve.
  const context = await browser.newContext({ baseURL: "http://localhost:3100" });
  const page = await context.newPage();
  for (const [path, unknown, words, lang] of [["/login", "/no-such-page", EL, "el"], ["/en/login", "/en/no-such-page", EN, "en"]] as const) {
    await page.goto(unknown);
    await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
    const title = await page.title();
    expect(title).toMatch(new RegExp(`^${words.site.notFound.title} · `, "u"));
    await page.goto(path);
    await page.locator(ROUTE_ANNOUNCER).waitFor({ state: "attached" });
    await expect(page.locator("h1"), path).toHaveText(words.site.notFound.title);
    await expect(page.locator("html")).toHaveAttribute("lang", lang);
    await expect(page.locator("header")).not.toHaveCount(0);
    await expect(page.locator("footer")).not.toHaveCount(0);
    await expect(page).toHaveTitle(title);
  }
  await context.close();
});

test("the browser's own prompt is as before: a Basic challenge, no password page, and the right password passes", async ({ playwright }) => {
  const basic = await startServer(BASIC_PORT, { SITE_ACCESS_PASSWORD_SHA256: createHash("sha256").update(BASIC).digest("hex") });
  try {
    const api = await requests(playwright, basic.baseURL);
    const challenged = await api.get("/collections/kronos-kore");
    expect(challenged.status()).toBe(401);
    expect(challenged.headers()["www-authenticate"]).toBe('Basic realm="Site", charset="UTF-8"');
    expect(challenged.headers()["x-robots-tag"]).toBe(TAG);
    const authorization = `Basic ${Buffer.from(`visitor:${BASIC}`).toString("base64")}`;
    expect((await api.get("/collections/kronos-kore", { headers: { authorization } })).status()).toBe(200);
    expect((await api.get("/login", { headers: { authorization } })).status()).toBe(404);
    await api.dispose();
  } finally {
    await basic.stop();
  }
});
