// The memory adapter (SITE_PLAN.md 2.11): serves fixtures to tests through the same pipeline as the JSON adapter
// (schemas, integrity pass, gates of the stage, deep freeze), so both yield identical views. It validates when it is
// created and throws a ContentError naming each broken file and field.
import type { CheckOptions, ContentFiles } from "./load.ts";
import { loadContent } from "./load.ts";
import type { ContentSource } from "../source.ts";
import { createStore } from "./store.ts";

/** `files` maps content-relative paths ("brands/brand-a.json") to records, as content/ would hold them. */
export function createMemorySource(files: ContentFiles, options: CheckOptions = {}): ContentSource {
  return createStore(loadContent(files, options));
}
