// The agent API's whole-site checks in a worker thread: the server process answers visitors on its one thread, so a
// check run there (measured: 0.7 s on the present catalogue, 4 to 6 s at ten times its size) would hold every visitor
// for its length. Here one worker runs the checks of lib/agent-api/checks.ts over the same folders, one job at a time
// in the order they come (the data folder's lock already lets one change run at a time), and hands back their answer;
// the thread that answers visitors only waits for it. The worker is started for the first job, kept for the next ones
// while they come, and ended once it has had none for CHECK_IDLE_MS. A job that fails in the worker is rejected with
// its message; a worker that ends, runs out of its memory (CHECK_MEMORY_MB) or takes longer than CHECK_TIMEOUT_MS over
// a job is ended and its job rejected, and the next job starts a fresh one. The worker runs the project's own source
// (lib/agent-api/check-worker.ts, as node runs every script of the project), so the server must run from the project's
// folder, as npm run serve and next start do.
import { join } from "node:path";
import { Worker } from "node:worker_threads";
import type { Stage } from "../content/constants.ts";
import type { Changeset } from "./changeset-model.ts";
import type { Checks, Found, ListedFile } from "./checks.ts";
import { CHECK_IDLE_MS, CHECK_MEMORY_MB, CHECK_TIMEOUT_MS } from "./limits.ts";
import type { PlannedFile } from "./plan.ts";

/** The worker's entry, under the project's root. */
export const CHECK_WORKER: readonly string[] = ["lib", "agent-api", "check-worker.ts"];

/** The folders the worker checks, and the stage it checks them for. */
export interface CheckTarget {
  readonly contentDir: string;
  readonly publicDir: string;
  readonly dataDir: string;
  readonly stage: Stage;
}

export type CheckJob =
  | { readonly kind: "changeset"; readonly changeset: Changeset }
  | { readonly kind: "site" }
  | { readonly kind: "planned"; readonly planned: readonly PlannedFile[] }
  | { readonly kind: "listing" };

export type CheckReply = { readonly id: number; readonly ok: true; readonly value: unknown } | { readonly id: number; readonly ok: false; readonly message: string };

export interface RunnerOptions {
  /** The worker's entry file. */
  readonly script: string;
  /** What the worker is given when it starts. */
  readonly workerData: unknown;
  readonly timeoutMs?: number;
  readonly idleMs?: number;
  readonly memoryMb?: number;
}

export interface Runner {
  /** Runs a job in the worker, after the jobs before it; resolves with its answer. */
  run<T>(job: unknown): Promise<T>;
  /** Ends the worker, if one runs; a later job starts another. */
  close(): Promise<void>;
  /** Whether a worker is running. */
  running(): boolean;
}

export function createRunner(options: RunnerOptions): Runner {
  const timeoutMs = options.timeoutMs ?? CHECK_TIMEOUT_MS;
  let worker: Worker | null = null;
  let idle: ReturnType<typeof setTimeout> | null = null;
  let queue: Promise<unknown> = Promise.resolve();
  let sequence = 0;

  const keepIdle = (): void => {
    if (idle !== null) clearTimeout(idle);
    idle = null;
  };
  const close = async (): Promise<void> => {
    keepIdle();
    const ending = worker;
    worker = null;
    if (ending !== null) await ending.terminate();
  };
  const started = (): Worker => {
    if (worker !== null) return worker;
    const fresh = new Worker(options.script, { workerData: options.workerData, execArgv: [], resourceLimits: { maxOldGenerationSizeMb: options.memoryMb ?? CHECK_MEMORY_MB } });
    // An idle worker keeps no process alive: the owner's command line and the tests end when their work does. A worker
    // that fails or ends with no job is forgotten, never an error of the process that answers visitors.
    fresh.unref();
    fresh.on("error", () => {
      if (worker === fresh) worker = null;
    });
    fresh.on("exit", () => {
      if (worker === fresh) worker = null;
    });
    worker = fresh;
    return fresh;
  };

  const once = <T>(job: unknown): Promise<T> =>
    new Promise<T>((resolve, reject) => {
      keepIdle();
      const current = started();
      const id = (sequence += 1);
      current.ref();
      const settle = (finish: () => void): void => {
        clearTimeout(timer);
        current.off("message", onMessage);
        current.off("error", onError);
        current.off("exit", onExit);
        current.unref();
        finish();
      };
      const lost = (): void => {
        if (worker === current) worker = null;
      };
      const onMessage = (reply: CheckReply): void => {
        if (reply.id !== id) return;
        settle(() => (reply.ok ? resolve(reply.value as T) : reject(new Error(reply.message))));
        if (worker === current) {
          idle = setTimeout(() => void close(), options.idleMs ?? CHECK_IDLE_MS);
          idle.unref();
        }
      };
      const onError = (error: Error): void => {
        lost();
        settle(() => reject(error));
      };
      const onExit = (code: number): void => {
        lost();
        settle(() => reject(new Error(`the check's worker ended (code ${code})`)));
      };
      const timer = setTimeout(() => {
        lost();
        void current.terminate();
        settle(() => reject(new Error(`the check took more than ${Math.round(timeoutMs / 1000)} s and was stopped`)));
      }, timeoutMs);
      current.on("message", onMessage);
      current.once("error", onError);
      current.once("exit", onExit);
      current.postMessage({ id, job });
    });

  return {
    run<T>(job: unknown): Promise<T> {
      const result = queue.then(() => once<T>(job));
      queue = result.catch(() => undefined);
      return result;
    },
    close,
    running: () => worker !== null,
  };
}

/** The checks of lib/agent-api/checks.ts, run in a worker over `target`, the worker's source found under `root`. */
export function workerChecks(target: CheckTarget, root: string, options: Omit<RunnerOptions, "script" | "workerData"> = {}): Checks {
  const runner = createRunner({ script: join(root, ...CHECK_WORKER), workerData: target, ...options });
  return {
    changeset: (changeset) => runner.run<Found>({ kind: "changeset", changeset } satisfies CheckJob),
    site: () => runner.run<Found>({ kind: "site" } satisfies CheckJob),
    planned: (planned) => runner.run<Found>({ kind: "planned", planned } satisfies CheckJob),
    listing: () => runner.run<readonly ListedFile[]>({ kind: "listing" } satisfies CheckJob),
    close: () => runner.close(),
  };
}

export type WorkerChecks = Checks;
