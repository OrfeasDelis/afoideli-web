// The page of a collection that is a content record with no configurator (Fantini Nostromo), as ItacaView composes a
// collection from existing pieces: the compact introduction (back link, manufacturer, name, introduction, two or three
// counted facts, the one action, the hero photograph), the finishes and the collection's facts in the product page's two
// columns, the products as model cards, then the enquiry. Every count is read from the record. The finish group only
// shows the range: each product's own page lists the finishes its source documents for it.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { Icon } from "@/components/ds/Icon";
import { ModelCard } from "@/components/ds/ModelCard";
import { SwatchGroup, type SwatchOption } from "@/components/ds/Swatch";
import { KeyFacts } from "@/components/ds/SpecTable";
import { HeadRow } from "@/components/site/HeadRow";
import { ProductIntro } from "@/components/site/ProductIntro";
import { SWATCH_PIXELS } from "@/components/site/product-pictures";
import { SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import { getCollection, type CollectionView, type ProductCard } from "@/lib/content";
import { EnquirySection } from "./EnquirySection";
import { categoryHref, categoryLabel } from "./nav";

const LANG = "el";
const MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
const DESIGNER_LABEL = "Σχεδιαστής";

const finishCount = (count: number): string => `${count} ${count === 1 ? "φινίρισμα" : "φινιρίσματα"}`;
const modelCount = (count: number): string => `${count} ${count === 1 ? MODELS.one : MODELS.other}`;

/** The collection's card in a listing: the record's summary and card photograph, with the product and finish counts. */
export function recordCollectionCard(record: CollectionView, href: string, eager = true): ReactElement {
  return createElement(CollectionCard, {
    key: record.id,
    id: record.id,
    brand: record.brand.name,
    name: record.name,
    href,
    summary: record.summary,
    facts: [modelCount(record.products.total), finishCount(record.colours.length)],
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

function swatches(record: CollectionView): readonly SwatchOption[] {
  return record.colours.map((colour) => ({
    value: colour.id,
    name: colour.name,
    swatch: colour.swatch === null ? null : { src: colour.swatch, width: SWATCH_PIXELS, height: SWATCH_PIXELS, alt: "" },
    status: colour.status,
  }));
}

function Finishes({ record }: { readonly record: CollectionView }): ReactElement {
  return (
    <div className="ad-span-6 ad-stack site-col" id="finishes">
      <SiteSectionHead eyebrow="Γκάμα" title="Φινιρίσματα" />
      <SwatchGroup legend="Φινίρισμα" options={swatches(record)} size="lg" />
      <p className="ad-caption">Τα φινιρίσματα που αναγράφονται για κάθε είδος βρίσκονται στη σελίδα του.</p>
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

export async function RecordCollectionView({ slug }: { readonly slug: string }): Promise<ReactElement | null> {
  const record = await getCollection(LANG, slug);
  if (record === null) return null;
  const designer = record.keyFacts.find((row) => row.label === DESIGNER_LABEL)?.value;
  const hero = record.media.hero;
  return (
    <SiteMain>
      <div className="ad-wrap">
        <ProductIntro
          backHref={categoryHref("taps")}
          backLabel={categoryLabel("taps")}
          brand={record.brand.name}
          name={record.name}
          intro={record.intro}
          facts={[...(designer === undefined ? [] : [`Σχεδιασμός ${designer}`]), modelCount(record.products.total), finishCount(record.colours.length)]}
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
          <HeadRow id="record-collection-models" title="Προϊόντα" count={{ value: record.products.total, unit: MODELS }} />
          <div className="ad-grid ad-grid--models">{record.products.items.map(modelCard)}</div>
        </section>
      ) : null}
      <EnquirySection name={record.name} type="info" />
    </SiteMain>
  );
}
