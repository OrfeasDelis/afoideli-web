// One server process of npm run serve: `next start` on the loopback address and a port of its own, from the project's
// production build (.next), which it never rebuilds: every page is rendered per request and reads content/ and public/
// when the process starts (lib/content/sources/json.ts caches per process; next start lists public/ once), so a new
// process is what shows a publish. Its output goes to the supervisor's, each line marked with its port.
//
// It is ready only when it is the one answering: the port is free before it starts (another process listening there
// would otherwise answer the checks, tried: a stray listener was taken for the new server and switched to), its own
// output says Next.js is ready (printed only once it listens), and it answers Home with anything below 500.
//
// It listens on "localhost" (::1 on this machine), not "127.0.0.1": with -H 127.0.0.1, Next.js 16.4 builds the request's
// own address from the -H value but the proxy's from "localhost", so next-intl's rewrite of / to /el reads as a rewrite to
// another origin, is fetched as one, and comes back as the redirect of /el to / (tried: 307 for Home). With "localhost"
// both are the same, and the process is still reachable from this machine only.
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { join } from "node:path";
import { createInterface } from "node:readline";

export interface BackendHandle {
  readonly port: number;
  /** Settles with the exit code when the process ends, for whatever reason. */
  readonly exited: Promise<number | null>;
  stop(): Promise<void>;
}

export interface BackendOptions {
  readonly root: string;
  readonly port: number;
  readonly env: Readonly<Record<string, string | undefined>>;
  /** Home's status from the process, or null when it does not answer yet. */
  readonly probe: (port: number) => Promise<number | null>;
  readonly log: (line: string) => void;
  readonly readyTimeoutMs?: number;
  /** The program and arguments to run, for the tests; `next start` of the project by default. */
  readonly command?: readonly string[];
}

/** Where a server process listens: the loopback address, under the name Next.js gives its own requests. */
export const BACKEND_HOST = "localhost";

/** What next start prints once it listens ("✓ Ready in 145ms"). */
const READY_LINE = /\bReady in \d/u;
const READY_TIMEOUT_MS = 90_000;
const PROBE_EVERY_MS = 200;
const STOP_TIMEOUT_MS = 10_000;

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

/** Whether nothing listens on the port at BACKEND_HOST: a listener of a moment is opened there and closed again. */
export function portIsFree(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const server = createServer();
    server.once("error", () => resolve(false));
    server.listen(port, BACKEND_HOST, () => server.close(() => resolve(true)));
  });
}

function nextStart(root: string, port: number): readonly string[] {
  return [join(root, "node_modules", "next", "dist", "bin", "next"), "start", "-p", String(port), "-H", BACKEND_HOST];
}

/** Starts the process and resolves when it is ready; rejects, having stopped it, when it is not ours or not ready in time. */
export async function startBackend(options: BackendOptions): Promise<BackendHandle> {
  if (!(await portIsFree(options.port))) throw new Error(`port ${options.port} is taken by another process`);
  const [program = process.execPath, ...args] = options.command ?? [process.execPath, ...nextStart(options.root, options.port)];
  const child = spawn(program, args, { cwd: options.root, env: { ...options.env, NODE_ENV: "production" }, stdio: ["ignore", "pipe", "pipe"], windowsHide: true });
  let saidReady = false;
  for (const stream of [child.stdout, child.stderr]) {
    createInterface({ input: stream }).on("line", (line) => {
      if (READY_LINE.test(line)) saidReady = true;
      options.log(`[${options.port}] ${line}`);
    });
  }
  let ended = false;
  const exited = new Promise<number | null>((resolve) => {
    child.once("exit", (code) => {
      ended = true;
      resolve(code);
    });
    child.once("error", () => {
      ended = true;
      resolve(null);
    });
  });
  const stop = async (): Promise<void> => {
    if (ended) return;
    child.kill();
    const stopped = await Promise.race([exited.then(() => true), sleep(STOP_TIMEOUT_MS).then(() => false)]);
    if (!stopped) child.kill("SIGKILL");
    await exited;
  };
  const deadline = Date.now() + (options.readyTimeoutMs ?? READY_TIMEOUT_MS);
  while (!ended && Date.now() < deadline) {
    if (saidReady) {
      const status = await options.probe(options.port);
      if (status !== null && status < 500 && !ended) return { port: options.port, exited, stop };
    }
    await sleep(PROBE_EVERY_MS);
  }
  const reason = ended ? `the server process on ${options.port} ended before it was ready` : `the server process on ${options.port} was not ready in time`;
  await stop();
  throw new Error(reason);
}
