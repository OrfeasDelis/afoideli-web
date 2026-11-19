// The data folder's lock: one change at a time, across the processes that change things (the server that answers the
// API, npm run agent:publish and its siblings, npm run serve when it restores a backup). Within a process, changes queue
// on a promise; across processes, the lock is a file created with O_EXCL ("wx"), holding the owner's pid and the time.
// A lock whose process is gone, or older than the stale time, was left by a crash and is broken. A change that cannot
// take the lock within the wait time fails with LockBusyError, which the API answers 503.
import { open, readFile, rm, stat } from "node:fs/promises";

export class LockBusyError extends Error {
  constructor() {
    super("another change holds the data folder's lock");
    this.name = "LockBusyError";
  }
}

export interface LockOptions {
  readonly waitMs: number;
  readonly staleMs: number;
  readonly retryMs?: number;
}

const RETRY_MS = 50;

/** The queue of each lock file in this process: a change starts when the one before it has settled. */
const queues = new Map<string, Promise<unknown>>();

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

function code(error: unknown): unknown {
  return typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
}

function isAlive(pid: number): boolean {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    // EPERM: the process exists but belongs to someone else.
    return code(error) === "EPERM";
  }
}

/** Whether the lock file was left by a process that is gone, or is older than the stale time. */
async function isStale(lockFile: string, staleMs: number): Promise<boolean> {
  try {
    const [text, info] = await Promise.all([readFile(lockFile, "utf8"), stat(lockFile)]);
    const owner = JSON.parse(text) as { pid?: unknown; at?: unknown };
    const at = typeof owner.at === "number" ? owner.at : info.mtimeMs;
    if (Date.now() - at > staleMs) return true;
    return typeof owner.pid === "number" && owner.pid !== process.pid && !isAlive(owner.pid);
  } catch (error) {
    if (code(error) === "ENOENT") return false;
    // Unreadable or half written: stale only once it is old.
    const info = await stat(lockFile).catch(() => null);
    return info !== null && Date.now() - info.mtimeMs > staleMs;
  }
}

async function acquire(lockFile: string, options: LockOptions): Promise<void> {
  const deadline = Date.now() + options.waitMs;
  for (;;) {
    try {
      const handle = await open(lockFile, "wx");
      try {
        await handle.writeFile(JSON.stringify({ pid: process.pid, at: Date.now() }));
      } finally {
        await handle.close();
      }
      return;
    } catch (error) {
      if (code(error) !== "EEXIST") throw error;
    }
    if (await isStale(lockFile, options.staleMs)) {
      await rm(lockFile, { force: true });
      continue;
    }
    if (Date.now() >= deadline) throw new LockBusyError();
    await sleep(options.retryMs ?? RETRY_MS);
  }
}

/** Runs `task` holding the lock file; the lock is released whether the task succeeds or fails. */
export async function withLock<T>(lockFile: string, task: () => Promise<T>, options: LockOptions): Promise<T> {
  const before = queues.get(lockFile) ?? Promise.resolve();
  const run = (async () => {
    await before.catch(() => undefined);
    await acquire(lockFile, options);
    try {
      return await task();
    } finally {
      await rm(lockFile, { force: true });
    }
  })();
  const settled = run.catch(() => undefined);
  queues.set(lockFile, settled);
  void settled.then(() => {
    if (queues.get(lockFile) === settled) queues.delete(lockFile);
  });
  return run;
}
