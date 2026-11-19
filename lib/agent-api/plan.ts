// What a publish or a revert will change, file by file, decided before a file is touched (docs/agent-api.md). A publish
// writes the changeset's photographs and documents first, then its records, then removes what it deletes, so that a
// record never names a file that is not there yet. Each stored copy is checked against the digest its operation recorded.
// A revert undoes a publish file by file, newest first, but only when every file is still as the publish left it: a file
// another publish changed since is reported, and nothing is reverted. The planned state can be validated before it is
// applied, with the same checkContent as everything else.
import type { PublicFiles } from "../content/integrity/files.ts";
import type { ContentFiles } from "../content/sources/load.ts";
import type { Changeset } from "./changeset-model.ts";
import type { ChangesetRepo } from "./changeset-repo.ts";
import { digestIn, digestOf } from "./digests.ts";
import { AgentApiError } from "./errors.ts";
import type { Area, PublishedFile, PublishRecord, PublishRepo } from "./publish-record.ts";
import { readRecord } from "./records.ts";
import type { AgentStore, FileArea } from "./store/types.ts";

export interface PlannedFile extends PublishedFile {
  /** The bytes to write; null when the file is removed. */
  readonly bytes: Uint8Array | null;
}

export function areaOf(store: AgentStore, area: Area): FileArea {
  return area === "content" ? store.content : store.media;
}

/** The file's record of what changed, without its bytes. */
export function summaryOf(file: PlannedFile): PublishedFile {
  return { area: file.area, path: file.path, change: file.change, before: file.before, after: file.after };
}

const DAMAGED = "the changeset's copy of a file is missing or damaged: nothing was published; put the file again";

async function storedCopy(changesets: ChangesetRepo, changeset: Changeset, path: string, digest: string): Promise<Uint8Array> {
  const bytes = await changesets.readFile(changeset.id, path);
  if (bytes === null || digestOf(bytes) !== digest) throw new AgentApiError("invalid_changeset", DAMAGED);
  return bytes;
}

/** The files a publish of the changeset writes and removes, in the order it does so. */
export async function planPublish(store: AgentStore, changesets: ChangesetRepo, changeset: Changeset): Promise<readonly PlannedFile[]> {
  const planned: PlannedFile[] = [];
  for (const operation of changeset.operations) {
    if (operation.kind !== "put-media") continue;
    const bytes = await storedCopy(changesets, changeset, operation.path, operation.sha256);
    planned.push({ area: "media", path: operation.path, change: "added", before: null, after: operation.sha256, bytes });
  }
  for (const operation of changeset.operations) {
    if (operation.kind !== "put-content") continue;
    const bytes = await storedCopy(changesets, changeset, operation.path, operation.sha256);
    const before = await digestIn(store.content, operation.path);
    planned.push({ area: "content", path: operation.path, change: before === null ? "added" : "replaced", before, after: operation.sha256, bytes });
  }
  for (const operation of changeset.operations) {
    if (operation.kind !== "delete-content") continue;
    planned.push({ area: "content", path: operation.path, change: "deleted", before: await digestIn(store.content, operation.path), after: null, bytes: null });
  }
  return planned;
}

/** The files a revert of the publish writes and removes, newest change first; throws when a file moved on since. */
export async function planRevert(store: AgentStore, publishes: PublishRepo, record: PublishRecord): Promise<readonly PlannedFile[]> {
  const moved: string[] = [];
  const planned: PlannedFile[] = [];
  for (const file of [...record.files].reverse()) {
    const now = await digestIn(areaOf(store, file.area), file.path);
    if (now !== file.after) {
      moved.push(file.path);
      continue;
    }
    if (file.change === "added") {
      planned.push({ area: file.area, path: file.path, change: "deleted", before: file.after, after: null, bytes: null });
      continue;
    }
    const bytes = await publishes.readBackup(record.id, file.area, file.path);
    if (bytes === null || digestOf(bytes) !== file.before) throw new AgentApiError("internal_error", `the backup of publish ${record.id} is missing a file or holds a damaged one`);
    planned.push({ area: file.area, path: file.path, change: file.change === "replaced" ? "replaced" : "added", before: file.after, after: file.before, bytes });
  }
  if (moved.length > 0) {
    throw new AgentApiError("changed_since", `publish ${record.id} cannot be reverted: files changed after it (${moved.join(", ")}); revert the later publish first`);
  }
  return planned;
}

/** content/ as it would be with the planned files applied. */
export function plannedContent(published: ContentFiles, planned: readonly PlannedFile[]): ContentFiles {
  const content = planned.filter((file) => file.area === "content");
  const removed = new Set(content.filter((file) => file.bytes === null).map((file) => file.path));
  const kept = Object.entries(published).filter(([path]) => !removed.has(path));
  const written = content.flatMap((file) => (file.bytes === null ? [] : [[file.path, readRecord(file.bytes)] as const]));
  return Object.fromEntries([...kept, ...written]);
}

/** public/ as it would be with the planned files applied; a revert only ever removes media, never adds them. */
export function plannedPublicFiles(base: PublicFiles, planned: readonly PlannedFile[]): PublicFiles {
  const removed = new Set(planned.filter((file) => file.area === "media" && file.bytes === null).map((file) => `/${file.path}`));
  return {
    size: (path) => (removed.has(path) ? null : base.size(path)),
    dimensions: (path) => (removed.has(path) ? null : base.dimensions(path)),
  };
}
