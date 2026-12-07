// A changeset checked against content/ and public/ as they are now, with its stored copies (lib/agent-api/overlay.ts):
// what the API's validate, submit and publish run, and what the owner's command line shows. The copy of every file a
// changeset puts must still be the one its operation recorded, by digest. The records it puts are held, besides, to the
// project's picture list (generated/media-manifest.json), as the site holds every record: a picture the list lacks is
// refused here, since the API cannot add to the list (docs/agent-api.md, Pictures), and the site would refuse the record
// once published.
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import type { Stage } from "../content/constants.ts";
import { checkFiles } from "../content/integrity/files.ts";
import { problem, sortProblems } from "../content/problems.ts";
import type { Problem } from "../content/problems.ts";
import { MEDIA_MANIFEST_PLACE, mediaManifestFiles, readMediaManifest } from "../content/sources/media-manifest.ts";
import type { Changeset } from "./changeset-model.ts";
import type { ChangesetRepo } from "./changeset-repo.ts";
import { digestOf, digestsIn } from "./digests.ts";
import { validateOverlay } from "./overlay.ts";
import { readRecord } from "./records.ts";
import type { AgentStore } from "./store/types.ts";

export interface ValidationServices {
  readonly store: AgentStore;
  readonly changesets: ChangesetRepo;
  readonly stage: Stage;
  /** The project's picture list (pictureListOf); none, or no such file, and the records are not held to one. */
  readonly pictureList?: string;
}

const DAMAGED = "the changeset's copy of this file is missing or damaged: put it again";

/** The picture list of the project whose content/ is `contentDir`: generated/media-manifest.json, beside it. */
export function pictureListOf(contentDir: string): string {
  return join(dirname(contentDir), "generated", "media-manifest.json");
}

const UNLISTED =
  "the site refuses a record naming a picture its list lacks, and the API cannot add to the list: a new picture reaches the site through an import (npm run media:manifest; docs/agent-api.md, Pictures)";

/**
 * The files the changeset's records name that the picture list lacks, as integrity rule 4 reads them through the list
 * (a picture, a swatch, a close-up, a download), less those the site's own check already finds missing.
 */
async function unlistedPictures(list: string | undefined, records: ReadonlyMap<string, unknown>, found: readonly Problem[]): Promise<Problem[]> {
  if (list === undefined || records.size === 0 || !existsSync(list)) return [];
  const listed = mediaManifestFiles(await readMediaManifest(list));
  const entries = [...records].map(([file, data]) => ({ file, kind: "page" as const, status: null, data }));
  const known = new Set(found.filter((each) => each.rule === "rule-4").map((each) => `${each.file} ${each.path}`));
  return checkFiles(entries, listed)
    .filter((each) => each.message.endsWith(MEDIA_MANIFEST_PLACE) && !known.has(`${each.file} ${each.path}`))
    .map((each) => ({ ...each, message: `${each.message}: ${UNLISTED}` }));
}

/** Every problem the changeset would bring to the site now; none means it may be submitted or published. */
export async function validateChangeset(services: ValidationServices, changeset: Changeset): Promise<readonly Problem[]> {
  const { store, changesets, stage } = services;
  const contentPaths = changeset.operations.filter((operation) => operation.kind !== "put-media").map((operation) => operation.path);
  const [published, digests] = await Promise.all([store.content.snapshot(), digestsIn(store.content, contentPaths)]);
  const records = new Map<string, unknown>();
  const damaged: Problem[] = [];
  for (const operation of changeset.operations) {
    if (operation.kind === "delete-content") continue;
    const bytes = await changesets.readFile(changeset.id, operation.path);
    if (bytes === null || digestOf(bytes) !== operation.sha256) {
      if (operation.kind === "put-media") damaged.push(problem(operation.path, [], "file", DAMAGED));
      continue;
    }
    if (operation.kind === "put-content") records.set(operation.path, readRecord(bytes));
  }
  const problems = validateOverlay({ published, digests, publicFiles: store.media.publicFiles(), operations: changeset.operations, records, stage });
  const unlisted = await unlistedPictures(services.pictureList, records, problems);
  return sortProblems([...damaged, ...problems, ...unlisted]);
}
