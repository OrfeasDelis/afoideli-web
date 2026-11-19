// scripts/lib/verify/site.ts: npm run verify's pages, asked of a running server as a browser asks for them, every page
// reached from the seeds through the links it names, each kept with its HTML; a page that does not answer 200 is kept
// apart with what it answered.
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { crawl, freePort } from "../../scripts/lib/verify/site";

const PAGES: Readonly<Record<string, string>> = {
  "/": '<a href="/a">a</a><a href="/b#top">b</a>',
  "/a": '<a href="/">home</a><a href="/missing">gone</a>',
  "/b": '<h1 id="top">b</h1><a href="/a">a</a>',
  "/en": "<p>English</p>",
};

let close: () => void = () => undefined;
afterEach(() => close());

async function site(): Promise<string> {
  const server = createServer((request, response) => {
    const html = PAGES[request.url ?? ""];
    response.writeHead(html === undefined ? 404 : 200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(html ?? "Not found");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  close = () => server.close();
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const links = (html: string): string[] => [...html.matchAll(/href="([^"#]*)/gu)].map((match) => match[1] ?? "");

describe("crawl", () => {
  it("asks for every page reached from the seeds, once each, and keeps those that do not answer 200 apart", async () => {
    const origin = await site();
    const result = await crawl(origin, ["/", "/en"], { concurrency: 2, maxPages: 50, next: links });
    expect([...result.pages.keys()].sort()).toEqual(["/", "/a", "/b", "/en"]);
    expect(result.pages.get("/b")).toContain('id="top"');
    expect(Object.fromEntries(result.failures)).toEqual({ "/missing": 404 });
  });

  it("stops at the most pages it may ask for, and says so", async () => {
    const origin = await site();
    const result = await crawl(origin, ["/"], { concurrency: 1, maxPages: 2, next: links });
    expect(result.pages.size + result.failures.size).toBe(2);
    expect(result.truncated).toBe(true);
  });
});

describe("freePort", () => {
  it("finds a port nothing listens on", async () => {
    const port = await freePort();
    expect(port).toBeGreaterThan(0);
    const server = createServer();
    await new Promise<void>((done) => server.listen(port, "127.0.0.1", done));
    server.close();
  });
});
