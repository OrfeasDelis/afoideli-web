// The standard collection page (round 13, task B; moved here from CollectionPage in round 15): one template for every
// product family that has no layout of its own, generated from the content layer's CollectionView alone, plus two
// optional typed slots: a configurator (the one per-collection piece, given by the route's small registry) and the open
// issues of a source the demo dataset records. Fixed order: the head, the section nav, then the range, the sizes, the
// products, the configurator, the editorial split, technical data and files, and the enquiry band. A section renders
// only when the record declares data for it (model.ts); nothing branches on a slug or a brand, and a family's
// differences come from the record's category. Content arrives only through the view.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { SectionNav } from "@/components/floor-bath/detail";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { collectionTrail } from "@/components/prototype/trails";
import { useSiteLocale } from "@/components/site/i18n";
import type { CollectionView } from "@/lib/content";
import { CollectionHead } from "./CollectionHead";
import { DocumentsSection } from "./DocumentsSection";
import { collectionSections, familyOf, headStatements, missingNote, primaryRequest, stageImages, type Family, type SectionId } from "./model";
import { ProductsSection } from "./ProductsSection";
import type { CollectionPageProps, ConfiguratorSlot } from "./props";
import { RangeSection } from "./RangeSection";
import { CodesSection } from "./CodesSection";
import { ConfigurationsSection } from "./ConfigurationsSection";
import { EditorialSection, SizesSection } from "./RecordSections";
import { ConfiguratorSection, OpenIssues } from "./SlotSections";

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
      return <SizesSection view={view} />;
    case "products":
      return <ProductsSection view={view} family={family} />;
    case "configurations":
      return view.configurations === undefined ? null : <ConfigurationsSection view={view} table={view.configurations} />;
    case "codes":
      return view.codes === undefined ? null : <CodesSection list={view.codes} />;
    case "configurator":
      return configurator === undefined ? null : <ConfiguratorSection slot={configurator} />;
    case "editorial":
      return view.editorial === undefined ? null : <EditorialSection editorial={view.editorial} />;
    case "documents":
      return <DocumentsSection view={view} />;
  }
}

export function StandardLayout({ collection: view, configurator, openIssues = [] }: CollectionPageProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.collection");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  const family = familyOf(view.category);
  const sections = collectionSections(view, { configurator: configurator !== undefined }, t, common);
  const { trail, place } = collectionTrail(view.category, view.sub, locale, common);
  const request = primaryRequest(view.enquiry.types, family);
  return (
    <main id="main" className="site-main fb-collection">
      <CollectionHead
        view={view}
        trail={trail}
        place={place}
        statements={headStatements(view, (application) => ds(`apps.${application}`), t)}
        request={request}
        images={stageImages(view)}
        note={missingNote(view, t, common)}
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
