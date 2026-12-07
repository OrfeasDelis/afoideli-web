// npm run media:pull (scripts/media-pull.ts, scripts/lib/media/pull.ts): the pictures of the list a disk lacks, fetched
// from the public store with no token, each checked against the list before it is put in place; a file on the disk with
// other bytes is named and never replaced; nothing is deleted; a dry run fetches nothing; the network's failures are
// tried again and, three files in a row, stop the run. With a fetch and a disk in memory, and node:fs in a folder of
// its own.
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatMediaManifest, type MediaManifest } from "@/lib/content/sources/media-manifest";
import { FetchError, PULL_NETWORK_FAILURES_TO_STOP, pullExitCode, pullSummary, runPull, temporaryName, type Fetched, type PullDeps, type PullDisk } from "../../../scripts/lib/media/pull.ts";
import { fetchPublic, main, NODE_DISK, parsePullArgs, PROJECT_DEPS, storeBase, type PullMainDeps } from "../../../scripts/media-pull.ts";
import { manifestEntry } from "../../content/fixtures";
import { png } from "../../content/image-bytes";

const BASE = "https://abc123.public.blob.vercel-storage.com";

/** Three pictures of the store, as bytes and as the list's entries. */
const FILES: Readonly<Record<string, Uint8Array>> = {
  "/media/brand-a/a.webp": png(4, 3),
  "/media/brand-a/b.webp": png(8, 6),
  "/media/brand-b/c.jpg": png(2, 2),
};
const LIST: MediaManifest = { files: Object.entries(FILES).map(([path, bytes]) => manifestEntry(path, bytes)) };

const made: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

/** A disk in memory: files by their path, folders by name; what was written, placed and discarded. */
function memoryDisk(files: Record<string, Uint8Array> = {}, folders: readonly string[] = []): PullDisk & { readonly files: Record<string, Uint8Array>; readonly discarded: string[] } {
  const discarded: string[] = [];
  return {
    files,
    discarded,
    read: async (file) => (folders.includes(file) ? "dir" : (files[file] ?? null)),
    write: async (file, bytes) => void (files[file] = bytes),
    place: async (from, to) => {
      if (files[to] !== undefined) return false;
      files[to] = files[from] as Uint8Array;
      delete files[from];
      return true;
    },
    discard: async (file) => {
      discarded.push(file);
      delete files[file];
    },
  };
}

/** The store's answers: each address's bytes; a status or an error to answer instead, as many times as asked. */
function store(answers: Record<string, (Fetched | Error)[]> = {}): { readonly fetch: (url: string) => Promise<Fetched>; readonly asked: string[] } {
  const asked: string[] = [];
  return {
    asked,
    fetch: async (url) => {
      asked.push(url);
      const path = url.slice(BASE.length);
      const next = answers[path]?.shift();
      if (next instanceof Error) throw next;
      if (next !== undefined) return next;
      const bytes = FILES[path];
      return bytes === undefined ? { status: 404, bytes: null } : { status: 200, bytes };
    },
  };
}

function deps(disk: PullDisk, fetch: (url: string) => Promise<Fetched>, overrides: Partial<PullDeps> = {}): PullDeps & { readonly lines: string[]; readonly waits: number[] } {
  const lines: string[] = [];
  const waits: number[] = [];
  return {
    base: BASE,
    fileOf: (path) => `/disk${path}`,
    disk,
    fetch,
    sleep: async (ms) => void waits.push(ms),
    log: (line) => void lines.push(line),
    random: () => "r4nd",
    lines,
    waits,
    ...overrides,
  };
}

const PULL = { dryRun: false, concurrency: 1 } as const;

describe("a pull", () => {
  it("fetches each file the disk lacks, checks it against the list, puts it in place, and leaves the others as they are", async () => {
    const disk = memoryDisk({ "/disk/media/brand-a/a.webp": FILES["/media/brand-a/a.webp"] as Uint8Array });
    const answers = store();
    const run = deps(disk, answers.fetch);
    const report = await runPull(LIST, PULL, run);
    expect(answers.asked).toEqual([`${BASE}/media/brand-a/b.webp`, `${BASE}/media/brand-b/c.jpg`]);
    expect(disk.files["/disk/media/brand-a/b.webp"]).toEqual(FILES["/media/brand-a/b.webp"]);
    expect(disk.files["/disk/media/brand-b/c.jpg"]).toEqual(FILES["/media/brand-b/c.jpg"]);
    expect(Object.keys(disk.files).sort()).toEqual(["/disk/media/brand-a/a.webp", "/disk/media/brand-a/b.webp", "/disk/media/brand-b/c.jpg"]);
    expect(disk.discarded).toEqual(["/disk/media/brand-a/.b.webp.pull-r4nd.tmp", "/disk/media/brand-b/.c.jpg.pull-r4nd.tmp"]);
    expect(report).toMatchObject({ mode: "pull", base: BASE, present: 1, missing: { files: 2 }, fetched: { files: 2 }, differs: [], failures: [], stopped: null });
    expect(pullExitCode(report)).toBe(0);
    expect(run.lines[0]).toBe("media:pull: the list names 3 files; 1 are on this disk as the list has them, 2 are missing, 0 differ");
    expect(pullSummary(report)).toContain("  fetched, checked against the list and put in place: 2 files, 0.0 MB");
    // A second run fetches nothing: everything is on the disk as the list has it.
    const again = await runPull(LIST, PULL, deps(disk, answers.fetch));
    expect(again).toMatchObject({ present: 3, missing: { files: 0 }, fetched: { files: 0 } });
    expect(answers.asked).toHaveLength(2);
  });

  it("never replaces a file on the disk with other bytes than the list's, or a folder in a file's place: it names them", async () => {
    const other = png(9, 9);
    const disk = memoryDisk({ "/disk/media/brand-a/a.webp": other }, ["/disk/media/brand-a/b.webp"]);
    const answers = store();
    const report = await runPull(LIST, PULL, deps(disk, answers.fetch));
    expect(disk.files["/disk/media/brand-a/a.webp"]).toBe(other);
    expect(report.differs).toEqual(["/media/brand-a/a.webp", "/media/brand-a/b.webp"]);
    expect(answers.asked).toEqual([`${BASE}/media/brand-b/c.jpg`]);
    expect(pullExitCode(report)).toBe(2);
    expect(pullSummary(report)).toContain("    /media/brand-a/a.webp");
  });

  it("puts nothing in place whose bytes are not the list's", async () => {
    const disk = memoryDisk();
    const answers = store({ "/media/brand-a/a.webp": [{ status: 200, bytes: png(1, 1) }] });
    const report = await runPull({ files: [LIST.files[0] as MediaManifest["files"][number]] }, PULL, deps(disk, answers.fetch));
    expect(disk.files).toEqual({});
    expect(report.failures).toEqual([{ path: "/media/brand-a/a.webp", message: `the store's bytes (${png(1, 1).length}) are not the list's (${FILES["/media/brand-a/a.webp"]?.length}, its SHA-256): nothing was put in place` }]);
    expect(pullExitCode(report)).toBe(1);
  });

  it("fetches nothing in a dry run, which needs no store, and says what a pull would fetch", async () => {
    const disk = memoryDisk();
    const answers = store();
    const report = await runPull(LIST, { dryRun: true, concurrency: 2 }, deps(disk, answers.fetch, { base: null }));
    expect(answers.asked).toEqual([]);
    expect(disk.files).toEqual({});
    expect(report).toMatchObject({ mode: "dry-run", missing: { files: 3 }, fetched: { files: 0 }, stopped: null });
    const lines = pullSummary(report);
    expect(lines[0]).toBe("media:pull, dry run: nothing was fetched");
    expect(lines.join("\n")).toContain("(a pull would fetch them)");
    expect(lines.join("\n")).not.toContain("fetched, checked");
  });

  it("stops before fetching when no store is named", async () => {
    const report = await runPull(LIST, PULL, deps(memoryDisk(), store().fetch, { base: null }));
    expect(report.stopped).toBe("no store to fetch from: name it with --base=https://<store id>.public.blob.vercel-storage.com, or set MEDIA_BASE_URL");
    expect(pullExitCode(report)).toBe(1);
    expect(pullSummary(report).at(-1)).toBe(`  stopped: ${report.stopped}`);
  });

  it("leaves a file another hand put in its place meanwhile, and names it if it is not the list's", async () => {
    const one = { files: [LIST.files[0] as MediaManifest["files"][number]] };
    const racing = (bytes: Uint8Array): PullDisk => {
      const disk = memoryDisk();
      return { ...disk, place: async (from, to) => ((disk.files[to] = bytes), (delete disk.files[from], false)) };
    };
    const same = await runPull(one, PULL, deps(racing(FILES["/media/brand-a/a.webp"] as Uint8Array), store().fetch));
    expect(same).toMatchObject({ present: 1, fetched: { files: 0 }, differs: [] });
    const other = await runPull(one, PULL, deps(racing(png(5, 5)), store().fetch));
    expect(other).toMatchObject({ present: 0, fetched: { files: 0 }, differs: ["/media/brand-a/a.webp"] });
  });

  it("reports a file it cannot write, and discards its temporary file", async () => {
    const disk = memoryDisk();
    const failing: PullDisk = { ...disk, write: async () => Promise.reject(new Error("EACCES: permission denied")) };
    const report = await runPull({ files: [LIST.files[0] as MediaManifest["files"][number]] }, PULL, deps(failing, store().fetch));
    expect(report.failures).toEqual([{ path: "/media/brand-a/a.webp", message: "it could not be written: EACCES: permission denied" }]);
    expect(disk.discarded).toEqual(["/disk/media/brand-a/.a.webp.pull-r4nd.tmp"]);
  });
});

describe("the store's answers", () => {
  const one = { files: [LIST.files[0] as MediaManifest["files"][number]] };

  it("try again on a passing fault or the rate, after a growing wait, and give up on a file the store does not hold", async () => {
    const answers = store({ "/media/brand-a/a.webp": [{ status: 503, bytes: null }, { status: 429, bytes: null }] });
    const run = deps(memoryDisk(), answers.fetch);
    const report = await runPull(one, PULL, run);
    expect(report.fetched.files).toBe(1);
    expect(run.waits).toEqual([1000, 2000]);
    const missing = store({ "/media/brand-a/a.webp": [{ status: 404, bytes: null }] });
    const lost = await runPull(one, PULL, deps(memoryDisk(), missing.fetch));
    expect(missing.asked).toHaveLength(1);
    expect(lost.failures).toEqual([{ path: "/media/brand-a/a.webp", message: "the store answered 404" }]);
    const busy = store({ "/media/brand-a/a.webp": [{ status: 503, bytes: null }, { status: 503, bytes: null }, { status: 503, bytes: null }] });
    const still = await runPull(one, PULL, deps(memoryDisk(), busy.fetch));
    expect(busy.asked).toHaveLength(3);
    expect(still.failures[0]?.message).toBe("the store answered 503");
  });

  it("of the network are tried again, and three files failed in a row stop the run; a file that goes through sets the count back", async () => {
    const down = new FetchError("fetch failed", true);
    const six = { files: Array.from({ length: 6 }, (_, i) => manifestEntry(`/media/net/${i}.webp`, png(i + 1, 1))) };
    const offline = { asked: [] as string[], fetch: async (url: string): Promise<Fetched> => (offline.asked.push(url), Promise.reject(down)) };
    const report = await runPull(six, PULL, deps(memoryDisk(), offline.fetch, { attempts: 2 }));
    expect(PULL_NETWORK_FAILURES_TO_STOP).toBe(3);
    expect(new Set(offline.asked)).toEqual(new Set([0, 1, 2].map((i) => `${BASE}/media/net/${i}.webp`)));
    expect(offline.asked).toHaveLength(6);
    expect(report.stopped).toBe("the network failed 3 files in a row (the last: fetch failed): check the connection, then run this again; what was fetched stays");
    // Down for two files, up for the third, down again: never three in a row.
    const bytes = new Map(six.files.map((entry, i) => [`${BASE}${entry.path}`, png(i + 1, 1)]));
    const patchy = async (url: string): Promise<Fetched> => (url.endsWith("/2.webp") || url.endsWith("/5.webp") ? { status: 200, bytes: bytes.get(url) as Uint8Array } : Promise.reject(down));
    const report2 = await runPull(six, PULL, deps(memoryDisk(), patchy, { attempts: 1 }));
    expect(report2.stopped).toBeNull();
    expect(report2.failures).toHaveLength(4);
    expect(report2.fetched.files).toBe(2);
    // Any other error of the fetch is a failure of that file alone, never tried again.
    const odd = await runPull(one, PULL, deps(memoryDisk(), async () => Promise.reject(new Error("unexpected"))));
    expect(odd.failures).toEqual([{ path: "/media/brand-a/a.webp", message: "unexpected" }]);
  });
});

describe("the command", () => {
  function tempDir(): string {
    const dir = mkdtempSync(join(tmpdir(), "media-pull-"));
    made.push(dir);
    return dir;
  }

  function project(): { readonly deps: PullMainDeps; readonly out: string[]; readonly root: string } {
    const root = tempDir();
    mkdirSync(join(root, "generated"));
    writeFileSync(join(root, "generated", "media-manifest.json"), formatMediaManifest(LIST));
    const out: string[] = [];
    const answers = store();
    return {
      root,
      out,
      deps: {
        manifestFile: join(root, "generated", "media-manifest.json"),
        publicDir: join(root, "public"),
        disk: NODE_DISK,
        fetch: answers.fetch,
        sleep: async () => undefined,
        out: (line) => void out.push(line),
        err: (line) => void out.push(line),
      },
    };
  }

  it("fills public/media from the store named by MEDIA_BASE_URL or --base, and a second run fetches nothing", async () => {
    const { deps, out, root } = project();
    expect(await main([], { MEDIA_BASE_URL: BASE }, deps)).toBe(0);
    for (const [path, bytes] of Object.entries(FILES)) expect(new Uint8Array(readFileSync(join(root, "public", ...path.split("/"))))).toEqual(bytes);
    // No temporary file is left behind, hidden or not.
    expect(readdirSync(join(root, "public", "media", "brand-a"))).toEqual(["a.webp", "b.webp"]);
    expect(out.join("\n")).toContain(`media:pull, from ${BASE}`);
    expect(await main([`--base=${BASE}`], {}, deps)).toBe(0);
    expect(out.at(-1)).toBe("  failed: 0");
  });

  it("refuses a wrong argument, a store that is no https origin, and a pull with no store; a dry run needs none", async () => {
    const { deps, out } = project();
    expect(await main(["--wipe"], {}, deps)).toBe(1);
    expect(out.join("\n")).toContain("unknown argument --wipe");
    expect(await main(["--base=http://example.com"], {}, deps)).toBe(1);
    expect(out.join("\n")).toContain("--base must be the picture store's origin");
    expect(await main([], { MEDIA_BASE_URL: "https://example.com/" }, deps)).toBe(1);
    expect(await main([], {}, deps)).toBe(1);
    expect(out.join("\n")).toContain("media:pull: name the picture store");
    expect(await main(["--dry-run"], {}, deps)).toBe(0);
    expect(out.join("\n")).toContain("media:pull, dry run: nothing was fetched");
  });

  it("says so when the picture list is missing", async () => {
    const { deps, out } = project();
    expect(await main(["--dry-run"], {}, { ...deps, manifestFile: join(tempDir(), "none.json") })).toBe(1);
    expect(out.at(-1)).toContain("no picture list at");
  });

  it("reads its arguments, and repeats no token typed among them", () => {
    expect(parsePullArgs([])).toEqual({ dryRun: false, base: null, concurrency: 6 });
    expect(parsePullArgs(["--dry-run", `--base=${BASE}`, "--concurrency=2"])).toEqual({ dryRun: true, base: BASE, concurrency: 2 });
    expect(() => parsePullArgs(["--concurrency=0"])).toThrow("--concurrency must be 1 to 16");
    expect(() => parsePullArgs(["vercel_blob_rw_abc123_Zx9secretSECRETsecret0"])).toThrow("unknown argument [a token]");
    expect(storeBase(null, {})).toBeNull();
    expect(storeBase(null, { MEDIA_BASE_URL: BASE })).toBe(BASE);
    expect(storeBase(` ${BASE} `, { MEDIA_BASE_URL: "https://other.example" })).toBe(BASE);
    expect(() => storeBase("", {})).toThrow("--base must be the picture store's origin");
  });

  it("works on the project's own folders by default", () => {
    expect(PROJECT_DEPS.manifestFile.endsWith(join("generated", "media-manifest.json"))).toBe(true);
    expect(PROJECT_DEPS.publicDir.endsWith("public")).toBe(true);
  });
});

describe("the disk and the network, through Node.js", () => {
  it("reads a file, a folder or nothing; writes a new file only; gives a file its name only where none has it", async () => {
    const dir = mkdtempSync(join(tmpdir(), "media-pull-disk-"));
    made.push(dir);
    const file = join(dir, "a", "b.webp");
    expect(await NODE_DISK.read(file)).toBeNull();
    await NODE_DISK.write(join(dir, "a", ".b.webp.pull-1.tmp"), new Uint8Array([1, 2]));
    await expect(NODE_DISK.write(join(dir, "a", ".b.webp.pull-1.tmp"), new Uint8Array([3]))).rejects.toThrow(/EEXIST/u);
    expect(await NODE_DISK.place(join(dir, "a", ".b.webp.pull-1.tmp"), file)).toBe(true);
    await NODE_DISK.discard(join(dir, "a", ".b.webp.pull-1.tmp"));
    expect(await NODE_DISK.read(file)).toEqual(new Uint8Array([1, 2]));
    expect(await NODE_DISK.read(join(dir, "a"))).toBe("dir");
    await NODE_DISK.write(join(dir, "a", ".b.webp.pull-2.tmp"), new Uint8Array([9]));
    expect(await NODE_DISK.place(join(dir, "a", ".b.webp.pull-2.tmp"), file)).toBe(false);
    expect(await NODE_DISK.read(file)).toEqual(new Uint8Array([1, 2]));
    await NODE_DISK.discard(join(dir, "a", ".b.webp.pull-2.tmp"));
    await NODE_DISK.discard(join(dir, "a", ".b.webp.pull-2.tmp"));
    expect(existsSync(join(dir, "a", ".b.webp.pull-2.tmp"))).toBe(false);
    await expect(NODE_DISK.read("\0bad")).rejects.toThrow();
  });

  it("reads a public address with no token and a time limit, and gives the network's failures as such", async () => {
    const init: unknown[] = [];
    vi.stubGlobal("fetch", async (url: string, given: unknown) => {
      init.push(given);
      if (url.endsWith("/missing.webp")) return new Response("not here", { status: 404 });
      if (url.endsWith("/down.webp")) throw new TypeError("fetch failed");
      return new Response(new Uint8Array([7, 8]));
    });
    expect(await fetchPublic(`${BASE}/media/a.webp`)).toEqual({ status: 200, bytes: new Uint8Array([7, 8]) });
    expect(await fetchPublic(`${BASE}/media/missing.webp`)).toEqual({ status: 404, bytes: null });
    await expect(fetchPublic(`${BASE}/media/down.webp`)).rejects.toMatchObject({ name: "FetchError", network: true, message: "fetch failed" });
    expect(init.every((given) => (given as { signal?: unknown }).signal instanceof AbortSignal && !("headers" in (given as object)))).toBe(true);
  });

  it("names a temporary file beside its place, hidden, on either kind of path", () => {
    expect(temporaryName("/srv/public/media/a/b.webp", "ff")).toBe("/srv/public/media/a/.b.webp.pull-ff.tmp");
    expect(temporaryName("C:\\site\\public\\media\\a\\b.webp", "ff")).toBe("C:\\site\\public\\media\\a\\.b.webp.pull-ff.tmp");
  });
});
