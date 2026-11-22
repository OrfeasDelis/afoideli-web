// A publish or revert left half applied by a process that ended in the middle of it (a crash, a power cut, a hard stop)
// still says "applying" in its record. Every change under the data folder's lock first puts such a one back
// (lib/agent-api/publish.ts), and so does npm run serve when it starts. File by file, newest first, judged by digest:
//   - a file still as it was before the publish is left: the publish had not reached it;
//   - a file as the publish left it is put back from the backup (checked against the digest it had) or removed;
//   - a file in neither state was changed by someone else since, and is left, named in the record's note.
// The record is then "failed". The changeset of an interrupted publish stays submitted, for the owner to publish again or
// reject; the publish an interrupted revert was undoing stays applied.
import { digestOf } from "./digests.ts";
import { areaOf } from "./plan.ts";
import type { PublishedFile, PublishRecord } from "./publish-record.ts";
import type { PublishServices } from "./publish.ts";

type Outcome = "untouched" | "put back" | "left";

async function recoverFile(services: PublishServices, id: string, file: PublishedFile): Promise<Outcome> {
  const area = areaOf(services.store, file.area);
  const bytes = await area.read(file.path);
  const now = bytes === null ? null : digestOf(bytes);
  if (now === file.before) return "untouched";
  if (now !== file.after) return "left";
  if (file.before === null) {
    await area.remove(file.path);
    return "put back";
  }
  const backup = await services.publishes.readBackup(id, file.area, file.path);
  if (backup === null || digestOf(backup) !== file.before) return "left";
  await area.write(file.path, backup);
  return "put back";
}

async function recoverRecord(services: PublishServices, record: PublishRecord): Promise<PublishRecord> {
  const left: string[] = [];
  for (const file of [...record.files].reverse()) {
    const outcome = await recoverFile(services, record.id, file).catch((): Outcome => "left");
    if (outcome === "left") left.push(`${file.area}/${file.path}`);
  }
  const note =
    left.length === 0
      ? "interrupted before it finished (the process ended): every file it had changed was put back"
      : `interrupted before it finished (the process ended); these files are in neither the state before it nor the one after, and were left as they are: ${left.join(", ")}`;
  const failed: PublishRecord = { ...record, state: "failed", note };
  await services.publishes.save(failed);
  return failed;
}

/** Puts back every publish left applying; to be called holding the data folder's lock. */
export async function recoverUnderLock(services: PublishServices): Promise<readonly PublishRecord[]> {
  const interrupted = (await services.publishes.summaries()).filter((summary) => summary.state === "applying");
  const recovered: PublishRecord[] = [];
  for (const summary of interrupted) {
    const record = await services.publishes.get(summary.id);
    if (record !== null && record.state === "applying") recovered.push(await recoverRecord(services, record));
  }
  return recovered;
}

/** Puts back every publish left applying, taking the data folder's lock. */
export function recoverInterrupted(services: PublishServices): Promise<readonly PublishRecord[]> {
  return services.store.withLock(() => recoverUnderLock(services));
}
