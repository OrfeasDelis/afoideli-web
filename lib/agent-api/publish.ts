// Publishing, reverting and rolling back (docs/agent-api.md), each under the data folder's lock:
//   publish: the changeset must be submitted and not yet published (a replayed publish is refused); it is validated again
//     against the site as it is now; its files are planned, backed up and applied; the site's content check runs on the
//     result; on any failure every file is put back and the publish is recorded as failed. On success the changeset is
//     published, the publish marker moves on, which npm run serve watches, and the changeset's copies of its photographs
//     and documents are dropped, since public/media holds them (CD-09); a changeset whose publish failed keeps them.
//   revert: an applied publish is undone from its backup, but only when every file is still as it left it, and only when
//     the site would pass its content check afterwards; the revert is a publish of its own, which can be reverted too.
//   roll back: npm run serve's own undo of the publishes a new server process could not serve, newest first, from their
//     backups, without asking whether anything changed since; their changesets are rejected with the reason.
// Each first puts back a publish an ended process left half applied (lib/agent-api/recover.ts).
import type { Stage } from "../content/constants.ts";
import { applyPlanned, putBack } from "./apply.ts";
import type { PutBack } from "./apply.ts";
import { assertPublishable, published, rolledBack, SUPERVISOR, withValidation } from "./changeset-model.ts";
import type { Actor, Changeset } from "./changeset-model.ts";
import type { ChangesetRepo } from "./changeset-repo.ts";
import type { Checks } from "./checks.ts";
import { AgentApiError, isAgentApiError } from "./errors.ts";
import { nextSequence, writeMarker } from "./marker.ts";
import { newPublishId } from "./paths.ts";
import { blockingActions } from "./pdf-actions.ts";
import { planPublish, planRevert, summaryOf } from "./plan.ts";
import type { PlannedFile } from "./plan.ts";
import type { PublishRecord, PublishRepo } from "./publish-record.ts";
import { recoverUnderLock } from "./recover.ts";
import type { AgentStore } from "./store/types.ts";

export interface PublishServices {
  readonly store: AgentStore;
  readonly changesets: ChangesetRepo;
  readonly publishes: PublishRepo;
  /** The whole-site checks (lib/agent-api/checks.ts): in a worker in the server process, in place on the command line. */
  readonly checks: Checks;
  readonly stage: Stage;
  readonly now: () => Date;
}

/**
 * Putting back stopped at a file the backup has lost (lib/agent-api/apply.ts): which files are left as the publish or
 * revert wrote them, and where each can still come from.
 */
function stoppedAt(missing: string, kind: PublishRecord["kind"]): string {
  return `the backup in the data folder misses ${missing}, so putting back stopped there, leaving that file and those listed before it in this record as the ${kind} wrote them; ${missing} can be put back from the site's last backup, the others from the backup in the data folder`;
}

function failedNote(back: PutBack, what: string, kind: PublishRecord["kind"]): string {
  if (back.restored) return `${what}; every file it had changed was put back`;
  const where = back.missing === null ? "the backup in the data folder holds them" : stoppedAt(back.missing, kind);
  return `${what}, and putting its files back failed too: ${where} (npm run agent:review shows this publish)`;
}

/** Applies a planned publish or revert: records it, applies it, checks the site, and puts everything back on failure. */
async function carryOut(services: PublishServices, record: PublishRecord, planned: readonly PlannedFile[]): Promise<PublishRecord> {
  const { store, publishes, checks } = services;
  await publishes.save(record);
  const failure = await applyPlanned(store, publishes, record.id, planned);
  if (failure !== null) {
    await publishes.save({ ...record, state: "failed", note: failedNote(failure, "writing its files failed", record.kind) });
    if (isAgentApiError(failure.error)) throw failure.error;
    throw new AgentApiError("publish_failed", `${record.kind} ${record.id} failed: ${failedNote(failure, "writing its files failed", record.kind)}`);
  }
  const site = await checks.site();
  if (site.count > 0) {
    const back = await putBack(store, publishes, record.id, planned);
    await publishes.save({ ...record, state: "failed", note: failedNote(back, "the site's content check failed with it applied", record.kind) });
    throw new AgentApiError("publish_failed", `${record.kind} ${record.id} failed: ${failedNote(back, "the site's content check failed with it applied", record.kind)}`, {
      problems: site.problems,
      problemCount: site.count,
    });
  }
  const sequence = await nextSequence(store.data);
  const applied: PublishRecord = { ...record, state: "applied", sequence };
  await publishes.save(applied);
  await writeMarker(store.data, { sequence, publish: record.id, at: record.at });
  return applied;
}

async function requireChangeset(changesets: ChangesetRepo, id: string): Promise<Changeset> {
  const changeset = await changesets.get(id);
  if (changeset === null) throw new AgentApiError("not_found", `there is no changeset ${id}`);
  return changeset;
}

export interface PublishOptions {
  /** The owner opened the changeset's PDFs that carry blocking action tokens and publishes them knowingly. */
  readonly acceptPdfActions?: boolean;
}

/** Refuses a changeset holding a PDF with blocking action tokens, unless the owner said they were seen. */
function assertPdfActionsAccepted(changeset: Changeset, options: PublishOptions): void {
  if (options.acceptPdfActions === true) return;
  const flagged = changeset.operations.flatMap((operation) => {
    if (operation.kind !== "put-media") return [];
    const tokens = blockingActions(operation.actions);
    return tokens.length === 0 ? [] : [`${operation.path} (${tokens.map((token) => `/${token}`).join(", ")})`];
  });
  if (flagged.length === 0) return;
  throw new AgentApiError(
    "pdf_actions",
    `changeset ${changeset.id} holds PDFs with actions a reader may run: ${flagged.join("; ")}. Open them first; publish with npm run agent:publish -- ${changeset.id} --accept-pdf-actions, or with {"acceptPdfActions": true}`,
  );
}

export async function publishChangeset(services: PublishServices, id: string, by: Actor, options: PublishOptions = {}): Promise<{ readonly record: PublishRecord; readonly changeset: Changeset }> {
  const { store, changesets, checks } = services;
  return store.withLock(async () => {
    await recoverUnderLock(services);
    const changeset = await requireChangeset(changesets, id);
    assertPublishable(changeset);
    assertPdfActionsAccepted(changeset, options);
    const at = services.now().toISOString();
    const validation = await checks.changeset(changeset);
    if (validation.count > 0) {
      await changesets.save(withValidation(changeset, validation.problems, at, validation.count));
      throw new AgentApiError("invalid_changeset", `changeset ${id} no longer passes against the site as it is now: reject it, and the agent can make a new one`, {
        problems: validation.problems,
        problemCount: validation.count,
      });
    }
    const planned = await planPublish(store, changesets, changeset);
    const record: PublishRecord = {
      id: newPublishId(),
      kind: "publish",
      changeset: id,
      reverts: null,
      at,
      by,
      state: "applying",
      sequence: null,
      files: planned.map(summaryOf),
      revertedBy: null,
      note: null,
    };
    const applied = await carryOut(services, record, planned);
    const done = published(changeset, applied.id, by, at);
    await changesets.save(done);
    // The publish is done whatever happens now: a copy that cannot be dropped stays, and npm run serve drops it when it
    // next starts (lib/agent-api/history.ts).
    await changesets.dropUploads(id).catch(() => undefined);
    return { record: applied, changeset: done };
  });
}

export async function revertPublish(services: PublishServices, publishId: string, by: Actor): Promise<PublishRecord> {
  const { store, publishes, checks } = services;
  return store.withLock(async () => {
    await recoverUnderLock(services);
    const original = await publishes.get(publishId);
    if (original === null) throw new AgentApiError("not_found", `there is no publish ${publishId}`);
    if (original.state !== "applied") throw new AgentApiError("conflict", `publish ${publishId} is ${original.state}: only an applied publish can be reverted`);
    const planned = await planRevert(store, publishes, original);
    const after = await checks.planned(planned);
    if (after.count > 0) {
      throw new AgentApiError("invalid_changeset", `reverting publish ${publishId} would leave the site with problems: nothing was changed`, {
        problems: after.problems,
        problemCount: after.count,
      });
    }
    const record: PublishRecord = {
      id: newPublishId(),
      kind: "revert",
      changeset: null,
      reverts: publishId,
      at: services.now().toISOString(),
      by,
      state: "applying",
      sequence: null,
      files: planned.map(summaryOf),
      revertedBy: null,
      note: null,
    };
    const applied = await carryOut(services, record, planned);
    await publishes.save({ ...original, state: "reverted", revertedBy: applied.id });
    return applied;
  });
}

/** Undoes one applied record from its backup, whatever changed since; how that went. */
async function undo(services: PublishServices, record: PublishRecord): Promise<PutBack> {
  const planned = record.files.map((file) => ({ ...file, bytes: null }));
  return putBack(services.store, services.publishes, record.id, planned);
}

function rolledBackNote(reason: string, back: PutBack, kind: PublishRecord["kind"]): string {
  if (back.restored) return reason;
  return `${reason}; putting its files back failed: ${back.missing === null ? "the backup holds them" : stoppedAt(back.missing, kind)}`;
}

/**
 * npm run serve's undo of every applied publish and revert after `sequence`, newest first: the content a new server
 * process could not serve goes back to what the running one serves. Each is recorded as rolled back with the reason; the
 * changeset of a rolled-back publish is rejected with it, and a publish whose revert is rolled back is applied again.
 */
export async function rollBackAfter(services: PublishServices, sequence: number, reason: string): Promise<readonly PublishRecord[]> {
  const { store, publishes, changesets } = services;
  return store.withLock(async () => {
    await recoverUnderLock(services);
    const newer = (await publishes.summaries()).filter((summary) => summary.state === "applied" && (summary.sequence ?? 0) > sequence).reverse();
    const done: PublishRecord[] = [];
    for (const summary of newer) {
      const record = await publishes.get(summary.id);
      if (record === null || record.state !== "applied") continue;
      const rolled: PublishRecord = { ...record, state: "rolled-back", note: rolledBackNote(reason, await undo(services, record), record.kind) };
      await publishes.save(rolled);
      done.push(rolled);
      const at = services.now().toISOString();
      if (record.changeset !== null) {
        const changeset = await changesets.get(record.changeset);
        if (changeset !== null) await changesets.save(rolledBack(changeset, reason, at));
      }
      if (record.reverts !== null) {
        const reverted = await publishes.get(record.reverts);
        if (reverted !== null && reverted.state === "reverted") await publishes.save({ ...reverted, state: "applied", revertedBy: null });
      }
    }
    return done;
  });
}

export { SUPERVISOR };
