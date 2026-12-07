// The pictures of the list fetched from the picture store into public/media (npm run media:pull, scripts/media-pull.ts),
// for a computer whose checkout has none of them, or only some: git holds the list, generated/media-manifest.json, and
// the store holds the pictures, each at <the store's origin>/media/x/y.webp, public, so no token is needed.
//
//   - A file of the list that is on the disk as the list has it (its bytes and SHA-256) is left; one that is on the
//     disk with other bytes is named, never replaced; a file the disk lacks is fetched.
//   - A fetched file is checked against the list, its bytes and SHA-256, before it is put in place: it is written under a
//     hidden temporary name beside its place, then given its name only where no file has it (a hard link, which fails
//     when the name is taken; a rename where the disk has no hard links). A file that fails its check is never put in
//     place. Nothing is deleted but this run's own temporary files.
//   - A dry run fetches nothing: it says what is missing, and what differs.
//   - Requests run a few at a time, each with a time limit; one the network fails, or that the store answers with a
//     passing fault, is tried again after a short wait, and three files failed by the network in a row stop the run. A
//     run stopped half-way is taken up by the next, which fetches only what is still missing.
import { createHash, randomBytes } from "node:crypto";
import type { ManifestEntry, MediaManifest } from "../../../lib/content/sources/media-manifest.ts";
import { eachLimited } from "./upload.ts";

/** What a fetch of a public address gave: its status and, when it is 200, its bytes. */
export interface Fetched {
  readonly status: number;
  readonly bytes: Uint8Array | null;
}

/** How a fetch failed: the network (no connection, or no answer within the time limit), or another fault. */
export class FetchError extends Error {
  readonly network: boolean;

  constructor(message: string, network: boolean) {
    super(message);
    this.name = "FetchError";
    this.network = network;
  }
}

/** The disk, as a pull asks it: what is at a place, and the two steps of putting a file in place. */
export interface PullDisk {
  /** The bytes of the file at a path, or null when there is none ("dir" when a folder has the name). */
  read(file: string): Promise<Uint8Array | "dir" | null>;
  /** Writes a new file (its folders made first). */
  write(file: string, bytes: Uint8Array): Promise<void>;
  /** Gives a written file the name `to` only where no file has it: false, and nothing changed, when one has. */
  place(from: string, to: string): Promise<boolean>;
  /** Removes this run's own temporary file; nothing happens when there is none. */
  discard(file: string): Promise<void>;
}

export interface PullOptions {
  readonly dryRun: boolean;
  /** Requests at a time. */
  readonly concurrency: number;
}

export interface PullDeps {
  /** The store's origin, the value of MEDIA_BASE_URL; null is allowed in a dry run alone. */
  readonly base: string | null;
  /** The disk path of a file of the list, by its address ("/media/x/y.webp"). */
  readonly fileOf: (path: string) => string;
  readonly disk: PullDisk;
  /** A public address, read as a browser reads it, with a time limit; FetchError when it cannot be read. */
  readonly fetch: (url: string) => Promise<Fetched>;
  readonly sleep: (ms: number) => Promise<void>;
  readonly log: (line: string) => void;
  /** A temporary name's random part. */
  readonly random?: () => string;
  /** Tries of one file's fetch, and the first wait between them. */
  readonly attempts?: number;
  readonly waitMs?: number;
}

export interface PullReport {
  readonly mode: "dry-run" | "pull";
  readonly base: string | null;
  readonly list: { readonly files: number; readonly bytes: number };
  /** Files on the disk as the list has them. */
  readonly present: number;
  /** Files the disk lacked when the run began. */
  readonly missing: { readonly files: number; readonly bytes: number };
  readonly fetched: { readonly files: number; readonly bytes: number };
  /** Files on the disk with other bytes than the list's: named, never replaced. */
  readonly differs: readonly string[];
  readonly failures: readonly { readonly path: string; readonly message: string }[];
  /** Why the run stopped before its end, when it did. */
  readonly stopped: string | null;
}

/** Files failed by the network in a row that stop the run: the connection is down. */
export const PULL_NETWORK_FAILURES_TO_STOP = 3;

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const same = (bytes: Uint8Array, entry: ManifestEntry): boolean => bytes.length === entry.bytes && sha256(bytes) === entry.sha256;

/** A hidden name beside a file, for its bytes until they are checked and placed: npm run media:manifest leaves it out. */
export function temporaryName(file: string, random: string): string {
  const cut = Math.max(file.lastIndexOf("/"), file.lastIndexOf("\\")) + 1;
  return `${file.slice(0, cut)}.${file.slice(cut)}.pull-${random}.tmp`;
}

export async function runPull(manifest: MediaManifest, options: PullOptions, deps: PullDeps): Promise<PullReport> {
  const attempts = deps.attempts ?? 3;
  const waitMs = deps.waitMs ?? 1000;
  const random = deps.random ?? (() => randomBytes(4).toString("hex"));
  const missing: ManifestEntry[] = [];
  const differs: string[] = [];
  const failures: { path: string; message: string }[] = [];
  const fetched: ManifestEntry[] = [];
  let present = 0;
  let stopped: string | null = null;
  let networkFailures = 0;

  for (const entry of manifest.files) {
    const found = await deps.disk.read(deps.fileOf(entry.path));
    if (found === null) missing.push(entry);
    else if (found !== "dir" && same(found, entry)) present += 1;
    else differs.push(entry.path);
  }
  deps.log(`media:pull: the list names ${manifest.files.length} files; ${present} are on this disk as the list has them, ${missing.length} are missing, ${differs.length} differ`);

  const fail = (path: string, message: string, network: boolean): void => {
    failures.push({ path, message });
    deps.log(`  failed: ${path}: ${message}`);
    networkFailures = network ? networkFailures + 1 : 0;
    if (networkFailures >= PULL_NETWORK_FAILURES_TO_STOP) {
      stopped ??= `the network failed ${networkFailures} files in a row (the last: ${message}): check the connection, then run this again; what was fetched stays`;
    }
  };

  /** The file's bytes from the store, tried again after the network failed or on a passing fault; a FetchError at the end. */
  const download = async (url: string): Promise<Uint8Array> => {
    for (let attempt = 1; ; attempt += 1) {
      let error: FetchError;
      try {
        const answer = await deps.fetch(url);
        if (answer.status === 200 && answer.bytes !== null) return answer.bytes;
        error = new FetchError(`the store answered ${answer.status}`, false);
        // A refusal for the rate, or a passing fault of the store, is tried again; any other answer is final.
        if (answer.status !== 429 && answer.status < 500) throw error;
      } catch (thrown) {
        if (!(thrown instanceof FetchError) || !thrown.network) throw thrown;
        error = thrown;
      }
      if (attempt >= attempts) throw error;
      await deps.sleep(waitMs * 2 ** (attempt - 1));
    }
  };

  const pull = async (entry: ManifestEntry): Promise<void> => {
    const url = `${deps.base}${entry.path}`;
    let bytes: Uint8Array;
    try {
      bytes = await download(url);
    } catch (error) {
      const network = error instanceof FetchError && error.network;
      fail(entry.path, error instanceof Error ? error.message : String(error), network);
      return;
    }
    if (!same(bytes, entry)) {
      fail(entry.path, `the store's bytes (${bytes.length}) are not the list's (${entry.bytes}, its SHA-256): nothing was put in place`, false);
      return;
    }
    const file = deps.fileOf(entry.path);
    const temporary = temporaryName(file, random());
    try {
      await deps.disk.write(temporary, bytes);
      if (await deps.disk.place(temporary, file)) {
        fetched.push(entry);
        networkFailures = 0;
      } else {
        // Another hand put a file there meanwhile: it is left as it is, and named if it is not the list's.
        const now = await deps.disk.read(file);
        if (now instanceof Uint8Array && same(now, entry)) present += 1;
        else differs.push(entry.path);
      }
    } catch (error) {
      fail(entry.path, `it could not be written: ${error instanceof Error ? error.message : String(error)}`, false);
    } finally {
      await deps.disk.discard(temporary);
    }
  };

  if (!options.dryRun && missing.length > 0) {
    if (deps.base === null) {
      stopped = "no store to fetch from: name it with --base=https://<store id>.public.blob.vercel-storage.com, or set MEDIA_BASE_URL";
    } else {
      let done = 0;
      await eachLimited(
        missing,
        options.concurrency,
        async (entry) => {
          await pull(entry);
          done += 1;
          if (done % 100 === 0 || done === missing.length) deps.log(`  ${done} of ${missing.length} fetched or tried`);
        },
        () => stopped !== null,
      );
    }
  }

  const total = (list: readonly ManifestEntry[]) => ({ files: list.length, bytes: list.reduce((sum, entry) => sum + entry.bytes, 0) });
  return {
    mode: options.dryRun ? "dry-run" : "pull",
    base: deps.base,
    list: total(manifest.files),
    present,
    missing: total(missing),
    fetched: total(fetched),
    differs: differs.sort(),
    failures,
    stopped,
  };
}

/** The run's outcome as an exit code: 0 when all is well, 2 when files on the disk differ from the list, 1 on any failure. */
export function pullExitCode(report: PullReport): number {
  if (report.failures.length > 0 || report.stopped !== null) return 1;
  return report.differs.length > 0 ? 2 : 0;
}

const count = (n: number): string => n.toLocaleString("en-US");
const megabytes = (bytes: number): string => `${(bytes / 1_000_000).toFixed(1)} MB`;

/** The report in a few lines. */
export function pullSummary(report: PullReport): string[] {
  const dry = report.mode === "dry-run";
  const lines = [
    `media:pull, ${dry ? "dry run: nothing was fetched" : `from ${report.base ?? "no store"}`}`,
    `  the picture list: ${count(report.list.files)} files, ${megabytes(report.list.bytes)}`,
    `  on this disk as the list has them: ${count(report.present)}`,
    `  missing when the run began: ${count(report.missing.files)} files, ${megabytes(report.missing.bytes)}${dry && report.missing.files > 0 ? " (a pull would fetch them)" : ""}`,
  ];
  if (!dry) lines.push(`  fetched, checked against the list and put in place: ${count(report.fetched.files)} files, ${megabytes(report.fetched.bytes)}`);
  lines.push(`  on this disk with other bytes than the list's (never replaced): ${count(report.differs.length)}`);
  for (const path of report.differs.slice(0, 20)) lines.push(`    ${path}`);
  lines.push(`  failed: ${count(report.failures.length)}`);
  for (const failure of report.failures.slice(0, 20)) lines.push(`    ${failure.path}: ${failure.message}`);
  if (report.stopped !== null) lines.push(`  stopped: ${report.stopped}`);
  return lines;
}
