// The JSON adapter: reads content/** and the picture list (media-manifest.ts) once, validates every file with its
// schema, runs the integrity pass and the gates of the stage against content/ and the list, and deep-freezes the result.
// It never reads public/: integrity rule 4 sees public/media through the list, so a server without the pictures on its
// disk (Vercel, where they are in the Blob store) checks the same records the same way. Nothing is read until the first
// question; questions asked together share one load. Content that fails its check fails every call with the same
// error, naming each file and field (ContentError, kept: the files do not change under a process). A folder or a list
// that could not be read fails the call, and the next question reads again: such a failure is not kept, so a passing
// fault (too many open files, EMFILE) does not break the process for good.
import type { Stage } from "../constants.ts";
import { ContentError } from "../problems.ts";
import type { ContentSource } from "../source.ts";
import { readContentDir } from "./files.ts";
import { loadContent } from "./load.ts";
import { mediaManifestFiles, readMediaManifest } from "./media-manifest.ts";
import { createStore } from "./store.ts";

export interface JsonSourceOptions {
  readonly contentDir: string;
  /** The picture list, generated/media-manifest.json in the project. */
  readonly manifestFile: string;
  readonly stage: Stage;
}

async function load(options: JsonSourceOptions): Promise<ContentSource> {
  const [files, manifest] = await Promise.all([readContentDir(options.contentDir), readMediaManifest(options.manifestFile)]);
  return createStore(loadContent(files, { stage: options.stage, publicFiles: mediaManifestFiles(manifest) }));
}

export function createJsonSource(options: JsonSourceOptions): ContentSource {
  let loaded: Promise<ContentSource> | null = null;
  const store = (): Promise<ContentSource> => {
    if (loaded === null) {
      const attempt = load(options);
      loaded = attempt;
      attempt.catch((error: unknown) => {
        if (!(error instanceof ContentError) && loaded === attempt) loaded = null;
      });
    }
    return loaded;
  };
  return {
    site: async () => (await store()).site(),
    page: async (key) => (await store()).page(key),
    all: async (type) => (await store()).all(type),
    bySlug: async (type, slug) => (await store()).bySlug(type, slug),
  };
}
