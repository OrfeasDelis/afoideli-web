// Two sections of a record that more than one layout states the same way (round 15, moved out of StandardLayout for the
// fittings layout): the sizes and thicknesses as the system's format matrix, and the editorial split, named by its title.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ArrowLink } from "@/components/ui/Button";
import { EditorialSplit } from "@/components/ui/EditorialSplit";
import { FormatMatrix } from "@/components/ui/FormatMatrix";
import type { CollectionView, EditorialView } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { matrixProps } from "./model";

/** The sizes by surface and thickness, or the sizes and thicknesses of a record that names no surface. */
export function SizesSection({ view }: { readonly view: CollectionView }): ReactElement {
  const t = useTranslations("site.collection");
  return (
    <CollectionSection id="sizes" kicker={t("sizes")} title={view.surfaces.length > 0 ? t("sizesBySurface") : t("sizesAndThicknesses")}>
      <FormatMatrix {...matrixProps(view)} />
    </CollectionSection>
  );
}

export interface EditorialSectionProps {
  readonly editorial: EditorialView;
  /**
   * Whether the split shows the editorial's photograph: not when the page already shows that file elsewhere (the
   * fittings opener, editorialShowsPhoto). True by default.
   */
  readonly photo?: boolean;
}

/** The editorial's words without its photograph: its eyebrow and title as the section's head row, its text and its link. */
function EditorialWords({ editorial }: { readonly editorial: EditorialView }): ReactElement {
  const kicker = editorial.eyebrow === undefined || editorial.eyebrow === "" ? undefined : editorial.eyebrow;
  return (
    <CollectionSection id="editorial" kicker={kicker} title={editorial.title}>
      <p className="fb-collection-text">{editorial.body}</p>
      {editorial.link === undefined ? null : <ArrowLink href={editorial.link.href}>{editorial.link.label}</ArrowLink>}
    </CollectionSection>
  );
}

/**
 * The record's editorial split: its section is named by the editorial's own title, which the split shows. Without the
 * photograph, its words alone, so that a file the page shows elsewhere is not shown twice.
 */
export function EditorialSection({ editorial, photo = true }: EditorialSectionProps): ReactElement {
  if (!photo) return <EditorialWords editorial={editorial} />;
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
