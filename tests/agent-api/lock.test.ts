// lib/agent-api/store/lock.ts: one change at a time, within a process and across processes. A lock left by a process that
// is gone, or older than the stale time, is broken; one held by a live process makes a change wait, then fail.
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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

  it("breaks a lock older than the stale time, even of a live process", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: process.ppid, at: Date.now() - 61_000 }));
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
  });

  it("takes the lock once the holder lets it go", async () => {
    writeFileSync(lockFile, JSON.stringify({ pid: process.ppid, at: Date.now() }));
    setTimeout(() => rmSync(lockFile, { force: true }), 50);
    await expect(withLock(lockFile, async () => "ran", OPTIONS)).resolves.toBe("ran");
  });
});
