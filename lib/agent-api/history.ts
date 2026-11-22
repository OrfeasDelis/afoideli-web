// The history the agent API keeps (CD-09; the owner's answer of 2026-11-22: keep the history, page the lists, drop the
// extra copies of published uploads). Every changeset and every publish stays in the data folder for ever; a publish drops
// its changeset's copies of the photographs and documents it put (lib/agent-api/publish.ts), since public/media holds
// them. This sweeps the copies a published changeset still holds: those of publishes made before the copies were
// dropped, and any a publish could not drop. npm run serve runs it when it starts, under the data folder's lock.
import type { PublishServices } from "./publish.ts";

/** Drops the uploads' copies every published changeset still holds; the ids of the changesets it dropped them from. */
export async function dropPublishedUploads(services: PublishServices): Promise<readonly string[]> {
  const { store, changesets } = services;
  return store.withLock(async () => {
    const dropped: string[] = [];
    for (const summary of await changesets.summaries()) {
      if (summary.state !== "published" || !(await changesets.holdsUploads(summary.id))) continue;
      await changesets.dropUploads(summary.id);
      dropped.push(summary.id);
    }
    return dropped;
  });
}
