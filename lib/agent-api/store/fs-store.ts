// The agent API's store on this machine's disk (store/types.ts): content/, public/media/ and the data folder, each a
// FileArea whose every path is resolved by safe-path.ts. Writes go to a hidden temporary file beside the target, flushed,
// then renamed into place, so a reader sees the old file or the new one and never a half-written one (the site's reader
// skips hidden files). The store reads and writes public/ under public/media/ only, and sees the rest of public/ through
// the site's own reader (publicFiles). Each folder is resolved through realpath when the store is made: on the owner's
// server content/ and public/media are links from each release to a shared folder outside it, and those links, at those
// two places only, are followed; a link anywhere below them is not. The data folder
// must lie outside content/ and public/, and the media folder outside content/ and the data folder, holding neither of
// them, nor public/.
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

/** The one folder of public/ the store reads and writes: the records name its files /media/…. */
const MEDIA_FOLDER = "media";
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

function fileArea(root: string): FileArea {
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
      const file = await resolveInside(root, path);
      await mkdir(dirname(file), { recursive: true });
      // The folders just made are checked again, so that none of them was a link put there meanwhile.
      await resolveInside(root, path);
      await writeAtomic(file, bytes);
    },
    async append(path, bytes) {
      const file = await resolveInside(root, path);
      await mkdir(dirname(file), { recursive: true });
      await resolveInside(root, path);
      await appendFile(file, bytes);
    },
    async remove(path) {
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
      segmentsOf(folder);
      await rm(await resolveInside(root, folder), { recursive: true, force: true });
    },
    async rename(from, to) {
      const [source, target] = await Promise.all([resolveInside(root, from), resolveInside(root, to)]);
      const taken = await lstat(target).then(
        () => true,
        (error: unknown) => (code(error) === "ENOENT" ? false : Promise.reject(error)),
      );
      if (taken) throw new Error(`fs-store: ${to} exists already`);
      await renameIntoPlace(source, target);
    },
    async stamps(folder, file) {
      // The folder is checked as every path is; each entry is a folder as the listing saw it, and its file is not
      // followed if it is a link. A stamp only decides whether a record is read again, and every read is checked whole.
      segmentsOf(file);
      const dir = folder === "" ? root : await resolveInside(root, folder);
      const entries = await readdir(dir, { withFileTypes: true }).catch((error: unknown) => (code(error) === "ENOENT" ? [] : Promise.reject(error)));
      const folders = entries.filter((entry) => entry.isDirectory() && !entry.name.startsWith("."));
      const stamped = await Promise.all(
        folders.map(async (entry) => {
          const info = await lstat(join(dir, entry.name, file), { bigint: true }).catch((error: unknown) => (code(error) === "ENOENT" ? null : Promise.reject(error)));
          return info !== null && info.isFile() ? ([entry.name, `${info.dev}:${info.ino}:${info.size}:${info.mtimeNs}`] as const) : null;
        }),
      );
      return new Map(stamped.filter((pair) => pair !== null));
    },
    async children(folder) {
      const dir = folder === "" ? root : await resolveInside(root, folder);
      const entries = await readdir(dir, { withFileTypes: true }).catch((error: unknown) => (code(error) === "ENOENT" ? [] : Promise.reject(error)));
      return entries
        .filter((entry) => !entry.isSymbolicLink() && !entry.name.startsWith("."))
        .map((entry) => entry.name)
        .sort();
    },
  };
}

/**
 * public/media/ as an area of its own, over the folder it was resolved to: paths are public/'s ("media/a/b/c.webp"), and
 * any path outside media/ is refused, for reading as for writing. public/ as a whole is seen through publicFiles alone.
 */
function mediaArea(publicRoot: string, mediaRoot: string): MediaArea {
  const area = fileArea(mediaRoot);
  const inMedia = (path: string): string => {
    if (!path.startsWith(`${MEDIA_FOLDER}/`)) throw new UnsafePathError("the store reads and writes no file of public/ outside media/");
    return path.slice(MEDIA_FOLDER.length + 1);
  };
  return {
    read: async (path) => area.read(inMedia(path)),
    write: async (path, bytes) => area.write(inMedia(path), bytes),
    append: async (path, bytes) => area.append(inMedia(path), bytes),
    remove: async (path) => area.remove(inMedia(path)),
    size: async (path) => area.size(inMedia(path)),
    list: async (folder) => (await area.list(folder === "" || folder === MEDIA_FOLDER ? "" : inMedia(folder))).map((path) => `${MEDIA_FOLDER}/${path}`),
    removeFolder: async (folder) => area.removeFolder(inMedia(folder)),
    rename: async (from, to) => area.rename(inMedia(from), inMedia(to)),
    children: async (folder) => area.children(folder === "" || folder === MEDIA_FOLDER ? "" : inMedia(folder)),
    stamps: async (folder, file) => area.stamps(folder === "" || folder === MEDIA_FOLDER ? "" : inMedia(folder), file),
    publicFiles: () => diskPublicFiles(publicRoot),
  };
}

function isInside(parent: string, child: string): boolean {
  return child === parent || child.startsWith(`${parent}${sep}`);
}

function overlap(one: string, other: string): boolean {
  return isInside(one, other) || isInside(other, one);
}

/**
 * The store over its folders, each resolved to its real path: content/, public/, public/media/ (made when public/ has
 * none) and the data folder (made when missing).
 */
export async function createFsStore(options: FsStoreOptions): Promise<AgentStore> {
  await mkdir(options.dataDir, { recursive: true });
  const [contentRoot, publicRoot, dataRoot] = await Promise.all([realpath(options.contentDir), realpath(options.publicDir), realpath(options.dataDir)]);
  if ([contentRoot, publicRoot].some((root) => overlap(root, dataRoot))) {
    throw new Error("fs-store: the agent data folder must lie outside content/ and public/");
  }
  await mkdir(/*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ publicRoot, MEDIA_FOLDER), { recursive: true });
  const mediaRoot = await realpath(/*turbopackIgnore: true*/ join(/*turbopackIgnore: true*/ publicRoot, MEDIA_FOLDER));
  if (overlap(mediaRoot, contentRoot) || overlap(mediaRoot, dataRoot) || isInside(mediaRoot, publicRoot)) {
    throw new Error("fs-store: the media folder (public/media, or the folder it links to) must lie outside content/ and the agent data folder, hold neither, and not hold public/");
  }
  const content: ContentArea = { ...fileArea(contentRoot), snapshot: () => readContentDir(contentRoot) };
  const media = mediaArea(publicRoot, mediaRoot);
  const lockFile = join(dataRoot, "lock");
  return {
    content,
    media,
    data: fileArea(dataRoot),
    withLock: (task) => withLock(lockFile, task, { waitMs: options.lockWaitMs ?? LOCK_WAIT_MS, staleMs: LOCK_STALE_MS }),
  };
}
