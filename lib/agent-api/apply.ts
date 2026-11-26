// Applying planned files with a backup first (docs/agent-api.md): every file about to be replaced or deleted is copied
// into the publish's backup, and checked to be the one planned, before anything is written; then each file is written
// (a temporary file renamed into place) or removed. If a step fails, the steps already taken are undone in reverse order
// from the backup, so that no changeset is ever left half applied. Undoing stops at a step it cannot undo, leaving that
// file and the ones applied before it as they were written; when the step is a file the backup has lost, the file is
// named, so the owner can put it back from the site's last backup (the record's note says so, lib/agent-api/publish.ts).
import { digestOf } from "./digests.ts";
import { AgentApiError } from "./errors.ts";
import { areaOf } from "./plan.ts";
import type { PlannedFile } from "./plan.ts";
import type { PublishRepo } from "./publish-record.ts";
import type { AgentStore } from "./store/types.ts";

/** Undoing stopped at a file the backup should hold and does not: it cannot be put back from there. */
export class BackupMissing extends Error {
  /** The file, by its area and path, as a publish record's notes name files: content/brands/x.json, media/media/x/y/z.webp. */
  readonly file: string;

  constructor(publishId: string, file: string) {
    super(`apply: the backup of ${publishId} misses ${file}, which it holds a record of`);
    this.name = "BackupMissing";
    this.file = file;
  }
}

/** Copies every file the plan replaces or removes into the backup; throws, having changed nothing, when one moved on. */
export async function backUp(store: AgentStore, publishes: PublishRepo, publishId: string, planned: readonly PlannedFile[]): Promise<void> {
  for (const file of planned) {
    if (file.before === null) continue;
    const bytes = await areaOf(store, file.area).read(file.path);
    if (bytes === null || digestOf(bytes) !== file.before) {
      throw new AgentApiError("changed_since", "a file changed while the publish was being prepared: nothing was changed; try again");
    }
    await publishes.writeBackup(publishId, file.area, file.path, bytes);
  }
}

/** Undoes applied files, newest first: what they added is removed, what they replaced or removed is put back. */
export async function restore(store: AgentStore, publishes: PublishRepo, publishId: string, applied: readonly PlannedFile[]): Promise<void> {
  for (const file of [...applied].reverse()) {
    const area = areaOf(store, file.area);
    if (file.before === null) {
      await area.remove(file.path);
      continue;
    }
    const bytes = await publishes.readBackup(publishId, file.area, file.path);
    if (bytes === null) throw new BackupMissing(publishId, `${file.area}/${file.path}`);
    await area.write(file.path, bytes);
  }
}

/** How undoing went: whether every applied file was put back and, when it stopped at a file the backup lost, that file. */
export interface PutBack {
  readonly restored: boolean;
  readonly missing: string | null;
}

/** restore(), reporting how it went instead of throwing. */
export async function putBack(store: AgentStore, publishes: PublishRepo, publishId: string, applied: readonly PlannedFile[]): Promise<PutBack> {
  try {
    await restore(store, publishes, publishId, applied);
    return { restored: true, missing: null };
  } catch (error) {
    return { restored: false, missing: error instanceof BackupMissing ? error.file : null };
  }
}

export interface ApplyFailure extends PutBack {
  readonly error: unknown;
}

/** Backs up, then writes and removes the planned files; on a failure undoes what it did and reports how that went. */
export async function applyPlanned(store: AgentStore, publishes: PublishRepo, publishId: string, planned: readonly PlannedFile[]): Promise<ApplyFailure | null> {
  try {
    await backUp(store, publishes, publishId, planned);
  } catch (error) {
    return { error, restored: true, missing: null };
  }
  const applied: PlannedFile[] = [];
  try {
    for (const file of planned) {
      const area = areaOf(store, file.area);
      if (file.bytes === null) await area.remove(file.path);
      else await area.write(file.path, file.bytes);
      applied.push(file);
    }
    return null;
  } catch (error) {
    return { error, ...(await putBack(store, publishes, publishId, applied)) };
  }
}
