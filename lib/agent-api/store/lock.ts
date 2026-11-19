// The data folder's lock: one change at a time, across the processes that change things (the server that answers the
// API, npm run agent:publish and its siblings, npm run serve when it restores a backup). Within a process, changes queue
// on a promise; across processes, the lock is a file created with O_EXCL ("wx"), holding the owner's pid, the time and a
// random token. While a change runs, its lock file's time is refreshed every quarter of the stale time, up to the
// longest hold, so a long change keeps it and a hung one does not keep it for ever; the lock is let go only while it
// still holds the change's own token. A lock whose process is gone (or, with this process's pid, one this process does
// not hold), or not refreshed for longer than the stale time, was left by a crash and is broken: by one process at a
// time (a second lock file, the breaker, created with O_EXCL), and only while it is still the lock judged stale, so that
// no process removes a lock another has just taken. A change that cannot take the lock within the wait time fails with
// LockBusyError, which the API answers 503; a lock file that cannot be read for a moment counts as busy, not as an error.
import { randomBytes } from "node:crypto";
import { open, readFile, rm, stat, utimes } from "node:fs/promises";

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
  /** The longest a change keeps its lock fresh; a change still running then is taken for hung. */
  readonly maxHoldMs?: number;
}

const RETRY_MS = 50;
const MAX_HOLD_MS = 10 * 60_000;
const RELEASE_ATTEMPTS = 3;

/** The queue of each lock file in this process: a change starts when the one before it has settled. */
const queues = new Map<string, Promise<unknown>>();
/** The tokens of the locks this process holds. */
const ownTokens = new Set<string>();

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

interface HeldLock {
  readonly pid: number | null;
  readonly token: string | null;
  /** When the lock was taken or last refreshed. */
  readonly mtimeMs: number;
}

/** What the lock file says, or null when there is none. A half-written one has no pid or token: only its age counts. */
async function inspect(lockFile: string): Promise<HeldLock | null> {
  try {
    const [text, info] = await Promise.all([readFile(lockFile, "utf8"), stat(lockFile)]);
    let owner: { pid?: unknown; token?: unknown } = {};
    try {
      owner = JSON.parse(text) as { pid?: unknown; token?: unknown };
    } catch {
      owner = {};
    }
    return { pid: typeof owner.pid === "number" ? owner.pid : null, token: typeof owner.token === "string" ? owner.token : null, mtimeMs: info.mtimeMs };
  } catch (error) {
    if (code(error) === "ENOENT") return null;
    throw error;
  }
}

/** Whether a lock was left by a process that is gone, or has not been refreshed for longer than the stale time. */
function isStale(lock: HeldLock, staleMs: number): boolean {
  if (Date.now() - lock.mtimeMs > staleMs) return true;
  if (lock.pid === null) return false;
  if (lock.pid === process.pid) return lock.token !== null && !ownTokens.has(lock.token);
  return !isAlive(lock.pid);
}

const sameLock = (a: HeldLock, b: HeldLock): boolean => a.token === b.token && a.pid === b.pid && a.mtimeMs === b.mtimeMs;

/**
 * Removes the stale lock `judged`, holding the breaker, and only while the lock file is still that very lock; true when
 * the lock file is gone. Without the breaker, a second process that had judged the same lock stale could remove the one
 * the first has taken since. A breaker older than the stale time was left by a process that ended while breaking.
 */
async function breakStale(lockFile: string, judged: HeldLock, staleMs: number): Promise<boolean> {
  const breaker = `${lockFile}.break`;
  try {
    await (await open(breaker, "wx")).close();
  } catch {
    const info = await stat(breaker).catch(() => null);
    if (info !== null && Date.now() - info.mtimeMs > staleMs) await rm(breaker, { force: true }).catch(() => undefined);
    return false;
  }
  try {
    const now = await inspect(lockFile);
    if (now === null) return true;
    if (!sameLock(now, judged) || !isStale(now, staleMs)) return false;
    await rm(lockFile, { force: true });
    return true;
  } finally {
    await rm(breaker, { force: true }).catch(() => undefined);
  }
}

/** Creates the lock file holding `token`; false when there is one already. */
async function tryCreate(lockFile: string, token: string): Promise<boolean> {
  let handle;
  try {
    handle = await open(lockFile, "wx");
  } catch (error) {
    if (code(error) === "EEXIST") return false;
    throw error;
  }
  try {
    await handle.writeFile(JSON.stringify({ pid: process.pid, at: Date.now(), token }));
    return true;
  } catch (error) {
    await rm(lockFile, { force: true }).catch(() => undefined);
    throw error;
  } finally {
    await handle.close();
  }
}

/** Takes the lock, breaking a stale one; returns the token it wrote. */
async function acquire(lockFile: string, options: LockOptions): Promise<string> {
  const deadline = Date.now() + options.waitMs;
  const token = randomBytes(16).toString("hex");
  ownTokens.add(token);
  try {
    for (;;) {
      if (await tryCreate(lockFile, token)) return token;
      // undefined: the lock file could not be read just now, which counts as busy.
      const held = await inspect(lockFile).catch(() => undefined);
      const gone = held === null || (held !== undefined && isStale(held, options.staleMs) && (await breakStale(lockFile, held, options.staleMs)));
      // A lock just let go or broken is tried for at once, however long breaking it took.
      if (gone && (await tryCreate(lockFile, token))) return token;
      if (Date.now() >= deadline) throw new LockBusyError();
      await sleep(options.retryMs ?? RETRY_MS);
    }
  } catch (error) {
    ownTokens.delete(token);
    throw error;
  }
}

/** Refreshes the lock file's time every quarter of the stale time, up to the longest hold; returns what stops it. */
function keepFresh(lockFile: string, staleMs: number, maxHoldMs: number): () => void {
  const until = Date.now() + maxHoldMs;
  const timer = setInterval(
    () => {
      if (Date.now() > until) {
        clearInterval(timer);
        return;
      }
      const now = new Date();
      utimes(lockFile, now, now).catch(() => undefined);
    },
    Math.max(1, Math.floor(staleMs / 4)),
  );
  timer.unref();
  return () => clearInterval(timer);
}

/** Lets the lock go, but only while it still holds `token`: a lock another process took since is left to it. */
async function release(lockFile: string, token: string): Promise<void> {
  try {
    for (let attempt = 0; attempt < RELEASE_ATTEMPTS; attempt += 1) {
      try {
        const held = await inspect(lockFile);
        if (held !== null && held.token === token) await rm(lockFile, { force: true });
        return;
      } catch {
        await sleep(RETRY_MS);
      }
    }
  } finally {
    ownTokens.delete(token);
  }
}

/** Runs `task` holding the lock file; the lock is released whether the task succeeds or fails. */
export async function withLock<T>(lockFile: string, task: () => Promise<T>, options: LockOptions): Promise<T> {
  const before = queues.get(lockFile) ?? Promise.resolve();
  const run = (async () => {
    await before.catch(() => undefined);
    const token = await acquire(lockFile, options);
    const stop = keepFresh(lockFile, options.staleMs, options.maxHoldMs ?? MAX_HOLD_MS);
    try {
      return await task();
    } finally {
      stop();
      await release(lockFile, token);
    }
  })();
  const settled = run.catch(() => undefined);
  queues.set(lockFile, settled);
  void settled.then(() => {
    if (queues.get(lockFile) === settled) queues.delete(lockFile);
  });
  return run;
}
