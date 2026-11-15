// The collection page (round 13, task B): one template for every product family, generated from the content layer's
// CollectionView alone, plus two optional typed slots: a configurator (the one per-collection piece, given by the route's
// small registry) and the open issues of a source the demo dataset records. Fixed order: the head, the section nav, then
// the range, the sizes, the products, the configurator, the editorial split, technical data and files, and the enquiry
// band. A section renders only when the record declares data for it (model.ts); nothing branches on a slug or a brand,
// and a family's differences come from the record's category. Content arrives only through the view.
import { useTranslations } from "next-intl";
import type { ReactElement, ReactNode } from "react";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { Notice } from "@/components/ds/Feedback";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import { SectionNav } from "@/components/floor-bath/detail";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { collectionTrail } from "@/components/prototype/trails";
import type { CollectionView } from "@/lib/content";
import { CollectionHead } from "./CollectionHead";
import { CollectionSection } from "./CollectionSection";
import { DocumentsSection } from "./DocumentsSection";
import {
  collectionSections,
  familyOf,
  headStatements,
  matrixProps,
  missingNote,
  primaryRequest,
  stageImages,
  type Family,
  type SectionId,
} from "./model";
import { ProductsSection } from "./ProductsSection";
import { RangeSection } from "./RangeSection";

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
}

interface SectionProps {
  readonly id: SectionId;
  readonly view: CollectionView;
  readonly family: Family;
  readonly configurator?: ConfiguratorSlot;
}

function Section({ id, view, family, configurator }: SectionProps): ReactElement | null {
  switch (id) {
    case "range":
      return <RangeSection view={view} family={family} />;
    case "sizes":
      return (
        <CollectionSection id="sizes" kicker="Μεγέθη" title={view.surfaces.length > 0 ? "Μεγέθη ανά επιφάνεια και πάχος" : "Μεγέθη και πάχη"}>
          <FormatMatrix {...matrixProps(view)} />
        </CollectionSection>
      );
    case "products":
      return <ProductsSection view={view} family={family} />;
    case "configurator":
      return configurator === undefined ? null : (
        <CollectionSection id="configurator" kicker="Διαμόρφωση" title={configurator.title}>
          {configurator.content}
        </CollectionSection>
      );
    case "editorial":
      return view.editorial === undefined ? null : (
        <CollectionSection id="editorial" label={view.editorial.title}>
          <EditorialSplit
            image={view.editorial.image}
            eyebrow={view.editorial.eyebrow}
            title={view.editorial.title}
            body={view.editorial.body}
            shown={view.editorial.image?.shown ?? []}
            link={view.editorial.link}
          />
        </CollectionSection>
      );
    case "documents":
      return <DocumentsSection view={view} />;
  }
}

function OpenIssues({ issues }: { readonly issues: readonly string[] }): ReactElement | null {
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

export function CollectionPage({ collection: view, configurator, openIssues = [] }: CollectionPageProps): ReactElement {
  const ds = useTranslations("ds");
  const family = familyOf(view.category);
  const sections = collectionSections(view, { configurator: configurator !== undefined });
  const { trail, place } = collectionTrail(view.category, view.sub);
  const request = primaryRequest(view.enquiry.types, family);
  return (
    <main id="main" className="site-main fb-collection">
      <CollectionHead
        view={view}
        trail={trail}
        place={place}
        statements={headStatements(view, (application) => ds(`apps.${application}`))}
        request={request}
        images={stageImages(view)}
        note={missingNote(view)}
      />
      <SectionNav sections={sections} />
      <OpenIssues issues={openIssues} />
      {sections.map((section) => (
        <Section key={section.id} id={section.id} view={view} family={family} configurator={configurator} />
      ))}
      <EnquirySection name={view.name} type={request} />
    </main>
  );
}
