// Link crawl of the clickable prototype (round 9). Repeatable: start the production build (`npx next start -p 3100`), then
//   node tests/crawl/crawl-links.mjs [baseUrl]
// For each start page it asserts that (1) no link in the header, the Products menu, the mobile navigation or the footer
// leads to /soon except Εταιρεία and Moodboard, which lead to the page that says it is not built yet, and (2) every
// internal link found on the page (the chrome and the body) answers 200. It exits 1 with the list of failures.
import { createRequire } from "node:module";

const { chromium } = createRequire(new URL("../../package.json", import.meta.url))("playwright");

const BASE = process.argv[2] ?? "http://localhost:3100";
const START = ["/", "/categories/mirrors", "/categories/tiles/terrazzo", "/contact", "/showrooms", "/showrooms/peristeri", "/collections", "/credits", "/spaces/bathroom", "/spaces/kitchen", "/spaces/floors-walls", "/spaces/outdoor"];
const SOON = "/soon";
const ALLOWED_SOON = new Set(["Εταιρεία", "Moodboard"]);
const CHROME = "header.ad-header a, .ad-mega a, .ad-drawer a, footer.ad-footer a";

const failures = [];
const statuses = new Map();

const internal = (href) => new URL(href, BASE).origin === new URL(BASE).origin && /^https?:/.test(new URL(href, BASE).protocol);
const pathOf = (href) => {
  const url = new URL(href, BASE);
  return url.pathname + url.search;
};

async function linksOf(page, selector) {
  return page.$$eval(selector, (anchors) => anchors.map((a) => ({ href: a.getAttribute("href") ?? "", text: (a.textContent ?? "").trim() })));
}

async function statusOf(context, path) {
  if (!statuses.has(path)) statuses.set(path, (await context.request.get(new URL(path, BASE).href)).status());
  return statuses.get(path);
}

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

for (const start of START) {
  await page.goto(new URL(start, BASE).href, { waitUntil: "networkidle" });
  const chrome = await linksOf(page, CHROME);
  for (const { href, text } of chrome) {
    if (href.startsWith("/") && pathOf(href).split("#")[0] === SOON && !ALLOWED_SOON.has(text)) failures.push(`${start}: «${text}» in the header, menu, mobile navigation or footer leads to ${SOON}`);
  }
  const all = [...chrome, ...(await linksOf(page, "main a"))];
  for (const { href, text } of all) {
    if (href === "" || href.startsWith("#") || !internal(href)) continue;
    const path = pathOf(href);
    const status = await statusOf(context, path);
    if (status !== 200) failures.push(`${start}: «${text}» -> ${path} answers ${status}`);
  }
  const english = chrome.filter(({ text }) => text === "EN");
  if (english.length > 0) failures.push(`${start}: an EN language link is still shown`);
  console.log(`${start}: ${chrome.length} chrome links, ${all.length} links, ${statuses.size} distinct addresses checked so far`);
}

await browser.close();
if (failures.length > 0) {
  console.error(`\n${failures.length} failure(s):\n${failures.join("\n")}`);
  process.exit(1);
}
console.log("\nOK: no chrome link to /soon except Εταιρεία and Moodboard; every internal link answers 200.");
