// Every file the agent API reads or writes is named by a relative POSIX path inside one of its roots (content/, public/,
// the data folder) and resolved here. A path that is empty or absolute, or holds a backslash, a colon (a drive, or an
// NTFS stream), an empty, "." or ".." segment, a NUL, any character outside letters, digits, ".", "_" and "-", or a name
// Windows keeps for a device, is refused before it reaches the file system. The resolved target must lie inside the root
// (as diskPublicFiles in lib/content/sources/files.ts checks), and no existing folder on the way, nor the target itself,
// may be a symbolic link or a junction (lstat reports both as links): a link placed in a folder cannot carry a read or a
// write outside it. The root itself is resolved once, through realpath, when the store is created.
import { lstat } from "node:fs/promises";
import { join, resolve, sep } from "node:path";

export class UnsafePathError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnsafePathError";
  }
}

const SEGMENT = /^[A-Za-z0-9._-]+$/u;
/** Names Windows keeps for devices, with or without an extension, in any case. */
const DEVICE = /^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\..*)?$/iu;

/** The segments of a relative path, each checked; throws UnsafePathError for any other path. */
export function segmentsOf(relativePath: string): readonly string[] {
  if (relativePath === "") throw new UnsafePathError("the path is empty");
  const segments = relativePath.split("/");
  for (const segment of segments) {
    if (!SEGMENT.test(segment) || segment === "." || segment === ".." || DEVICE.test(segment)) {
      throw new UnsafePathError("the path holds a segment that is not a plain file or folder name");
    }
  }
  return segments;
}

function isMissing(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "ENOENT";
}

/** The absolute path of `relativePath` inside `root`, after checking that no existing part of it is a link. */
export async function resolveInside(root: string, relativePath: string): Promise<string> {
  const segments = segmentsOf(relativePath);
  const target = resolve(root, ...segments);
  if (!target.startsWith(`${root}${sep}`)) throw new UnsafePathError("the path leaves its folder");
  let current = root;
  for (const segment of segments) {
    current = join(current, segment);
    let stat;
    try {
      stat = await lstat(current);
    } catch (error) {
      if (isMissing(error)) return target;
      throw error;
    }
    if (stat.isSymbolicLink()) throw new UnsafePathError("the path passes through a link");
  }
  return target;
}
