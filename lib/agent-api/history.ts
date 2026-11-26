// The history the agent API keeps. By the owner's decision every changeset and every publish stays in the data folder
// for ever, the lists are paged, and no published upload keeps a second copy: a publish drops its changeset's copies of
// the photographs and documents it put (lib/agent-api/publish.ts), since public/media holds them. This sweeps the copies
// a published changeset still holds: any a publish could not drop, or that a data folder brought from an older copy of
// the site holds. npm run serve runs it when it starts, under the data folder's lock.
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
