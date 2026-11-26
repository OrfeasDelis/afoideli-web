// The kitchen layout: a kitchens record's collection page. Kitchens are made to measure, so by the owner's decision the
// page is an editorial sequence with no material to pick, the door types named and a design appointment as the action.
// It is the tile layout's opener and parts in a kitchen's own order: the trail; the opener on the hero, its panel
// holding the name, the lead and «Κλείστε ραντεβού»; the page index; the compositions, the first across both columns
// and the rest two across; a sheet's configurations and codes; the door types in one paragraph; the collection's own
// words beside its photographs, with the facts; the files beside the showrooms; similar kitchens; the enquiry, preset
// to an appointment. Each part shows only when the record has data for it; nothing branches on a slug or a brand.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Breadcrumb } from "@/components/shell/Breadcrumb";
import { SectionNav } from "@/components/templates/detail";
import { EnquirySection } from "@/components/pages/EnquirySection";
import { collectionTrail } from "@/components/pages/trails";
import { useSiteLocale } from "@/components/site/i18n";
import { familyOf, headStatements, missingNote, primaryRequest, showsRange } from "../model";
import { ProductsSection } from "../ProductsSection";
import type { CollectionPageProps } from "../props";
import { RangeSection } from "../RangeSection";
import { FilesAndShowrooms, SimilarSection } from "../shared/CollectionFoot";
import { PhotoRow } from "../shared/PhotoRow";
import { OpenIssues } from "../SlotSections";
import { showsAbout, tilePhotos } from "../tile/model";
import { TileAbout } from "../tile/TileAbout";
import { TileBand } from "../tile/TileBand";
import { splitStatements, TileOpener } from "../tile/TileOpener";
import { kitchenSections } from "./model";
import { CodesSection } from "../CodesSection";
import { ConfigurationsSection } from "../ConfigurationsSection";

export function KitchenLayout({ collection: view, openIssues = [], similar = [] }: CollectionPageProps): ReactElement {
  const ds = useTranslations("ds");
  const t = useTranslations("site.collection");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  const family = familyOf(view.category);
  const { trail, place } = collectionTrail(view.category, view.sub, locale, common);
  const request = primaryRequest(view.enquiry.types, family);
  const statements = headStatements(view, (application) => ds(`apps.${application}`), t);
  const note = missingNote(view, t, common);
  const photos = tilePhotos(view);
  // A split opener carries the statements, as on the tile layout, so that the facts are in the first view; a wide one
  // leaves them to the about split.
  const inOpener = splitStatements(photos.opener);
  const aboutStatements = inOpener ? { notes: [], facts: [] } : statements;
  const aboutNote = inOpener ? undefined : note;
  const about = showsAbout(view, photos, aboutStatements, aboutNote);
  const sections = kitchenSections(view, { about, photos: photos.gallery.length > 0, similar: similar.length > 0 }, t, common);
  return (
    <main id="main" className="site-main fb-collection fb-collection--kitchen">
      <div className="shell fb-tile-crumb">
        <Breadcrumb items={trail} current={view.name} />
      </div>
      <TileOpener view={view} place={place} request={request} image={photos.opener} statements={statements} {...(note === undefined ? {} : { note })} />
      <SectionNav sections={sections} />
      <OpenIssues issues={openIssues} />
      {view.products.items.length === 0 ? null : <ProductsSection view={view} family={family} />}
      {view.configurations === undefined ? null : <ConfigurationsSection view={view} table={view.configurations} />}
      {view.codes === undefined ? null : <CodesSection list={view.codes} />}
      {showsRange(view, family) ? <RangeSection view={view} family={family} /> : null}
      {about ? <TileAbout view={view} photos={photos.about} statements={aboutStatements} {...(aboutNote === undefined ? {} : { note: aboutNote })} /> : null}
      {photos.band === null ? null : <TileBand image={photos.band} />}
      {photos.gallery.length === 0 ? null : <PhotoRow images={photos.gallery} />}
      <FilesAndShowrooms view={view} />
      {similar.length === 0 ? null : <SimilarSection collections={similar} />}
      <EnquirySection name={view.name} type={request} />
    </main>
  );
}
