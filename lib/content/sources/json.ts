// The JSON adapter (SITE_PLAN.md 2.11): reads content/** once, validates every file with its schema, runs the integrity
// pass and the gates of the stage against content/ and public/, and deep-freezes the result. Nothing is read until the
// first question; a broken content folder fails every call with the same ContentError, naming each file and field.
import type { Stage } from "../constants.ts";
import type { ContentSource } from "../source.ts";
import { diskPublicFiles, readContentDir } from "./files.ts";
import { loadContent } from "./load.ts";
import { createStore } from "./store.ts";

export interface JsonSourceOptions {
  readonly contentDir: string;
  readonly publicDir: string;
  readonly stage: Stage;
}

async function load(options: JsonSourceOptions): Promise<ContentSource> {
  const files = await readContentDir(options.contentDir);
  return createStore(loadContent(files, { stage: options.stage, publicFiles: diskPublicFiles(options.publicDir) }));
}

export function createJsonSource(options: JsonSourceOptions): ContentSource {
  let loaded: Promise<ContentSource> | null = null;
  const store = (): Promise<ContentSource> => {
    loaded ??= load(options);
    return loaded;
  };
  return {
    site: async () => (await store()).site(),
    page: async (key) => (await store()).page(key),
    all: async (type) => (await store()).all(type),
    bySlug: async (type, slug) => (await store()).bySlug(type, slug),
  };
}
