// The brand pages of the brands with a content record (every brand record but the demo's Kronos and Florim, round 17), as
// SITE_PLAN.md 3.3 composes Brand: the back link to Brands, the title row (the record's legal name and summary, as the
// record writes them), the wide photograph of the brand's collection, the collections with their count, a few of the brand's
// products with a link to their listing, and the enquiry. Cards lead to the prototype's own pages for the collection and
// the products.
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
import { HREF, collectionPageHref, compositionHref, hasCollectionPage, isCompositionCollection } from "./nav";
import { sanitaryCard } from "./SanitaryListing";
import { faucetCard } from "./TapsListing";

const LANG = "el";
/** How many products the page shows before the link to the category listing. */
const SHOWN_PRODUCTS = 6;

/** Where each brand's collections live in the prototype: these four at their named pages, every other at its own (round 17). */
const COLLECTION_PAGES: Readonly<Record<string, string>> = {
  "zucchetti-octo-x": collectionPageHref("zucchetti-octo-x"),
  "ceramica-cielo-itaca": HREF.itaca,
  "fantini-nostromo": HREF.nostromo,
  "scavolini-poetica": HREF.poetica,
};

/** A collection's page, or undefined when it has none of its own (its card is then left off). */
function collectionPage(slug: string): string | undefined {
  return COLLECTION_PAGES[slug] ?? (hasCollectionPage(slug) ? collectionPageHref(slug) : undefined);
}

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

/** A few products: the catalogue's for Zucchetti and Ceramica Cielo, else those of the brand's first collection, linked to its page. */
async function productListing(id: string, firstCollection: string | undefined): Promise<Listing> {
  if (id === "fantini") return { href: HREF.nostromo, cards: await recordProductCards("fantini-nostromo") };
  if (id === "scavolini") return { href: HREF.poetica, cards: await recordProductCards("scavolini-poetica") };
  if (id === "zucchetti") return { href: HREF.taps, cards: ZUCCHETTI_ITEMS.slice(0, SHOWN_PRODUCTS).map(faucetCard) };
  if (id === "ceramica-cielo") return { href: HREF.sanitary, cards: CIELO_ITEMS.slice(0, SHOWN_PRODUCTS).map(sanitaryCard) };
  const href = firstCollection === undefined ? undefined : collectionPage(firstCollection);
  return firstCollection === undefined || href === undefined ? { href: HREF.collections, cards: [] } : { href, cards: await recordProductCards(firstCollection) };
}

function collectionCard(card: CollectionCardView, index: number): ReactElement {
  return createElement(CollectionCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    name: card.name,
    href: collectionPage(card.slug) ?? HREF.soon,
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
  const collections = brand.collections.items.filter((card) => collectionPage(card.slug) !== undefined);
  const hero = brand.media.hero ?? collections[0]?.image ?? null;
  const listing = await productListing(id, collections[0]?.slug);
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
