// The brand pages, one for every brand record (round 17; the Kronos and Florim pages too since wave 8, RD-06, CN-07), as
// SITE_PLAN.md 3.3 composes Brand: the back link to Brands, the title row (the record's legal name and summary, as the
// record writes them), the wide photograph of the brand's collection, the collections with their count (each card with the
// short counts the Collections index states for it, round 17, wave 9), a few of the brand's products with a link to their
// listing, and the enquiry. Cards lead to the prototype's own pages for the collection and
// the products. Round 17: in the page's language, its words from messages; the products are the brand's product records the
// catalogue lists (R-11), never a sample of the demo (wave 8), and the link leads to their one collection's page, else to
// their category's.
import { createElement, Fragment, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { BrandProfileHero } from "@/components/floor-bath/pages/BrandProfileHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf, type Translate } from "@/components/site/i18n";
import { brandLogos } from "@/lib/brand-logos";
import { getBrand, getCollection, type CollectionCard as CollectionCardView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { brandEntry } from "./brands";
import { brandFacts, brandKicker } from "./BrandViews";
import { cardWords, recordProducts, type ListedProduct } from "./catalogue-records";
import { EnquirySection } from "./EnquirySection";
import { siteTranslator } from "./messages";
import { brandsTrail, countLabel } from "./trails";
import { compositionHref, isCompositionCategory } from "./compositions";
import { listingFacts } from "./record-collection-card";
import { categoryHref, categoryIds, categoryLabel, collectionPageHref, pageHref } from "./nav";

/** How many products the page shows before the link to the category listing. */
const SHOWN_PRODUCTS = 6;

interface Listing {
  /** The section's id, which its heading carries. */
  readonly id: string;
  /** The section's title: the category's label for a group of one category, none for the page's one products section. */
  readonly title?: string;
  /** Where all its products are, and the link's words, named for what it opens (round 17, wave 9). */
  readonly href: string;
  readonly label: string;
  readonly cards: readonly ReactElement[];
}

/**
 * Where a brand's products all lead, named for what it opens (round 17, wave 9; the owner's «Name the link for what it
 * opens»): their one collection's page, by the collection's name as its maker writes it, when they all belong to one; else
 * their category's page, by the category's name, when they are of one category; else the Collections page, by the words
 * the menu and the footer give it.
 */
function productsTarget(products: readonly ListedProduct[], categories: readonly string[], locale: Locale): { readonly href: string; readonly label: string } {
  const collections = new Set(products.map((product) => product.collection?.slug ?? ""));
  const one = collections.size === 1 && !collections.has("") ? products[0]?.collection : undefined;
  if (one !== undefined && one !== null) return { href: collectionPageHref(one.slug, locale), label: one.name };
  const [category] = categories;
  if (categories.length === 1 && category !== undefined) return { href: categoryHref(category, locale), label: categoryLabel(category, locale) };
  return { href: pageHref("collections", locale), label: siteTranslator(locale, "site.nav")("allCollections") };
}

/** A product's card: a kitchen composition (compositions.ts) leads to its place on its collection's page, every other product to its own. */
function productCard(product: ListedProduct, category: string, locale: Locale): ReactElement {
  return product.collection !== null && isCompositionCategory(category) ? product.card(compositionHref(product.collection.slug, product.id, locale)) : product.card();
}

/**
 * A few of the brand's products, those the catalogue lists by their category, in the taxonomy's order of their categories,
 * and where they all lead (productsTarget): their one collection's page when they all belong to one, else their category's
 * page when they are of one category, else the Collections index. A product that belongs to no collection is reached from
 * no collection card, and a link leads to one category's page only, so a brand whose products lie in several categories,
 * some of them in no collection, shows each category's first products with a link to that category's page, named for it
 * (round 17, wave 8, BR-06).
 */
async function productListings(id: string, locale: Locale): Promise<readonly Listing[]> {
  const byCategory = await Promise.all(categoryIds().map(async (category) => ({ category, products: (await recordProducts(category, locale)).filter((product) => product.brand.slug === id) })));
  const held = byCategory.filter(({ products }) => products.length > 0);
  const products = held.flatMap((entry) => entry.products);
  const shown = held.flatMap(({ category, products: own }) => own.map((product) => ({ product, category }))).slice(0, SHOWN_PRODUCTS);
  if (held.length > 1 && products.some((product) => product.collection === null)) {
    return held.map(({ category, products: own }) => ({
      id: `brand-products-${category}`,
      title: categoryLabel(category, locale),
      href: categoryHref(category, locale),
      label: categoryLabel(category, locale),
      cards: own.slice(0, SHOWN_PRODUCTS).map((product) => productCard(product, category, locale)),
    }));
  }
  const target = productsTarget(products, held.map((entry) => entry.category), locale);
  return products.length === 0 ? [] : [{ id: "brand-products", ...target, cards: shown.map(({ product, category: own }) => productCard(product, own, locale)) }];
}

/** A listing's section: its heading, with the link to where all its products are, and its cards. */
function listingSection(listing: Listing, common: Translate): ReactElement {
  return (
    <section className="shell fb-brand-section" aria-labelledby={listing.id}>
      <SectionHeading id={listing.id} title={listing.title ?? common("products")} link={{ href: listing.href, label: listing.label }} />
      <div className="ad-grid ad-grid--models">{listing.cards}</div>
    </section>
  );
}

/**
 * A collection's card, with the short counts the Collections index states for it (round 17, wave 9; the owner's «The same
 * short counts as on the Collections page»): `facts` is listingFacts' line, which the listings' cards read too.
 */
function collectionCard(card: CollectionCardView, facts: readonly string[], index: number, locale: Locale): ReactElement {
  return createElement(CollectionCard, {
    key: card.id,
    id: card.id,
    brand: card.brand.name,
    name: card.name,
    href: collectionPageHref(card.slug, locale),
    summary: card.summary,
    facts,
    colours: [],
    image: card.image,
    eager: index < 3,
  });
}

/** Each collection's short counts, by its slug, as the Collections index states them (listingFacts). */
async function collectionFacts(cards: readonly CollectionCardView[], locale: Locale): Promise<ReadonlyMap<string, readonly string[]>> {
  const words = cardWords(locale);
  const views = await Promise.all(cards.map((card) => getCollection(locale, card.slug)));
  return new Map(views.flatMap((view) => (view === null ? [] : [[view.slug, listingFacts(view, words)] as const])));
}

export async function BrandRecordView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement | null> {
  const common = siteTranslator(locale, "site.common");
  const brand = await getBrand(locale, id);
  if (brand === null) return null;
  const collections = brand.collections.items;
  const hero = brand.media.hero ?? collections[0]?.image ?? null;
  const [listings, entry, facts] = await Promise.all([productListings(id, locale), brandEntry(id), collectionFacts(collections, locale)]);
  const only = listings.length === 1 ? listings[0] : undefined;
  const logo = brandLogos()[id];
  return (
    <SiteMain>
      <BrandProfileHero
        trail={brandsTrail(locale, common)}
        name={brand.name}
        kicker={brandKicker(entry, locale)}
        deck={brand.summary}
        {...(logo === undefined ? {} : { logo })}
        image={hero}
        facts={[
          ...(brand.legal === undefined || brand.legal === "" ? [] : [{ label: siteTranslator(locale, "site.brandsPage")("legalName"), value: brand.legal }]),
          ...brandFacts(entry, collections.length, null, locale),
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
          <div className="ad-grid ad-grid--collections">{collections.map((card, index) => collectionCard(card, facts.get(card.slug) ?? [], index, locale))}</div>
        </section>
      )}
      {listings.length > 0 && (only === undefined ? listings.map((listing) => <Fragment key={listing.id}>{listingSection(listing, common)}</Fragment>) : listingSection(only, common))}
      <EnquirySection name={brand.name} type="info" />
    </SiteMain>
  );
}
