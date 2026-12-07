// The upload of the picture list to the store (scripts/lib/media/upload.ts), against a store in memory (blob-fake.ts):
// a dry run uploads nothing; an upload sends what the store lacks and reads each file back; a second run sends nothing;
// a file the store holds at another size, or with other bytes, is a conflict, never replaced unless asked; nothing is
// ever deleted; a run stopped half-way is taken up again; a refused request is tried again; a failure is reported.
import { describe, expect, it, vi } from "vitest";
import type { ManifestEntry, MediaManifest } from "@/lib/content/sources/media-manifest";
import {
  CACHE_SECONDS,
  contentTypeOf,
  beyondAllowances,
  DEFAULT_RETRY,
  eachLimited,
  exitCodeOf,
  HOBBY_MONTH,
  NETWORK_FAILURES_TO_STOP,
  PLAN_LIMITS,
  rateLimiter,
  runUpload,
  StoreError,
  storePathname,
  summaryLines,
  type Journal,
  type JournalEvent,
  type UploadDeps,
  type UploadOptions,
} from "../../../scripts/lib/media/upload.ts";
import { manifestEntry } from "../../content/fixtures";
import { png } from "../../content/image-bytes";
import { BASE, fakeStore } from "./blob-fake";

/** Three pictures of public/media, as files and as the list's entries. */
const FILES: Readonly<Record<string, Uint8Array>> = {
  "/media/brand-a/a.webp": png(4, 3),
  "/media/brand-a/b.webp": png(8, 6),
  "/media/brand-b/c.jpg": png(2, 2),
};
const LIST: MediaManifest = { files: Object.entries(FILES).map(([path, bytes]) => manifestEntry(path, bytes)) };
const ENTRY = (path: string): ManifestEntry => LIST.files.find((entry) => entry.path === path) as ManifestEntry;

const DRY: UploadOptions = { apply: false, overwriteChanged: false, verifyAll: false, concurrency: 2, plan: null };
const APPLY: UploadOptions = { ...DRY, apply: true };

function memoryJournal(events: JournalEvent[] = []): Journal & { readonly events: JournalEvent[] } {
  return { events, read: async () => [...events], append: async (event) => void events.push(event) };
}

function deps(client: UploadDeps["client"], overrides: Partial<UploadDeps> = {}): UploadDeps & { readonly lines: string[]; readonly journal: ReturnType<typeof memoryJournal> } {
  const lines: string[] = [];
  const journal = memoryJournal();
  return {
    client,
    readFile: async (path) => {
      const bytes = FILES[path];
      if (bytes === undefined) throw new Error(`no file ${path}`);
      return bytes;
    },
    journal,
    now: () => 0,
    sleep: async () => undefined,
    log: (line) => void lines.push(line),
    redact: (text) => text,
    lines,
    ...overrides,
  } as UploadDeps & { readonly lines: string[]; readonly journal: ReturnType<typeof memoryJournal> };
}

describe("a dry run", () => {
  it("lists the store and says what an upload would send, and sends nothing", async () => {
    const store = fakeStore({ "media/brand-a/a.webp": FILES["/media/brand-a/a.webp"] as Uint8Array });
    const report = await runUpload(LIST, DRY, deps(store.client));
    expect(store.calls.put).toBe(0);
    expect(store.calls.list).toBe(1);
    expect(report).toMatchObject({
      mode: "dry-run",
      list: { files: 3 },
      store: { listed: true, blobs: 1, baseUrl: BASE },
      missing: { files: 2, bytes: (FILES["/media/brand-a/b.webp"]?.length ?? 0) + (FILES["/media/brand-b/c.jpg"]?.length ?? 0) },
      uploaded: { files: 0, bytes: 0 },
      present: { verifiedBefore: 0, notReadBack: 1 },
      conflicts: [],
      failures: [],
      extras: [],
    });
    expect(exitCodeOf(report)).toBe(0);
    expect(summaryLines(report)[0]).toBe("media:upload, dry run: nothing was uploaded");
    expect(summaryLines(report).join("\n")).toContain(`the value of MEDIA_BASE_URL: ${BASE}`);
  });

  it("says the store's address is not known while the store holds nothing", async () => {
    const report = await runUpload(LIST, DRY, deps(fakeStore().client));
    expect(report.store.baseUrl).toBeNull();
    expect(summaryLines(report).join("\n")).toContain("not known until the store holds a file");
  });
});

describe("an upload", () => {
  it("sends each missing file public, under its own path, with its type and a year's cache, and reads each back", async () => {
    const store = fakeStore();
    const run = deps(store.client);
    const report = await runUpload(LIST, APPLY, run);
    expect([...store.files.keys()].sort()).toEqual(["media/brand-a/a.webp", "media/brand-a/b.webp", "media/brand-b/c.jpg"]);
    for (const [path, bytes] of Object.entries(FILES)) expect(store.files.get(storePathname(path))?.bytes).toEqual(bytes);
    expect(store.calls.puts.map(({ pathname, options }) => [pathname, options])).toEqual(
      expect.arrayContaining([
        ["media/brand-a/a.webp", { contentType: "image/webp", allowOverwrite: false, cacheControlMaxAge: CACHE_SECONDS }],
        ["media/brand-b/c.jpg", { contentType: "image/jpeg", allowOverwrite: false, cacheControlMaxAge: CACHE_SECONDS }],
      ]),
    );
    // Each file is read back once, at its public address: one simple operation each, no head().
    expect(store.calls.read).toBe(3);
    expect(report).toMatchObject({ mode: "apply", uploaded: { files: 3 }, verified: { files: 3 }, failures: [], conflicts: [], store: { baseUrl: BASE } });
    expect(run.journal.events.map((event) => event.event).sort()).toEqual(["begun", "begun", "begun", "uploaded", "uploaded", "uploaded", "verified", "verified", "verified"]);
    expect(exitCodeOf(report)).toBe(0);
    expect(run.lines).toContain("  3 of 3 sent");
  });

  it("sends nothing the second time, and counts the files the first run read back", async () => {
    const store = fakeStore();
    const journal = memoryJournal();
    await runUpload(LIST, APPLY, deps(store.client, { journal }));
    const puts = store.calls.put;
    const again = await runUpload(LIST, APPLY, deps(store.client, { journal }));
    expect(store.calls.put).toBe(puts);
    expect(again).toMatchObject({ missing: { files: 0 }, uploaded: { files: 0 }, present: { verifiedBefore: 3, notReadBack: 0 } });
    expect(exitCodeOf(again)).toBe(0);
  });

  it("takes up a run stopped after a file was sent and before it was read back, and reads it back without sending it again", async () => {
    const path = "/media/brand-a/a.webp";
    const store = fakeStore({ [storePathname(path)]: FILES[path] as Uint8Array });
    const journal = memoryJournal([{ event: "begun", pathname: storePathname(path), sha256: ENTRY(path).sha256, at: "2026-12-07T10:00:00.000Z" }]);
    const report = await runUpload(LIST, APPLY, deps(store.client, { journal }));
    expect(store.calls.puts.map((put) => put.pathname).sort()).toEqual(["media/brand-a/b.webp", "media/brand-b/c.jpg"]);
    expect(report.verified.files).toBe(3);
    expect(journal.events.filter((event) => event.pathname === storePathname(path)).map((event) => event.event)).toEqual(["begun", "verified"]);
  });

  it("reads back every file the store holds with --verify-all, in a dry run too, and writes nothing", async () => {
    const store = fakeStore(Object.fromEntries(Object.entries(FILES).map(([path, bytes]) => [storePathname(path), bytes])));
    const report = await runUpload(LIST, { ...DRY, verifyAll: true }, deps(store.client));
    expect(store.calls.put).toBe(0);
    expect(report.verified.files).toBe(3);
    expect(report.present).toEqual({ verifiedBefore: 0, notReadBack: 0 });
  });

  it("reads back a file another run put meanwhile, instead of failing", async () => {
    const store = fakeStore();
    const path = "media/brand-a/a.webp";
    store.failNext("put", new StoreError("exists", "This blob already exists"));
    store.files.set(path, { bytes: FILES["/media/brand-a/a.webp"] as Uint8Array, contentType: "image/webp", cacheControl: `public, max-age=${CACHE_SECONDS}`, etag: '"x"' });
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(store.client));
    // The store held it already when listed: nothing was missing, and it was left.
    expect(report.missing.files).toBe(0);
    // Another run puts it between the listing and the upload: it is read back at the store's address for it.
    const raced = fakeStore({ "media/other/x.webp": png(1, 1) });
    const racing = (store: typeof raced): UploadDeps["client"] => ({
      ...store.client,
      put: async (pathname, body, options) => {
        await store.client.put(pathname, body, options);
        throw new StoreError("exists", "This blob already exists");
      },
    });
    const report2 = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(racing(raced)));
    expect(report2).toMatchObject({ uploaded: { files: 0 }, verified: { files: 1 }, failures: [] });
    // In a store that held nothing when listed, its address is not known yet: the next run reads it back.
    const report3 = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(racing(fakeStore())));
    expect(report3.failures).toEqual([
      { pathname: "media/brand-a/a.webp", stage: "verify", message: "another run put it meanwhile, and the store's address is not known yet: run this again to read it back" },
    ]);
  });
});

describe("the operations and the storage a run uses, beside a Hobby account's month", () => {
  /** Allowances small enough for three files to go past: 3 advanced and 2 simple operations, 1,000 bytes. */
  const TINY = { advanced: 3, simple: 2, storageBytes: 1000 };
  const stored = { "media/brand-a/a.webp": FILES["/media/brand-a/a.webp"] as Uint8Array };

  it("are counted by a dry run as an upload would use them, with a warning where they go past Hobby's, and nothing is refused", async () => {
    const store = fakeStore(stored);
    const report = await runUpload(LIST, DRY, deps(store.client, { hobby: TINY }));
    const missingBytes = ENTRY("/media/brand-a/b.webp").bytes + ENTRY("/media/brand-b/c.jpg").bytes;
    expect(report.operations).toEqual({ used: { advanced: 1, simple: 0 }, planned: { advanced: 1 + 2, simple: 2 } });
    expect(report.storage).toEqual({ listed: ENTRY("/media/brand-a/a.webp").bytes, after: ENTRY("/media/brand-a/a.webp").bytes + missingBytes });
    expect(report.beyondHobby).toEqual([]);
    expect(report.stopped).toBeNull();
    const lines = summaryLines(report).join("\n");
    expect(lines).toContain("  Vercel Blob operations this run used: 1 advanced (list, put), 0 simple (reads)");
    expect(lines).toContain("  an upload of what the store lacks would use: 3 advanced and 2 simple operations; the store would then hold");
    expect(lines).toContain(`a Hobby account includes ${HOBBY_MONTH.advanced.toLocaleString("en-US")} advanced and ${HOBBY_MONTH.simple.toLocaleString("en-US")} simple operations a month and 1000.0 MB of storage`);
    const over = await runUpload(LIST, DRY, deps(fakeStore().client, { hobby: { ...TINY, storageBytes: 10 } }));
    expect(over.beyondHobby).toEqual(["advanced operations", "simple operations", "storage"]);
    expect(over.stopped).toBeNull();
    expect(summaryLines(over).join("\n")).toContain(
      "  Warning: an upload would go past a Hobby account's advanced operations and simple operations and storage for a month. Upload only if the account is on Pro, and say so with --plan=pro.",
    );
    expect(beyondAllowances({ advanced: 2000, simple: 10_000 }, 1_000_000_000, HOBBY_MONTH)).toEqual([]);
    expect(beyondAllowances({ advanced: 2001, simple: 10_001 }, 1_000_000_001, HOBBY_MONTH)).toEqual(["advanced operations", "simple operations", "storage"]);
  });

  it("refuse an upload that would go past them unless --plan=pro states the account is on Pro: nothing is sent or read", async () => {
    for (const plan of [null, "hobby"] as const) {
      const store = fakeStore();
      const report = await runUpload(LIST, { ...APPLY, plan }, deps(store.client, { hobby: TINY }));
      expect(store.calls.put).toBe(0);
      expect(store.calls.read).toBe(0);
      expect(report.stopped).toBe(
        "this run would use 4 advanced and 3 simple operations and leave 0.0 MB in the store, past a Hobby account's advanced operations and simple operations for a month (3 advanced, 2 simple, 0.0 MB), and Vercel blocks a store for 30 days past them: if the account is on Pro, run it again with --plan=pro; nothing was sent or read",
      );
      expect(exitCodeOf(report)).toBe(1);
    }
    const store = fakeStore();
    const report = await runUpload(LIST, { ...APPLY, plan: "pro" }, deps(store.client, { hobby: TINY }));
    expect(store.calls.put).toBe(3);
    expect(report).toMatchObject({ stopped: null, plan: "pro", beyondHobby: ["advanced operations", "simple operations"], operations: { used: { advanced: 4, simple: 3 } } });
    expect(summaryLines(report).join("\n")).toContain("  past a Hobby month (advanced operations, simple operations): the account was stated to be on Pro (--plan=pro)");
    expect(exitCodeOf(report)).toBe(0);
  });

  it("refuse --verify-all past them too, in a dry run, unless --plan=pro", async () => {
    const all = fakeStore(Object.fromEntries(Object.entries(FILES).map(([path, bytes]) => [storePathname(path), bytes])));
    const refused = await runUpload(LIST, { ...DRY, verifyAll: true }, deps(all.client, { hobby: TINY }));
    expect(all.calls.read).toBe(0);
    expect(refused.stopped).toContain("this run would use 2 advanced and 3 simple operations, past a Hobby account's simple operations");
    const allowed = await runUpload(LIST, { ...DRY, verifyAll: true, plan: "pro" }, deps(all.client, { hobby: TINY }));
    expect(allowed.verified.files).toBe(3);
  });

  it("count a try again as another operation, and with --overwrite-changed the store's size after the replacement", async () => {
    const store = fakeStore({ "media/brand-a/a.webp": new Uint8Array(10) });
    store.failNext("put", new StoreError("rate-limited", "Too many requests", 5));
    const report = await runUpload(LIST, { ...APPLY, overwriteChanged: true, plan: "pro" }, deps(store.client));
    expect(report.operations.used).toEqual({ advanced: 1 + 3 + 1, simple: 3 });
    expect(report.operations.planned).toEqual({ advanced: 1 + 3, simple: 3 });
    expect(report.storage).toEqual({ listed: 10, after: LIST.files.reduce((sum, entry) => sum + entry.bytes, 0) });
  });

  it("go at the plan's pace: Hobby's 10 advanced operations a second, Pro's 50, Pro's when none is stated", async () => {
    const many = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`media/x/${i}.webp`, png(1, 1)]));
    const pace = async (plan: "hobby" | "pro" | null): Promise<number[]> => {
      const waits: number[] = [];
      await runUpload(LIST, { ...DRY, plan }, deps(fakeStore(many, 2).client, { sleep: async (ms) => void waits.push(ms) }));
      return waits;
    };
    expect(PLAN_LIMITS).toEqual({ pro: { advancedPerSecond: 50, simplePerSecond: 80 }, hobby: { advancedPerSecond: 10, simplePerSecond: 15 } });
    expect(await pace("hobby")).toEqual([100, 200]);
    expect(await pace("pro")).toEqual([20, 40]);
    expect(await pace(null)).toEqual([20, 40]);
  });
});

describe("a file the store holds that differs from the list", () => {
  const SMALLER = png(1, 1);

  it("is a conflict when its size differs: reported, never replaced, and the exit code says so", async () => {
    const store = fakeStore({ "media/brand-a/a.webp": SMALLER.subarray(0, 10) });
    const report = await runUpload(LIST, APPLY, deps(store.client));
    expect(report.conflicts).toEqual([{ pathname: "media/brand-a/a.webp", listBytes: ENTRY("/media/brand-a/a.webp").bytes, storeBytes: 10, reason: "size" }]);
    expect(store.files.get("media/brand-a/a.webp")?.bytes.length).toBe(10);
    expect(store.calls.puts.map((put) => put.pathname)).not.toContain("media/brand-a/a.webp");
    expect(exitCodeOf(report)).toBe(2);
    expect(summaryLines(report).join("\n")).toContain(`media/brand-a/a.webp: 10 bytes in the store, ${ENTRY("/media/brand-a/a.webp").bytes} in the list`);
  });

  it("is replaced, and read back, only with --overwrite-changed", async () => {
    const store = fakeStore({ "media/brand-a/a.webp": SMALLER.subarray(0, 10) });
    const report = await runUpload(LIST, { ...APPLY, overwriteChanged: true }, deps(store.client));
    expect(store.files.get("media/brand-a/a.webp")?.bytes).toEqual(FILES["/media/brand-a/a.webp"]);
    expect(store.calls.puts.find((put) => put.pathname === "media/brand-a/a.webp")?.options.allowOverwrite).toBe(true);
    expect(report.conflicts).toEqual([]);
    expect(report.verified.files).toBe(3);
    expect(exitCodeOf(report)).toBe(0);
  });

  it("is a conflict when its bytes read back are not the list's, at the same size", async () => {
    const path = "media/brand-a/a.webp";
    const bytes = FILES["/media/brand-a/a.webp"] as Uint8Array;
    const changed = Uint8Array.from(bytes, (byte, i) => (i === bytes.length - 1 ? byte ^ 0xff : byte));
    const store = fakeStore({ [path]: changed });
    const report = await runUpload(LIST, { ...DRY, verifyAll: true }, deps(store.client));
    expect(report.conflicts).toEqual([{ pathname: path, listBytes: bytes.length, storeBytes: bytes.length, reason: "content" }]);
    expect(summaryLines(report).join("\n")).toContain("media/brand-a/a.webp: other bytes than the list's");
    expect(exitCodeOf(report)).toBe(2);
  });
});

describe("the store's other files", () => {
  it("are named in the report, never deleted, and the client has no way to delete", async () => {
    const store = fakeStore({ "media/old/gone.webp": png(1, 1), "other/notes.txt": new Uint8Array([1]) });
    const report = await runUpload(LIST, APPLY, deps(store.client));
    expect(report.extras).toEqual([
      { pathname: "media/old/gone.webp", size: png(1, 1).length },
      { pathname: "other/notes.txt", size: 1 },
    ]);
    expect([...store.files.keys()]).toEqual(expect.arrayContaining(["media/old/gone.webp", "other/notes.txt"]));
    expect(Object.keys(store.client).sort()).toEqual(["list", "put", "read"]);
    expect(summaryLines(report).join("\n")).toContain("in the store and not in the list (never deleted): 2");
  });

  it("stop the run when a listing says there are more but gives no cursor to them: nothing is compared or sent", async () => {
    const store = fakeStore({ "media/x/1.webp": png(1, 1) });
    const cursorless: UploadDeps["client"] = { ...store.client, list: async () => ({ blobs: [], hasMore: true }) };
    const report = await runUpload(LIST, APPLY, deps(cursorless));
    expect(store.calls.put).toBe(0);
    expect(report.store.listed).toBe(false);
    expect(report.stopped).toContain("gives no cursor");
    expect(exitCodeOf(report)).toBe(1);
  });

  it("are listed page by page, however many there are", async () => {
    const many = Object.fromEntries(Array.from({ length: 7 }, (_, i) => [`media/x/${i}.webp`, png(1, 1)]));
    const store = fakeStore(many, 3);
    const report = await runUpload(LIST, DRY, deps(store.client));
    expect(store.calls.list).toBe(3);
    expect(report.store.blobs).toBe(7);
  });
});

describe("a failure", () => {
  it("of a read back: a file served as another type is a failure, one read short a conflict; never deleted or sent again", async () => {
    const store = fakeStore();
    const lying: UploadDeps["client"] = { ...store.client, read: async (url) => ({ ...(await store.client.read(url)), contentType: "text/html" }) };
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(lying));
    expect(report.failures).toEqual([{ pathname: "media/brand-a/a.webp", stage: "verify", message: "the store serves it as text/html, not image/webp" }]);
    expect(exitCodeOf(report)).toBe(1);
    const untyped: UploadDeps["client"] = { ...store.client, read: async (url) => ({ ...(await store.client.read(url)), contentType: null, cacheControl: null }) };
    const report2 = await runUpload({ files: [ENTRY("/media/brand-a/b.webp")] }, APPLY, deps(untyped));
    expect(report2.failures[0]?.message).toBe("the store serves it as no type, not image/webp");
    const short: UploadDeps["client"] = { ...store.client, read: async (url) => ({ ...(await store.client.read(url)), bytes: new Uint8Array([1]) }) };
    const report3 = await runUpload({ files: [ENTRY("/media/brand-b/c.jpg")] }, APPLY, deps(short));
    expect(report3.conflicts).toEqual([{ pathname: "media/brand-b/c.jpg", listBytes: ENTRY("/media/brand-b/c.jpg").bytes, storeBytes: 1, reason: "size" }]);
    expect(store.calls.put).toBe(3);
  });

  it("of a file on disk that is no longer the list's: not sent", async () => {
    const store = fakeStore();
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(store.client, { readFile: async () => png(9, 9) }));
    expect(store.calls.put).toBe(0);
    expect(report.failures).toEqual([{ pathname: "media/brand-a/a.webp", stage: "read", message: "the file on disk is no longer the list's: run npm run media:manifest, then upload again" }]);
  });

  it("of a kind of file the store is not sent", async () => {
    const odd = { ...manifestEntry("/media/a/notes.txt", new Uint8Array([1])) };
    const report = await runUpload({ files: [odd] }, APPLY, deps(fakeStore().client, { readFile: async () => new Uint8Array([1]) }));
    expect(report.failures).toEqual([{ pathname: "media/a/notes.txt", stage: "upload", message: "a kind of file the store is not sent" }]);
  });

  it("refused by the store's rate limit is tried again after the wait it names, then sent", async () => {
    const store = fakeStore();
    store.failNext("put", new StoreError("rate-limited", "Too many requests", 7000));
    const sleep = vi.fn(async () => undefined);
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(store.client, { sleep }));
    expect(report.uploaded.files).toBe(1);
    expect(sleep).toHaveBeenCalledWith(7000);
  });

  it("that goes on is reported once the tries are spent, its message as the caller cleans it", async () => {
    const store = fakeStore();
    const failing: UploadDeps["client"] = { ...store.client, put: async () => Promise.reject(new Error("socket hang up at secret-token-value")) };
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(failing, { redact: (text) => text.replace("secret-token-value", "[the token]"), retry: { attempts: 3, networkAttempts: 2, baseMs: 1, maxMs: 2 } }));
    expect(report.failures).toEqual([{ pathname: "media/brand-a/a.webp", stage: "upload", message: "socket hang up at [the token]" }]);
    expect(JSON.stringify(report)).not.toContain("secret-token-value");
  });

  it("of the network is tried once more, not six times, so that a dead connection fails a file soon", async () => {
    const store = fakeStore();
    const tries: string[] = [];
    const offline: UploadDeps["client"] = { ...store.client, put: async (pathname) => (tries.push(pathname), Promise.reject(new StoreError("network", "fetch failed"))) };
    const waits: number[] = [];
    const sleep = async (ms: number): Promise<void> => void waits.push(ms);
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(offline, { sleep }));
    expect(DEFAULT_RETRY.networkAttempts).toBe(2);
    expect(tries).toEqual(["media/brand-a/a.webp", "media/brand-a/a.webp"]);
    // One wait between the two tries (the others are the rate gate's own): 1 s, and no growing series after it.
    expect(waits.filter((ms) => ms >= DEFAULT_RETRY.baseMs)).toEqual([DEFAULT_RETRY.baseMs]);
    expect(report.failures).toEqual([{ pathname: "media/brand-a/a.webp", stage: "upload", message: "fetch failed" }]);
    expect(report.stopped).toBeNull();
  });

  it("of the network for three files in a row stops the run; a file that goes through in between sets the count back", async () => {
    const files = Array.from({ length: 6 }, (_, i) => manifestEntry(`/media/net/${i}.webp`, png(i + 1, 1)));
    const bytesOf = new Map(files.map((entry, i) => [entry.path, png(i + 1, 1)]));
    const readFile = async (path: string): Promise<Uint8Array> => bytesOf.get(path) as Uint8Array;
    const store = fakeStore();
    const sent: string[] = [];
    const down: UploadDeps["client"] = { ...store.client, put: async (pathname) => (sent.push(pathname), Promise.reject(new StoreError("network", "fetch failed"))) };
    const report = await runUpload({ files }, { ...APPLY, concurrency: 1 }, deps(down, { readFile }));
    expect(NETWORK_FAILURES_TO_STOP).toBe(3);
    expect(new Set(sent)).toEqual(new Set(["media/net/0.webp", "media/net/1.webp", "media/net/2.webp"]));
    expect(report.failures).toHaveLength(3);
    expect(report.stopped).toBe("the network failed 3 files in a row (the last: fetch failed): check the connection, then run this again; the journal keeps what was done");
    expect(exitCodeOf(report)).toBe(1);
    // Down for two files, up for the third, down for two more: never three in a row, so the run goes on to its end.
    const flaky = fakeStore();
    let calls = 0;
    const patchy: UploadDeps["client"] = {
      ...flaky.client,
      put: async (pathname, body, options) => {
        calls += 1;
        const index = Number(pathname.slice("media/net/".length, -".webp".length));
        if (index === 2 || index === 5) return flaky.client.put(pathname, body, options);
        return Promise.reject(new StoreError("network", "fetch failed"));
      },
    };
    const report2 = await runUpload({ files }, { ...APPLY, concurrency: 1 }, deps(patchy, { readFile }));
    expect(report2.stopped).toBeNull();
    expect(report2.failures).toHaveLength(4);
    expect(report2.verified.files).toBe(2);
    expect(calls).toBe(4 * 2 + 2);
  });

  it("fatal, as a refused token, stops the run: nothing more is sent", async () => {
    const store = fakeStore();
    const refused: UploadDeps["client"] = { ...store.client, put: async () => Promise.reject(new StoreError("fatal", "Access denied, please provide a valid token for this resource.")) };
    const report = await runUpload(LIST, { ...APPLY, concurrency: 1 }, deps(refused));
    expect(report.failures).toHaveLength(1);
    expect(report.stopped).toBe("Access denied, please provide a valid token for this resource.");
    expect(exitCodeOf(report)).toBe(1);
    expect(summaryLines(report).join("\n")).toContain("stopped: Access denied");
  });

  it("for the whole store, as a private store's, stops at the first file, whatever the requests at a time", async () => {
    const store = fakeStore();
    let puts = 0;
    const refusal = "the store refuses every upload: it is a private store, and the site's pictures must be public";
    const privateStore: UploadDeps["client"] = {
      ...store.client,
      put: async () => {
        puts += 1;
        return Promise.reject(new StoreError("fatal", refusal));
      },
    };
    const report = await runUpload(LIST, { ...APPLY, concurrency: 6 }, deps(privateStore));
    expect(LIST.files.length).toBeGreaterThan(1);
    expect(puts).toBe(1);
    expect(report.failures).toHaveLength(1);
    expect(report.uploaded.files).toBe(0);
    expect(report.stopped).toBe(refusal);
    expect(exitCodeOf(report)).toBe(1);
    expect(summaryLines(report).join("\n")).toContain(`stopped: ${refusal}`);
  });

  it("sends the rest at the requests at a time asked once the first file went through", async () => {
    const store = fakeStore();
    let inFlight = 0;
    let most = 0;
    const counted: UploadDeps["client"] = {
      ...store.client,
      put: async (pathname, body, options) => {
        inFlight += 1;
        most = Math.max(most, inFlight);
        await new Promise((resolve) => setTimeout(resolve, 1));
        inFlight -= 1;
        return store.client.put(pathname, body, options);
      },
    };
    const report = await runUpload(LIST, { ...APPLY, concurrency: 6 }, deps(counted));
    expect(report.uploaded.files).toBe(LIST.files.length);
    expect(most).toBe(Math.min(6, LIST.files.length - 1));
  });

  it("of the store's list stops before anything is sent", async () => {
    const store = fakeStore();
    store.failNext("list", new StoreError("fatal", "This store does not exist."));
    const report = await runUpload(LIST, APPLY, deps(store.client));
    expect(store.calls.put).toBe(0);
    expect(report.store.listed).toBe(false);
    expect(report.failures).toEqual([{ pathname: "(the store)", stage: "list", message: "This store does not exist." }]);
    expect(exitCodeOf(report)).toBe(1);
    expect(summaryLines(report).join("\n")).toContain("the store: could not be listed");
  });

  it("notes a file served with another cache rule than the year asked for, without failing it", async () => {
    const store = fakeStore();
    const short: UploadDeps["client"] = { ...store.client, read: async (url) => ({ ...(await store.client.read(url)), cacheControl: "public, max-age=2592000" }) };
    const report = await runUpload({ files: [ENTRY("/media/brand-a/a.webp")] }, APPLY, deps(short));
    expect(report.failures).toEqual([]);
    expect(report.notes).toEqual(['media/brand-a/a.webp: the store serves it with "public, max-age=2592000", not max-age=31536000']);
  });
});

describe("the upload's parts", () => {
  it("gives each kind of file its type, and none to a kind the list never holds", () => {
    expect(["a.webp", "a.JPG", "a.jpeg", "a.png", "a.avif", "a.gif", "a.pdf", "a.txt"].map((name) => contentTypeOf(`/media/${name}`))).toEqual([
      "image/webp",
      "image/jpeg",
      "image/jpeg",
      "image/png",
      "image/avif",
      "image/gif",
      "application/pdf",
      null,
    ]);
    expect(storePathname("/media/a/b.webp")).toBe("media/a/b.webp");
  });

  it("lets no more requests through in a second than the limit", async () => {
    let time = 0;
    const waits: number[] = [];
    const gate = rateLimiter(4, () => time, async (ms) => {
      waits.push(ms);
      time += ms;
    });
    for (let i = 0; i < 6; i += 1) await gate();
    expect(waits).toEqual([250, 250, 250, 250, 250]);
  });

  it("runs a few tasks at a time, and takes no new one once told to stop", async () => {
    let running = 0;
    let most = 0;
    const done: number[] = [];
    await eachLimited([1, 2, 3, 4, 5, 6], 2, async (item) => {
      running += 1;
      most = Math.max(most, running);
      await new Promise((resolve) => setTimeout(resolve, 1));
      done.push(item);
      running -= 1;
    }, () => false);
    expect(most).toBe(2);
    expect(done.sort()).toEqual([1, 2, 3, 4, 5, 6]);
    const some: number[] = [];
    await eachLimited([1, 2, 3], 1, async (item) => void some.push(item), () => some.length >= 1);
    expect(some).toEqual([1]);
  });
});
