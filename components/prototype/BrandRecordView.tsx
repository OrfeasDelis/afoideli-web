// The page of a brand that has a content record, as SITE_PLAN.md 3.3 composes Brand: the back link to Brands, the title
// row (the record's legal name and summary, as the record writes them), the wide photograph of the brand's collection,
// the collections with their count, a few of the brand's products with a link to where they are all listed, and the
// enquiry. Round 18: the page is built from the record alone, for any brand record, so a brand an importer or the agent
// API writes has its page with no code. Two brands still take their products from the supplier catalogue the category
// listings use (Zucchetti, Ceramica Cielo); every other brand shows its first collection's products.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import { BrandProfileHero } from "@/components/floor-bath/pages/BrandProfileHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { brandLogos } from "@/lib/brand-logos";
import { getBrand, getCollection, type BrandView, type CollectionCard as CollectionCardView } from "@/lib/content";
import { brandFacts, brandKicker, COLLECTIONS } from "./BrandViews";
import { CIELO_ITEMS, ZUCCHETTI_ITEMS } from "./catalogue";
import { EnquirySection } from "./EnquirySection";
import { BRANDS_TRAIL, countLabel } from "./trails";
import { HREF, collectionPageHref, compositionHref, hasCollectionPage, isCompositionCollection } from "./nav";
import { sanitaryCard } from "./SanitaryListing";
import { faucetCard } from "./TapsListing";

const LANG = "el";
/** How many products the page shows before the link to the category listing. */
const SHOWN_PRODUCTS = 6;

interface Listing {
  /** Where all of the brand's products are listed, when one page lists them. */
  readonly href?: string;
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

/** The brands whose products the category listings draw from the supplier catalogue, with that listing's page and cards. */
const CATALOGUE_LISTINGS: Readonly<Record<string, () => Listing>> = {
  zucchetti: () => ({ href: HREF.taps, cards: ZUCCHETTI_ITEMS.slice(0, SHOWN_PRODUCTS).map(faucetCard) }),
  "ceramica-cielo": () => ({ href: HREF.sanitary, cards: CIELO_ITEMS.slice(0, SHOWN_PRODUCTS).map(sanitaryCard) }),
};

/** A few of the brand's products: the catalogue listing's for the two brands above, else the first collection's own. */
async function productListing(brand: BrandView, collections: readonly CollectionCardView[]): Promise<Listing> {
  const catalogue = Object.hasOwn(CATALOGUE_LISTINGS, brand.slug) ? CATALOGUE_LISTINGS[brand.slug] : undefined;
  if (catalogue !== undefined) return catalogue();
  const first = collections[0];
  return first === undefined ? { cards: [] } : { href: collectionPageHref(first.slug), cards: await recordProductCards(first.slug) };
}

function collectionCard(card: CollectionCardView, index: number): ReactElement {
  return createElement(CollectionCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    name: card.name,
    href: collectionPageHref(card.slug),
    summary: card.summary,
    facts: card.facts,
    colours: [],
    image: card.image,
    eager: index < 3,
  });
}

export async function BrandRecordView({ id }: { readonly id: string }): Promise<ReactElement | null> {
  const brand = await getBrand(LANG, id);
  if (brand === null) return null;
  // Every served collection record has a page of the one template, but for an address whose page stands elsewhere.
  const collections = brand.collections.items.filter((card) => hasCollectionPage(card.slug));
  const hero = brand.media.hero ?? collections[0]?.image ?? null;
  const listing = await productListing(brand, collections);
  const logos = brandLogos();
  const logo = Object.hasOwn(logos, id) ? logos[id] : undefined;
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
          <SectionHeading id="brand-products" title="Προϊόντα" {...(listing.href === undefined ? {} : { link: { href: listing.href, label: "Όλα τα προϊόντα" } })} />
          <div className="ad-grid ad-grid--models">{listing.cards}</div>
        </section>
      )}
      <EnquirySection name={brand.name} type="info" />
    </SiteMain>
  );
}
