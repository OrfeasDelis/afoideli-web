// The seed content of SITE_PLAN.md 2.10 as the seed tests read it: every file under the project's content/ folder,
// read by the JSON adapter's own reader and checked as `npm run content:check` checks it (review stage, public/ on disk).
import { join } from "node:path";
import { ContentError } from "@/lib/content/problems";
import type { Problem } from "@/lib/content/problems";
import type { ContentSet } from "@/lib/content/source";
import { diskPublicFiles, readContentDir } from "@/lib/content/sources/files";
import { checkContent } from "@/lib/content/sources/load";
import type { ContentFiles } from "@/lib/content/sources/load";

export const ROOT = join(import.meta.dirname, "..", "..");
export const CONTENT_DIR = join(ROOT, "content");
export const PUBLIC_DIR = join(ROOT, "public");

export interface Seed {
  /** Content-relative POSIX path -> parsed JSON, as content/ holds it. */
  readonly files: ContentFiles;
  /** What the integrity pass found; the seed tests expect none. */
  readonly problems: readonly Problem[];
  /** The validated, typed content set. */
  readonly content: ContentSet;
}

/** The folders whose seed records are all placeholders (SITE_PLAN.md 2.10). */
const PLACEHOLDER_FOLDERS = /^(?:brands|collections|products|moodboard|pages)\//;

/**
 * A record in those folders with any status but placeholder is real content (a reviewed record with a named source). It
 * is checked by `npm run content:check` on the whole folder, and it is not seed: the seed tests describe the seed alone.
 */
function isSeedFile(file: string, data: unknown): boolean {
  if (!PLACEHOLDER_FOLDERS.test(file)) return true;
  return typeof data === "object" && data !== null && "status" in data && data.status === "placeholder";
}

/** Reads the seed from content/; throws when the folder is missing, or with every problem when a file fails its schema. */
export async function readSeed(): Promise<Seed> {
  const everything = await readContentDir(CONTENT_DIR);
  const files = Object.fromEntries(Object.entries(everything).filter(([file, data]) => isSeedFile(file, data)));
  const { content, problems } = checkContent(files, { publicFiles: diskPublicFiles(PUBLIC_DIR) });
  if (content === null) throw new ContentError(problems);
  return { files, problems, content };
}
