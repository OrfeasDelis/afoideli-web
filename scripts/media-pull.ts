// npm run media:pull: the pictures of the picture list (generated/media-manifest.json) that this disk lacks, fetched from
// the picture store into public/media, each checked against the list (its bytes and SHA-256) before it is put in place.
// For a checkout that has no public/media (a fresh clone, a new computer, a session that imports a collection), since
// npm run media:manifest and npm run content:check need the full set on the disk where pictures are added.
// scripts/lib/media/pull.ts holds what it does.
//
//   npm run media:pull -- --dry-run            says what is missing and what differs; fetches nothing
//   npm run media:pull                         fetches what is missing
//   --base=https://<store id>.public.blob.vercel-storage.com   the store, when MEDIA_BASE_URL does not name it
//   --concurrency=<1-16>                       requests at a time (6 by default)
//
// The store is public: no token is read or sent. A file on the disk with other bytes than the list's is named and never
// replaced, and nothing is deleted. The exit code is 0 when all is well, 2 when files on the disk differ from the list,
// 1 on any failure.
import { link, lstat, mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { MEDIA_MANIFEST_PATH, MediaManifestError, readMediaManifest } from "../lib/content/sources/media-manifest.ts";
import { mediaBaseProblem, parseMediaBase } from "../lib/media-base.ts";
import { maskTokens } from "./lib/media/token-file.ts";
import { FetchError, pullExitCode, pullSummary, runPull, type Fetched, type PullDisk, type PullOptions } from "./lib/media/pull.ts";

export const ROOT = join(import.meta.dirname, "..");

const USAGE = "usage: npm run media:pull [-- --dry-run] [--base=https://<store id>.public.blob.vercel-storage.com] [--concurrency=<1-16>]";

/** How long one read of a public address may take: a picture is 1.3 MB at most. */
export const PULL_TIMEOUT_MS = 60_000;

export interface PullArgs extends PullOptions {
  /** The store --base names, as given; null when it names none. */
  readonly base: string | null;
}

/** What a run is asked to do. */
export function parsePullArgs(argv: readonly string[]): PullArgs {
  let dryRun = false;
  let base: string | null = null;
  let concurrency = 6;
  for (const arg of argv) {
    if (arg === "--dry-run") dryRun = true;
    else if (arg.startsWith("--base=")) base = arg.slice("--base=".length);
    else if (/^--concurrency=\d+$/u.test(arg)) concurrency = Number(arg.slice("--concurrency=".length));
    else throw new Error(`unknown argument ${maskTokens(arg)}`);
  }
  if (!Number.isInteger(concurrency) || concurrency < 1 || concurrency > 16) throw new Error("--concurrency must be 1 to 16");
  return { dryRun, base, concurrency };
}

/** The store to fetch from: --base, else MEDIA_BASE_URL, each an https origin written as one; null when neither names one. */
export function storeBase(given: string | null, env: Readonly<Record<string, string | undefined>>): string | null {
  if (given === null) return parseMediaBase(env.MEDIA_BASE_URL);
  const problem = mediaBaseProblem(given.trim());
  if (problem !== null) throw new Error(`--base ${problem}`);
  return given.trim();
}

/** The disk, through node:fs: a file is given its name with a hard link, which fails when the name is taken. */
export const NODE_DISK: PullDisk = {
  async read(file) {
    try {
      if ((await lstat(file)).isDirectory()) return "dir";
      return new Uint8Array(await readFile(file));
    } catch (error) {
      if ((error as { code?: unknown }).code === "ENOENT") return null;
      throw error;
    }
  },
  async write(file, bytes) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, bytes, { flag: "wx" });
  },
  async place(from, to) {
    try {
      await link(from, to);
      return true;
    } catch (error) {
      const code = (error as { code?: unknown }).code;
      if (code === "EEXIST") return false;
      // A disk without hard links (some USB and network drives): a rename, where no file has the name a moment before.
      if (await NODE_DISK.read(to)) return false;
      await rename(from, to);
      return true;
    }
  },
  async discard(file) {
    await rm(file, { force: true });
  },
};

/** A public address read as a browser reads it, with a time limit; the network's failures as FetchError. */
export async function fetchPublic(url: string): Promise<Fetched> {
  try {
    const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(PULL_TIMEOUT_MS) });
    if (response.status !== 200) {
      await response.body?.cancel();
      return { status: response.status, bytes: null };
    }
    return { status: 200, bytes: new Uint8Array(await response.arrayBuffer()) };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    throw new FetchError(message, true);
  }
}

export interface PullMainDeps {
  readonly manifestFile: string;
  readonly publicDir: string;
  readonly disk: PullDisk;
  readonly fetch: (url: string) => Promise<Fetched>;
  readonly sleep: (ms: number) => Promise<void>;
  readonly out: (line: string) => void;
  readonly err: (line: string) => void;
}

export const PROJECT_DEPS: PullMainDeps = {
  manifestFile: join(ROOT, MEDIA_MANIFEST_PATH),
  publicDir: join(ROOT, "public"),
  disk: NODE_DISK,
  fetch: fetchPublic,
  sleep: (ms) => new Promise((done) => setTimeout(done, ms)),
  out: (line) => console.log(line),
  err: (line) => console.error(line),
};

export async function main(
  argv: readonly string[] = process.argv.slice(2),
  env: Readonly<Record<string, string | undefined>> = process.env,
  deps: PullMainDeps = PROJECT_DEPS,
): Promise<number> {
  let args: PullArgs;
  let base: string | null;
  try {
    args = parsePullArgs(argv);
    base = storeBase(args.base, env);
  } catch (error) {
    deps.err(`media:pull: ${error instanceof Error ? error.message : String(error)}\n${USAGE}`);
    return 1;
  }
  if (base === null && !args.dryRun) {
    deps.err(`media:pull: name the picture store: --base=https://<store id>.public.blob.vercel-storage.com, or set MEDIA_BASE_URL\n${USAGE}`);
    return 1;
  }
  let manifest;
  try {
    manifest = await readMediaManifest(deps.manifestFile);
  } catch (error) {
    if (error instanceof MediaManifestError) {
      deps.err(`media:pull: ${error.message}`);
      return 1;
    }
    throw error;
  }
  const report = await runPull(manifest, args, {
    base,
    fileOf: (path) => join(deps.publicDir, ...path.split("/").filter((segment) => segment !== "")),
    disk: deps.disk,
    fetch: deps.fetch,
    sleep: deps.sleep,
    log: deps.out,
  });
  for (const line of pullSummary(report)) deps.out(line);
  return pullExitCode(report);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
