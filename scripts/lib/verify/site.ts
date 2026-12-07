// npm run verify's pages (checks 1 and 2): the production build started on a free port of this machine, and every page
// reached from the seeds (the home pages and every record page) through the links the pages name, asked for as a
// browser asks for them. Pages are rendered per request, so the build holds none of them as files. The server runs with
// the site password and the agent API off, whatever .env.local says, and is stopped when the crawl ends. Each page keeps
// only what the checks read of it, never its HTML: at ten times the catalogue the pages' HTML would outgrow the machine's
// memory (measured: a run that kept it reached 5.6 GB and was killed). The server leaves with verify however verify ends,
// so a verify killed from outside leaves no `next start` running.
import { execFileSync, spawn } from "node:child_process";
import type { ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import type { AddressInfo } from "node:net";
import { join } from "node:path";

export interface CrawlOptions<Page> {
  /** Pages asked for at once. */
  readonly concurrency: number;
  /** The most pages asked for; a crawl that reaches it says so (truncated). */
  readonly maxPages: number;
  /** What a page keeps of its HTML once it has arrived; the HTML itself is not kept. */
  readonly read: (html: string) => Page;
  /** The paths of the site's pages a page links to, from what it kept. */
  readonly next: (page: Page) => readonly string[];
}

export interface Crawl<Page> {
  /** Each page that answered 200 with HTML, by the path it was asked for, with what it kept of its HTML. */
  readonly pages: ReadonlyMap<string, Page>;
  /** Each path that answered otherwise, with its status (0: no answer). */
  readonly failures: ReadonlyMap<string, number>;
  /** Each path that answered a permanent redirect (301, 308) to a page of the site, with the path it leads to. */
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
  /** The server's process id. */
  readonly pid: number | undefined;
  stop(): void;
}

export interface SiteOptions {
  /** The server's script and its arguments for a port: `next start` on localhost unless a test gives a stand-in. */
  readonly server?: (port: number) => readonly string[];
}

/**
 * Loaded into the server before its own code: it leaves when the channel to verify closes, which happens however verify
 * ends, killed from outside included (a process cannot catch SIGKILL, so verify could not stop its server itself).
 */
const LEAVE_WITH_VERIFY = 'data:text/javascript,process.on("disconnect",()=>process.exit(0))';

const nextStart = (root: string) => (port: number): readonly string[] => [join(root, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port), "-H", "localhost"];

/** `next start` on a free port of localhost, ready to answer; both site passwords and the API off. */
export async function startSite(root: string, options: SiteOptions = {}): Promise<RunningSite> {
  const port = await freePort();
  const env = { ...process.env, SITE_ACCESS_PASSWORD_SHA256: "", SITE_PASSWORD: "", AGENT_API_KEY_SHA256: "", OWNER_API_KEY_SHA256: "" };
  const server = options.server ?? nextStart(root);
  const child: ChildProcess = spawn(process.execPath, ["--import", LEAVE_WITH_VERIFY, ...server(port)], {
    cwd: root,
    env,
    stdio: ["ignore", "ignore", "ignore", "ipc"],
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
    if (status > 0 && status < 500) return { origin, pid: child.pid, stop };
    if (child.exitCode !== null) break;
    await sleep(POLL_MS);
  }
  stop();
  throw new Error("verify: the production server did not start");
}

/** Every page reached from `seeds`, each asked for once; of each, only what `read` takes from its HTML is kept. */
export async function crawl<Page>(origin: string, seeds: readonly string[], options: CrawlOptions<Page>): Promise<Crawl<Page>> {
  const pages = new Map<string, Page>();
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
        await response?.body?.cancel();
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
      const page = options.read(html);
      pages.set(path, page);
      for (const next of options.next(page)) {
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
