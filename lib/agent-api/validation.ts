// A changeset checked against content/ and public/ as they are now, with its stored copies (lib/agent-api/overlay.ts):
// what the API's validate, submit and publish run, and what the owner's command line shows. The copy of every file a
// changeset puts must still be the one its operation recorded, by digest.
import type { Stage } from "../content/constants.ts";
import { problem, sortProblems } from "../content/problems.ts";
import type { Problem } from "../content/problems.ts";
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
}

const DAMAGED = "the changeset's copy of this file is missing or damaged: put it again";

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
  return sortProblems([...damaged, ...problems]);
}
