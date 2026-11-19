// The agent API's store on this machine's disk (store/types.ts): content/, public/ and the data folder, each a FileArea
// whose every path is resolved by safe-path.ts. Writes go to a hidden temporary file beside the target, flushed, then
// renamed into place, so a reader sees the old file or the new one and never a half-written one (the site's reader skips
// hidden files). public/ is written under public/media/ only. The data folder must lie outside content/ and public/.
import { randomBytes } from "node:crypto";
import { appendFile, lstat, mkdir, open, readdir, readFile, realpath, rename, rm, rmdir } from "node:fs/promises";
import { basename, dirname, join, relative, sep } from "node:path";
import { diskPublicFiles, readContentDir } from "../../content/sources/files.ts";
import { LOCK_STALE_MS, LOCK_WAIT_MS } from "../limits.ts";
import { withLock } from "./lock.ts";
import { resolveInside, segmentsOf, UnsafePathError } from "./safe-path.ts";
import type { AgentStore, ContentArea, FileArea, MediaArea } from "./types.ts";

export interface FsStoreOptions {
  readonly contentDir: string;
  readonly publicDir: string;
  readonly dataDir: string;
  readonly lockWaitMs?: number;
}

/** The one folder of public/ the store writes to. */
const WRITABLE_MEDIA = "media/";
/** A rename that another process holds the target open for (Windows) is tried again this many times. */
const RENAME_TRIES = 5;
const RENAME_RETRY_MS = 40;

const sleep = (ms: number): Promise<void> => new Promise((done) => setTimeout(done, ms));

function code(error: unknown): unknown {
  return typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
}

function toPosix(path: string): string {
  return path.split(sep).join("/");
}

async function renameIntoPlace(from: string, to: string): Promise<void> {
  for (let attempt = 1; ; attempt += 1) {
    try {
      await rename(from, to);
      return;
    } catch (error) {
      const busy = code(error) === "EPERM" || code(error) === "EBUSY" || code(error) === "EACCES";
      if (!busy || attempt >= RENAME_TRIES) throw error;
      await sleep(RENAME_RETRY_MS * attempt);
    }
  }
}

/** Writes the file whole: a hidden temporary file beside it, flushed to disk, renamed into place. */
export async function writeAtomic(file: string, bytes: Uint8Array): Promise<void> {
  const temp = join(dirname(file), `.${basename(file)}.${randomBytes(6).toString("hex")}.tmp`);
  const handle = await open(temp, "wx");
  try {
    await handle.writeFile(bytes);
    await handle.sync();
  } finally {
    await handle.close();
  }
  try {
    await renameIntoPlace(temp, file);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

/** Removes empty folders from `folder` up to, not including, `root`. */
async function pruneEmpty(root: string, folder: string): Promise<void> {
  for (let current = folder; current.startsWith(`${root}${sep}`); current = dirname(current)) {
    try {
      await rmdir(current);
    } catch {
      return;
    }
  }
}

function fileArea(root: string, canWrite: (path: string) => boolean = () => true): FileArea {
  const writable = (path: string): void => {
    if (!canWrite(path)) throw new UnsafePathError("the store writes no file there");
  };
  return {
    async read(path) {
      const file = await resolveInside(root, path);
      try {
        return new Uint8Array(await readFile(file));
      } catch (error) {
        if (code(error) === "ENOENT") return null;
        throw error;
      }
    },
    async write(path, bytes) {
      writable(path);
      const file = await resolveInside(root, path);
      await mkdir(dirname(file), { recursive: true });
      // The folders just made are checked again, so that none of them was a link put there meanwhile.
      await resolveInside(root, path);
      await writeAtomic(file, bytes);
    },
    async append(path, bytes) {
      writable(path);
      const file = await resolveInside(root, path);
      await mkdir(dirname(file), { recursive: true });
      await resolveInside(root, path);
      await appendFile(file, bytes);
    },
    async remove(path) {
      writable(path);
      const file = await resolveInside(root, path);
      await rm(file, { force: true });
      await pruneEmpty(root, dirname(file));
    },
    async size(path) {
      const file = await resolveInside(root, path);
      const info = await lstat(file).catch((error: unknown) => (code(error) === "ENOENT" ? null : Promise.reject(error)));
      return info !== null && info.isFile() ? info.size : null;
    },
    async list(folder) {
      const dir = folder === "" ? root : await resolveInside(root, folder);
      const entries = await readdir(dir, { recursive: true, withFileTypes: true }).catch((error: unknown) =>
        code(error) === "ENOENT" ? [] : Promise.reject(error),
      );
      return entries
        .filter((entry) => entry.isFile())
        .map((entry) => toPosix(relative(root, join(entry.parentPath, entry.name))))
        .filter((path) => !path.split("/").some((segment) => segment.startsWith(".")))
        .sort();
    },
    async removeFolder(folder) {
      writable(`${folder}/`);
      segmentsOf(folder);
      await rm(await resolveInside(root, folder), { recursive: true, force: true });
    },
  };
}

function isInside(parent: string, child: string): boolean {
  return child === parent || child.startsWith(`${parent}${sep}`);
}

/** The store over the three folders, each resolved to its real path; the data folder is created when missing. */
export async function createFsStore(options: FsStoreOptions): Promise<AgentStore> {
  await mkdir(options.dataDir, { recursive: true });
  const [contentRoot, publicRoot, dataRoot] = await Promise.all([realpath(options.contentDir), realpath(options.publicDir), realpath(options.dataDir)]);
  if ([contentRoot, publicRoot].some((root) => isInside(root, dataRoot) || isInside(dataRoot, root))) {
    throw new Error("fs-store: the agent data folder must lie outside content/ and public/");
  }
  const content: ContentArea = { ...fileArea(contentRoot), snapshot: () => readContentDir(contentRoot) };
  const media: MediaArea = { ...fileArea(publicRoot, (path) => path.startsWith(WRITABLE_MEDIA)), publicFiles: () => diskPublicFiles(publicRoot) };
  const lockFile = join(dataRoot, "lock");
  return {
    content,
    media,
    data: fileArea(dataRoot),
    withLock: (task) => withLock(lockFile, task, { waitMs: options.lockWaitMs ?? LOCK_WAIT_MS, staleMs: LOCK_STALE_MS }),
  };
}
