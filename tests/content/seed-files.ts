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

/** Reads content/; throws when the folder is missing, or with every problem when a file fails its schema. */
export async function readSeed(): Promise<Seed> {
  const files = await readContentDir(CONTENT_DIR);
  const { content, problems } = checkContent(files, { publicFiles: diskPublicFiles(PUBLIC_DIR) });
  if (content === null) throw new ContentError(problems);
  return { files, problems, content };
}
