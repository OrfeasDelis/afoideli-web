// The placeholder seed as the seed tests read it: records that exercise each state of the page templates, all of
// status placeholder (three brands, six collections, eighteen products, eight pages and four stories), kept as test
// fixtures under tests/fixtures/seed/, out of the served content. The seed is they and the site's own files under
// content/ (the site, its navigation and redirects, the taxonomy and the showrooms), read by the JSON adapter's own
// reader and checked as `npm run content:check` checks them (review stage, against the picture list).
import { join } from "node:path";
import { ContentError } from "@/lib/content/problems";
import type { Problem } from "@/lib/content/problems";
import type { ContentSet } from "@/lib/content/source";
import { readContentDir } from "@/lib/content/sources/files";
import { checkContent } from "@/lib/content/sources/load";
import type { ContentFiles } from "@/lib/content/sources/load";
import { mediaManifestFiles, readMediaManifest } from "@/lib/content/sources/media-manifest";

export const ROOT = join(import.meta.dirname, "..", "..");
export const CONTENT_DIR = join(ROOT, "content");
/** The picture list, which integrity rule 4 reads in place of public/. */
export const MANIFEST_FILE = join(ROOT, "generated", "media-manifest.json");
/** The seed's placeholder records, kept out of content/ so that the site serves none of them. */
export const SEED_DIR = join(ROOT, "tests", "fixtures", "seed");

export interface Seed {
  /** Content-relative POSIX path -> parsed JSON, as content/ holds it. */
  readonly files: ContentFiles;
  /** What the integrity pass found; the seed tests expect none. */
  readonly problems: readonly Problem[];
  /** The validated, typed content set. */
  readonly content: ContentSet;
}

/** The folders whose seed records are all placeholders. */
const PLACEHOLDER_FOLDERS = /^(?:brands|collections|products|moodboard|pages)\//;

/**
 * A record in those folders with any status but placeholder is real content (a reviewed record with a named source). It
 * is checked by `npm run content:check` on the whole folder, and it is not seed: the seed tests describe the seed alone.
 */
function isSeedFile(file: string, data: unknown): boolean {
  if (!PLACEHOLDER_FOLDERS.test(file)) return true;
  return typeof data === "object" && data !== null && "status" in data && data.status === "placeholder";
}

/** Reads the seed from its fixtures and content/; throws when a folder is missing, or with every problem when a file fails its schema. */
export async function readSeed(): Promise<Seed> {
  const everything = { ...(await readContentDir(CONTENT_DIR)), ...(await readContentDir(SEED_DIR)) };
  const files = Object.fromEntries(Object.entries(everything).filter(([file, data]) => isSeedFile(file, data)));
  const { content, problems } = checkContent(files, { publicFiles: mediaManifestFiles(await readMediaManifest(MANIFEST_FILE)) });
  if (content === null) throw new ContentError(problems);
  return { files, problems, content };
}
