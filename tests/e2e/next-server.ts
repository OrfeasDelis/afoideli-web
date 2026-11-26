// A production server of a test's own: `next start` against the build in .next, on a port the test names, with an
// environment the test sets, so that a test can serve the build from a server whose environment says the opposite of
// the build's (the preview route's switch and the stage are the build's, lib/preview.ts and lib/stage-guard.ts), or
// give it settings of its own, such as the enquiry spec's mail server. Playwright's own web server
// (playwright.config.ts) inherits the run's environment instead. The server is one Node process, the Next.js CLI run
// directly rather than through npm, so stop() ends it whole; a test stops it in a finally block, and no process
// outlives the run. Ports 3101 to 3149 are free for this; Playwright's server uses 3100. E2E_OWN_PORT names another
// port for a run that may use only some (sidePort), and errors() gives what the server wrote to its error output.
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const NEXT_CLI = fileURLToPath(new URL("../../node_modules/next/dist/bin/next", import.meta.url));
const READY_TIMEOUT_MS = 60_000;
const POLL_INTERVAL_MS = 250;
/** How much of the server's error output a failure quotes. */
const ERROR_TAIL = 2_000;

export interface TestServer {
  readonly baseURL: string;
  /** Ends the server and waits until its process has exited. */
  stop(): Promise<void>;
  /** The end of what the server wrote to its error output so far. */
  errors(): string;
}

/** The port a test's own server takes: its own, or E2E_OWN_PORT's when the run names one. */
export function sidePort(port: number): number {
  const named = Number(process.env.E2E_OWN_PORT ?? "");
  return Number.isInteger(named) && named > 0 ? named : port;
}

function pause(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Starts `next start -p <port>` with the run's environment and `env` over it; resolves once it answers a request. */
export async function startServer(port: number, env: Readonly<Record<string, string>>): Promise<TestServer> {
  const child = spawn(process.execPath, [NEXT_CLI, "start", "-p", String(port)], {
    env: { ...process.env, ...env },
    stdio: ["ignore", "ignore", "pipe"],
  });
  let errorOutput = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    errorOutput = (errorOutput + chunk).slice(-ERROR_TAIL);
  });
  const exited = new Promise<void>((resolve) => child.once("exit", () => resolve()));
  const baseURL = `http://localhost:${port}`;
  const stop = async (): Promise<void> => {
    if (child.exitCode === null && child.signalCode === null) child.kill();
    await exited;
  };
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`next start on port ${port} exited (${child.exitCode ?? child.signalCode}) before it served: ${errorOutput}`);
    }
    try {
      await fetch(baseURL, { redirect: "manual" });
      return { baseURL, stop, errors: () => errorOutput };
    } catch {
      await pause(POLL_INTERVAL_MS);
    }
  }
  await stop();
  throw new Error(`next start on port ${port} did not serve within ${READY_TIMEOUT_MS} ms: ${errorOutput}`);
}
