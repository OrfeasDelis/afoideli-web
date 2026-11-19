// The brand pages of the brands with a content record (Zucchetti, Ceramica Cielo, Fantini), as SITE_PLAN.md 3.3 composes Brand:
// the back link to Brands, the title row (the record's legal name and summary, as the record writes them), the wide
// photograph of the brand's collection, the collections with their count, a few of the brand's products with a link to the
// category listing, and the enquiry. Cards lead to the prototype's own pages for the collection and the products.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import { BrandProfileHero } from "@/components/floor-bath/pages/BrandProfileHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { brandLogos } from "@/lib/brand-logos";
import { getBrand, getCollection, type CollectionCard as CollectionCardView } from "@/lib/content";
import { brandFacts, brandKicker, COLLECTIONS } from "./BrandViews";
import { CIELO_ITEMS, ZUCCHETTI_ITEMS } from "./catalogue";
import { EnquirySection } from "./EnquirySection";
import { BRANDS_TRAIL, countLabel } from "./trails";
import { HREF, collectionPageHref, compositionHref, isCompositionCollection, type RECORD_BRAND_IDS } from "./nav";
import { sanitaryCard } from "./SanitaryListing";
import { faucetCard } from "./TapsListing";

export type RecordBrandId = (typeof RECORD_BRAND_IDS)[number];

const LANG = "el";
/** How many products the page shows before the link to the category listing. */
const SHOWN_PRODUCTS = 6;

/** Where each brand's collections live in the prototype; a collection with no page of its own is left off. */
const COLLECTION_PAGES: Readonly<Record<string, string>> = {
  "zucchetti-octo-x": collectionPageHref("zucchetti-octo-x"),
  "ceramica-cielo-itaca": HREF.itaca,
  "fantini-nostromo": HREF.nostromo,
  "scavolini-poetica": HREF.poetica,
};

interface Listing {
  readonly href: string;
  readonly cards: readonly ReactElement[];
}

/** The model cards of a collection record, as the collection's own page lists them. */
async function recordProductCards(slug: string): Promise<readonly ReactElement[]> {
  const collection = await getCollection(LANG, slug);
  return (collection?.products.items ?? []).slice(0, SHOWN_PRODUCTS).map((card) =>
    createElement(ModelCard, {
      key: card.id,
      id: card.id,
      brand: card.brand.name,
      collection: card.collection?.name,
      name: card.name,
      href: isCompositionCollection(slug) ? compositionHref(card.slug) : card.href,
      type: card.type,
      image: card.image,
      imageMode: card.imageMode,
    }),
  );
}

async function productListing(id: RecordBrandId): Promise<Listing> {
  if (id === "fantini") return { href: HREF.nostromo, cards: await recordProductCards("fantini-nostromo") };
  if (id === "scavolini") return { href: HREF.poetica, cards: await recordProductCards("scavolini-poetica") };
  return id === "zucchetti"
    ? { href: HREF.taps, cards: ZUCCHETTI_ITEMS.slice(0, SHOWN_PRODUCTS).map(faucetCard) }
    : { href: HREF.sanitary, cards: CIELO_ITEMS.slice(0, SHOWN_PRODUCTS).map(sanitaryCard) };
}

function collectionCard(card: CollectionCardView, index: number): ReactElement {
  return createElement(CollectionCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    name: card.name,
    href: COLLECTION_PAGES[card.slug] ?? HREF.soon,
    summary: card.summary,
    facts: card.facts,
    colours: [],
    image: card.image,
    eager: index < 3,
  });
}

export async function BrandRecordView({ id }: { readonly id: RecordBrandId }): Promise<ReactElement | null> {
  const brand = await getBrand(LANG, id);
  if (brand === null) return null;
  const collections = brand.collections.items.filter((card) => COLLECTION_PAGES[card.slug] !== undefined);
  const hero = brand.media.hero ?? collections[0]?.image ?? null;
  const listing = await productListing(id);
  const logo = brandLogos()[id];
  return (
    <SiteMain>
      <BrandProfileHero
        trail={BRANDS_TRAIL}
        name={brand.name}
        kicker={brandKicker(id)}
        deck={brand.summary}
        {...(logo === undefined ? {} : { logo })}
        image={hero}
        facts={[...(brand.legal === undefined || brand.legal === "" ? [] : [{ label: "Επωνυμία", value: brand.legal }]), ...brandFacts(id, collections.length, null)]}
      >
        <a className="button" href="#enquiry">{`Ζητήστε πληροφορίες για ${brand.name}`}</a>
      </BrandProfileHero>
      {collections.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-collections">
          <SectionHeading id="brand-collections" kicker={countLabel(collections.length, COLLECTIONS)} title="Συλλογές" />
          <div className="ad-grid ad-grid--collections">{collections.map(collectionCard)}</div>
        </section>
      )}
      {listing.cards.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-products">
          <SectionHeading id="brand-products" title="Προϊόντα" link={{ href: listing.href, label: "Όλα τα προϊόντα" }} />
          <div className="ad-grid ad-grid--models">{listing.cards}</div>
        </section>
      )}
      <EnquirySection name={brand.name} type="info" />
    </SiteMain>
  );
}
