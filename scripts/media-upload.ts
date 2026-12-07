// npm run media:upload: the files of the picture list (generated/media-manifest.json) to the picture store, the public
// Vercel Blob store the site shows them from with MEDIA_BASE_URL set (lib/media-base.ts), each under its own path:
// public/media/x/y.webp is the store's media/x/y.webp. scripts/lib/media/upload.ts holds what it does; this file reads
// the arguments and the token, checks the list against public/media, talks to the store through @vercel/blob (a
// development package: the site itself never needs the store's token), and writes the report.
//
//   npm run media:upload                       a dry run: lists the store and says what an upload would do
//   npm run media:upload -- --apply            uploads what the store lacks, and reads each file back
//   npm run media:upload -- --apply --overwrite-changed   also replaces the store's files that differ from the list
//   npm run media:upload -- --verify-all       reads back every file of the list the store holds (writes nothing)
//   --plan=hobby | --plan=pro                  the Vercel account's plan: its pace, and whether a run may go past a
//                                              Hobby account's month (Pro's pace, and no run past it, when not stated)
//   --concurrency=<1-16>                       requests at a time (6 by default)
//
// Every run prints the operations it used and, for a dry run, those an upload would use, beside the allowances of a
// Hobby account (2,000 advanced and 10,000 simple operations a month, 1 GB of storage), past which Vercel blocks the
// store for 30 days; a run that would go past them is refused unless --plan=pro states that the account is on Pro.
//
// The token is BLOB_READ_WRITE_TOKEN, read from this process's environment and nowhere else; upload-images.bat reads it
// from a file outside the repository and starts this with it (scripts/media-upload-with-file.ts). It is never printed,
// never written to a file and never put in a message: every message is cleaned of it before it is shown or kept. The
// command refuses to run where the token would be sent elsewhere than to Vercel (VERCEL_BLOB_API_URL) or where the
// client's own debug log is on (DEBUG=blob). It never deletes anything in the store.
//
// The report, in the git-ignored folder .media-upload/: report-<time>.json and .txt, the same as latest.json and
// latest.txt, and the journal of uploads of each store (journal-<store id>.jsonl), from which a stopped run is taken up
// again. The exit code is 0 when all is well, 2 when the store holds files that differ from the list, 1 on any failure.
import { appendFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { MEDIA_MANIFEST_PATH, MediaManifestError, readMediaManifest } from "../lib/content/sources/media-manifest.ts";
import type { MediaManifest } from "../lib/content/sources/media-manifest.ts";
import { hasMediaFolder, MediaScanError, scanMediaFolder } from "./lib/media/manifest.ts";
import { maskTokens } from "./lib/media/token-file.ts";
import {
  exitCodeOf,
  runUpload,
  StoreError,
  summaryLines,
  type BlobClient,
  type Journal,
  type JournalEvent,
  type Plan,
  type UploadOptions,
  type UploadReport,
} from "./lib/media/upload.ts";

export const ROOT = join(import.meta.dirname, "..");
/** The report folder, git-ignored. */
export const REPORT_DIR = join(ROOT, ".media-upload");

const USAGE =
  "usage: npm run media:upload [-- --dry-run | --apply [--overwrite-changed]] [--verify-all] [--plan=hobby|pro] [--concurrency=<1-16>]\n" +
  "       the token is BLOB_READ_WRITE_TOKEN in this process's environment (upload-images.bat sets it from its file)";

/** What a run is asked to do. */
export function parseUploadArgs(argv: readonly string[]): UploadOptions {
  let apply = false;
  let dryRun = false;
  let overwriteChanged = false;
  let verifyAll = false;
  let concurrency = 6;
  let plan: Plan | null = null;
  for (const arg of argv) {
    if (arg === "--apply") apply = true;
    else if (arg === "--dry-run") dryRun = true;
    else if (arg === "--overwrite-changed") overwriteChanged = true;
    else if (arg === "--verify-all") verifyAll = true;
    else if (arg === "--plan=hobby" || arg === "--plan=pro") plan = arg === "--plan=pro" ? "pro" : "hobby";
    else if (arg.startsWith("--plan=")) throw new Error("--plan is hobby or pro, the plan of the Vercel account that holds the store");
    else if (/^--concurrency=\d+$/u.test(arg)) concurrency = Number(arg.slice("--concurrency=".length));
    else throw new Error(`unknown argument ${maskTokens(arg)}`);
  }
  if (apply && dryRun) throw new Error("--apply and --dry-run cannot go together");
  if (overwriteChanged && !apply) throw new Error("--overwrite-changed replaces files, so it goes with --apply");
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 16) throw new Error("--concurrency must be 1 to 16");
  return { apply, overwriteChanged, verifyAll, concurrency, plan };
}

/** A store's read-write token: vercel_blob_rw_<store id>_<secret>. */
const TOKEN_FORM = /^vercel_blob_rw_([A-Za-z0-9]+)_[A-Za-z0-9_-]{8,}$/u;

/** The store a token opens, by the id it names (which the store's public address holds too: no secret). */
export function storeIdOf(token: string): string | null {
  return TOKEN_FORM.exec(token)?.[1] ?? null;
}

/** What is wrong with the environment for an upload, in words that never repeat a value; null when nothing is. */
export function environmentProblem(env: Readonly<Record<string, string | undefined>>): string | null {
  const token = env.BLOB_READ_WRITE_TOKEN ?? "";
  if (token === "") return "BLOB_READ_WRITE_TOKEN is not set: upload-images.bat sets it from its file, or set it in this window's environment";
  if (storeIdOf(token) === null) return "BLOB_READ_WRITE_TOKEN does not look like a store's read-write token (vercel_blob_rw_…): copy it again from the store's settings";
  for (const name of ["VERCEL_BLOB_API_URL", "NEXT_PUBLIC_VERCEL_BLOB_API_URL"]) {
    if ((env[name] ?? "") !== "") return `${name} is set: the token would be sent elsewhere than to Vercel; unset it`;
  }
  for (const name of ["DEBUG", "NEXT_PUBLIC_DEBUG"]) {
    if ((env[name] ?? "").includes("blob")) return `${name} turns on the Blob client's own log, which prints requests: unset it`;
  }
  return null;
}

/**
 * Every message as it may be shown: the token, and its secret part on its own (everything after
 * vercel_blob_rw_<store id>_, which may itself hold underscores), replaced by words, and anything else shaped as a token.
 */
export function redactor(token: string): (text: string) => string {
  const id = storeIdOf(token);
  const secret = id === null ? token : token.slice(`vercel_blob_rw_${id}_`.length);
  return (text) => {
    let out = text;
    for (const part of [token, secret]) if (part.length >= 8) out = out.split(part).join("[the token]");
    return maskTokens(out);
  };
}

/** The files of public/media against the list: their bytes and SHA-256; the differences, none when they agree. */
export function diskDifferences(manifest: MediaManifest, publicDir: string): readonly string[] {
  const scan = scanMediaFolder(publicDir);
  const onDisk = new Map(scan.files.map((file) => [file.path, file]));
  const lines: string[] = [];
  for (const entry of manifest.files) {
    const file = onDisk.get(entry.path);
    if (file === undefined) lines.push(`${entry.path}: in the list, not on disk`);
    else if (file.bytes !== entry.bytes || file.sha256 !== entry.sha256) lines.push(`${entry.path}: the file is not the list's`);
  }
  const listed = new Set(manifest.files.map((entry) => entry.path));
  for (const file of scan.files) if (!listed.has(file.path)) lines.push(`${file.path}: on disk, not in the list`);
  return lines;
}

/** The journal of one store's uploads: one JSON line per event; a line a stopped run left half-written is skipped. */
export function fileJournal(file: string): Journal {
  return {
    async read() {
      let text = "";
      try {
        text = await readFile(file, "utf8");
      } catch {
        return [];
      }
      return text.split("\n").flatMap((line): JournalEvent[] => {
        try {
          const event = JSON.parse(line) as JournalEvent;
          return typeof event.pathname === "string" && typeof event.sha256 === "string" ? [event] : [];
        } catch {
          return [];
        }
      });
    },
    async append(event) {
      await mkdir(join(file, ".."), { recursive: true });
      await appendFile(file, `${JSON.stringify(event)}\n`, "utf8");
    },
  };
}

/** The report's two files, and the same as latest.json and latest.txt. */
export async function writeReport(dir: string, report: UploadReport, lines: readonly string[], at: Date): Promise<string> {
  await mkdir(dir, { recursive: true });
  const stamp = at.toISOString().replace(/[:.]/gu, "-");
  const json = `${JSON.stringify(report, null, 2)}\n`;
  const text = `${lines.join("\n")}\n`;
  for (const name of [`report-${stamp}`, "latest"]) {
    await writeFile(join(dir, `${name}.json`), json, "utf8");
    await writeFile(join(dir, `${name}.txt`), text, "utf8");
  }
  return join(dir, `report-${stamp}.txt`);
}

/** How long one request to the store, or one read of a public address, may take: a picture is 1.3 MB at most. */
export const REQUEST_TIMEOUT_MS = 60_000;

/** The error codes of a connection that failed or went silent (Node's and undici's), as an error or its cause carries them. */
const NETWORK_CODES: ReadonlySet<string> = new Set([
  "ECONNRESET",
  "ECONNREFUSED",
  "ECONNABORTED",
  "ENOTFOUND",
  "EAI_AGAIN",
  "ETIMEDOUT",
  "EPIPE",
  "ENETUNREACH",
  "EHOSTUNREACH",
  "UND_ERR_CONNECT_TIMEOUT",
  "UND_ERR_HEADERS_TIMEOUT",
  "UND_ERR_BODY_TIMEOUT",
  "UND_ERR_SOCKET",
  "UND_ERR_CLOSED",
]);

/** Whether a request failed for the network: no connection, a connection lost, or no answer within the time limit. */
function isNetworkFailure(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  if (error.name === "TimeoutError" || error.name === "AbortError") return true;
  if (error instanceof TypeError && /fetch failed|network|terminated|socket/iu.test(error.message)) return true;
  const code = (error as { code?: unknown }).code ?? (error as { cause?: { code?: unknown } }).cause?.code;
  return typeof code === "string" && NETWORK_CODES.has(code);
}

/**
 * The start of every message of an answer that holds for the whole store rather than for one file, which stops the run
 * at once; upload-images.bat looks for it in the report, so as not to tell the owner to run the same upload again.
 */
export const STORE_REFUSES = "the store refuses every upload";

/**
 * What an answer that holds for the whole store means and what to do, or null for any other answer. @vercel/blob 2.4.0
 * gives a class to a refused token (BlobAccessError, "forbidden"), a store that does not exist (BlobStoreNotFoundError),
 * a suspended store (BlobStoreSuspendedError), an expired client token and a token of an environment OIDC is not
 * enabled for. A public upload to a private store has no class of its own: Vercel answers it as a bad request, which
 * the library throws as a plain BlobError with Vercel's own words, "Cannot use public access on a private store. The
 * store is configured with private access.", so it is known by those words.
 */
export function storeRefusal(error: unknown, classes: Readonly<Record<string, unknown>>): string | null {
  const message = error instanceof Error ? error.message : String(error);
  const is = (name: string): boolean => typeof classes[name] === "function" && error instanceof (classes[name] as new (...args: never[]) => unknown);
  const said = `(Vercel answered: ${message})`;
  if (/private store|configured with private access/iu.test(message)) {
    return `${STORE_REFUSES}: it is a private store, and the site's pictures must be public ${said}. A store's access cannot be changed: in Vercel, create a new Blob store with Public access, put its read-write token in the token file in place of this one, and run the upload again. Nothing more was sent.`;
  }
  if (is("BlobAccessError") || is("BlobClientTokenExpiredError") || is("BlobOidcEnvironmentNotAllowedError")) {
    return `${STORE_REFUSES}: the token was refused ${said}. Copy the store's read-write token again from the store's page in Vercel, put it in the token file in place of this one, and run the upload again. Nothing more was sent.`;
  }
  if (is("BlobStoreNotFoundError")) {
    return `${STORE_REFUSES}: the store the token names does not exist ${said}; it may have been deleted. Create a Blob store with Public access in Vercel, put its read-write token in the token file, and run the upload again. Nothing more was sent.`;
  }
  if (is("BlobStoreSuspendedError")) {
    return `${STORE_REFUSES}: the store is suspended ${said}, as Vercel does for 30 days to a Hobby store past its month's allowances. See the store in Vercel, and do not upload to it until Vercel lifts it. Nothing more was sent.`;
  }
  return null;
}

/** How a failed request to the store is read: retried, tried once more, refused for one file, or the end of the run. */
export function storeErrorOf(error: unknown, classes: Readonly<Record<string, unknown>>): StoreError {
  if (error instanceof StoreError) return error;
  const message = error instanceof Error ? error.message : String(error);
  const is = (name: string): boolean => typeof classes[name] === "function" && error instanceof (classes[name] as new (...args: never[]) => unknown);
  if (is("BlobServiceRateLimited")) {
    const seconds = (error as { retryAfter?: unknown }).retryAfter;
    return new StoreError("rate-limited", message, typeof seconds === "number" && seconds > 0 ? seconds * 1000 : null);
  }
  if (/already exists/iu.test(message)) return new StoreError("exists", message);
  const refusal = storeRefusal(error, classes);
  if (refusal !== null) return new StoreError("fatal", refusal);
  if (is("BlobRequestAbortedError") || isNetworkFailure(error)) return new StoreError("network", message);
  if (is("BlobServiceNotAvailable") || is("BlobUnknownError")) return new StoreError("transient", message);
  if (is("BlobError")) return new StoreError("item", message);
  return new StoreError("transient", message);
}

/**
 * The store through @vercel/blob, every file public, under its own name, with the token given on every call; a file is
 * read back at its public address alone, which sends no token.
 */
export async function vercelBlobClient(token: string): Promise<BlobClient> {
  // The client would try a failed request ten times more on its own, with growing waits and no limit to them (about 17
  // to 34 minutes for one call), under this command's own tries: set before it is loaded, it tries each request once,
  // and every call carries a time limit, so that a dead connection fails a file in a minute or two.
  process.env.VERCEL_BLOB_RETRIES = "0";
  const blob = await import("@vercel/blob");
  const classes = blob as unknown as Readonly<Record<string, unknown>>;
  const guarded = async <R>(call: () => Promise<R>): Promise<R> => {
    try {
      return await call();
    } catch (error) {
      throw storeErrorOf(error, classes);
    }
  };
  return {
    list: (cursor) =>
      guarded(async () => {
        const page = await blob.list({ token, limit: 1000, abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS), ...(cursor === undefined ? {} : { cursor }) });
        return { blobs: page.blobs.map(({ pathname, size, url, etag }) => ({ pathname, size, url, etag })), hasMore: page.hasMore, ...(page.cursor === undefined ? {} : { cursor: page.cursor }) };
      }),
    put: (pathname, body, options) =>
      guarded(async () => {
        const result = await blob.put(pathname, Buffer.from(body), {
          token,
          access: "public",
          addRandomSuffix: false,
          allowOverwrite: options.allowOverwrite,
          contentType: options.contentType,
          cacheControlMaxAge: options.cacheControlMaxAge,
          abortSignal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
        });
        return { url: result.url, etag: result.etag };
      }),
    read: (url) =>
      guarded(async () => {
        const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
        if (response.status === 429 || response.status >= 500) throw new StoreError("transient", `the store's address answered ${response.status}`);
        if (!response.ok) throw new StoreError("item", `the store's address answered ${response.status}`);
        return { bytes: new Uint8Array(await response.arrayBuffer()), contentType: response.headers.get("content-type"), cacheControl: response.headers.get("cache-control") };
      }),
  };
}

export interface MainDeps {
  readonly manifestFile: string;
  readonly publicDir: string;
  readonly reportDir: string;
  readonly client: (token: string) => Promise<BlobClient>;
  readonly now: () => number;
  readonly sleep: (ms: number) => Promise<void>;
  readonly out: (line: string) => void;
  readonly err: (line: string) => void;
}

export const PROJECT_DEPS: MainDeps = {
  manifestFile: join(ROOT, MEDIA_MANIFEST_PATH),
  publicDir: join(ROOT, "public"),
  reportDir: REPORT_DIR,
  client: vercelBlobClient,
  now: Date.now,
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  out: (line) => console.log(line),
  err: (line) => console.error(line),
};

export async function main(
  argv: readonly string[] = process.argv.slice(2),
  env: Readonly<Record<string, string | undefined>> = process.env,
  deps: MainDeps = PROJECT_DEPS,
): Promise<number> {
  let options: UploadOptions;
  try {
    options = parseUploadArgs(argv);
  } catch (error) {
    deps.err(`media:upload: ${error instanceof Error ? error.message : String(error)}\n${USAGE}`);
    return 1;
  }
  const problem = environmentProblem(env);
  if (problem !== null) {
    deps.err(`media:upload: ${problem}`);
    return 1;
  }
  const token = env.BLOB_READ_WRITE_TOKEN ?? "";
  const redact = redactor(token);
  try {
    const manifest = await readMediaManifest(deps.manifestFile);
    if (hasMediaFolder(deps.publicDir)) {
      const differences = diskDifferences(manifest, deps.publicDir);
      if (differences.length > 0) {
        deps.err(`media:upload: the picture list and public/media disagree (${differences.length}): run npm run media:manifest, commit the list, then upload`);
        for (const line of differences.slice(0, 20)) deps.err(`  ${line}`);
        return 1;
      }
    } else if (options.apply) {
      deps.err(`media:upload: no picture under ${join(deps.publicDir, "media")}: an upload sends the pictures on this disk`);
      return 1;
    }
    const client = await deps.client(token);
    const journal = fileJournal(join(deps.reportDir, `journal-${storeIdOf(token) ?? "store"}.jsonl`));
    const report = await runUpload(manifest, options, {
      client,
      readFile: async (path) => new Uint8Array(await readFile(join(deps.publicDir, ...path.split("/").filter((segment) => segment !== "")))),
      journal,
      now: deps.now,
      sleep: deps.sleep,
      log: (line) => deps.out(redact(line)),
      redact,
    });
    const lines = summaryLines(report).map(redact);
    const file = await writeReport(deps.reportDir, report, lines, new Date(deps.now()));
    for (const line of lines) deps.out(line);
    deps.out(`  the report: ${file}`);
    return exitCodeOf(report);
  } catch (error) {
    if (error instanceof MediaManifestError || error instanceof MediaScanError) {
      deps.err(`media:upload: ${error.message}`);
      return 1;
    }
    deps.err(`media:upload: ${redact(error instanceof Error ? error.message : String(error))}`);
    return 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
