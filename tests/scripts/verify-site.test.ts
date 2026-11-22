// scripts/lib/verify/site.ts: npm run verify's pages, asked of a running server as a browser asks for them, every page
// reached from the seeds through the links it names; a page that does not answer 200 is kept apart with what it answered.
// Wave 8 (CD-08): each page keeps only what the check reads of it (its links and ids), never its HTML, so that a catalogue
// ten times larger does not hold every page in memory; and the server verify starts stops when verify ends, however it ends.
import { spawn } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { crawl, freePort } from "../../scripts/lib/verify/site";

const PAGES: Readonly<Record<string, string>> = {
  "/": '<a href="/a">a</a><a href="/b#top">b</a><a href="/moved">moved</a>',
  "/a": '<a href="/">home</a><a href="/missing">gone</a>',
  "/b": '<h1 id="top">b</h1><a href="/a">a</a>',
  "/en": "<p>English</p>",
  "/c": "<p>where /moved went</p>",
};

/** Addresses that lead elsewhere with a permanent redirect, as a kitchen composition's page does. */
const MOVED: Readonly<Record<string, string>> = { "/moved": "/c" };

let close: () => void = () => undefined;
afterEach(() => close());

async function site(): Promise<string> {
  const server = createServer((request, response) => {
    const to = MOVED[request.url ?? ""];
    if (to !== undefined) {
      response.writeHead(308, { Location: to });
      response.end();
      return;
    }
    const html = PAGES[request.url ?? ""];
    response.writeHead(html === undefined ? 404 : 200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(html ?? "Not found");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  close = () => server.close();
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
}

const links = (html: string): string[] => [...html.matchAll(/href="([^"#]*)/gu)].map((match) => match[1] ?? "");
/** What the tests keep of a page: its links, and its length to show the HTML itself is not kept. */
const read = (html: string): { readonly links: readonly string[]; readonly length: number } => ({ links: links(html), length: html.length });
const next = (page: { readonly links: readonly string[] }): readonly string[] => page.links;

describe("crawl", () => {
  it("asks for every page reached from the seeds, once each, and keeps those that do not answer 200 apart", async () => {
    const origin = await site();
    const result = await crawl(origin, ["/", "/en"], { concurrency: 2, maxPages: 50, read, next });
    expect([...result.pages.keys()].sort()).toEqual(["/", "/a", "/b", "/c", "/en"]);
    expect(Object.fromEntries(result.failures)).toEqual({ "/missing": 404, "/moved": 308 });
  });

  it("keeps where each permanent redirect leads, and asks for that page too (round 17, R-51)", async () => {
    const origin = await site();
    const result = await crawl(origin, ["/"], { concurrency: 2, maxPages: 50, read, next });
    expect(Object.fromEntries(result.redirects)).toEqual({ "/moved": "/c" });
    expect(result.pages.has("/c")).toBe(true);
  });

  it("keeps of each page what the check reads of it, and drops its HTML (CD-08)", async () => {
    const origin = await site();
    const result = await crawl(origin, ["/"], { concurrency: 2, maxPages: 50, read, next });
    expect(result.pages.get("/b")).toEqual({ links: ["/a"], length: PAGES["/b"]?.length });
    expect(result.pages.get("/")).toEqual({ links: ["/a", "/b", "/moved"], length: PAGES["/"]?.length });
    expect(JSON.stringify([...result.pages.values()])).not.toContain("<h1");
  });

  it("stops at the most pages it may ask for, and says so", async () => {
    const origin = await site();
    const result = await crawl(origin, ["/"], { concurrency: 1, maxPages: 2, read, next });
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

/** Whether a process runs: on Linux a process that has exited but is not yet reaped is no longer running. */
function running(pid: number): boolean {
  const stat = `/proc/${pid}/stat`;
  if (existsSync("/proc/self/stat")) return existsSync(stat) && readFileSync(stat, "utf8").split(") ")[1]?.[0] !== "Z";
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

// It starts two Node processes, the stand-in for verify and its server, as tests/scripts/serve-backend.test.ts does.
describe("startSite", { timeout: 20_000 }, () => {
  const started: number[] = [];
  afterEach(() => {
    for (const pid of started.splice(0)) if (running(pid)) process.kill(pid);
  });

  // CD-08: a verify killed from outside (the memory limit, Ctrl+C, a closed window) left its `next start` running. The
  // server now leaves with verify, however verify ends: here it is killed outright, with no chance to clean up.
  it("stops the server it started when verify itself is killed", async () => {
    const parent = spawn(process.execPath, [join(process.cwd(), "tests", "fixtures", "verify-parent.ts")], { stdio: ["ignore", "pipe", "inherit"] });
    const pid = await new Promise<number>((done, fail) => {
      let out = "";
      parent.stdout.on("data", (chunk: Buffer) => {
        out += chunk.toString();
        if (out.includes("\n")) done(Number(out.trim()));
      });
      parent.once("exit", () => fail(new Error("the stand-in for verify ended before its server started")));
    });
    started.push(pid);
    expect(running(pid)).toBe(true);
    parent.kill("SIGKILL");
    const deadline = Date.now() + 4000;
    while (running(pid) && Date.now() < deadline) await new Promise((done) => setTimeout(done, 50));
    expect(running(pid)).toBe(false);
  });
});
