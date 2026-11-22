// What the data folder's lock and the store do when the disk itself fails a step, which no folder on Linux can be made to
// do on demand: the test's node:fs/promises is the real one, except for the faults a test asks for, each at the call the
// code makes (a full disk as the lock file is written; a rename refused while another program holds the file, as Windows
// does when a reader or a virus scanner has it open).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import { withLock } from "@/lib/agent-api/store/lock";
import { withoutWaits } from "./waits";

const faults = vi.hoisted(() => ({
  /** The error code the next writes into a file named "lock" fail with; null: no fault. */
  lockWrite: null as string | null,
  /** The file name the refused renames lead to, and the codes of the next renames into it, one each. */
  renameInto: "",
  renames: [] as string[],
}));

vi.mock("node:fs/promises", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs/promises")>();
  const failing = (code: string) => Object.assign(new Error(`${code}: the disk refused the call`), { code });
  return {
    ...real,
    open: async (...args: Parameters<typeof real.open>) => {
      const handle = await real.open(...args);
      const code = faults.lockWrite;
      if (code === null || basename(String(args[0])) !== "lock") return handle;
      return { writeFile: async () => Promise.reject(failing(code)), close: () => handle.close() };
    },
    rename: async (from: string, to: string) => {
      const code = basename(to) === faults.renameInto ? faults.renames.shift() : undefined;
      return code === undefined ? real.rename(from, to) : Promise.reject(failing(code));
    },
  };
});

let dir = "";

beforeEach(() => {
  dir = mkdtempSync(join(tmpdir(), "agent-disk-"));
});

afterEach(() => {
  faults.lockWrite = null;
  faults.renameInto = "";
  faults.renames = [];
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

describe("the store on a system that holds a file open for a moment", () => {
  const bytes = (text: string): Uint8Array => Buffer.from(text, "utf8");

  beforeEach(() => {
    for (const folder of ["content/brands", "public"]) mkdirSync(join(dir, folder), { recursive: true });
    writeFileSync(join(dir, "content/brands/a.json"), "before\n");
  });

  const storeOf = () => createFsStore({ contentDir: join(dir, "content"), publicDir: join(dir, "public"), dataDir: join(dir, "data") });

  it("writes the file whole once the system lets it go: a rename refused as busy is tried again", async () => {
    const store = await storeOf();
    faults.renameInto = "a.json";
    faults.renames = ["EBUSY", "EPERM", "EACCES", "EBUSY"];
    await withoutWaits(() => store.content.write("brands/a.json", bytes("after\n")));
    expect(faults.renames).toEqual([]);
    expect(readFileSync(join(dir, "content/brands/a.json"), "utf8")).toBe("after\n");
    expect(readdirSync(join(dir, "content/brands"))).toEqual(["a.json"]);
  });

  it("gives up after five refusals, failing the write with the system's error, the file as it was and no temporary file left", async () => {
    const store = await storeOf();
    faults.renameInto = "a.json";
    faults.renames = ["EBUSY", "EBUSY", "EBUSY", "EBUSY", "EBUSY", "EBUSY"];
    await expect(withoutWaits(() => store.content.write("brands/a.json", bytes("after\n")))).rejects.toMatchObject({ code: "EBUSY" });
    expect(faults.renames).toEqual(["EBUSY"]);
    expect(readFileSync(join(dir, "content/brands/a.json"), "utf8")).toBe("before\n");
    expect(readdirSync(join(dir, "content/brands"))).toEqual(["a.json"]);
  });

  it("does not try again a rename refused for another reason", async () => {
    const store = await storeOf();
    faults.renameInto = "a.json";
    faults.renames = ["EXDEV", "EBUSY"];
    await expect(store.content.write("brands/a.json", bytes("after\n"))).rejects.toMatchObject({ code: "EXDEV" });
    expect(faults.renames).toEqual(["EBUSY"]);
    expect(readFileSync(join(dir, "content/brands/a.json"), "utf8")).toBe("before\n");
  });
});
