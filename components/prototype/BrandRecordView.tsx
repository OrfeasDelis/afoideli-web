// The brand pages of the brands with a content record (Zucchetti, Ceramica Cielo, Fantini), as SITE_PLAN.md 3.3 composes Brand:
// the back link to Brands, the title row (the record's legal name and summary, as the record writes them), the wide
// photograph of the brand's collection, the collections with their count, a few of the brand's products with a link to the
// category listing, and the enquiry. Cards lead to the prototype's own pages for the collection and the products. Round 17:
// in the page's language, its words from messages.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import { BrandProfileHero } from "@/components/floor-bath/pages/BrandProfileHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { brandLogos } from "@/lib/brand-logos";
import { getBrand, getCollection, type CollectionCard as CollectionCardView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { brandFacts, brandKicker } from "./BrandViews";
import { CIELO_ITEMS, ZUCCHETTI_ITEMS } from "./catalogue";
import { EnquirySection } from "./EnquirySection";
import { siteTranslator } from "./messages";
import { brandsTrail, countLabel } from "./trails";
import { collectionPageHref, compositionHref, isCompositionCollection, pageHref, type PageName, type RECORD_BRAND_IDS } from "./nav";
import { sanitaryCard } from "./SanitaryListing";
import { faucetCard } from "./TapsListing";

export type RecordBrandId = (typeof RECORD_BRAND_IDS)[number];

/** How many products the page shows before the link to the category listing. */
const SHOWN_PRODUCTS = 6;

/** Where each brand's collections live in the prototype, in the page's language; a collection with no page of its own is left off. */
function collectionPage(slug: string, locale: Locale): string | undefined {
  const pages: Readonly<Record<string, PageName>> = { "ceramica-cielo-itaca": "itaca", "fantini-nostromo": "nostromo", "scavolini-poetica": "poetica" };
  if (slug === "zucchetti-octo-x") return collectionPageHref(slug, locale);
  const name = Object.hasOwn(pages, slug) ? pages[slug] : undefined;
  return name === undefined ? undefined : pageHref(name, locale);
}

interface Listing {
  readonly href: string;
  readonly cards: readonly ReactElement[];
}

/** The model cards of a collection record, as the collection's own page lists them. */
async function recordProductCards(slug: string, locale: Locale): Promise<readonly ReactElement[]> {
  const collection = await getCollection(locale, slug);
  return (collection?.products.items ?? []).slice(0, SHOWN_PRODUCTS).map((card) =>
    createElement(ModelCard, {
      key: card.id,
      id: card.id,
      brand: card.brand.name,
      collection: card.collection?.name,
      name: card.name,
      href: isCompositionCollection(slug) ? compositionHref(card.slug, locale) : card.href,
      type: card.type,
      image: card.image,
      imageMode: card.imageMode,
    }),
  );
}

async function productListing(id: RecordBrandId, locale: Locale): Promise<Listing> {
  if (id === "fantini") return { href: pageHref("nostromo", locale), cards: await recordProductCards("fantini-nostromo", locale) };
  if (id === "scavolini") return { href: pageHref("poetica", locale), cards: await recordProductCards("scavolini-poetica", locale) };
  return id === "zucchetti"
    ? { href: pageHref("taps", locale), cards: ZUCCHETTI_ITEMS.slice(0, SHOWN_PRODUCTS).map((item) => faucetCard(item, locale)) }
    : { href: pageHref("sanitary", locale), cards: CIELO_ITEMS.slice(0, SHOWN_PRODUCTS).map((item) => sanitaryCard(item, locale)) };
}

function collectionCard(card: CollectionCardView, index: number, locale: Locale): ReactElement {
  return createElement(CollectionCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    name: card.name,
    href: collectionPage(card.slug, locale) ?? pageHref("soon", locale),
    summary: card.summary,
    facts: card.facts,
    colours: [],
    image: card.image,
    eager: index < 3,
  });
}

export async function BrandRecordView({ id, locale }: { readonly id: RecordBrandId; readonly locale: Locale }): Promise<ReactElement | null> {
  const common = siteTranslator(locale, "site.common");
  const brand = await getBrand(locale, id);
  if (brand === null) return null;
  const collections = brand.collections.items.filter((card) => collectionPage(card.slug, locale) !== undefined);
  const hero = brand.media.hero ?? collections[0]?.image ?? null;
  const listing = await productListing(id, locale);
  const logo = brandLogos()[id];
  return (
    <SiteMain>
      <BrandProfileHero
        trail={brandsTrail(locale, common)}
        name={brand.name}
        kicker={brandKicker(id, locale)}
        deck={brand.summary}
        {...(logo === undefined ? {} : { logo })}
        image={hero}
        facts={[
          ...(brand.legal === undefined || brand.legal === "" ? [] : [{ label: siteTranslator(locale, "site.brandsPage")("legalName"), value: brand.legal }]),
          ...brandFacts(id, collections.length, null, locale),
        ]}
      >
        <a className="button" href="#enquiry">
          {siteTranslator(locale, "tpl.infoPanel")("askAbout", { name: brand.name })}
        </a>
      </BrandProfileHero>
      {collections.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-collections">
          <SectionHeading
            id="brand-collections"
            kicker={countLabel(collections.length, unitOf(siteTranslator(locale, "site.units"), "collections"))}
            title={common("collections")}
          />
          <div className="ad-grid ad-grid--collections">{collections.map((card, index) => collectionCard(card, index, locale))}</div>
        </section>
      )}
      {listing.cards.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-products">
          <SectionHeading id="brand-products" title={common("products")} link={{ href: listing.href, label: common("allProducts") }} />
          <div className="ad-grid ad-grid--models">{listing.cards}</div>
        </section>
      )}
      <EnquirySection name={brand.name} type="info" />
    </SiteMain>
  );
}
