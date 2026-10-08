// The page of a collection that is a content record with no configurator (Fantini Nostromo, Scavolini Poetica), as ItacaView
// composes a collection from existing pieces: the compact introduction (back link, manufacturer, name, introduction, two or
// three counted facts, the one action, the hero photograph), the finishes and the collection's facts in the product page's
// two columns, the products as model cards, then the enquiry. Every count is read from the record. The finish group only
// shows the range: each product's own page lists the finishes its source documents for it.
// A kitchen collection (Poetica) differs in three ways, each read from the record: its products are compositions, which have
// their own kitchen pages; its finishes come in groups by door type, one swatch group each; and its editorial split (the
// supplier's introduction, continued) follows the compositions, as an editorial module follows the range.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { Icon } from "@/components/ds/Icon";
import { ModelCard } from "@/components/ds/ModelCard";
import { SwatchGroup, type SwatchOption } from "@/components/ds/Swatch";
import { KeyFacts } from "@/components/ds/SpecTable";
import { HeadRow } from "@/components/site/HeadRow";
import { ProductIntro } from "@/components/site/ProductIntro";
import { SWATCH_PIXELS } from "@/components/site/product-pictures";
import { SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import { getCollection, type CollectionView, type OptionView, type ProductCard } from "@/lib/content";
import { EnquirySection } from "./EnquirySection";
import { isCompositionCollection, kitchenHref } from "./nav";
import { recordBack } from "./record-back";

const LANG = "el";
const MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
const COMPOSITIONS = { one: "σύνθεση", other: "συνθέσεις" } as const;
const DESIGNER_LABELS = ["Σχεδιαστής", "Σχεδιασμός"] as const;
/** Where a kitchen's wide photograph is held in its frame: the room's working height. */
const SCENE_POSITION = "50% 60%";

const finishCount = (count: number): string => `${count} ${count === 1 ? "φινίρισμα" : "φινιρίσματα"}`;
const unitsOf = (record: CollectionView): typeof MODELS | typeof COMPOSITIONS => (isCompositionCollection(record.slug) ? COMPOSITIONS : MODELS);
const countLabel = (count: number, unit: typeof MODELS | typeof COMPOSITIONS): string => `${count} ${count === 1 ? unit.one : unit.other}`;
const doorTypeCount = (record: CollectionView): string => `${doorTypes(record).length} τύποι πόρτας και σκελετού`;

/** The collection's card in a listing: the record's summary and card photograph, with the product and finish counts. */
export function recordCollectionCard(record: CollectionView, href: string, eager = true): ReactElement {
  const compositions = isCompositionCollection(record.slug);
  return createElement(CollectionCard, {
    key: record.id,
    id: record.id,
    brand: record.brand.name,
    name: record.name,
    href,
    summary: record.summary,
    facts: [countLabel(record.products.total, unitsOf(record)), compositions ? doorTypeCount(record) : finishCount(record.colours.length)],
    colours: [],
    image: record.media.card,
    eager,
  });
}

function modelCard(card: ProductCard, compositions: boolean): ReactElement {
  return createElement(ModelCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    collection: card.collection?.name,
    name: card.name,
    href: compositions ? kitchenHref(card.slug) : card.href,
    type: card.type,
    image: card.image,
    imageMode: card.imageMode,
  });
}

function swatchOption(colour: OptionView): SwatchOption {
  return {
    value: colour.id,
    name: colour.name,
    swatch: colour.swatch === null ? null : { src: colour.swatch, width: SWATCH_PIXELS, height: SWATCH_PIXELS, alt: "" },
    status: colour.status,
    ...(colour.note === undefined ? {} : { note: colour.note }),
  };
}

/** The colours by door type, in the order the record lists them. */
function doorTypes(record: CollectionView): readonly { readonly legend: string; readonly options: readonly SwatchOption[] }[] {
  const groups = new Map<string, SwatchOption[]>();
  for (const colour of record.colours) {
    const legend = colour.group ?? "";
    groups.set(legend, [...(groups.get(legend) ?? []), swatchOption(colour)]);
  }
  return [...groups].map(([legend, options]) => ({ legend, options }));
}

function Finishes({ record }: { readonly record: CollectionView }): ReactElement {
  const compositions = isCompositionCollection(record.slug);
  return (
    <div className="ad-span-6 ad-stack site-col" id="finishes">
      <SiteSectionHead eyebrow="Γκάμα" title="Φινιρίσματα" />
      {compositions ? (
        doorTypes(record).map((group) => <SwatchGroup key={group.legend} legend={group.legend} options={group.options} size="lg" defaultValue={null} />)
      ) : (
        <SwatchGroup legend="Φινίρισμα" options={record.colours.map(swatchOption)} size="lg" />
      )}
      <p className="ad-caption">
        {compositions
          ? "Οι πόρτες και τα χρώματα του καταλόγου, ανά τύπο πόρτας. Κάθε σύνθεση δείχνει στη σελίδα της μόνο τα φινιρίσματα που αναγράφει το υπόμνημά της."
          : "Τα φινιρίσματα που αναγράφονται για κάθε είδος βρίσκονται στη σελίδα του."}
      </p>
    </div>
  );
}

function Facts({ record }: { readonly record: CollectionView }): ReactElement {
  return (
    <div className="ad-span-5 ad-start-8 ad-stack site-col" id="specs">
      <SiteSectionHead eyebrow="Συλλογή" title="Στοιχεία" />
      {record.keyFacts.length > 0 ? <KeyFacts rows={record.keyFacts} /> : null}
      {record.facts.length > 0 ? (
        <ul className="ad-features">
          {record.facts.map((fact, position) => (
            <li key={`${position} ${fact}`}>
              <Icon name="check" />
              <span>{fact}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** The designer as the intro line gives it: «Σχεδιασμός Χ» for a person's name, the supplier's own credit line as printed. */
function designerFact(record: CollectionView): readonly string[] {
  const row = record.keyFacts.find((candidate) => (DESIGNER_LABELS as readonly string[]).includes(candidate.label));
  if (row === undefined) return [];
  return [row.label === "Σχεδιαστής" ? `Σχεδιασμός ${row.value}` : row.value];
}

function introFacts(record: CollectionView): readonly string[] {
  const counts = isCompositionCollection(record.slug)
    ? [countLabel(record.products.total, COMPOSITIONS), doorTypeCount(record)]
    : [countLabel(record.products.total, MODELS), finishCount(record.colours.length)];
  return [...designerFact(record), ...counts];
}

export async function RecordCollectionView({ slug }: { readonly slug: string }): Promise<ReactElement | null> {
  const record = await getCollection(LANG, slug);
  if (record === null) return null;
  const compositions = isCompositionCollection(slug);
  const back = recordBack(record.brand.slug);
  const hero = record.media.hero && compositions ? { ...record.media.hero, position: SCENE_POSITION } : record.media.hero;
  const units = unitsOf(record);
  return (
    <SiteMain>
      <div className="ad-wrap">
        <ProductIntro
          backHref={back.href}
          backLabel={back.label}
          brand={record.brand.name}
          name={record.name}
          intro={record.intro}
          facts={introFacts(record)}
          primary={{ href: "#enquiry", label: `Ζητήστε πληροφορίες για το ${record.name}` }}
          image={hero}
          caption={hero?.alt}
        />
      </div>
      <section className="ad-wrap" aria-label="Φινιρίσματα και στοιχεία">
        <div className="ad-cols">
          {record.colours.length > 0 ? <Finishes record={record} /> : null}
          <Facts record={record} />
        </div>
      </section>
      {record.products.items.length > 0 ? (
        <section className="ad-wrap" aria-labelledby="record-collection-models">
          <HeadRow id="record-collection-models" title={compositions ? "Συνθέσεις" : "Προϊόντα"} count={{ value: record.products.total, unit: units }} />
          <div className="ad-grid ad-grid--models">{record.products.items.map((card) => modelCard(card, compositions))}</div>
        </section>
      ) : null}
      {record.editorial?.image ? (
        <section className="ad-wrap" aria-label={record.editorial.title}>
          <EditorialSplit image={record.editorial.image} eyebrow={record.editorial.eyebrow} title={record.editorial.title} body={record.editorial.body} />
        </section>
      ) : null}
      <EnquirySection name={record.name} type="info" />
    </SiteMain>
  );
}
