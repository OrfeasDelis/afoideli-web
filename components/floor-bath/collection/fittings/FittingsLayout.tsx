// The fittings layout (round 15): a taps record's collection page in the order of the reference collection page the
// user chose (product-pages-drafts/faucets-schema.html), drawn in this site's own Floor + Bath design and fed by the
// content layer's CollectionView alone, as the other layouts are. Order: the trail; the hero across the window, when that
// frame suits it; the head (the name and the designer beside the lead, the facts, the actions and the finishes); the page
// index; the open issues; the row of photographs; the row of colour charts (round 17, wave 6, ChartRow.tsx); the products
// grouped by use; the sizes; the configurator slot; the
// editorial; files beside the showrooms; similar collections; the enquiry. Each part shows only when the record has data
// for it (fittings/model.ts), and each photograph once; nothing branches on a slug or a brand. The trail, the row of
// photographs and the foot are the parts it shares with the tile layout (../shared), so that the two layouts read as one
// site.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Breadcrumb } from "@/components/floor-bath/Breadcrumb";
import { SectionNav } from "@/components/floor-bath/detail";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { collectionTrail } from "@/components/prototype/trails";
import { useSiteLocale } from "@/components/site/i18n";
import { PHONE_UP } from "@/components/site/widths";
import { familyOf, missingNote, primaryRequest } from "../model";
import type { CollectionPageProps } from "../props";
import { EditorialSection, SizesSection } from "../RecordSections";
import { FilesAndShowrooms, SimilarSection } from "../shared/CollectionFoot";
import { PhotoRow } from "../shared/PhotoRow";
import { ConfiguratorSection, OpenIssues } from "../SlotSections";
import { ChartRow } from "./ChartRow";
import { FittingsHead } from "./FittingsHead";
import { FittingsOpener } from "./FittingsOpener";
import { FittingsProducts } from "./FittingsProducts";
import { editorialShowsPhoto, fittingsPhotos, fittingsSections, fittingsStatements, hasCharts, hasSizeRows, productGroups } from "./model";
import { CodesSection } from "../CodesSection";
import { ConfigurationsSection } from "../ConfigurationsSection";

export function FittingsLayout({ collection: view, configurator, openIssues = [], similar = [] }: CollectionPageProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.collection");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  const family = familyOf(view.category);
  const { trail, place } = collectionTrail(view.category, view.sub, locale, common);
  const request = primaryRequest(view.enquiry.types, family);
  const statements = fittingsStatements(view, (application) => ds(`apps.${application}`), t);
  const photos = fittingsPhotos(view, family.opens, family.heroInHead === true);
  const groups = productGroups(view.products.items, t, family.groups);
  const sections = fittingsSections(view, { photos: photos.row.length > 0, configurator: configurator !== undefined, similar: similar.length > 0 }, t, common);
  return (
    <main id="main" className="site-main fb-collection fb-collection--fittings">
      <div className="shell fb-tile-crumb">
        <Breadcrumb items={trail} current={view.name} />
      </div>
      {photos.opener === null ? null : <FittingsOpener image={photos.opener} />}
      <FittingsHead view={view} place={place} request={request} statements={statements} note={missingNote(view, t, common)} photo={photos.head} first={photos.opener === null} splitEarly={family.headSplit === PHONE_UP} />
      <SectionNav sections={sections} />
      <OpenIssues issues={openIssues} />
      {photos.row.length === 0 ? null : <PhotoRow images={photos.row} />}
      {view.charts === undefined || !hasCharts(view) ? null : <ChartRow charts={view.charts} />}
      {groups.length === 0 ? null : <FittingsProducts view={view} family={family} groups={groups} />}
      {view.configurations === undefined ? null : <ConfigurationsSection view={view} table={view.configurations} />}
      {view.codes === undefined ? null : <CodesSection list={view.codes} />}
      {hasSizeRows(view) ? <SizesSection view={view} /> : null}
      {configurator === undefined ? null : <ConfiguratorSection slot={configurator} />}
      {view.editorial === undefined ? null : <EditorialSection editorial={view.editorial} photo={editorialShowsPhoto(view.editorial, photos)} />}
      <FilesAndShowrooms view={view} />
      {similar.length === 0 ? null : <SimilarSection collections={similar} />}
      <EnquirySection name={view.name} type={request} />
    </main>
  );
}
