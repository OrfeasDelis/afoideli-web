// The brand pages of the brands with a content record (every brand record but the demo's Kronos and Florim, round 17), as
// SITE_PLAN.md 3.3 composes Brand: the back link to Brands, the title row (the record's legal name and summary, as the
// record writes them), the wide photograph of the brand's collection, the collections with their count, a few of the brand's
// products with a link to their listing, and the enquiry. Cards lead to the prototype's own pages for the collection and
// the products. Round 17: in the page's language, its words from messages.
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
import { collectionPageHref, compositionHref, hasCollectionPage, isCompositionCollection, pageHref, type PageName } from "./nav";
import { sanitaryCard } from "./SanitaryListing";
import { faucetCard } from "./TapsListing";

/** How many products the page shows before the link to the category listing. */
const SHOWN_PRODUCTS = 6;

/** The collections whose page is one of the prototype's named pages; every other collection record stands at its own (round 17). */
const NAMED_PAGES: Readonly<Record<string, PageName>> = { "ceramica-cielo-itaca": "itaca", "fantini-nostromo": "nostromo", "scavolini-poetica": "poetica" };

/** A collection's page in the page's language, or undefined when it has none of its own (its card is then left off). */
function collectionPage(slug: string, locale: Locale): string | undefined {
  const name = Object.hasOwn(NAMED_PAGES, slug) ? NAMED_PAGES[slug] : undefined;
  if (name !== undefined) return pageHref(name, locale);
  return hasCollectionPage(slug) ? collectionPageHref(slug, locale) : undefined;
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

/** A few products: the catalogue's for Zucchetti and Ceramica Cielo, else those of the brand's first collection, linked to its page. */
async function productListing(id: string, firstCollection: string | undefined, locale: Locale): Promise<Listing> {
  if (id === "fantini") return { href: pageHref("nostromo", locale), cards: await recordProductCards("fantini-nostromo", locale) };
  if (id === "scavolini") return { href: pageHref("poetica", locale), cards: await recordProductCards("scavolini-poetica", locale) };
  if (id === "zucchetti") return { href: pageHref("taps", locale), cards: ZUCCHETTI_ITEMS.slice(0, SHOWN_PRODUCTS).map((item) => faucetCard(item, locale)) };
  if (id === "ceramica-cielo") return { href: pageHref("sanitary", locale), cards: CIELO_ITEMS.slice(0, SHOWN_PRODUCTS).map((item) => sanitaryCard(item, locale)) };
  const href = firstCollection === undefined ? undefined : collectionPage(firstCollection, locale);
  return firstCollection === undefined || href === undefined
    ? { href: pageHref("collections", locale), cards: [] }
    : { href, cards: await recordProductCards(firstCollection, locale) };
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

export async function BrandRecordView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement | null> {
  const common = siteTranslator(locale, "site.common");
  const brand = await getBrand(locale, id);
  if (brand === null) return null;
  const collections = brand.collections.items.filter((card) => collectionPage(card.slug, locale) !== undefined);
  const hero = brand.media.hero ?? collections[0]?.image ?? null;
  const listing = await productListing(id, collections[0]?.slug, locale);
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
