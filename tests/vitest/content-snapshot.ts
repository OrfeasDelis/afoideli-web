// One load of content/ for a whole test run. Some seventy test files read the real catalogue through @/lib/content,
// and each would pay, inside whichever of its tests asked first, for reading content/, validating every record,
// checking every picture against the picture list and freezing the result: 0.4 to 0.8 s of a CPU, several seconds on a
// busy machine, and more with every collection, enough for that first test to outlast its 5-second limit. So the run's
// global setup does it once, with the content layer's own reader and checks at the review stage, and writes the
// checked set to a file (content-snapshot-global.ts); in each test file, the JSON source of that same content folder,
// picture list and stage serves that set, read and frozen on its first question (content-snapshot-setup.ts). Any
// other folder, list or stage, a content/ that fails its checks and a run with VITEST_CONTENT_SNAPSHOT=off read
// content/ for themselves. Like the site, the run never reads public/media: a checkout without it tests the same.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { deserialize, serialize } from "node:v8";
import type { EntityType, PageKey, Stage } from "../../lib/content/constants.ts";
import { deepFreeze } from "../../lib/content/freeze.ts";
import type { ContentSet, ContentSource } from "../../lib/content/source.ts";
import { readContentDir } from "../../lib/content/sources/files.ts";
import type { JsonSourceOptions } from "../../lib/content/sources/json.ts";
import { loadContent } from "../../lib/content/sources/load.ts";
import { mediaManifestFiles, readMediaManifest } from "../../lib/content/sources/media-manifest.ts";
import { createStore } from "../../lib/content/sources/store.ts";

/** Where the run's checked content set lies, and what it was read from. */
export interface ContentSnapshot {
  readonly file: string;
  readonly contentDir: string;
  readonly manifestFile: string;
  readonly stage: Stage;
}

declare module "vitest" {
  export interface ProvidedContext {
    /** The run's checked content set, or null when there is none (content-snapshot.ts). */
    contentSnapshot: ContentSnapshot | null;
  }
}

/** The stage the set is checked at: the one the site serves when SITE_STAGE is not set, as in the tests. */
const STAGE: Stage = "review";

/**
 * Reads and checks `root`/content against `root`/generated/media-manifest.json once, as the JSON source does, and writes
 * the checked set to a temporary file. Null when the switch is off, and when content/ or the list fails its checks:
 * every test that reads it then says why, through the real reader.
 */
export async function writeContentSnapshot(root: string, env: Readonly<Record<string, string | undefined>> = process.env): Promise<ContentSnapshot | null> {
  if (env.VITEST_CONTENT_SNAPSHOT === "off") return null;
  const contentDir = join(root, "content");
  const manifestFile = join(root, "generated", "media-manifest.json");
  let content: ContentSet;
  try {
    const [files, manifest] = await Promise.all([readContentDir(contentDir), readMediaManifest(manifestFile)]);
    content = loadContent(files, { stage: STAGE, publicFiles: mediaManifestFiles(manifest) });
  } catch {
    return null;
  }
  const file = join(mkdtempSync(join(tmpdir(), "content-snapshot-")), "content.v8");
  writeFileSync(file, serialize(content));
  return { file, contentDir, manifestFile, stage: STAGE };
}

/** Removes the snapshot's file and its folder. */
export function removeContentSnapshot(snapshot: ContentSnapshot | null): void {
  if (snapshot !== null) rmSync(dirname(snapshot.file), { recursive: true, force: true });
}

/** Whether a JSON source asks for exactly what the snapshot holds: the same content folder, picture list and stage. */
export function servesSnapshot(snapshot: ContentSnapshot | null | undefined, options: JsonSourceOptions): snapshot is ContentSnapshot {
  return snapshot !== null && snapshot !== undefined && options.contentDir === snapshot.contentDir && options.manifestFile === snapshot.manifestFile && options.stage === snapshot.stage;
}

/** A source over the snapshot, read and frozen on its first question, as the JSON source reads content/ on its first. */
export function snapshotSource(snapshot: ContentSnapshot): ContentSource {
  let store: ContentSource | null = null;
  const loaded = (): ContentSource => {
    store ??= createStore(deepFreeze(deserialize(readFileSync(snapshot.file)) as ContentSet));
    return store;
  };
  return {
    site: async () => loaded().site(),
    page: async <K extends PageKey>(key: K) => loaded().page(key),
    all: async <T extends EntityType>(type: T) => loaded().all(type),
    bySlug: async <T extends EntityType>(type: T, slug: string) => loaded().bySlug(type, slug),
  };
}

/** createJsonSource as a test file sees it: the snapshot for the run's own folder and stage, the real reader for any other. */
export function withContentSnapshot(
  real: (options: JsonSourceOptions) => ContentSource,
  snapshot: ContentSnapshot | null | undefined,
): (options: JsonSourceOptions) => ContentSource {
  return (options) => (servesSnapshot(snapshot, options) ? snapshotSource(snapshot) : real(options));
}
