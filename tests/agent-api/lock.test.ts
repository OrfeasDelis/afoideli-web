// lib/agent-api/store/lock.ts: one change at a time, within a process and across processes. A lock left by a process that
// is gone, or older than the stale time, is broken; one held by a live process makes a change wait, then fail.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LockBusyError, withLock } from "@/lib/agent-api/store/lock";

let dir = "";
let lockFile = "";
const OPTIONS = { waitMs: 300, staleMs: 60_000, retryMs: 10 };

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "agent-lock-"));
  lockFile = join(dir, "lock");
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

describe("withLock", () => {
  it("runs changes one after another, never two at once", async () => {
    const events: string[] = [];
    const task = (name: string) => async () => {
      events.push(`${name} start`);
      await sleep(15);
      events.push(`${name} end`);
      return name;
    };
    const results = await Promise.all([withLock(lockFile, task("a"), OPTIONS), withLock(lockFile, task("b"), OPTIONS), withLock(lockFile, task("c"), OPTIONS)]);
    expect(results).toEqual(["a", "b", "c"]);
    expect(events).toEqual(["a start", "a end", "b start", "b end", "c start", "c end"]);
    expect(existsSync(lockFile)).toBe(false);
  });

  it("releases the lock when a change fails, and the next one runs", async () => {
    await expect(withLock(lockFile, () => Promise.reject(new Error("failed")), OPTIONS)).rejects.toThrow("failed");
    expect(existsSync(lockFile)).toBe(false);
    await expect(withLock(lockFile, async () => "next", OPTIONS)).resolves.toBe("next");
  });

  it("waits for a lock a live process holds, then fails as busy", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: process.ppid, at: Date.now() }));
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).rejects.toThrow(LockBusyError);
    expect(existsSync(lockFile)).toBe(true);
  });

  it("breaks a lock left by a process that is gone", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: 2 ** 22 + 12_345, at: Date.now() }));
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
  });

  it("breaks a lock not refreshed for longer than the stale time, even of a live process", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: process.ppid, at: Date.now() - 61_000 }));
    const old = new Date(Date.now() - 61_000);
    utimesSync(lockFile, old, old);
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
  });

  it("keeps a long change's lock fresh while it runs, so that no one judges it stale", async () => {
    const age = await withLock(
      lockFile,
      async () => {
        await sleep(450);
        return Date.now() - statSync(lockFile).mtimeMs;
      },
      { waitMs: 300, staleMs: 200, retryMs: 10 },
    );
    expect(age).toBeLessThan(200);
  });

  it("lets go only of its own lock: one another process holds by then is left to it", async () => {
    const other = JSON.stringify({ pid: process.ppid, at: Date.now(), token: "another holder" });
    await withLock(lockFile, async () => writeFileSync(lockFile, other), OPTIONS);
    expect(readFileSync(lockFile, "utf8")).toBe(other);
  });

  it("waits, then fails as busy, while another process breaks a stale lock: it never spins", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: 2 ** 22 + 12_345, at: Date.now() }));
    writeFileSync(`${lockFile}.break`, "");
    const started = Date.now();
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).rejects.toThrow(LockBusyError);
    expect(Date.now() - started).toBeLessThan(2000);
  });

  it("breaks a lock of this process's pid that this process does not hold: an earlier process had the same pid", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: process.pid, at: Date.now(), token: "an earlier process" }));
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
  });

  it("stops keeping a lock fresh after the longest hold, so that a hung change does not keep it for ever", async () => {
    const age = await withLock(
      lockFile,
      async () => {
        await sleep(500);
        return Date.now() - statSync(lockFile).mtimeMs;
      },
      { waitMs: 300, staleMs: 200, retryMs: 10, maxHoldMs: 100 },
    );
    expect(age).toBeGreaterThan(250);
  });

  it("clears a breaker left by a process that ended while breaking a lock", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: 2 ** 22 + 12_345, at: Date.now() }));
    writeFileSync(`${lockFile}.break`, "");
    const old = new Date(Date.now() - 61_000);
    utimesSync(`${lockFile}.break`, old, old);
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
    expect(existsSync(`${lockFile}.break`)).toBe(false);
  });

  it("takes the lock once the holder lets it go", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: process.ppid, at: Date.now() }));
    setTimeout(() => rmSync(lockFile, { force: true }), 50);
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
  });
});

/**
 * Runs `task` to its end with setTimeout faked, so that a wait of the code under test passes at once while its file
 * system calls run for real: each turn lets those calls finish, then fires the timers pending.
 */
async function withoutWaits<T>(task: () => Promise<T>): Promise<T> {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  try {
    const run = task();
    let settled = false;
    run.then(
      () => (settled = true),
      () => (settled = true),
    );
    while (!settled) {
      await new Promise<void>((done) => setImmediate(done));
      await vi.runOnlyPendingTimersAsync();
    }
    return await run;
  } finally {
    vi.useRealTimers();
  }
}

describe("withLock, when the lock file is not what a live holder left", () => {
  it.each([
    ["empty", ""],
    ["cut off", '{"pid":12'],
  ])("makes a change wait for a lock file left %s by a process that ended while taking it, and breaks it once older than the stale time", async (_label, half) => {
    writeFileSync(lockFile, half);
    await expect(withLock(lockFile, async () => "ran", { ...OPTIONS, waitMs: 40 })).rejects.toThrow(LockBusyError);
    expect(readFileSync(lockFile, "utf8")).toBe(half);
    const old = new Date(Date.now() - 61_000);
    utimesSync(lockFile, old, old);
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
    expect(existsSync(lockFile)).toBe(false);
  });

  it("counts a lock file it cannot read as busy, never as an error, and leaves it", async () => {
    mkdirSync(lockFile);
    await expect(withLock(lockFile, async () => "ran", { ...OPTIONS, waitMs: 40 })).rejects.toThrow(LockBusyError);
    expect(statSync(lockFile).isDirectory()).toBe(true);
  });

  it("fails a change at once with the file system's error when the data folder is gone, rather than wait as if busy", async () => {
    const gone = join(dir, "removed", "lock");
    // A wait would outlast the test's own time limit long before this one.
    await expect(withLock(gone, async () => "ran", { ...OPTIONS, waitMs: 60_000 })).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("lets a change whose lock was taken from it run to its end: its refreshes fail quietly, and the new holder's lock is left to it", async () => {
    const other = JSON.stringify({ pid: process.ppid, at: Date.now(), token: "another holder" });
    const result = await withLock(
      lockFile,
      async () => {
        // Judged stale and broken by another process, which then takes the lock; refreshes come every 2 ms meanwhile.
        rmSync(lockFile);
        await sleep(12);
        writeFileSync(lockFile, other);
        return "done";
      },
      { waitMs: 300, staleMs: 8, retryMs: 10 },
    );
    expect(result).toBe("done");
    expect(readFileSync(lockFile, "utf8")).toBe(other);
  });

  it("keeps a change's result when its lock file cannot be read as it lets go, leaving it after three tries", async () => {
    const result = await withoutWaits(() =>
      withLock(
        lockFile,
        async () => {
          rmSync(lockFile);
          mkdirSync(lockFile);
          return "done";
        },
        OPTIONS,
      ),
    );
    expect(result).toBe("done");
    expect(statSync(lockFile).isDirectory()).toBe(true);
    rmSync(lockFile, { recursive: true });
    await expect(withLock(lockFile, async () => "next", OPTIONS)).resolves.toBe("next");
  });
});
