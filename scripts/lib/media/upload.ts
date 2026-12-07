// The upload of the picture list's files to the picture store (npm run media:upload, scripts/media-upload.ts), with
// the store behind a small interface (BlobClient) so that it runs against a fake in the tests and against Vercel Blob
// (@vercel/blob) in the command. Each file of public/media goes to the store under the same path, less its leading
// slash: public/media/x/y.webp is the store's media/x/y.webp, served at <the store's origin>/media/x/y.webp, which is
// the address the site writes for it with MEDIA_BASE_URL set (lib/media-base.ts).
//
//   - A dry run (the default) lists the store and says what an upload would do; it uploads nothing. --verify-all reads
//     the store's files back in either mode, which writes nothing.
//   - The store is listed whole, page by page, and compared with the list by path and size. A file the store lacks is
//     uploaded (with --apply); one it holds at the list's size is left; one it holds at another size, or whose bytes read
//     back are not the list's, is a conflict: reported, never replaced unless --overwrite-changed is given.
//   - Nothing is ever deleted: a file of the store that the list does not hold is only named in the report.
//   - Every file uploaded is read back once, at its public address, as a visitor's browser reads it: its bytes, whose
//     SHA-256 must be the list's, and its type and cache rule from the same answer. A journal (one line per event, in the
//     git-ignored report folder) records each upload begun, done and verified, so that a run stopped half-way is taken up
//     again: a file begun or uploaded and never verified is read back by the next run, and one verified before is not
//     read again unless --verify-all.
//   - Vercel counts every request as an operation: a put or a list is an advanced one, a read of an address the store's
//     network has not kept a simple one, and a request tried again counts again. A Hobby account includes 2,000 advanced
//     and 10,000 simple operations a month and 1 GB of storage, and Vercel blocks a store for 30 days past any of them
//     (Vercel's Blob pricing, read 2026-12-07); the whole list sent and read back is about 4,950 advanced and 4,945
//     simple. So every run says what it used, a dry run what an upload would use, beside Hobby's allowances, and a run
//     that would go past them is refused unless --plan=pro says the account is on Pro.
//   - Requests run a few at a time, under the plan's rate limits (Pro: 75 advanced and 120 simple operations a second;
//     Hobby: 15 and 20; --plan, Pro's by default), and a refused or failed request is tried again after a growing wait,
//     or the wait the store names. A request the network fails (no
//     connection, or no answer within the client's time limit) is tried once more, so that a dead connection fails a
//     file within a minute or two, and three files failed by the network in a row stop the run: the journal keeps what
//     was done, and the next run takes it up. A listing that says it holds more files but gives no cursor to them stops
//     the run: an incomplete listing would make the store look emptier than it is.
// The token never passes through here: the client holds it, and every message that reaches the report has been through
// the caller's redaction.
import { createHash } from "node:crypto";
import type { ManifestEntry, MediaManifest } from "../../../lib/content/sources/media-manifest.ts";

/** A file the store holds, as its list gives it. */
export interface StoreBlob {
  readonly pathname: string;
  readonly size: number;
  readonly url: string;
  readonly etag: string;
}

export interface StorePage {
  readonly blobs: readonly StoreBlob[];
  readonly cursor?: string;
  readonly hasMore: boolean;
}

/** A file read at its public address: its bytes, and the type and cache rule the same answer gives. */
export interface StoreRead {
  readonly bytes: Uint8Array;
  readonly contentType: string | null;
  readonly cacheControl: string | null;
}

export interface PutOptions {
  readonly contentType: string;
  readonly allowOverwrite: boolean;
  readonly cacheControlMaxAge: number;
}

/** What the upload asks of the store: its client, which holds the token, sends every file public and under its own name. */
export interface BlobClient {
  list(cursor: string | undefined): Promise<StorePage>;
  put(pathname: string, body: Uint8Array, options: PutOptions): Promise<{ readonly url: string; readonly etag: string }>;
  /** A public address read as any visitor's browser reads it: one simple operation, where head() and a read were two. */
  read(url: string): Promise<StoreRead>;
}

/**
 * How a request to the store failed, as the client reports it: refused for its rate ("rate-limited") or by a passing
 * fault of the store ("transient"), both tried again; failed by the network ("network": no connection, or no answer in
 * time), tried once more; a file the store already holds ("exists"); refused for this file alone ("item"); or refused
 * for every file, which ends the run ("fatal").
 */
export type StoreErrorKind = "rate-limited" | "transient" | "network" | "exists" | "item" | "fatal";

export class StoreError extends Error {
  readonly kind: StoreErrorKind;
  /** How long the store asks to wait before the next request, when it says. */
  readonly retryAfterMs: number | null;

  constructor(kind: StoreErrorKind, message: string, retryAfterMs: number | null = null) {
    super(message);
    this.name = "StoreError";
    this.kind = kind;
    this.retryAfterMs = retryAfterMs;
  }
}

/** One line of the journal. */
export interface JournalEvent {
  readonly event: "begun" | "uploaded" | "verified";
  readonly pathname: string;
  readonly sha256: string;
  readonly etag?: string;
  readonly at: string;
}

export interface Journal {
  /** The events of earlier runs, oldest first. */
  read(): Promise<readonly JournalEvent[]>;
  append(event: JournalEvent): Promise<void>;
}

/** The account's plan, as the owner states it: it sets the pace, and "pro" alone lets a run go past Hobby's allowances. */
export type Plan = "hobby" | "pro";

export interface UploadOptions {
  readonly apply: boolean;
  readonly overwriteChanged: boolean;
  readonly verifyAll: boolean;
  /** Requests at a time. */
  readonly concurrency: number;
  /** The plan --plan states, or null when none is stated: then Pro's pace, and no run past Hobby's allowances. */
  readonly plan: Plan | null;
}

export interface UploadDeps {
  readonly client: BlobClient;
  /** The bytes of a file of the list, by its address ("/media/x/y.webp"), from public/media. */
  readonly readFile: (path: string) => Promise<Uint8Array>;
  readonly journal: Journal;
  readonly now: () => number;
  readonly sleep: (ms: number) => Promise<void>;
  /** A line of progress; never a secret (the caller redacts every message it is given). */
  readonly log: (line: string) => void;
  /** A message as it may be shown: the caller's redaction of the token. */
  readonly redact: (text: string) => string;
  /** The pace, when not the plan's. */
  readonly limits?: RateLimits;
  readonly retry?: RetryPolicy;
  /** A Hobby account's allowances, when not Vercel's (the tests use small ones). */
  readonly hobby?: Allowances;
}

/** What a month's use of a store may reach: operations, and the bytes it holds. */
export interface Allowances {
  readonly advanced: number;
  readonly simple: number;
  readonly storageBytes: number;
}

/** What a Hobby account includes in a month (Vercel's Blob pricing, read 2026-12-07); past any of them the store is blocked for 30 days. */
export const HOBBY_MONTH: Allowances = { advanced: 2_000, simple: 10_000, storageBytes: 1_000_000_000 };

/** Operations counted as Vercel counts them: put and list are advanced, a read of an address simple. */
export interface Operations {
  readonly advanced: number;
  readonly simple: number;
}

export interface RateLimits {
  /** put and list, per second. */
  readonly advancedPerSecond: number;
  /** A read of an address, per second. */
  readonly simplePerSecond: number;
}

export interface RetryPolicy {
  /** Tries of a request the store refused for its rate or a passing fault. */
  readonly attempts: number;
  /** Tries of a request the network failed: with the client's time limit on each, a dead connection fails a file soon. */
  readonly networkAttempts: number;
  readonly baseMs: number;
  readonly maxMs: number;
}

/**
 * Each plan's pace, below its rate limits with room for anything else using the store: Pro allows 75 advanced and 120
 * simple operations a second (4,500 and 7,200 a minute), Hobby 15 and 20.
 */
export const PLAN_LIMITS: Readonly<Record<Plan, RateLimits>> = {
  pro: { advancedPerSecond: 50, simplePerSecond: 80 },
  hobby: { advancedPerSecond: 10, simplePerSecond: 15 },
};
export const DEFAULT_LIMITS: RateLimits = PLAN_LIMITS.pro;
export const DEFAULT_RETRY: RetryPolicy = { attempts: 6, networkAttempts: 2, baseMs: 1000, maxMs: 60_000 };

/** Files the network failed in a row (each after its own tries) that stop the run: the connection is down. */
export const NETWORK_FAILURES_TO_STOP = 3;

/** A year: a path's bytes never change (a changed picture gets a new name), so browsers and the store's network may keep it. */
export const CACHE_SECONDS = 31_536_000;

const TYPES: Readonly<Record<string, string>> = {
  webp: "image/webp",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  avif: "image/avif",
  gif: "image/gif",
  pdf: "application/pdf",
};

/** The type a file is sent and served with, by its extension; null for a kind the list never holds. */
export function contentTypeOf(path: string): string | null {
  const extension = path.slice(path.lastIndexOf(".") + 1).toLowerCase();
  return TYPES[extension] ?? null;
}

/** The store's name for a file of the list: its address less the leading slash. */
export function storePathname(path: string): string {
  return path.replace(/^\//u, "");
}

export interface Conflict {
  readonly pathname: string;
  readonly listBytes: number;
  readonly storeBytes: number;
  /** "size": the store's file has another size; "content": the same size, other bytes. */
  readonly reason: "size" | "content";
}

export interface Failure {
  readonly pathname: string;
  readonly stage: "list" | "read" | "upload" | "verify";
  readonly message: string;
}

export interface UploadReport {
  readonly mode: "dry-run" | "apply";
  readonly plan: Plan | null;
  /**
   * Operations: those this run sent; and those it planned, or, for a dry run, those an upload of what the store lacks
   * would send (its own listing, a put and a read of each missing file, and a read of each file left to read back).
   */
  readonly operations: { readonly used: Operations; readonly planned: Operations };
  /** The store's bytes when listed, and after the files planned (or, for a dry run, an upload's) were sent. */
  readonly storage: { readonly listed: number; readonly after: number };
  /** Hobby's allowances the planned operations or storage go past, by name; none when the run fits a Hobby month. */
  readonly beyondHobby: readonly string[];
  readonly list: { readonly files: number; readonly bytes: number };
  readonly store: { readonly listed: boolean; readonly blobs: number; readonly bytes: number; readonly baseUrl: string | null };
  /** Files of the list the store lacked when the run began. */
  readonly missing: { readonly files: number; readonly bytes: number };
  readonly uploaded: { readonly files: number; readonly bytes: number };
  readonly verified: { readonly files: number; readonly bytes: number };
  /** Files the store held at the list's size and this run did not read back: verified by an earlier run, or never. */
  readonly present: { readonly verifiedBefore: number; readonly notReadBack: number };
  readonly conflicts: readonly Conflict[];
  readonly failures: readonly Failure[];
  /** Files of the store that the list does not hold: named, never deleted. */
  readonly extras: readonly { readonly pathname: string; readonly size: number }[];
  /** Verified uploads whose cache rule is not the year asked for: named, not failed. */
  readonly notes: readonly string[];
  /** Whether the run stopped before its end (a fatal answer from the store). */
  readonly stopped: string | null;
}

const sha256 = (bytes: Uint8Array): string => createHash("sha256").update(bytes).digest("hex");
const count = (n: number): string => n.toLocaleString("en-US");
const megabytes = (bytes: number): string => `${(bytes / 1_000_000).toFixed(1)} MB`;

/** A gate that lets `perSecond` requests through in any second, in order of arrival. */
export function rateLimiter(perSecond: number, now: () => number, sleep: (ms: number) => Promise<void>): () => Promise<void> {
  const interval = 1000 / perSecond;
  let next = 0;
  return async () => {
    const at = Math.max(now(), next);
    next = at + interval;
    const wait = at - now();
    if (wait > 0) await sleep(wait);
  };
}

/** Runs `task` for each item, `concurrency` at a time; stops taking new items once `stop()` is true. */
export async function eachLimited<T>(items: readonly T[], concurrency: number, task: (item: T) => Promise<void>, stop: () => boolean): Promise<void> {
  let index = 0;
  const worker = async (): Promise<void> => {
    while (!stop() && index < items.length) {
      const item = items[index] as T;
      index += 1;
      await task(item);
    }
  };
  await Promise.all(Array.from({ length: Math.max(1, Math.min(concurrency, items.length)) }, worker));
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** The most recent event of each path, from the journal. */
function lastEvents(events: readonly JournalEvent[]): ReadonlyMap<string, JournalEvent> {
  const last = new Map<string, JournalEvent>();
  for (const event of events) last.set(event.pathname, event);
  return last;
}

/** The origin of a store address: the value MEDIA_BASE_URL takes. */
function originOf(url: string): string | null {
  return URL.canParse(url) ? new URL(url).origin : null;
}

/** Hobby's allowances that some operations and a store's size go past, by name. */
export function beyondAllowances(operations: Operations, storageBytes: number, allowances: Allowances): string[] {
  return [
    ...(operations.advanced > allowances.advanced ? ["advanced operations"] : []),
    ...(operations.simple > allowances.simple ? ["simple operations"] : []),
    ...(storageBytes > allowances.storageBytes ? ["storage"] : []),
  ];
}

export async function runUpload(manifest: MediaManifest, options: UploadOptions, deps: UploadDeps): Promise<UploadReport> {
  const limits = deps.limits ?? PLAN_LIMITS[options.plan ?? "pro"];
  const hobby = deps.hobby ?? HOBBY_MONTH;
  const retry = deps.retry ?? DEFAULT_RETRY;
  const gates = { advanced: rateLimiter(limits.advancedPerSecond, deps.now, deps.sleep), simple: rateLimiter(limits.simplePerSecond, deps.now, deps.sleep) };
  /** The operations this run sent, each try counted, as Vercel counts them. */
  const used = { advanced: 0, simple: 0 };
  let stopped: string | null = null;
  /** Files the network failed in a row; any file that succeeds sets it back to none. */
  let networkFailures = 0;
  const failures: Failure[] = [];
  const conflicts: Conflict[] = [];
  const notes: string[] = [];
  let baseUrl: string | null = null;
  const seeUrl = (url: string): void => {
    baseUrl ??= originOf(url);
  };

  /** A request, counted and through its rate gate, tried again on a refused or failed answer; a fatal answer stops the run. */
  const request = async <R>(kind: keyof Operations, call: () => Promise<R>): Promise<R> => {
    for (let attempt = 1; ; attempt += 1) {
      await gates[kind]();
      used[kind] += 1;
      try {
        return await call();
      } catch (error) {
        const kind = error instanceof StoreError ? error.kind : "transient";
        const tries = kind === "network" ? retry.networkAttempts : kind === "rate-limited" || kind === "transient" ? retry.attempts : 1;
        if (attempt >= tries) throw error;
        const backoff = Math.min(retry.maxMs, retry.baseMs * 2 ** (attempt - 1));
        const asked = error instanceof StoreError ? error.retryAfterMs : null;
        await deps.sleep(Math.max(backoff, asked ?? 0));
      }
    }
  };

  const fail = (pathname: string, stage: Failure["stage"], error: unknown): void => {
    const message = deps.redact(messageOf(error));
    if (error instanceof StoreError && error.kind === "fatal") stopped ??= message;
    networkFailures = error instanceof StoreError && error.kind === "network" ? networkFailures + 1 : 0;
    if (networkFailures >= NETWORK_FAILURES_TO_STOP) {
      stopped ??= `the network failed ${networkFailures} files in a row (the last: ${message}): check the connection, then run this again; the journal keeps what was done`;
    }
    failures.push({ pathname, stage, message });
    deps.log(`  failed (${stage}): ${pathname}: ${message}`);
  };

  // The store, page by page.
  const blobs = new Map<string, StoreBlob>();
  let listed = true;
  try {
    let cursor: string | undefined;
    do {
      const page = await request("advanced", () => deps.client.list(cursor));
      for (const blob of page.blobs) {
        blobs.set(blob.pathname, blob);
        seeUrl(blob.url);
      }
      if (page.hasMore && (page.cursor ?? "") === "") {
        throw new StoreError("fatal", "the store's listing says it holds more files but gives no cursor to them: the listing is incomplete, so nothing was compared");
      }
      cursor = page.hasMore ? page.cursor : undefined;
    } while (cursor !== undefined);
  } catch (error) {
    listed = false;
    fail("(the store)", "list", error);
  }

  const entries = new Map(manifest.files.map((entry) => [storePathname(entry.path), entry]));
  const extras = [...blobs.values()].filter((blob) => !entries.has(blob.pathname)).map((blob) => ({ pathname: blob.pathname, size: blob.size }));
  const journal = lastEvents(listed ? await deps.journal.read() : []);
  const missing: ManifestEntry[] = [];
  const toVerify: { readonly entry: ManifestEntry; readonly blob: StoreBlob }[] = [];
  let verifiedBefore = 0;
  let notReadBack = 0;
  for (const [pathname, entry] of listed ? entries : new Map<string, ManifestEntry>()) {
    const blob = blobs.get(pathname);
    if (blob === undefined) {
      missing.push(entry);
      continue;
    }
    if (blob.size !== entry.bytes) {
      conflicts.push({ pathname, listBytes: entry.bytes, storeBytes: blob.size, reason: "size" });
      continue;
    }
    const last = journal.get(pathname);
    const pending = last !== undefined && last.sha256 === entry.sha256 && last.event !== "verified";
    const verified = last !== undefined && last.sha256 === entry.sha256 && last.event === "verified" && last.etag === blob.etag;
    if (options.verifyAll || pending) toVerify.push({ entry, blob });
    else if (verified) verifiedBefore += 1;
    else notReadBack += 1;
  }

  const uploaded: ManifestEntry[] = [];
  const verified: ManifestEntry[] = [];
  const at = (): string => new Date(deps.now()).toISOString();

  /**
   * Reads a file of the store back, once, at its public address: its bytes against the list's size and SHA-256, then the
   * type and the cache rule of the same answer. `etag` is the store's own, from its listing or from the upload, which the
   * journal keeps so that a later listing can tell the file unchanged.
   */
  const verify = async (entry: ManifestEntry, pathname: string, url: string, etag: string | undefined): Promise<boolean> => {
    try {
      const read = await request("simple", () => deps.client.read(url));
      seeUrl(url);
      if (read.bytes.length !== entry.bytes || sha256(read.bytes) !== entry.sha256) {
        conflicts.push({ pathname, listBytes: entry.bytes, storeBytes: read.bytes.length, reason: read.bytes.length === entry.bytes ? "content" : "size" });
        deps.log(`  differs: ${pathname}: the store's bytes are not the list's`);
        return false;
      }
      const type = contentTypeOf(entry.path);
      const served = read.contentType ?? "no type";
      if (type !== null && served.split(";")[0]?.trim().toLowerCase() !== type) throw new Error(`the store serves it as ${served}, not ${type}`);
      const cache = read.cacheControl ?? "no cache rule";
      if (!cache.includes(`max-age=${CACHE_SECONDS}`)) notes.push(`${pathname}: the store serves it with "${cache}", not max-age=${CACHE_SECONDS}`);
      await deps.journal.append({ event: "verified", pathname, sha256: entry.sha256, ...(etag === undefined ? {} : { etag }), at: at() });
      verified.push(entry);
      networkFailures = 0;
      return true;
    } catch (error) {
      fail(pathname, "verify", error);
      return false;
    }
  };

  /** Sends one file and reads it back; `overwrite` for a conflict the owner asked to replace. */
  const upload = async (entry: ManifestEntry, overwrite: boolean): Promise<void> => {
    const pathname = storePathname(entry.path);
    let bytes: Uint8Array;
    try {
      bytes = await deps.readFile(entry.path);
      if (bytes.length !== entry.bytes || sha256(bytes) !== entry.sha256) throw new Error("the file on disk is no longer the list's: run npm run media:manifest, then upload again");
    } catch (error) {
      fail(pathname, "read", error);
      return;
    }
    const contentType = contentTypeOf(entry.path);
    if (contentType === null) {
      fail(pathname, "upload", new Error("a kind of file the store is not sent"));
      return;
    }
    let result: { readonly url: string; readonly etag: string };
    try {
      await deps.journal.append({ event: "begun", pathname, sha256: entry.sha256, at: at() });
      result = await request("advanced", () => deps.client.put(pathname, bytes, { contentType, allowOverwrite: overwrite, cacheControlMaxAge: CACHE_SECONDS }));
      seeUrl(result.url);
      await deps.journal.append({ event: "uploaded", pathname, sha256: entry.sha256, etag: result.etag, at: at() });
      uploaded.push(entry);
    } catch (error) {
      // Another run put it meanwhile: it is read back like any file the store holds, at the store's address for it.
      if (error instanceof StoreError && error.kind === "exists") {
        if (baseUrl === null) fail(pathname, "verify", new Error("another run put it meanwhile, and the store's address is not known yet: run this again to read it back"));
        else await verify(entry, pathname, `${baseUrl}/${pathname}`, undefined);
        return;
      }
      fail(pathname, "upload", error);
      return;
    }
    await verify(entry, pathname, result.url, result.etag);
  };

  deps.log(`media:upload: the store holds ${blobs.size} files; the list ${manifest.files.length}, of which ${missing.length} are not in the store`);

  // What the run will send, or, for a dry run, what an upload would: its listing, a put and a read of each file it sends
  // (the store's files of another size, too, with --overwrite-changed), and a read of each file left to read back.
  const listCalls = used.advanced;
  const storeBytes = [...blobs.values()].reduce((sum, blob) => sum + blob.size, 0);
  const sizeConflicts = new Set(conflicts.map((conflict) => conflict.pathname));
  const sends = [...missing, ...(options.apply && options.overwriteChanged ? manifest.files.filter((entry) => sizeConflicts.has(storePathname(entry.path))) : [])];
  const planned: Operations = { advanced: listCalls + sends.length, simple: sends.length + toVerify.length };
  const replacedBytes = (entry: ManifestEntry): number => blobs.get(storePathname(entry.path))?.size ?? 0;
  const storageAfter = storeBytes + sends.reduce((sum, entry) => sum + entry.bytes - replacedBytes(entry), 0);
  const beyondHobby = listed ? beyondAllowances(planned, storageAfter, hobby) : [];
  // A run that sends or reads (an upload, or --verify-all) goes past a Hobby month only on the owner's word that the
  // account is on Pro: on Hobby, Vercel would block the store for 30 days, and the site's pictures with it.
  const thisRun: Operations = options.apply ? planned : { advanced: listCalls, simple: toVerify.length };
  const pastHobby = beyondAllowances(thisRun, options.apply ? storageAfter : 0, hobby);
  if (listed && pastHobby.length > 0 && options.plan !== "pro") {
    stopped = `this run would use ${count(thisRun.advanced)} advanced and ${count(thisRun.simple)} simple operations${options.apply ? ` and leave ${megabytes(storageAfter)} in the store` : ""}, past a Hobby account's ${pastHobby.join(" and ")} for a month (${count(hobby.advanced)} advanced, ${count(hobby.simple)} simple, ${megabytes(hobby.storageBytes)}), and Vercel blocks a store for 30 days past them: if the account is on Pro, run it again with --plan=pro; nothing was sent or read`;
    deps.log(`  stopped: ${stopped}`);
  }

  await eachLimited(toVerify, options.concurrency, ({ entry, blob }) => verify(entry, blob.pathname, blob.url, blob.etag).then(() => undefined), () => stopped !== null);
  if (options.apply && stopped === null) {
    const replaced = options.overwriteChanged ? manifest.files.filter((entry) => conflicts.some((conflict) => conflict.pathname === storePathname(entry.path))) : [];
    const overwriting = new Set(replaced.map((entry) => storePathname(entry.path)));
    if (overwriting.size > 0) conflicts.splice(0, conflicts.length, ...conflicts.filter((conflict) => !overwriting.has(conflict.pathname)));
    const jobs = [...missing.map((entry) => ({ entry, overwrite: false })), ...replaced.map((entry) => ({ entry, overwrite: true }))];
    let done = 0;
    const send = async ({ entry, overwrite }: (typeof jobs)[number]): Promise<void> => {
      await upload(entry, overwrite);
      done += 1;
      if (done % 100 === 0 || done === jobs.length) deps.log(`  ${done} of ${jobs.length} sent`);
    };
    // The first file goes alone: an answer that holds for the whole store (a private store, a refused token) then stops
    // the run before a second file is sent, rather than after a file of each request at a time.
    await eachLimited(jobs.slice(0, 1), 1, send, () => stopped !== null);
    await eachLimited(jobs.slice(1), options.concurrency, send, () => stopped !== null);
  }

  const total = (list: readonly ManifestEntry[]) => ({ files: list.length, bytes: list.reduce((sum, entry) => sum + entry.bytes, 0) });
  return {
    mode: options.apply ? "apply" : "dry-run",
    plan: options.plan,
    operations: { used: { ...used }, planned },
    storage: { listed: storeBytes, after: storageAfter },
    beyondHobby,
    list: total(manifest.files),
    store: { listed, blobs: blobs.size, bytes: storeBytes, baseUrl },
    missing: total(missing),
    uploaded: total(uploaded),
    verified: total(verified),
    present: { verifiedBefore, notReadBack },
    conflicts: [...conflicts].sort((a, b) => (a.pathname < b.pathname ? -1 : 1)),
    failures,
    extras: extras.sort((a, b) => (a.pathname < b.pathname ? -1 : 1)),
    notes,
    stopped,
  };
}

/** The run's outcome as an exit code: 0 when all is well, 2 when the store holds files that differ from the list, 1 on any failure. */
export function exitCodeOf(report: UploadReport): number {
  if (report.failures.length > 0 || report.stopped !== null || !report.store.listed) return 1;
  return report.conflicts.length > 0 ? 2 : 0;
}

/** The report in a few lines, for the terminal and the summary file. */
export function summaryLines(report: UploadReport): string[] {
  const dry = report.mode === "dry-run";
  const lines = [
    `media:upload, ${dry ? "dry run: nothing was uploaded" : "upload"}`,
    `  the picture list: ${count(report.list.files)} files, ${megabytes(report.list.bytes)}`,
    report.store.listed ? `  the store: ${count(report.store.blobs)} files, ${megabytes(report.store.bytes)}` : "  the store: could not be listed",
    `  not in the store when the run began: ${count(report.missing.files)} files, ${megabytes(report.missing.bytes)}${dry && report.missing.files > 0 ? " (an upload would send them)" : ""}`,
    `  Vercel Blob operations this run used: ${count(report.operations.used.advanced)} advanced (list, put), ${count(report.operations.used.simple)} simple (reads)`,
    `  ${dry ? "an upload of what the store lacks would use" : "this run planned"}: ${count(report.operations.planned.advanced)} advanced and ${count(report.operations.planned.simple)} simple operations; the store would then hold ${megabytes(report.storage.after)}`,
    `  a Hobby account includes ${count(HOBBY_MONTH.advanced)} advanced and ${count(HOBBY_MONTH.simple)} simple operations a month and ${megabytes(HOBBY_MONTH.storageBytes)} of storage; past any of them Vercel blocks the store for 30 days`,
  ];
  if (report.beyondHobby.length > 0) {
    lines.push(
      report.plan === "pro"
        ? `  past a Hobby month (${report.beyondHobby.join(", ")}): the account was stated to be on Pro (--plan=pro)`
        : `  Warning: ${dry ? "an upload" : "this run"} would go past a Hobby account's ${report.beyondHobby.join(" and ")} for a month. Upload only if the account is on Pro, and say so with --plan=pro.`,
    );
  }
  if (!dry) lines.push(`  uploaded: ${count(report.uploaded.files)} files, ${megabytes(report.uploaded.bytes)}`);
  lines.push(`  read back and found the list's: ${count(report.verified.files)} files`);
  lines.push(`  in the store already: ${count(report.present.verifiedBefore)} read back by an earlier run, ${count(report.present.notReadBack)} compared by size only, not read back (npm run media:upload -- --verify-all reads them)`);
  lines.push(`  in the store and different from the list (never replaced without --overwrite-changed): ${count(report.conflicts.length)}`);
  for (const conflict of report.conflicts.slice(0, 20)) lines.push(`    ${conflict.pathname}: ${conflict.reason === "size" ? `${conflict.storeBytes} bytes in the store, ${conflict.listBytes} in the list` : "other bytes than the list's"}`);
  lines.push(`  failed: ${count(report.failures.length)}`);
  for (const failure of report.failures.slice(0, 20)) lines.push(`    ${failure.pathname} (${failure.stage}): ${failure.message}`);
  lines.push(`  in the store and not in the list (never deleted): ${count(report.extras.length)}`);
  for (const extra of report.extras.slice(0, 20)) lines.push(`    ${extra.pathname}`);
  lines.push(
    report.store.baseUrl === null
      ? "  the store's address: not known until the store holds a file"
      : `  the store's address, the value of MEDIA_BASE_URL: ${report.store.baseUrl}`,
  );
  if (report.stopped !== null) lines.push(`  stopped: ${report.stopped}`);
  return lines;
}
