// The brand pages, one for every brand record (round 17; the Kronos and Florim pages too since wave 8, RD-06, CN-07), as
// SITE_PLAN.md 3.3 composes Brand: the back link to Brands, the title row (the record's legal name and summary, as the
// record writes them), the wide photograph of the brand's collection, the collections with their count, a few of the brand's
// products with a link to their listing, and the enquiry. Cards lead to the prototype's own pages for the collection and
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
import { getBrand, type CollectionCard as CollectionCardView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { brandEntry } from "./brands";
import { brandFacts, brandKicker } from "./BrandViews";
import { recordProducts, type ListedProduct } from "./catalogue-records";
import { EnquirySection } from "./EnquirySection";
import { siteTranslator } from "./messages";
import { brandsTrail, countLabel } from "./trails";
import { compositionHref, isCompositionCategory } from "./compositions";
import { categoryHref, categoryIds, categoryLabel, collectionPageHref, hasCollectionPage, pageHref, type PageName } from "./nav";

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
  /** The section's id, which its heading carries. */
  readonly id: string;
  /** The section's title: the category's label for a group of one category, none for the page's one products section. */
  readonly title?: string;
  readonly href: string;
  readonly cards: readonly ReactElement[];
}

/** A product's card: a kitchen composition (compositions.ts) leads to its place on its collection's page, every other product to its own. */
function productCard(product: ListedProduct, category: string, locale: Locale): ReactElement {
  return product.collection !== null && isCompositionCategory(category) ? product.card(compositionHref(product.collection.slug, product.id, locale)) : product.card();
}

/**
 * A few of the brand's products, those the catalogue lists by their category, in the taxonomy's order of their categories,
 * and where they all lead: their one collection's page when they all belong to one, else their category's page when they
 * are of one category, else the Collections index. A product that belongs to no collection is reached from no collection
 * card, and a link leads to one category's page only, so a brand whose products lie in several categories, some of them in
 * no collection, shows each category's first products with a link to that category's page (round 17, wave 8, BR-06).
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
      cards: own.slice(0, SHOWN_PRODUCTS).map((product) => productCard(product, category, locale)),
    }));
  }
  const collections = new Set(products.map((product) => product.collection?.slug ?? ""));
  const [only] = [...collections];
  const [category] = held;
  const one = collections.size === 1 && only !== undefined && only !== "" ? collectionPage(only, locale) : undefined;
  const href = one ?? (held.length === 1 && category !== undefined ? categoryHref(category.category, locale) : pageHref("collections", locale));
  return products.length === 0 ? [] : [{ id: "brand-products", href, cards: shown.map(({ product, category: own }) => productCard(product, own, locale)) }];
}

/** A listing's section: its heading, with the link to where all its products are, and its cards. */
function listingSection(listing: Listing, common: Translate): ReactElement {
  return (
    <section className="shell fb-brand-section" aria-labelledby={listing.id}>
      <SectionHeading id={listing.id} title={listing.title ?? common("products")} link={{ href: listing.href, label: common("allProducts") }} />
      <div className="ad-grid ad-grid--models">{listing.cards}</div>
    </section>
  );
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
  const [listings, entry] = await Promise.all([productListings(id, locale), brandEntry(id)]);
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
          <div className="ad-grid ad-grid--collections">{collections.map((card, index) => collectionCard(card, index, locale))}</div>
        </section>
      )}
      {listings.length > 0 && (only === undefined ? listings.map((listing) => <Fragment key={listing.id}>{listingSection(listing, common)}</Fragment>) : listingSection(only, common))}
      <EnquirySection name={brand.name} type="info" />
    </SiteMain>
  );
}
