// Two sections of a record that more than one layout states the same way (round 15, moved out of StandardLayout for the
// fittings layout): the sizes and thicknesses as the system's format matrix, and the editorial split, named by its title.
import type { ReactElement } from "react";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import type { CollectionView, EditorialView } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { matrixProps } from "./model";

/** The sizes by surface and thickness, or the sizes and thicknesses of a record that names no surface. */
export function SizesSection({ view }: { readonly view: CollectionView }): ReactElement {
  return (
    <CollectionSection id="sizes" kicker="Μεγέθη" title={view.surfaces.length > 0 ? "Μεγέθη ανά επιφάνεια και πάχος" : "Μεγέθη και πάχη"}>
      <FormatMatrix {...matrixProps(view)} />
    </CollectionSection>
  );
}

/** The record's editorial split: its section is named by the editorial's own title, which the split shows. */
export function EditorialSection({ editorial }: { readonly editorial: EditorialView }): ReactElement {
  return (
    <CollectionSection id="editorial" label={editorial.title}>
      <EditorialSplit
        image={editorial.image}
        eyebrow={editorial.eyebrow}
        title={editorial.title}
        body={editorial.body}
        shown={editorial.image?.shown ?? []}
        link={editorial.link}
      />
    </CollectionSection>
  );
}
