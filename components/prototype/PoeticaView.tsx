// Scavolini Poetica, the kitchen collection page, as an editorial sequence. Kitchens are made to measure, so the page does
// not let a visitor pick materials: the title row and the wide photograph, the supplier's one-sentence introduction, the nine
// compositions as photographs of varying width with a caption and one door line each, one paragraph on the door types, the
// request-only files and the visit enquiry. The photographs sit in the content grid (styles/site.css, .site-editorial).
// The finish data stays in the records; nothing on this page renders it beyond the door types in the paragraph.
import type { ReactElement } from "react";
import { Button } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { Media, SIZES_FULL, SIZES_HALF } from "@/components/ds/Media";
import { FactRail, HeroMedia, LabHead, LabSection, SectionNav, type SectionLink } from "@/components/floor-bath/detail";
import { SiteMain } from "@/components/site/Rhythm";
import { getCollection, getProduct, type CollectionView, type ProductView } from "@/lib/content";
import { EnquirySection } from "./EnquirySection";
import { compositionCaption, doorLine, doorTypeNames, materialsText, photoWidth } from "./poetica-editorial";
import { brandHref } from "./nav";
import { recordBack } from "./record-back";
import { detailTrail } from "./trails";

const LANG = "el";
/** Where a kitchen's wide photograph is held in its frame: the room's working height. */
const SCENE_POSITION = "50% 60%";

function Composition({ product, index }: { readonly product: ProductView; readonly index: number }): ReactElement {
  const [first] = product.gallery;
  const width = photoWidth(index);
  const line = doorLine(product.summary, product.type);
  return (
    <figure id={product.slug} className={`site-editorial__item site-editorial__item--${width}`}>
      <Media image={first ? { ...first, position: SCENE_POSITION } : null} ratio="3x2" sizes={width === "content" ? SIZES_HALF : SIZES_FULL} />
      <figcaption className="site-editorial__caption">
        <p className="ad-caption">{compositionCaption(product.name, product.type)}</p>
        {line === null ? null : <p className="ad-body">{line}</p>}
      </figcaption>
    </figure>
  );
}

async function compositionsOf(record: CollectionView): Promise<readonly ProductView[]> {
  const products = await Promise.all(record.products.items.map((card) => getProduct(LANG, card.slug)));
  return products.filter((product): product is ProductView => product !== null);
}

export async function PoeticaView({ slug }: { readonly slug: string }): Promise<ReactElement | null> {
  const record = await getCollection(LANG, slug);
  if (record === null) return null;
  const compositions = await compositionsOf(record);
  const back = recordBack(record.brand.slug);
  const hero = record.media.hero ? { ...record.media.hero, position: SCENE_POSITION } : null;
  const doorTypes = doorTypeNames(record.colours.map((colour) => colour.group ?? ""));
  const sections: readonly SectionLink[] = [
    { id: "compositions", label: "Συνθέσεις" },
    ...(doorTypes.length > 0 ? [{ id: "materials", label: "Υλικά" }] : []),
    ...(record.downloads.length > 0 ? [{ id: "files", label: "Αρχεία" }] : []),
  ];
  return (
    <SiteMain>
      <LabHead
        trail={detailTrail(back)}
        current={record.name}
        brand={{ name: record.brand.name, href: brandHref(record.brand.slug) }}
        title={record.name}
        deck={record.intro}
        actions={
          <Button variant="primary" href="#enquiry">
            {`Κλείστε ραντεβού σχεδιασμού για την ${record.name}`}
          </Button>
        }
      >
        <HeroMedia image={hero} />
        <FactRail facts={[{ label: "Συνθέσεις", value: String(compositions.length) }, ...(doorTypes.length > 0 ? [{ label: "Τύποι πόρτας", value: String(doorTypes.length) }] : [])]} />
      </LabHead>
      <SectionNav sections={sections} />
      <section className="lab-section site-editorial" id="compositions" aria-labelledby="compositions-title">
        <div className="site-editorial__head">
          <div className="lab-section-head">
            <p className="kicker">Γκάμα</p>
            <h2 id="compositions-title">Συνθέσεις</h2>
          </div>
        </div>
        {compositions.map((product, index) => (
          <Composition key={product.id} product={product} index={index} />
        ))}
      </section>
      {doorTypes.length > 0 ? (
        <LabSection id="materials" alt kicker="Υλικά" title="Πόρτες και υλικά">
          <p className="ad-body ad-measure">{materialsText(record.name, doorTypes)}</p>
        </LabSection>
      ) : null}
      {record.downloads.length > 0 ? (
        <LabSection id="files" alt={doorTypes.length === 0} kicker="Αρχεία" title="Κατάλογος">
          <Downloads items={record.downloads} enquiryHref="#enquiry" />
        </LabSection>
      ) : null}
      <EnquirySection name={record.name} type="showroom" />
    </SiteMain>
  );
}
