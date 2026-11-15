// The page of a collection that is a content record with no configurator (Fantini Nostromo), as ItacaView
// composes a collection from existing pieces: the compact introduction (back link, manufacturer, name, introduction, two or
// three counted facts, the one action, the hero photograph), the finishes and the collection's facts in the product page's
// two columns, the products as model cards, then the enquiry. Every count is read from the record. The finish group only
// shows the range: each product's own page lists the finishes its source documents for it.
// Scavolini Poetica has its own editorial page (PoeticaView); this file still gives its card, for the listings.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { Icon } from "@/components/ds/Icon";
import { ModelCard } from "@/components/ds/ModelCard";
import { SwatchGroup, type SwatchOption } from "@/components/ds/Swatch";
import { KeyFacts } from "@/components/ds/SpecTable";
import { Button } from "@/components/ds/Button";
import { FactRail, HeroMedia, LabHead, LabSection, SectionNav, type Fact, type SectionLink } from "@/components/floor-bath/detail";
import { SWATCH_PIXELS } from "@/components/site/product-pictures";
import { SiteMain } from "@/components/site/Rhythm";
import { getCollection, type CollectionView, type OptionView, type ProductCard } from "@/lib/content";
import { EnquirySection } from "./EnquirySection";
import { brandHref, isCompositionCollection } from "./nav";
import { doorTypeNames } from "./poetica-editorial";
import { recordBack } from "./record-back";
import { detailTrail } from "./trails";

const LANG = "el";
const MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
const COMPOSITIONS = { one: "σύνθεση", other: "συνθέσεις" } as const;
const DESIGNER_LABELS = ["Σχεδιαστής", "Σχεδιασμός"] as const;

const finishCount = (count: number): string => `${count} ${count === 1 ? "φινίρισμα" : "φινιρίσματα"}`;
const unitsOf = (record: CollectionView): typeof MODELS | typeof COMPOSITIONS => (isCompositionCollection(record.slug) ? COMPOSITIONS : MODELS);
const countLabel = (count: number, unit: typeof MODELS | typeof COMPOSITIONS): string => `${count} ${count === 1 ? unit.one : unit.other}`;
const doorTypeCount = (record: CollectionView): string => `${doorTypeNames(record.colours.map((colour) => colour.group ?? "")).length} τύποι πόρτας`;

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

function modelCard(card: ProductCard): ReactElement {
  return createElement(ModelCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    collection: card.collection?.name,
    name: card.name,
    href: card.href,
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

function Finishes({ record, alt }: { readonly record: CollectionView; readonly alt: boolean }): ReactElement {
  return (
    <LabSection id="finishes" alt={alt} kicker="Γκάμα" title="Φινιρίσματα" note="Τα φινιρίσματα που αναγράφονται για κάθε είδος βρίσκονται στη σελίδα του.">
      <SwatchGroup legend="Φινίρισμα" options={record.colours.map(swatchOption)} size="lg" />
    </LabSection>
  );
}

function Specs({ record, alt }: { readonly record: CollectionView; readonly alt: boolean }): ReactElement {
  return (
    <LabSection id="specs" alt={alt} kicker="Συλλογή" title="Στοιχεία">
      <div className="fb-columns">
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
    </LabSection>
  );
}

/** The rail's facts: the designer as the record gives it, then the counts the record states. */
function railFacts(record: CollectionView): readonly Fact[] {
  const designer = record.keyFacts.find((candidate) => (DESIGNER_LABELS as readonly string[]).includes(candidate.label));
  return [
    ...(designer === undefined ? [] : [{ label: designer.label, value: designer.value }]),
    { label: "Προϊόντα", value: String(record.products.total) },
    ...(record.colours.length > 0 ? [{ label: "Φινιρίσματα", value: String(record.colours.length) }] : []),
  ];
}

export async function RecordCollectionView({ slug }: { readonly slug: string }): Promise<ReactElement | null> {
  const record = await getCollection(LANG, slug);
  if (record === null) return null;
  const back = recordBack(record.brand.slug);
  const hero = record.media.hero;
  const hasSpecs = record.keyFacts.length > 0 || record.facts.length > 0;
  const hasEditorial = record.editorial?.image !== undefined && record.editorial.image !== null;
  const sections: readonly SectionLink[] = [
    ...(record.colours.length > 0 ? [{ id: "finishes", label: "Φινιρίσματα" }] : []),
    ...(hasSpecs ? [{ id: "specs", label: "Στοιχεία" }] : []),
    ...(record.products.items.length > 0 ? [{ id: "models", label: "Προϊόντα" }] : []),
    ...(hasEditorial ? [{ id: "editorial", label: "Η συλλογή" }] : []),
  ];
  /** The sections alternate between the page ground and the paler one, whichever of them the record has. */
  const altOf = (id: string): boolean => sections.findIndex((section) => section.id === id) % 2 === 1;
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
            {`Ζητήστε πληροφορίες για το ${record.name}`}
          </Button>
        }
      >
        <HeroMedia image={hero} />
        <FactRail facts={railFacts(record)} />
      </LabHead>
      <SectionNav sections={sections} />
      {record.colours.length > 0 ? <Finishes record={record} alt={altOf("finishes")} /> : null}
      {hasSpecs ? <Specs record={record} alt={altOf("specs")} /> : null}
      {record.products.items.length > 0 ? (
        <LabSection id="models" alt={altOf("models")} kicker={countLabel(record.products.total, MODELS)} title="Προϊόντα">
          <div className="ad-grid ad-grid--models">{record.products.items.map(modelCard)}</div>
        </LabSection>
      ) : null}
      {record.editorial?.image ? (
        <LabSection id="editorial" alt={altOf("editorial")} label={record.editorial.title}>
          <EditorialSplit image={record.editorial.image} eyebrow={record.editorial.eyebrow} title={record.editorial.title} body={record.editorial.body} />
        </LabSection>
      ) : null}
      <EnquirySection name={record.name} type="info" />
    </SiteMain>
  );
}
