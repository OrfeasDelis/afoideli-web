// What the data folder's lock and the store do when the disk itself fails a step, which no folder on Linux can be made to
// do on demand: the test's node:fs/promises is the real one, except for the faults a test asks for, each at the call the
// code makes (a full disk as the lock file is written).
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { withLock } from "@/lib/agent-api/store/lock";

const faults = vi.hoisted(() => ({
  /** The error code the next writes into a file named "lock" fail with; null: no fault. */
  lockWrite: null as string | null,
}));

vi.mock("node:fs/promises", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  const failing = (code: string) => Object.assign(new Error(`${code}: the disk refused the write`), { code });
  return {
    ...real,
    open: async (...args: Parameters<typeof real.open>) => {
      const handle = await real.open(...args);
      const code = faults.lockWrite;
      if (code === null || basename(String(args[0])) !== "lock") return handle;
      return { writeFile: async () => Promise.reject(failing(code)), close: () => handle.close() };
    },
  };
});

let dir = "";

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "agent-disk-"));
});

afterEach(() => {
  faults.lockWrite = null;
  rmSync(dir, { recursive: true, force: true });
});

describe("the data folder's lock on a disk that fails", () => {
  it("leaves no lock behind when the disk is full as the lock is written, and fails the change with the disk's error", async () => {
    const lockFile = join(dir, "lock");
    const options = { waitMs: 300, staleMs: 60_000, retryMs: 10 };
    faults.lockWrite = "ENOSPC";
    let ran = false;
    await expect(withLock(lockFile, async () => (ran = true), options)).rejects.toMatchObject({ code: "ENOSPC" });
    expect(ran).toBe(false);
    expect(existsSync(lockFile)).toBe(false);
    faults.lockWrite = null;
    await expect(withLock(lockFile, async () => "next", options)).resolves.toBe("next");
  });
});
