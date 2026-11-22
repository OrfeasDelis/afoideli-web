// The tile layout (round 15): a tiles record's collection page in the order of the reference collection page the user
// chose (product-pages-drafts/tile-schema.html), drawn in this site's own Floor + Bath design and fed by the content
// layer's CollectionView alone, as the standard template is. Order: the trail; the opener on the hero photograph; the page
// index; the open issues; the about split; a landscape band; the row of photographs; the range band; the products; the
// configurator slot; files and showrooms; similar collections; the enquiry. Each part shows only when the record has
// data for it (tile/model.ts); nothing branches on a slug or a brand. Round 17: a family grouped by piece (radiators) shows
// its products grouped as the fittings layout does, a radiator's accessories apart from it, by name when unpictured. Wave
// 5: so does a tile collection that also sells a 3D element, by the kind each type line names (tileGrouping); a family
// that opens on no photograph opens on its name (natural materials); a collection that is its one element folds it into
// the head, with a link to its page, and draws no grid of one card (single: "fold", «Σκίαστρα»).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Breadcrumb } from "@/components/floor-bath/Breadcrumb";
import { SectionNav } from "@/components/floor-bath/detail";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { collectionTrail } from "@/components/prototype/trails";
import { useSiteLocale } from "@/components/site/i18n";
import { FittingsProducts } from "../fittings/FittingsProducts";
import { productGroups } from "../fittings/model";
import { familyOf, headStatements, missingNote, primaryRequest } from "../model";
import { ProductsSection } from "../ProductsSection";
import type { CollectionPageProps } from "../props";
import { FilesAndShowrooms, SimilarSection } from "../shared/CollectionFoot";
import { PhotoRow } from "../shared/PhotoRow";
import { ConfiguratorSection, OpenIssues } from "../SlotSections";
import { foldedProduct, foldedStatements, rangeTabs, showsAbout, tileGrouping, tilePhotos, tileSections } from "./model";
import { TileAbout } from "./TileAbout";
import { TileBand } from "./TileBand";
import { splitStatements, TileOpener } from "./TileOpener";
import { TileRange } from "./TileRange";
import { CodesSection } from "../CodesSection";
import { ConfigurationsSection } from "../ConfigurationsSection";

export function TileLayout({ collection: view, configurator, openIssues = [], similar = [] }: CollectionPageProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.collection");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  const family = familyOf(view.category);
  const { trail, place } = collectionTrail(view.category, view.sub, locale, common);
  const request = primaryRequest(view.enquiry.types, family);
  // Round 17, wave 5: a collection that is its one element (single: "fold") names it in the head, with no count of products.
  const element = foldedProduct(view, family);
  const stated = headStatements(view, (application) => ds(`apps.${application}`), t);
  const statements = element === null ? stated : foldedStatements(stated, t);
  const note = missingNote(view, t, common);
  const photos = tilePhotos(view, family.opens);
  const tabs = rangeTabs(view, family, { t, common });
  // A split opener carries the statements (A-09): the about split then shows only for a photograph or the editorial.
  const inOpener = splitStatements(photos.opener);
  const aboutStatements = inOpener ? { notes: [], facts: [] } : statements;
  const aboutNote = inOpener ? undefined : note;
  const about = showsAbout(view, photos, aboutStatements, aboutNote) || (element !== null && !inOpener);
  const sections = tileSections(view, { about, photos: photos.gallery.length > 0, configurator: configurator !== undefined, similar: similar.length > 0 }, { t, common });
  const grouping = tileGrouping(view, family);
  return (
    <main id="main" className="site-main fb-collection fb-collection--tile">
      <div className="shell fb-tile-crumb">
        <Breadcrumb items={trail} current={view.name} />
      </div>
      <TileOpener
        view={view}
        place={place}
        request={request}
        image={photos.opener}
        statements={statements}
        {...(note === undefined ? {} : { note })}
        {...(element === null ? {} : { element })}
      />
      <SectionNav sections={sections} />
      <OpenIssues issues={openIssues} />
      {about ? (
        <TileAbout
          view={view}
          photos={photos.about}
          statements={aboutStatements}
          {...(aboutNote === undefined ? {} : { note: aboutNote })}
          {...(element === null || inOpener ? {} : { element })}
        />
      ) : null}
      {photos.band === null ? null : <TileBand image={photos.band} />}
      {photos.gallery.length === 0 ? null : <PhotoRow images={photos.gallery} />}
      {tabs.length === 0 ? null : <TileRange view={view} family={family} tabs={tabs} />}
      {view.products.items.length === 0 || element !== null ? null : grouping !== null ? (
        <FittingsProducts view={view} family={family} grouping={grouping} groups={productGroups(view.products.items, t, grouping)} />
      ) : (
        <ProductsSection view={view} family={family} />
      )}
      {view.configurations === undefined ? null : <ConfigurationsSection view={view} table={view.configurations} />}
      {view.codes === undefined ? null : <CodesSection list={view.codes} />}
      {configurator === undefined ? null : <ConfiguratorSection slot={configurator} />}
      <FilesAndShowrooms view={view} />
      {similar.length === 0 ? null : <SimilarSection collections={similar} />}
      <EnquirySection name={view.name} type={request} />
    </main>
  );
}
