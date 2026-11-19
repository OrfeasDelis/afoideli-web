// Applying planned files with a backup first (docs/agent-api.md): every file about to be replaced or deleted is copied
// into the publish's backup, and checked to be the one planned, before anything is written; then each file is written
// (a temporary file renamed into place) or removed. If a step fails, the steps already taken are undone in reverse order
// from the backup, so that no changeset is ever left half applied.
import { digestOf } from "./digests.ts";
import { AgentApiError } from "./errors.ts";
import { areaOf } from "./plan.ts";
import type { PlannedFile } from "./plan.ts";
import type { PublishRepo } from "./publish-record.ts";
import type { AgentStore } from "./store/types.ts";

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
    if (bytes === null) throw new Error(`apply: the backup of ${publishId} misses a file it holds a record of`);
    await area.write(file.path, bytes);
  }
}

export interface ApplyFailure {
  readonly error: unknown;
  /** Whether every applied file was put back. */
  readonly restored: boolean;
}

/** Backs up, then writes and removes the planned files; on a failure undoes what it did and reports whether it could. */
export async function applyPlanned(store: AgentStore, publishes: PublishRepo, publishId: string, planned: readonly PlannedFile[]): Promise<ApplyFailure | null> {
  try {
    await backUp(store, publishes, publishId, planned);
  } catch (error) {
    return { error, restored: true };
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
    try {
      await restore(store, publishes, publishId, applied);
      return { error, restored: true };
    } catch {
      return { error, restored: false };
    }
  }
}
