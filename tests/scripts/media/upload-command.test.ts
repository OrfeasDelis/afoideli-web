// npm run media:upload (scripts/media-upload.ts), its token file (scripts/lib/media/token-file.ts) and upload-images.bat's
// way in (scripts/media-upload-with-file.ts), with no network: the store is the fake in memory, or @vercel/blob mocked.
// The token is read from the environment alone, never printed, never written to the report, and cleaned out of every
// message; a file inside the repository is refused; the report is written to its git-ignored folder.
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatMediaManifest } from "@/lib/content/sources/media-manifest";
import { decodeTokenFile, tokenFromText } from "../../../scripts/lib/media/token-file.ts";
import { StoreError } from "../../../scripts/lib/media/upload.ts";
import {
  diskDifferences,
  environmentProblem,
  fileJournal,
  main,
  parseUploadArgs,
  PROJECT_DEPS,
  redactor,
  STORE_REFUSES,
  storeErrorOf,
  storeIdOf,
  storeRefusal,
  vercelBlobClient,
  type MainDeps,
} from "../../../scripts/media-upload.ts";
import { isInside, main as withFile } from "../../../scripts/media-upload-with-file.ts";
import { manifestEntry } from "../../content/fixtures";
import { png } from "../../content/image-bytes";
import { BASE, fakeStore } from "./blob-fake";

const TOKEN = "vercel_blob_rw_abc123_Zx9secretSECRETsecret0";
const ENV = { BLOB_READ_WRITE_TOKEN: TOKEN };

const made: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "media-upload-"));
  made.push(dir);
  return dir;
}

/** A project: public/media with two pictures, the list of them, a report folder; and the run's output. */
function project(store = fakeStore()): { readonly deps: MainDeps; readonly out: string[]; readonly root: string } {
  const root = tempDir();
  const pictures = { "brand-a/a.webp": png(4, 3), "brand-a/b.webp": png(8, 6) };
  for (const [path, bytes] of Object.entries(pictures)) {
    mkdirSync(join(root, "public", "media", "brand-a"), { recursive: true });
    writeFileSync(join(root, "public", "media", ...path.split("/")), bytes);
  }
  mkdirSync(join(root, "generated"));
  writeFileSync(join(root, "generated", "media-manifest.json"), formatMediaManifest({ files: Object.entries(pictures).map(([path, bytes]) => manifestEntry(`/media/${path}`, bytes)) }));
  const out: string[] = [];
  return {
    root,
    out,
    deps: {
      manifestFile: join(root, "generated", "media-manifest.json"),
      publicDir: join(root, "public"),
      reportDir: join(root, ".media-upload"),
      client: async () => store.client,
      now: () => Date.parse("2026-12-07T18:00:00.000Z"),
      sleep: async () => undefined,
      out: (line) => void out.push(line),
      err: (line) => void out.push(line),
    },
  };
}

describe("the command's arguments", () => {
  it("make a dry run by default, and an upload only with --apply", () => {
    expect(parseUploadArgs([])).toEqual({ apply: false, overwriteChanged: false, verifyAll: false, concurrency: 6, plan: null });
    expect(parseUploadArgs(["--dry-run"]).apply).toBe(false);
    expect(parseUploadArgs(["--apply", "--overwrite-changed", "--verify-all", "--concurrency=3"])).toEqual({ apply: true, overwriteChanged: true, verifyAll: true, concurrency: 3, plan: null });
    expect(parseUploadArgs(["--apply", "--plan=pro"]).plan).toBe("pro");
    expect(parseUploadArgs(["--plan=hobby"]).plan).toBe("hobby");
  });

  it.each([
    [["--apply", "--dry-run"], "--apply and --dry-run cannot go together"],
    [["--overwrite-changed"], "--overwrite-changed replaces files, so it goes with --apply"],
    [["--concurrency=0"], "--concurrency must be 1 to 16"],
    [["--concurrency=99"], "--concurrency must be 1 to 16"],
    [["--delete"], "unknown argument --delete"],
    [["--plan=team"], "--plan is hobby or pro"],
  ])("refuse %j", (argv, message) => {
    expect(() => parseUploadArgs(argv)).toThrow(message);
  });
});

describe("the environment", () => {
  it("must hold a store's read-write token, and nothing that would send it elsewhere or print it", () => {
    expect(environmentProblem(ENV)).toBeNull();
    expect(environmentProblem({})).toMatch(/^BLOB_READ_WRITE_TOKEN is not set/u);
    expect(environmentProblem({ BLOB_READ_WRITE_TOKEN: "abc" })).toMatch(/does not look like a store's read-write token/u);
    expect(environmentProblem({ ...ENV, VERCEL_BLOB_API_URL: "https://evil.example" })).toMatch(/^VERCEL_BLOB_API_URL is set: the token would be sent elsewhere/u);
    expect(environmentProblem({ ...ENV, NEXT_PUBLIC_VERCEL_BLOB_API_URL: "https://evil.example" })).toMatch(/^NEXT_PUBLIC_VERCEL_BLOB_API_URL is set/u);
    expect(environmentProblem({ ...ENV, DEBUG: "blob" })).toMatch(/^DEBUG turns on the Blob client's own log/u);
    expect(environmentProblem({ ...ENV, NEXT_PUBLIC_DEBUG: "x,blob" })).toMatch(/^NEXT_PUBLIC_DEBUG/u);
    for (const env of [{ BLOB_READ_WRITE_TOKEN: "abc" }, { ...ENV, DEBUG: "blob" }]) expect(environmentProblem(env)).not.toContain(TOKEN);
    expect(storeIdOf(TOKEN)).toBe("abc123");
    expect(storeIdOf("nope")).toBeNull();
  });

  it("cleans the token, and its secret part alone, out of any text", () => {
    const redact = redactor(TOKEN);
    expect(redact(`failed with ${TOKEN} and Zx9secretSECRETsecret0 again`)).toBe("failed with [the token] and [the token] again");
    expect(redact("nothing secret here")).toBe("nothing secret here");
    // A secret part may hold underscores: all of it after vercel_blob_rw_<store id>_ is the secret.
    const underscored = "vercel_blob_rw_abc123_Zx9_secret_SECRET_s0";
    expect(redactor(underscored)("the secret Zx9_secret_SECRET_s0 alone")).toBe("the secret [the token] alone");
    // Another token shaped text, pasted somewhere, is not shown either.
    expect(redact("and vercel_blob_rw_other99_AAAAaaaa1111 too")).toBe("and [a token] too");
  });

  it("never repeats a token typed where an argument or a file's name goes", async () => {
    expect(() => parseUploadArgs([TOKEN])).toThrow("unknown argument [a token]");
    const err: string[] = [];
    expect(await withFile([TOKEN], { root: tempDir(), upload: vi.fn(async () => 0), err: (line) => void err.push(line), env: {} })).toBe(1);
    expect(err.join("\n")).toContain("no token file at [a token]");
    expect(err.join("\n")).not.toContain("Zx9secret");
  });
});

describe("main", () => {
  it("makes a dry run, writes the report to its folder and says where; nothing is uploaded and the token is nowhere", async () => {
    const store = fakeStore();
    const { deps, out } = project(store);
    expect(await main([], ENV, deps)).toBe(0);
    expect(store.calls.put).toBe(0);
    expect(out[0]).toBe("media:upload: the store holds 0 files; the list 2, of which 2 are not in the store");
    expect(out).toContain("media:upload, dry run: nothing was uploaded");
    expect(out.at(-1)).toMatch(/^ {2}the report: .*report-2026-12-07T18-00-00-000Z\.txt$/u);
    const files = readdirSync(deps.reportDir).sort();
    expect(files).toEqual(["latest.json", "latest.txt", "report-2026-12-07T18-00-00-000Z.json", "report-2026-12-07T18-00-00-000Z.txt"]);
    for (const file of files) expect(readFileSync(join(deps.reportDir, file), "utf8")).not.toContain("secret");
    expect(JSON.parse(readFileSync(join(deps.reportDir, "latest.json"), "utf8"))).toMatchObject({ mode: "dry-run", missing: { files: 2 } });
  });

  it("uploads with --apply, reads every file back, keeps a journal of the store, and says the store's address", async () => {
    const store = fakeStore();
    const { deps, out } = project(store);
    expect(await main(["--apply"], ENV, deps)).toBe(0);
    expect(store.files.size).toBe(2);
    expect(out).toContain(`  the store's address, the value of MEDIA_BASE_URL: ${BASE}`);
    const journal = readFileSync(join(deps.reportDir, "journal-abc123.jsonl"), "utf8");
    expect(journal.trim().split("\n")).toHaveLength(6);
    expect(journal).not.toContain("secret");
    expect(await main(["--apply"], ENV, deps)).toBe(0);
    expect(store.calls.put).toBe(2);
  });

  it("cleans the token out of every message the store's answers carry, on the screen and in the report", async () => {
    const store = fakeStore();
    const leaking = { ...store.client, put: async () => Promise.reject(new StoreError("item", `request with Bearer ${TOKEN} refused`)) };
    const { deps, out } = project(store);
    const code = await main(["--apply"], ENV, { ...deps, client: async () => leaking });
    expect(code).toBe(1);
    const shown = out.join("\n");
    expect(shown).toContain("request with Bearer [the token] refused");
    expect(shown).not.toContain(TOKEN);
    for (const file of readdirSync(deps.reportDir)) expect(readFileSync(join(deps.reportDir, file), "utf8")).not.toContain("Zx9secret");
  });

  it("cleans the token out of an error it did not expect, too", async () => {
    const { deps, out } = project();
    expect(await main([], ENV, { ...deps, client: async () => Promise.reject(new Error(`cannot start with ${TOKEN}`)) })).toBe(1);
    expect(out).toEqual(["media:upload: cannot start with [the token]"]);
  });

  it("answers 2 when the store holds a file that differs from the list, and replaces nothing", async () => {
    const store = fakeStore({ "media/brand-a/a.webp": new Uint8Array([1, 2, 3]) });
    const { deps } = project(store);
    expect(await main(["--apply"], ENV, deps)).toBe(2);
    expect(store.files.get("media/brand-a/a.webp")?.bytes).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("refuses to run without a usable token, with a wrong argument, or where the list and public/media disagree", async () => {
    const { deps, out, root } = project();
    expect(await main([], {}, deps)).toBe(1);
    expect(await main(["--wipe"], ENV, deps)).toBe(1);
    expect(out.join("\n")).toContain("unknown argument --wipe");
    writeFileSync(join(root, "public", "media", "brand-a", "new.webp"), png(1, 1));
    expect(await main([], ENV, deps)).toBe(1);
    expect(out.join("\n")).toContain("the picture list and public/media disagree (1): run npm run media:manifest");
    expect(out.join("\n")).toContain("/media/brand-a/new.webp: on disk, not in the list");
  });

  it("refuses an upload without public/media on the disk, and makes a dry run without it", async () => {
    const store = fakeStore();
    const { deps, out } = project(store);
    const away = { ...deps, publicDir: join(tempDir(), "public") };
    expect(await main(["--apply"], ENV, away)).toBe(1);
    expect(out.at(-1)).toContain(`no picture under ${join(away.publicDir, "media")}`);
    expect(await main([], ENV, away)).toBe(0);
  });

  it("says so when the picture list is missing", async () => {
    const { deps, out } = project();
    expect(await main([], ENV, { ...deps, manifestFile: join(tempDir(), "none.json") })).toBe(1);
    expect(out.at(-1)).toContain("no picture list at");
  });

  it("works on the project's own folders by default", () => {
    expect(PROJECT_DEPS.reportDir.endsWith(".media-upload")).toBe(true);
    expect(PROJECT_DEPS.manifestFile.endsWith(join("generated", "media-manifest.json"))).toBe(true);
  });
});

describe("the parts of the command", () => {
  it("compare public/media with the list by bytes and SHA-256", () => {
    const { deps, root } = project();
    const list = { files: [manifestEntry("/media/brand-a/a.webp", png(4, 3)), manifestEntry("/media/brand-a/gone.webp", png(1, 1))] };
    writeFileSync(join(root, "public", "media", "brand-a", "a.webp"), png(4, 4));
    expect(diskDifferences(list, deps.publicDir)).toEqual([
      "/media/brand-a/a.webp: the file is not the list's",
      "/media/brand-a/gone.webp: in the list, not on disk",
      "/media/brand-a/b.webp: on disk, not in the list",
    ]);
  });

  it("keep a journal that a stopped run's half-written line does not break", async () => {
    const file = join(tempDir(), "journal.jsonl");
    const journal = fileJournal(file);
    expect(await journal.read()).toEqual([]);
    await journal.append({ event: "begun", pathname: "media/a.webp", sha256: "0".repeat(64), at: "t" });
    writeFileSync(file, `${readFileSync(file, "utf8")}{"event":"uplo`);
    expect(await journal.read()).toEqual([{ event: "begun", pathname: "media/a.webp", sha256: "0".repeat(64), at: "t" }]);
  });

  it("read a failed request to the store as the store's error says", () => {
    class BlobError extends Error {}
    class BlobServiceRateLimited extends BlobError {
      readonly retryAfter = 12;
    }
    class BlobAccessError extends BlobError {}
    class BlobServiceNotAvailable extends BlobError {}
    class BlobRequestAbortedError extends BlobError {}
    const classes = { BlobError, BlobServiceRateLimited, BlobAccessError, BlobServiceNotAvailable, BlobRequestAbortedError };
    expect(storeErrorOf(new BlobRequestAbortedError("aborted"), classes)).toMatchObject({ kind: "network" });
    expect(storeErrorOf(new BlobServiceRateLimited("slow down"), classes)).toMatchObject({ kind: "rate-limited", retryAfterMs: 12_000 });
    expect(storeErrorOf(new BlobAccessError("denied"), classes)).toMatchObject({ kind: "fatal" });
    expect(storeErrorOf(new BlobServiceNotAvailable("later"), classes)).toMatchObject({ kind: "transient" });
    expect(storeErrorOf(new BlobError("This blob already exists, use allowOverwrite"), classes)).toMatchObject({ kind: "exists" });
    expect(storeErrorOf(new BlobError("content type not allowed"), classes)).toMatchObject({ kind: "item" });
    expect(storeErrorOf(new TypeError("fetch failed"), classes)).toMatchObject({ kind: "network" });
    expect(storeErrorOf(new DOMException("The operation was aborted due to timeout", "TimeoutError"), classes)).toMatchObject({ kind: "network" });
    expect(storeErrorOf(Object.assign(new Error("read ECONNRESET"), { code: "ECONNRESET" }), classes)).toMatchObject({ kind: "network" });
    expect(storeErrorOf(new Error("request failed", { cause: Object.assign(new Error("connect"), { code: "UND_ERR_CONNECT_TIMEOUT" }) }), classes)).toMatchObject({ kind: "network" });
    expect(storeErrorOf(new Error("socket hang up"), classes)).toMatchObject({ kind: "transient" });
    const own = new StoreError("item", "as it is");
    expect(storeErrorOf(own, classes)).toBe(own);
    expect(storeErrorOf("text", classes)).toMatchObject({ kind: "transient", message: "text" });
  });

  it("read an answer that holds for the whole store as the end of the run, saying what it means and what to do", () => {
    class BlobError extends Error {}
    class BlobAccessError extends BlobError {}
    class BlobStoreNotFoundError extends BlobError {}
    class BlobStoreSuspendedError extends BlobError {}
    class BlobClientTokenExpiredError extends BlobError {}
    class BlobOidcEnvironmentNotAllowedError extends BlobError {}
    const classes = { BlobError, BlobAccessError, BlobStoreNotFoundError, BlobStoreSuspendedError, BlobClientTokenExpiredError, BlobOidcEnvironmentNotAllowedError };
    const privateStore = new BlobError("Vercel Blob: Cannot use public access on a private store. The store is configured with private access.");
    const said = storeErrorOf(privateStore, classes);
    expect(said.kind).toBe("fatal");
    expect(said.message.startsWith(`${STORE_REFUSES}: it is a private store`)).toBe(true);
    expect(said.message).toContain("(Vercel answered: Vercel Blob: Cannot use public access on a private store.");
    expect(said.message).toContain("A store's access cannot be changed: in Vercel, create a new Blob store with Public access, put its read-write token in the token file");
    expect(storeErrorOf(new BlobAccessError("Vercel Blob: Access denied, please provide a valid token for this resource."), classes).message).toMatch(new RegExp(`^${STORE_REFUSES}: the token was refused`, "u"));
    expect(storeErrorOf(new BlobClientTokenExpiredError("expired"), classes).message).toMatch(/: the token was refused/u);
    expect(storeErrorOf(new BlobOidcEnvironmentNotAllowedError("oidc"), classes).message).toMatch(/: the token was refused/u);
    expect(storeErrorOf(new BlobStoreNotFoundError("Vercel Blob: This store does not exist."), classes).message).toMatch(new RegExp(`^${STORE_REFUSES}: the store the token names does not exist`, "u"));
    expect(storeErrorOf(new BlobStoreSuspendedError("Vercel Blob: This store has been suspended."), classes).message).toMatch(new RegExp(`^${STORE_REFUSES}: the store is suspended`, "u"));
    for (const error of [new BlobAccessError("x"), new BlobStoreNotFoundError("x"), new BlobStoreSuspendedError("x"), privateStore]) {
      expect(storeErrorOf(error, classes).kind).toBe("fatal");
      expect(storeRefusal(error, classes)).toContain("Nothing more was sent.");
    }
    // Another bad request is the one file's, not the store's.
    expect(storeRefusal(new BlobError("Vercel Blob: Content type mismatch, image/x is not allowed."), classes)).toBeNull();
    expect(storeErrorOf(new BlobError("Vercel Blob: Content type mismatch, image/x is not allowed."), classes).kind).toBe("item");
    expect(storeRefusal("text", classes)).toBeNull();
  });
});

describe("the client of Vercel Blob", () => {
  it("sends every file public, under its own name, with the token on every call, and reads an address as a browser does", async () => {
    const calls: { name: string; args: unknown[] }[] = [];
    vi.doMock("@vercel/blob", () => {
      class BlobError extends Error {}
      class Refusal extends BlobError {}
      return {
        BlobError,
        ...Object.fromEntries(
          ["BlobServiceRateLimited", "BlobAccessError", "BlobStoreNotFoundError", "BlobStoreSuspendedError", "BlobClientTokenExpiredError", "BlobServiceNotAvailable", "BlobUnknownError", "BlobRequestAbortedError"].map((name) => [
            name,
            class extends Refusal {},
          ]),
        ),
        list: async (...args: unknown[]) => {
          calls.push({ name: "list", args });
          return { blobs: [{ pathname: "media/a.webp", size: 3, url: `${BASE}/media/a.webp`, etag: "e", uploadedAt: new Date(), downloadUrl: "d" }], hasMore: true, cursor: "next" };
        },
        put: async (...args: unknown[]) => {
          calls.push({ name: "put", args });
          return { url: `${BASE}/media/a.webp`, etag: "e2", pathname: "media/a.webp", contentType: "image/webp", contentDisposition: "", downloadUrl: "" };
        },
      };
    });
    const read: { url: string; init: unknown }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: unknown) => {
      read.push({ url, init });
      if (url.endsWith("/missing.webp")) return new Response("", { status: 404 });
      if (url.endsWith("/busy.webp")) return new Response("", { status: 503 });
      return new Response(new Uint8Array([7, 8]), { headers: { "content-type": "image/webp", "cache-control": "public, max-age=31536000" } });
    });
    try {
      const client = await vercelBlobClient(TOKEN);
      expect(await client.list(undefined)).toEqual({ blobs: [{ pathname: "media/a.webp", size: 3, url: `${BASE}/media/a.webp`, etag: "e" }], hasMore: true, cursor: "next" });
      await client.list("next");
      expect(await client.put("media/a.webp", new Uint8Array([1]), { contentType: "image/webp", allowOverwrite: false, cacheControlMaxAge: 31_536_000 })).toEqual({ url: `${BASE}/media/a.webp`, etag: "e2" });
      expect(await client.read(`${BASE}/media/a.webp`)).toEqual({ bytes: new Uint8Array([7, 8]), contentType: "image/webp", cacheControl: "public, max-age=31536000" });
      await expect(client.read(`${BASE}/media/missing.webp`)).rejects.toMatchObject({ kind: "item", message: "the store's address answered 404" });
      await expect(client.read(`${BASE}/media/busy.webp`)).rejects.toMatchObject({ kind: "transient" });
      // A read back is the public address alone, as a browser reads it: no token, no head().
      expect(JSON.stringify(read)).not.toContain(TOKEN);
      expect(calls.map((call) => call.name)).toEqual(["list", "list", "put"]);
      // The client's own tries are off, so that only this command's run; every call has a time limit.
      expect(process.env.VERCEL_BLOB_RETRIES).toBe("0");
      expect(calls[0]?.args).toEqual([{ token: TOKEN, limit: 1000, abortSignal: expect.any(AbortSignal) }]);
      expect(calls[1]?.args).toEqual([{ token: TOKEN, limit: 1000, cursor: "next", abortSignal: expect.any(AbortSignal) }]);
      expect(calls[2]?.args.slice(2)).toEqual([
        { token: TOKEN, access: "public", addRandomSuffix: false, allowOverwrite: false, contentType: "image/webp", cacheControlMaxAge: 31_536_000, abortSignal: expect.any(AbortSignal) },
      ]);
      expect(read.every(({ init }) => (init as { signal?: unknown }).signal instanceof AbortSignal)).toBe(true);
    } finally {
      vi.doUnmock("@vercel/blob");
    }
  });
});

describe("the token file", () => {
  const LINE = `BLOB_READ_WRITE_TOKEN=${TOKEN}`;
  const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

  it.each([
    ["a line alone", LINE],
    ["Windows line ends and blank lines", `\r\n\r\n${LINE}\r\n\r\n`],
    ["spaces around the name, the sign and the value", `   BLOB_READ_WRITE_TOKEN  =   ${TOKEN}   `],
    ["the value in double quotes", `BLOB_READ_WRITE_TOKEN="${TOKEN}"`],
    ["the value in single quotes, spaces inside", `BLOB_READ_WRITE_TOKEN=' ${TOKEN} '`],
    ["export before the name", `export BLOB_READ_WRITE_TOKEN=${TOKEN}`],
    ["comments and other settings", `# the store's token\nOTHER=1\n${LINE}\n# end`],
    ["a tab before the value", `BLOB_READ_WRITE_TOKEN=\t${TOKEN}`],
  ])("gives the token from %s", (_label, text) => {
    expect(tokenFromText(text)).toEqual({ ok: true, token: TOKEN });
  });

  it("reads past Notepad's byte-order marks, in UTF-8 and in UTF-16", () => {
    expect(tokenFromText(decodeTokenFile(bytes(`\uFEFF${LINE}\r\n`)))).toEqual({ ok: true, token: TOKEN });
    const utf16 = Uint8Array.from([0xff, 0xfe, ...[...`${LINE}\r\n`].flatMap((char) => [char.charCodeAt(0), 0])]);
    expect(tokenFromText(decodeTokenFile(utf16))).toEqual({ ok: true, token: TOKEN });
    const utf16be = Uint8Array.from([0xfe, 0xff, ...[...LINE].flatMap((char) => [0, char.charCodeAt(0)])]);
    expect(tokenFromText(decodeTokenFile(utf16be))).toEqual({ ok: true, token: TOKEN });
  });

  it.each([
    ["an empty file", "", "the file holds no line BLOB_READ_WRITE_TOKEN=<the token>"],
    ["a token without its name", TOKEN, "the file holds a token without its name: write the line as BLOB_READ_WRITE_TOKEN=<the token>"],
    ["a quoted token without its name", `"${TOKEN}"`, "the file holds a token without its name"],
    ["the name twice", `${LINE}\n${LINE}`, "the file holds BLOB_READ_WRITE_TOKEN more than once: keep one line"],
    ["the name with no value", "BLOB_READ_WRITE_TOKEN=", "the line BLOB_READ_WRITE_TOKEN= holds no token"],
    ["something else as the value", "BLOB_READ_WRITE_TOKEN=hunter2-secret-value", "does not look like a store's read-write token"],
  ])("is refused with %s, in words that repeat no value", (_label, text, problem) => {
    const result = tokenFromText(text);
    expect(result.ok).toBe(false);
    const said = result.ok ? "" : result.problem;
    expect(said).toContain(problem);
    expect(said).not.toContain(TOKEN);
    expect(said).not.toContain("hunter2");
  });
});

describe("upload-images.bat's way in", () => {
  function tokenFile(text: string): string {
    const file = join(tempDir(), "blob.env.txt");
    writeFileSync(file, text);
    return file;
  }

  it("puts the file's token in the environment, never in an argument, and runs the upload with the rest", async () => {
    const env: Record<string, string | undefined> = {};
    const upload = vi.fn(async () => 0);
    const err: string[] = [];
    const code = await withFile([tokenFile(`\uFEFFBLOB_READ_WRITE_TOKEN = "${TOKEN}"\r\n`), "--apply"], { root: tempDir(), upload, err: (line) => void err.push(line), env });
    expect(code).toBe(0);
    expect(env.BLOB_READ_WRITE_TOKEN).toBe(TOKEN);
    expect(upload).toHaveBeenCalledWith(["--apply"]);
    expect(err).toEqual([]);
  });

  it("refuses a token file inside the project's folder, which could reach a commit", async () => {
    const root = tempDir();
    const file = join(root, "blob.env.txt");
    writeFileSync(file, `BLOB_READ_WRITE_TOKEN=${TOKEN}`);
    const err: string[] = [];
    const upload = vi.fn(async () => 0);
    expect(await withFile([file], { root, upload, err: (line) => void err.push(line), env: {} })).toBe(1);
    expect(upload).not.toHaveBeenCalled();
    expect(err[0]).toContain("is inside the project's folder");
    expect(err.join("\n")).not.toContain(TOKEN);
    // A name that merely begins with two dots is inside the folder too.
    const dotted = join(root, "..blob.env.txt");
    writeFileSync(dotted, `BLOB_READ_WRITE_TOKEN=${TOKEN}`);
    expect(await withFile([dotted], { root, upload, err: (line) => void err.push(line), env: {} })).toBe(1);
    expect(err.at(-1)).toContain("is inside the project's folder");
    expect(upload).not.toHaveBeenCalled();
  });

  it("refuses a missing file, no file named, a folder, and a file with no usable token, repeating none of its lines", async () => {
    const err: string[] = [];
    const deps = { root: tempDir(), upload: vi.fn(async () => 0), err: (line: string) => void err.push(line), env: {} };
    expect(await withFile([join(tempDir(), "none.txt")], deps)).toBe(1);
    expect(err.at(-1)).toContain("no token file at");
    expect(await withFile([], deps)).toBe(1);
    expect(await withFile(["--apply"], deps)).toBe(1);
    expect(err.at(-1)).toContain("name the token file first");
    expect(await withFile([tempDir()], deps)).toBe(1);
    expect(err.at(-1)).toContain("cannot be read");
    expect(await withFile([tokenFile("BLOB_READ_WRITE_TOKEN=not-a-token-but-secret")], deps)).toBe(1);
    expect(err.at(-1)).toContain("does not look like a store's read-write token");
    expect(err.join("\n")).not.toContain("not-a-token-but-secret");
    expect(deps.upload).not.toHaveBeenCalled();
  });

  it("knows a path inside a folder by its real path, letter case aside on Windows", () => {
    expect(isInside("/repo", "/repo/a/b.txt", "linux")).toBe(true);
    expect(isInside("/repo", "/repo", "linux")).toBe(true);
    expect(isInside("/repo", "/repository/b.txt", "linux")).toBe(false);
    expect(isInside("/repo", "/elsewhere/b.txt", "linux")).toBe(false);
    expect(isInside("/Repo", "/repo/b.txt", "linux")).toBe(false);
    expect(isInside("/repo", "/repo/..blob.env.txt", "linux")).toBe(true);
    expect(isInside("/repo/a", "/repo/b.txt", "linux")).toBe(false);
    expect(isInside("C:\\repo", "C:\\repo\\..blob.env.txt", "win32")).toBe(true);
    expect(isInside("C:\\repo", "D:\\blob.env.txt", "win32")).toBe(false);
    expect(isInside("C:\\Users\\user\\Desktop\\afoideli-web", "C:\\Users\\user\\Desktop\\AFOIDELI-WEB\\blob.env.txt", "win32")).toBe(true);
  });
});
