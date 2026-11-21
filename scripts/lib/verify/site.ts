// npm run verify's pages (checks 1 and 2): the production build started on a free port of this machine, and every page
// reached from the seeds (the home pages and every record page) through the links the pages name, asked for as a
// browser asks for them. Pages are rendered per request, so the build holds none of them as files any more. The server
// runs with the site password and the agent API off, whatever .env.local says, and is stopped when the crawl ends.
import { execFileSync, spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { join } from "node:path";

export interface CrawlOptions {
  /** Pages asked for at once. */
  readonly concurrency: number;
  /** The most pages asked for; a crawl that reaches it says so (truncated). */
  readonly maxPages: number;
  /** The paths of the site's pages a page links to. */
  readonly next: (html: string) => readonly string[];
}

export interface Crawl {
  /** Each page that answered 200 with HTML, by the path it was asked for, with its HTML. */
  readonly pages: ReadonlyMap<string, string>;
  /** Each path that answered otherwise, with its status (0: no answer). */
  readonly failures: ReadonlyMap<string, number>;
  /** Each path that answered a permanent redirect (301, 308) to a page of the site, with the path it leads to (round 17). */
  readonly redirects: ReadonlyMap<string, string>;
  readonly truncated: boolean;
}

const PERMANENT = new Set([301, 308]);

/** The path of the site a permanent redirect leads to, or null for another kind of answer or another site. */
function movedTo(origin: string, response: Response | null): string | null {
  const location = response !== null && PERMANENT.has(response.status) ? response.headers.get("location") : null;
  if (location === null || !URL.canParse(location, origin)) return null;
  const target = new URL(location, origin);
  return target.origin === new URL(origin).origin ? target.pathname : null;
}

const READY_TIMEOUT_MS = 90_000;
const POLL_MS = 250;
const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** A port of 127.0.0.1 that nothing listens on now. */
export function freePort(): Promise<number> {
  return new Promise((done, fail) => {
    const server = createServer();
    server.once("error", fail);
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address() as AddressInfo;
      server.close(() => done(port));
    });
  });
}

async function statusOf(url: string): Promise<number> {
  try {
    return (await fetch(url, { redirect: "manual" })).status;
  } catch {
    return 0;
  }
}

export interface RunningSite {
  readonly origin: string;
  stop(): void;
}

/** `next start` on a free port of localhost, ready to answer; the site password and the API off. */
export async function startSite(root: string): Promise<RunningSite> {
  const port = await freePort();
  const env = { ...process.env, SITE_ACCESS_PASSWORD_SHA256: "", AGENT_API_KEY_SHA256: "", OWNER_API_KEY_SHA256: "" };
  const child: ChildProcess = spawn(process.execPath, [join(root, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port), "-H", "localhost"], {
    cwd: root,
    env,
    stdio: "ignore",
  });
  const stop = (): void => {
    if (child.pid === undefined || child.exitCode !== null) return;
    if (process.platform === "win32") execFileSync("taskkill", ["/pid", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else child.kill();
  };
  const origin = `http://localhost:${port}`;
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const status = await statusOf(`${origin}/`);
    if (status > 0 && status < 500) return { origin, stop };
    if (child.exitCode !== null) break;
    await sleep(POLL_MS);
  }
  stop();
  throw new Error("verify: the production server did not start");
}

/** Every page reached from `seeds`, each asked for once. */
export async function crawl(origin: string, seeds: readonly string[], options: CrawlOptions): Promise<Crawl> {
  const pages = new Map<string, string>();
  const failures = new Map<string, number>();
  const redirects = new Map<string, string>();
  const seen = new Set<string>(seeds);
  const queue = [...seeds];
  let asked = 0;
  const work = async (): Promise<void> => {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      if (asked >= options.maxPages) return;
      asked += 1;
      let response: Response | null = null;
      try {
        response = await fetch(`${origin}${path}`, { redirect: "manual" });
      } catch {
        response = null;
      }
      const html = response !== null && response.status === 200 && (response.headers.get("content-type") ?? "").includes("text/html") ? await response.text() : null;
      if (html === null) {
        failures.set(path, response?.status ?? 0);
        const to = movedTo(origin, response);
        if (to !== null) {
          redirects.set(path, to);
          if (!seen.has(to)) {
            seen.add(to);
            queue.push(to);
          }
        }
        continue;
      }
      pages.set(path, html);
      for (const next of options.next(html)) {
        if (seen.has(next)) continue;
        seen.add(next);
        queue.push(next);
      }
    }
  };
  // Workers that find the queue empty while others still run come back for what those add.
  while (queue.length > 0 && asked < options.maxPages) await Promise.all(Array.from({ length: options.concurrency }, () => work()));
  return { pages, failures, redirects, truncated: queue.length > 0 };
}
