// npm run serve's supervisor (docs/agent-api.md, "How a publish reaches the site"). One server process serves through the
// front proxy; the supervisor watches the publish marker, and when its number changes:
//   1. runs the site's content check on content/ and public/ as they are now;
//   2. starts a second server process on the other port, which reads them when it starts;
//   3. asks it for Home, a fixed sample and every address the new publishes touched (scripts/lib/serve/smoke.ts);
//   4. switches the front proxy to it between two requests, lets the old process answer what it had, and stops it.
// Before step 2 it empties the image optimizer's disk cache when a publish took a photograph away, since the cache would
// go on serving it (it keeps an optimized file for hours whether or not the photograph is still there).
// When the check fails, the new process does not start or does not answer as it should, the publishes after the last
// good marker are rolled back from their backups (lib/agent-api/publish.ts, rollBackAfter) and the old process, which
// never stopped, goes on serving content that again matches the disk. A step that throws instead (a publish record that
// cannot be read, a check that cannot run) decides nothing: no publish is rolled back for it, a new process that is not
// serving is always stopped, and the same marker is tried again after a wait that doubles from 5 seconds to 5 minutes
// while the step keeps throwing. The addresses to check are read before anything is started, so a record that cannot be
// read costs no process. A server process that ends by itself is replaced. Every step is a dependency, so the tests
// drive it with fakes.
import type { BackendHandle } from "./backend.ts";
import type { SmokeResult, SmokeTarget } from "./smoke.ts";

export interface SupervisorDeps {
  readonly startBackend: (port: number) => Promise<BackendHandle>;
  /** The publish marker's number now; 0 before the first publish. */
  readonly readSequence: () => Promise<number>;
  /** How many problems the site's content check finds on content/ and public/ as they are now. */
  readonly checkContent: () => Promise<number>;
  /** The addresses the publishes after `sequence` touched, with the fixed pages. */
  readonly smokeTargets: (afterSequence: number) => Promise<readonly SmokeTarget[]>;
  readonly smoke: (port: number, targets: readonly SmokeTarget[]) => Promise<SmokeResult>;
  /** Rolls back the publishes after `sequence`; true when that took a photograph away. */
  readonly rollBack: (afterSequence: number, reason: string) => Promise<{ readonly removedMedia: boolean }>;
  /** Whether a publish after `sequence` took a photograph away. */
  readonly mediaRemovedAfter: (afterSequence: number) => Promise<boolean>;
  readonly clearImageCache: () => Promise<void>;
  /** Points the front proxy at a port (null: nothing ready). */
  readonly route: (port: number | null) => void;
  /** Resolves when the front proxy has no request in flight to `port`, or after the drain time. */
  readonly drained: (port: number) => Promise<void>;
  /** Puts back a publish a server process left half applied when it ended (lib/agent-api/recover.ts). */
  readonly recover: () => Promise<void>;
  readonly log: (line: string) => void;
  readonly now: () => number;
}

export interface SupervisorOptions {
  readonly ports: readonly [number, number];
}

export interface Supervisor {
  start(): Promise<void>;
  /** Handles a change of the marker, if there is one; one at a time. */
  tick(): Promise<void>;
  stop(): Promise<void>;
  /** The port serving now. */
  active(): number | null;
  /** The marker number whose content the serving process shows. */
  sequence(): number;
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The wait before a marker whose handling threw is tried again: it doubles from the first to the longest. */
const FIRST_RETRY_MS = 5000;
const LONGEST_RETRY_MS = 300_000;

export function createSupervisor(deps: SupervisorDeps, options: SupervisorOptions): Supervisor {
  let serving: BackendHandle | null = null;
  let good = 0;
  let stopping = false;
  let busy: Promise<void> = Promise.resolve();
  /** Tries of one marker that threw in a row, and the time before which it is not tried again. */
  let thrown = 0;
  let retryAt = 0;

  const otherPort = (): number => (serving?.port === options.ports[0] ? options.ports[1] : options.ports[0]);

  const watch = (backend: BackendHandle): void => {
    void backend.exited.then(async (code) => {
      if (stopping || serving !== backend) return;
      deps.log(`the server process on ${backend.port} ended (code ${String(code)}): starting another`);
      busy = busy.then(() => replace(backend));
      await busy;
    });
  };

  async function replace(dead: BackendHandle): Promise<void> {
    if (stopping || serving !== dead) return;
    deps.route(null);
    try {
      // The API runs inside the server process: one that ended in the middle of a publish left it half applied.
      await deps.recover().catch((error: unknown) => deps.log(`putting back a publish left half applied failed: ${messageOf(error)}`));
      const fresh = await deps.startBackend(otherPort());
      serving = fresh;
      deps.route(fresh.port);
      watch(fresh);
      deps.log(`serving from ${fresh.port}`);
    } catch (error) {
      deps.log(`no server process could start: ${messageOf(error)}`);
    }
  }

  async function refuse(reason: string, sequence: number): Promise<void> {
    deps.log(`not switched: ${reason}; rolling back the publishes after marker ${good}`);
    try {
      const rolled = await deps.rollBack(good, `npm run serve did not show it: ${reason}`);
      if (rolled.removedMedia) await deps.clearImageCache();
      deps.log(`rolled back; still serving from ${String(serving?.port)}`);
    } catch (error) {
      deps.log(`rolling back failed: ${messageOf(error)}; still serving from ${String(serving?.port)}, which no longer matches the disk`);
    }
    good = sequence;
  }

  async function swap(sequence: number): Promise<void> {
    const started = deps.now();
    deps.log(`publish marker ${sequence} (was ${good}): checking the content`);
    // Read first: a publish record that cannot be read throws here, before anything is checked or started.
    const targets = await deps.smokeTargets(good);
    const problems = await deps.checkContent();
    if (problems > 0) {
      await refuse(`the content check found ${problems} problem${problems === 1 ? "" : "s"}`, sequence);
      return;
    }
    // A photograph taken away is already gone from public/, so no process can put it back in the optimizer's cache: the
    // cache is emptied before the new process starts, which then can never answer from a stale entry, nor can the old.
    if (await deps.mediaRemovedAfter(good)) await deps.clearImageCache();
    let candidate: BackendHandle;
    try {
      candidate = await deps.startBackend(otherPort());
    } catch (error) {
      await refuse(`the new server process did not start: ${messageOf(error)}`, sequence);
      return;
    }
    let switched = false;
    try {
      const result = await deps.smoke(candidate.port, targets);
      if (!result.ok) {
        await candidate.stop();
        await refuse(`the new server process failed its check: ${result.failures.join("; ")}`, sequence);
        return;
      }
      const old = serving;
      serving = candidate;
      switched = true;
      good = sequence;
      deps.route(candidate.port);
      watch(candidate);
      deps.log(`switched to ${candidate.port} after ${((deps.now() - started) / 1000).toFixed(1)} s (${targets.length} addresses checked)`);
      if (old !== null) {
        await deps.drained(old.port);
        await old.stop();
      }
    } finally {
      // A process that did not become the serving one never outlives the step: its port is free for the next try.
      if (!switched) await candidate.stop();
    }
  }

  /** Handles a moved marker; a step that throws is logged and the marker tried again after the wait. */
  async function handle(): Promise<void> {
    if (stopping || deps.now() < retryAt) return;
    try {
      const sequence = await deps.readSequence();
      if (sequence !== good) await swap(sequence);
      thrown = 0;
      retryAt = 0;
    } catch (error) {
      thrown += 1;
      const wait = Math.min(LONGEST_RETRY_MS, FIRST_RETRY_MS * 2 ** (thrown - 1));
      retryAt = deps.now() + wait;
      deps.log(`a check of the marker failed: ${messageOf(error)}; nothing was rolled back; trying again in ${wait / 1000} s`);
    }
  }

  return {
    async start() {
      good = await deps.readSequence();
      const first = await deps.startBackend(options.ports[0]);
      serving = first;
      deps.route(first.port);
      watch(first);
      deps.log(`serving marker ${good} from ${first.port}`);
    },
    async tick() {
      busy = busy.then(handle);
      await busy;
    },
    async stop() {
      stopping = true;
      await busy;
      deps.route(null);
      // The requests in flight (a publish among them) finish first, within the drain time.
      if (serving !== null) await deps.drained(serving.port);
      await serving?.stop();
      serving = null;
    },
    active: () => serving?.port ?? null,
    sequence: () => good,
  };
}
