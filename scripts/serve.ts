// npm run serve: the production site on this machine, as it has to run for a publish to be seen (docs/agent-api.md, "How
// a publish reaches the site"). A front proxy holds the public port and hands every request to one `next start` on the
// loopback address; when the publish marker moves, a second `next start` on the other port is started, checked and switched in
// between two requests, so that visitors meet no moment without an answer. Nothing is rebuilt: pages are rendered per
// request and a new server process reads the new content and files when it starts. A publish the new process cannot
// serve is rolled back from its backup while the old process goes on serving. Build first (npm run build); stop with
// Ctrl+C, which stops the server processes too.
//
// Usage: npm run serve [-- --port=3000] [--host=<address to listen on>] [--backends=3001,3002] [--poll=1000] [--tunnel]
// --tunnel: the site is reached through a tunnel running on this machine (cloudflared, ngrok), which adds the visitor's
// address as the last X-Forwarded-For entry: the front takes that entry, for requests from this machine only.
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import nextEnv from "@next/env";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { publishServices } from "../lib/agent-api/actions/context.ts";
import { dataDirOf } from "../lib/agent-api/config.ts";
import { createServices } from "../lib/agent-api/index.ts";
import { dropPublishedUploads } from "../lib/agent-api/history.ts";
import { readMarker } from "../lib/agent-api/marker.ts";
import type { PublishRecord } from "../lib/agent-api/publish-record.ts";
import { rollBackAfter } from "../lib/agent-api/publish.ts";
import { recoverInterrupted } from "../lib/agent-api/recover.ts";
import { terminalSafe } from "./lib/agent/terminal.ts";
import { readRecord } from "../lib/agent-api/records.ts";
import { parseEnv } from "../lib/env.ts";
import { randomSecret, sha256Hex } from "../lib/security/secrets.ts";
import { BACKEND_HOST, startBackend } from "./lib/serve/backend.ts";
import { createFrontProxy } from "./lib/serve/front-proxy.ts";
import { runSmoke, smokeTargets } from "./lib/serve/smoke.ts";
import { createSupervisor } from "./lib/serve/supervisor.ts";

export const ROOT = join(import.meta.dirname, "..");

/** How long an old server process may take to answer what it had before it is stopped anyway. */
const DRAIN_MS = 30_000;
const PROBE_TIMEOUT_MS = 5000;
const MAX_PORT = 65_535;

export interface ServeOptions {
  readonly port: number;
  readonly host: string | undefined;
  readonly backends: readonly [number, number];
  readonly pollMs: number;
  readonly tunnel: boolean;
}

const USAGE = "usage: npm run serve [-- --port=3000] [--host=<address>] [--backends=3001,3002] [--poll=1000] [--tunnel]";

function portOf(text: string, name: string): number {
  const port = Number(text);
  if (!Number.isInteger(port) || port < 1 || port > MAX_PORT) throw new Error(`${name} must be a port number (got "${text}")`);
  return port;
}

export function parseArgs(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): ServeOptions {
  const values = new Map<string, string>();
  const tunnel = argv.includes("--tunnel");
  for (const arg of argv.filter((one) => one !== "--tunnel")) {
    const match = /^--(port|host|backends|poll)=(.+)$/u.exec(arg);
    if (!match) throw new Error(`unknown argument ${arg}`);
    values.set(match[1] ?? "", match[2] ?? "");
  }
  const port = portOf(values.get("port") ?? env.PORT ?? "3000", "--port");
  const backends = (values.get("backends") ?? `${port + 1},${port + 2}`).split(",").map((text) => portOf(text.trim(), "--backends"));
  const [first, second] = backends;
  if (backends.length !== 2 || first === undefined || second === undefined || new Set([port, first, second]).size !== 3) {
    throw new Error("--backends must be two ports, different from each other and from --port");
  }
  const pollMs = Number(values.get("poll") ?? "1000");
  if (!Number.isInteger(pollMs) || pollMs < 100) throw new Error("--poll must be a number of milliseconds, 100 at least");
  return { port, host: values.get("host"), backends: [first, second], pollMs, tunnel };
}

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

function slugIn(bytes: Uint8Array | null): string | null {
  const record = bytes === null ? null : readRecord(bytes);
  const slug = typeof record === "object" && record !== null ? (record as { slug?: unknown }).slug : undefined;
  return typeof slug === "string" ? slug : null;
}

export async function main(argv: readonly string[] = process.argv.slice(2), env: Readonly<Record<string, string | undefined>> = process.env): Promise<number> {
  let options: ServeOptions;
  try {
    options = parseArgs(argv, env);
  } catch (error) {
    process.stderr.write(`serve: ${error instanceof Error ? error.message : String(error)}\n${USAGE}\n`);
    return 1;
  }
  if (!existsSync(join(ROOT, ".next", "BUILD_ID"))) {
    process.stderr.write("serve: there is no production build: run npm run build first\n");
    return 1;
  }
  const parsed = parseEnv(env);
  // The content check after a publish runs in a worker thread (CD-19): this process also holds the front proxy, which
  // hands every visitor's request on.
  const services = await createServices(
    { keys: { agent: null, owner: null }, stage: parsed.SITE_STAGE, contentDir: join(ROOT, "content"), publicDir: join(ROOT, "public"), dataDir: dataDirOf(parsed, ROOT) },
    undefined,
    { workerRoot: ROOT },
  );
  // With the site password on, the checks of a new server process carry a password of their own: random, held in this
  // process only, accepted by its server processes alone (lib/security/site-gate.ts).
  const secret = randomSecret();
  const gated = parsed.SITE_ACCESS_PASSWORD_SHA256 !== null;
  const authorization = gated ? `Basic ${Buffer.from(`serve:${secret}`).toString("base64")}` : null;
  const backendEnv = { ...env, ...(gated ? { SITE_ACCESS_SUPERVISOR_SHA256: sha256Hex(secret) } : {}) };
  // The server processes' output and the notes of publishes reach the terminal with their controls escaped.
  const log = (line: string): void => {
    process.stdout.write(`serve: ${terminalSafe(line)}\n`);
  };

  const recover = async (): Promise<void> => {
    for (const record of await recoverInterrupted(publishServices(services))) log(`put back ${record.kind} ${record.id}: ${record.note ?? ""}`);
  };

  let target: number | null = null;
  const front = createFrontProxy({ upstream: () => target, port: options.port, tunnel: options.tunnel });
  const probe = async (port: number): Promise<number | null> => {
    try {
      const headers: Record<string, string> = authorization === null ? {} : { authorization };
      return (await fetch(`http://${BACKEND_HOST}:${port}/`, { headers, redirect: "manual", signal: AbortSignal.timeout(PROBE_TIMEOUT_MS) })).status;
    } catch {
      return null;
    }
  };
  const appliedAfter = async (sequence: number): Promise<readonly PublishRecord[]> => {
    const newer = (await services.publishes.summaries()).filter((summary) => summary.state === "applied" && (summary.sequence ?? 0) > sequence);
    const records = await Promise.all(newer.map((summary) => services.publishes.get(summary.id)));
    return records.filter((record): record is PublishRecord => record !== null && record.state === "applied");
  };
  const slugsOf = async (records: readonly PublishRecord[]): Promise<ReadonlyMap<string, string | null>> => {
    const slugs = new Map<string, string | null>();
    for (const record of records) {
      for (const file of record.files) {
        if (file.area !== "content") continue;
        const bytes = file.after === null ? await services.publishes.readBackup(record.id, "content", file.path) : await services.store.content.read(file.path);
        slugs.set(file.path, slugIn(bytes));
      }
    }
    return slugs;
  };

  const supervisor = createSupervisor(
    {
      startBackend: (port) => startBackend({ root: ROOT, port, env: backendEnv, probe, log }),
      readSequence: async () => (await readMarker(services.store.data))?.sequence ?? 0,
      checkContent: async () => (await services.checks.site()).count,
      smokeTargets: async (after) => {
        const records = await appliedAfter(after);
        const slugs = await slugsOf(records);
        return smokeTargets(records, (file) => slugs.get(file.path) ?? null);
      },
      smoke: (port, targets) => runSmoke(`http://${BACKEND_HOST}:${port}`, targets, authorization),
      rollBack: async (after, reason) => {
        const rolled = await rollBackAfter(publishServices(services), after, reason);
        return { removedMedia: rolled.some((record) => record.files.some((file) => file.area === "media" && file.before === null)) };
      },
      mediaRemovedAfter: async (after) => (await appliedAfter(after)).some((record) => record.files.some((file) => file.area === "media" && file.after === null)),
      clearImageCache: async () => {
        await rm(join(ROOT, ".next", "cache", "images"), { recursive: true, force: true });
        log("emptied the image optimizer's cache: a photograph was taken away");
      },
      route: (port) => {
        target = port;
      },
      drained: async (port) => {
        const deadline = Date.now() + DRAIN_MS;
        while (front.inFlight(port) > 0 && Date.now() < deadline) await sleep(100);
      },
      recover,
      log,
      now: Date.now,
    },
    { ports: options.backends },
  );

  // A publish that a process left half applied when it ended is put back before the site is served (lib/agent-api/recover.ts).
  await recover();
  // Copies of uploads a published changeset still holds (from a publish made before they were dropped) go (CD-09).
  const swept = await dropPublishedUploads(publishServices(services));
  if (swept.length > 0) log(`dropped the copies of the uploads of ${swept.length} published changeset${swept.length === 1 ? "" : "s"}: public/media holds them`);
  await supervisor.start();
  const listening = await new Promise<boolean>((done) => {
    const refused = (error: Error): void => {
      process.stderr.write(`serve: the site cannot listen on port ${options.port}: ${error.message} (is another server running there?)\n`);
      done(false);
    };
    front.server.once("error", refused);
    front.server.listen(options.port, options.host, () => {
      front.server.off("error", refused);
      done(true);
    });
  });
  if (!listening) {
    await supervisor.stop();
    await services.checks.close();
    return 1;
  }
  log(`the site is on port ${options.port}${options.host === undefined ? "" : ` of ${options.host}`}; server processes on ${BACKEND_HOST}:${options.backends.join(" and ")}`);
  let running = true;
  const shutdown = (): void => {
    if (!running) return;
    running = false;
    log("stopping");
    front.server.close();
    void supervisor
      .stop()
      .then(() => services.checks.close())
      .then(() => process.exit(0));
  };
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);
  while (running) {
    await supervisor.tick();
    await sleep(options.pollMs);
  }
  return 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // The settings in .env.local and its siblings, read as next start reads them (Next.js's own loader), so that this
  // process sees the same data folder and the same site password as its server processes.
  nextEnv.loadEnvConfig(ROOT, false, { info: () => undefined, error: (...args: unknown[]) => process.stderr.write(`serve: ${args.join(" ")}\n`) });
  process.exitCode = await main();
}
