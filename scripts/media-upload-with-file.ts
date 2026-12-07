// upload-images.bat's way in to npm run media:upload: the store's token read from the file the owner keeps outside the
// repository (scripts/lib/media/token-file.ts reads it as Notepad may have written it), put in this process's
// environment as BLOB_READ_WRITE_TOKEN, where scripts/media-upload.ts reads it, and nowhere else: not in an argument,
// not on the screen, not in a file. A file inside the repository is refused, since it could end up in a commit, as is
// a file with no usable token; neither message repeats a line of the file.
//
// Usage: node scripts/media-upload-with-file.ts <token file> [the arguments of npm run media:upload]
import { readFileSync, realpathSync } from "node:fs";
import { join, posix, win32 } from "node:path";
import { pathToFileURL } from "node:url";
import { decodeTokenFile, maskTokens, tokenFromText } from "./lib/media/token-file.ts";
import { main as upload } from "./media-upload.ts";

export const ROOT = join(import.meta.dirname, "..");

const USAGE = "usage: node scripts/media-upload-with-file.ts <token file> [the arguments of npm run media:upload]";

/**
 * Whether a path lies in a folder, by their real paths (links followed; letter case ignored on Windows). A name that
 * merely begins with two dots ("..blob.env.txt") is inside: only ".." itself, or ".." and a separator, leads out.
 */
export function isInside(folder: string, path: string, platform: NodeJS.Platform = process.platform): boolean {
  const paths = platform === "win32" ? win32 : posix;
  const fold = (value: string): string => (platform === "win32" ? value.toLowerCase() : value);
  const rel = paths.relative(fold(folder), fold(path));
  const out = rel === ".." || rel.startsWith(`..${paths.sep}`) || paths.isAbsolute(rel);
  return !out;
}

export interface WithFileDeps {
  readonly root: string;
  readonly upload: (argv: readonly string[]) => Promise<number>;
  readonly err: (line: string) => void;
  /** The environment the upload reads its token from: this process's. */
  readonly env: Record<string, string | undefined>;
}

export const PROJECT_DEPS: WithFileDeps = { root: ROOT, upload: (argv) => upload(argv), err: (line) => console.error(line), env: process.env };

export async function main(argv: readonly string[] = process.argv.slice(2), deps: WithFileDeps = PROJECT_DEPS): Promise<number> {
  const [file, ...rest] = argv;
  // The file's name as messages repeat it: a token pasted in its place by mistake is not shown.
  const named = maskTokens(file ?? "");
  if (file === undefined || file.startsWith("--")) {
    deps.err(`media:upload: name the token file first\n${USAGE}`);
    return 1;
  }
  let real: string;
  try {
    // The system's own resolution: on Windows it also spells out a short 8.3 name (AFOIDE~1) in full.
    real = realpathSync.native(file);
  } catch {
    deps.err(`media:upload: no token file at ${named}: put the line BLOB_READ_WRITE_TOKEN=<the token> in a file outside this folder, and name it`);
    return 1;
  }
  if (isInside(realpathSync.native(deps.root), real)) {
    deps.err(`media:upload: the token file ${named} is inside the project's folder, where it could reach a commit: move it out of the folder, then name it again`);
    return 1;
  }
  let text: string;
  try {
    text = decodeTokenFile(readFileSync(real));
  } catch {
    deps.err(`media:upload: the token file ${named} cannot be read`);
    return 1;
  }
  const result = tokenFromText(text);
  if (!result.ok) {
    deps.err(`media:upload: ${named}: ${result.problem}`);
    return 1;
  }
  deps.env.BLOB_READ_WRITE_TOKEN = result.token;
  return deps.upload(rest);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
