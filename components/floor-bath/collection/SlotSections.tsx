// The two sections a collection page receives besides its record (round 13, task B), the same in every layout (round 15,
// moved out of CollectionPage): the open issues of a source, as a notice, and the configurator slot with its heading.
import type { ReactElement } from "react";
import { Notice } from "@/components/ds/Feedback";
import { CollectionSection } from "./CollectionSection";
import type { ConfiguratorSlot } from "./props";

/** Conflicts between a source's tables, shown open while they are checked with the manufacturer; nothing for none. */
export function OpenIssues({ issues }: { readonly issues: readonly string[] }): ReactElement | null {
  if (issues.length === 0) return null;
  return (
    <div className="shell fb-collection-issues">
      <Notice title="Σε έλεγχο με τον κατασκευαστή">
        <ul>
          {issues.map((issue) => (
            <li key={issue}>{issue}</li>
          ))}
        </ul>
      </Notice>
    </div>
  );
}

/** The configurator slot's section: «Διαμόρφωση», the slot's heading, then the configurator. */
export function ConfiguratorSection({ slot }: { readonly slot: ConfiguratorSlot }): ReactElement {
  return (
    <CollectionSection id="configurator" kicker="Διαμόρφωση" title={slot.title}>
      {slot.content}
    </CollectionSection>
  );
}
