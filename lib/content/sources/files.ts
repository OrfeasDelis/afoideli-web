// The disk side of the JSON adapter and of `npm run content:check`: content/** read into a map of POSIX paths to
// parsed JSON, and public/ seen through the PublicFiles interface of integrity rule 4 (integrity/files.ts). Hidden
// files and folders (.DS_Store, .drafts) are skipped; a file that is not valid JSON is kept as InvalidJson, so the
// problem names it. At most READ_CONCURRENCY files are open at once (bounded.ts): a Vercel function has about 1,024
// file descriptors for every request of its instance, and content/ holds more files than that.
import { closeSync, existsSync, openSync, readSync, statSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";
import type { PublicFiles } from "../integrity/files.ts";
import { mapBounded, READ_CONCURRENCY } from "./bounded.ts";
import { imageSize } from "./image-size.ts";
import type { PixelSize } from "./image-size.ts";
import { InvalidJson } from "./load.ts";
import type { ContentFiles } from "./load.ts";

/** Header bytes read for the pixel size; a JPEG whose frame header lies further in is read whole. */
const HEAD_BYTES = 512 * 1024;

export class ContentFolderMissing extends Error {
  readonly dir: string;

  constructor(dir: string) {
    super(`no content folder at ${dir}`);
    this.name = "ContentFolderMissing";
    this.dir = dir;
  }
}

function isDirectory(path: string): boolean {
  return existsSync(path) && statSync(path).isDirectory();
}

function toPosix(path: string): string {
  return path.split(sep).join("/");
}

/** A file's text: node:fs, unless a test gives another reader. */
export type ReadText = (file: string) => Promise<string>;

const readText: ReadText = (file) => readFile(file, "utf8");

async function parse(file: string, read: ReadText): Promise<unknown> {
  const text = (await read(file)).replace(/^﻿/, "");
  try {
    return JSON.parse(text) as unknown;
  } catch (error) {
    return new InvalidJson(error instanceof Error ? error.message : String(error));
  }
}

/**
 * Every file under `dir` by its POSIX path relative to `dir`; JSON files parsed, other files as null. Read
 * READ_CONCURRENCY at a time, never all at once.
 */
export async function readContentDir(dir: string, read: ReadText = readText): Promise<ContentFiles> {
  if (!isDirectory(dir)) throw new ContentFolderMissing(dir);
  const entries = await readdir(dir, { recursive: true, withFileTypes: true });
  const files = entries
    .filter((entry) => entry.isFile())
    .map((entry) => toPosix(relative(dir, join(entry.parentPath, entry.name))))
    .filter((path) => !path.split("/").some((segment) => segment.startsWith(".")))
    .sort();
  const values = await mapBounded(files, READ_CONCURRENCY, (path) => (path.endsWith(".json") ? parse(join(dir, path), read) : Promise.resolve(null)));
  return Object.fromEntries(files.map((path, i) => [path, values[i]]));
}

function readHead(file: string, length: number): Uint8Array {
  const handle = openSync(file, "r");
  try {
    const buffer = Buffer.alloc(length);
    const read = readSync(handle, buffer, 0, length, 0);
    return buffer.subarray(0, read);
  } finally {
    closeSync(handle);
  }
}

/** public/ on disk. A path that leaves public/ (through ..) names no file. */
export function diskPublicFiles(publicDir: string): PublicFiles {
  const root = resolve(publicDir);
  const locate = (publicPath: string): string | null => {
    const target = resolve(root, `.${publicPath}`);
    if (!target.startsWith(`${root}${sep}`)) return null;
    return existsSync(/*turbopackIgnore: true*/ target) && statSync(/*turbopackIgnore: true*/ target).isFile() ? target : null;
  };
  return {
    size(publicPath) {
      const file = locate(publicPath);
      return file === null ? null : statSync(/*turbopackIgnore: true*/ file).size;
    },
    dimensions(publicPath): PixelSize | null {
      const file = locate(publicPath);
      if (file === null) return null;
      const size = statSync(/*turbopackIgnore: true*/ file).size;
      const head = readHead(file, Math.min(size, HEAD_BYTES));
      return imageSize(head) ?? (size > HEAD_BYTES ? imageSize(readHead(file, size)) : null);
    },
  };
}
