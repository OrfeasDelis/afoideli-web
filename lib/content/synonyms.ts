// The search's synonyms (wave 8, BR-03): content/site/synonyms.json, which the owner edits, read as the taxonomy is read
// (taxonomy.ts): synchronously, once per server process for each content folder, checked against its schema, frozen. A
// change published to the folder shows from the next process, like every other record. content:check holds the file to its
// schema and to its rule (integrity/synonyms.ts); the file is optional, and without it the search has no synonyms. It
// imports nothing marked server-only and nothing of the file system's reader's own, so the search document can read it.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import * as z from "zod";
import type { Locale } from "./constants.ts";
import { deepFreeze, type DeepReadonly } from "./freeze.ts";
import { SynonymsSchema } from "./schemas/site.ts";
import { siteContentDir } from "./taxonomy.ts";

type Synonyms = DeepReadonly<z.output<typeof SynonymsSchema>>;

const FILE = join("site", "synonyms.json");
const NONE: Synonyms = deepFreeze({ el: [], en: [] });

/** The parsed file of each content folder read so far. */
const read = new Map<string, Synonyms>();

function load(contentDir: string): Synonyms {
  const known = read.get(contentDir);
  if (known !== undefined) return known;
  const path = join(contentDir, FILE);
  if (!existsSync(path)) {
    read.set(contentDir, NONE);
    return NONE;
  }
  let json: unknown;
  try {
    json = JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    throw new Error(`content: ${FILE.split("\\").join("/")} cannot be read: ${(error as Error).message}`);
  }
  const parsed = SynonymsSchema.safeParse(json);
  if (!parsed.success) throw new Error(`content: ${FILE.split("\\").join("/")} fails its schema:\n${z.prettifyError(parsed.error)}`);
  const synonyms: Synonyms = deepFreeze(parsed.data);
  read.set(contentDir, synonyms);
  return synonyms;
}

/** The synonym groups of a content folder in a language, as the file writes them; none without the file. */
export function synonymsIn(contentDir: string, locale: Locale): readonly (readonly string[])[] {
  return load(contentDir)[locale];
}

/** The site's synonym groups in a language (content/ under the working folder). */
export function searchSynonyms(locale: Locale): readonly (readonly string[])[] {
  return synonymsIn(siteContentDir(), locale);
}
