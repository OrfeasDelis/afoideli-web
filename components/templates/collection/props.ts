// What a collection page receives (round 13, task B; round 15): the record's view and the typed slots the route gives
// it. Every layout takes these same props (CollectionPage.tsx picks the layout by the record's family), so the route and
// the content stay the same whichever layout a family takes.
import type { ReactNode } from "react";
import type { CollectionView } from "@/lib/content";

/** The configurator slot: its section's heading and the configurator itself. */
export interface ConfiguratorSlot {
  readonly title: string;
  readonly content: ReactNode;
}

export interface CollectionPageProps {
  readonly collection: CollectionView;
  readonly configurator?: ConfiguratorSlot;
  /** Conflicts between a source's tables, shown open while they are checked with the manufacturer. */
  readonly openIssues?: readonly string[];
  /** Other collections of the record's category, chosen by the route (round 15: the tile layout offers them at its foot). */
  readonly similar?: readonly CollectionView[];
}
