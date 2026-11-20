// The Brands index, one cell for each of the brands the business works with (a link only where the brand has a page), and
// the Kronos and Florim pages, as the Floor + Bath design's Brands and Brand Profile pages compose them (round 13, task 4): the
// hero, then a section per kind (collections with their count, products with theirs), each card leading to its page. A brand with no products in the data shows no products
// section. The two pages are the demo dataset's, with the brand's collection records after its demo collections (Kronos:
// Kore, Giant and Crush, round 13 task D), served in the review stage only (demo-catalogue.ts); every brand record's page is
// BrandRecordView's. Round 17: in the page's language, its words from messages.
import { createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demo } from "@/components/ds-preview/demo/data";
import { Assist } from "@/components/ds/Assist";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import { BrandDirectory, type DirectoryBrand } from "@/components/floor-bath/pages/BrandDirectory";
import { BrandProfileHero, type BrandFact } from "@/components/floor-bath/pages/BrandProfileHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { brandLogos } from "@/lib/brand-logos";
import { getSite } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { brandCategoryLine, brandEntry, brandPageHref, linkedBrands, type BrandEntry } from "./brands";
import { modelCardFor } from "./cards";
import { allCollections } from "./catalogue-records";
import { BRAND_IDS, COLLECTION_IDS, collectionHref, modelHref } from "./demo-addresses";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { brandsTrail, countLabel, homeTrail } from "./trails";

type BrandId = (typeof BRAND_IDS)[number];

const isDemoBrand = (id: string): id is BrandId => (BRAND_IDS as readonly string[]).includes(id);

/** A demo brand's entry; throws, naming it, for a brand the demo has no page for. */
function brandOf(id: string): { readonly id: string; readonly name: string; readonly legal?: string } {
  if (!isDemoBrand(id)) throw new Error(`The demo dataset has no brand page for ${id}`);
  return demo.brands[id];
}

/** The facts a brand's fact rail states, all from the page's own data: its categories and the counts of what the page lists. */
export function brandFacts(entry: BrandEntry | undefined, collections: number, products: number | null, locale: Locale): readonly BrandFact[] {
  const common = siteTranslator(locale, "site.common");
  const line = entry === undefined ? "" : brandCategoryLine(entry, locale);
  return [
    ...(line === "" ? [] : [{ label: common("categories"), value: line }]),
    ...(collections === 0 ? [] : [{ label: common("collections"), value: String(collections) }]),
    ...(products === null || products === 0 ? [] : [{ label: common("products"), value: String(products) }]),
  ];
}

/** The kicker over a brand's name: the categories line, or none. */
export function brandKicker(entry: BrandEntry | undefined, locale: Locale): string {
  return entry === undefined ? "" : brandCategoryLine(entry, locale);
}

export async function BrandsIndexView({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.brandsPage");
  const common = siteTranslator(locale, "site.common");
  const site = await getSite(locale);
  const logos = brandLogos();
  const listed = await linkedBrands();
  const brands: readonly DirectoryBrand[] = listed.map((brand) => {
    const href = brandPageHref(brand, locale);
    return {
      id: brand.id,
      name: brand.name,
      line: brandCategoryLine(brand, locale),
      ...(logos[brand.id] === undefined ? {} : { logo: logos[brand.id] }),
      ...(href === undefined ? {} : { href }),
    };
  });
  return (
    <SiteMain>
      <PageHero trail={homeTrail(locale, common)} kicker={t("kicker", { count: listed.length })} title={common("brands")} deck={t("deck")} />
      <BrandDirectory brands={brands} />
      <div className="ad-wrap">
        <Assist title={site.assist.title} body={site.assist.body} visitHref={pageHref("contact", locale)} />
      </div>
    </SiteMain>
  );
}

/** The brand's collection records (Kronos: Kore, Giant, Crush since round 13, task D), as the listings draw their cards. */
async function recordCollectionCards(id: string, from: number, locale: Locale): Promise<readonly ReactElement[]> {
  const demoIds: readonly string[] = COLLECTION_IDS;
  const records = (await allCollections(locale)).filter(({ view }) => view.brand.slug === id && !demoIds.includes(view.id));
  return records.map(({ card }, index) => card(from + index < 3));
}

export async function BrandView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement> {
  const common = siteTranslator(locale, "site.common");
  const units = siteTranslator(locale, "site.units");
  const brand = brandOf(id);
  const entry = await brandEntry(id);
  const demoCollections = demo.collections.filter((collection) => collection.brand === id && (COLLECTION_IDS as readonly string[]).includes(collection.id));
  const demoCards = demoCollections.map((collection, index) =>
    createElement(CollectionCard, { key: collection.id, ...collectionCardProps([collection, { lang: locale, href: collectionHref(collection.id, locale), eager: index < 3 }]) }),
  );
  const collections = [...demoCards, ...(await recordCollectionCards(id, demoCards.length, locale))];
  const models = demo.models.filter((model) => model.brand === id);
  const logo = brandLogos()[id];
  return (
    <SiteMain>
      <BrandProfileHero
        trail={brandsTrail(locale, common)}
        name={brand.name}
        kicker={brandKicker(entry, locale)}
        {...(brand.legal === undefined ? {} : { deck: brand.legal })}
        {...(logo === undefined ? {} : { logo })}
        facts={brandFacts(entry, collections.length, models.length, locale)}
      />
      {collections.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-collections">
          <SectionHeading id="brand-collections" kicker={countLabel(collections.length, unitOf(units, "collections"))} title={common("collections")} />
          <div className="ad-grid ad-grid--collections">{collections}</div>
        </section>
      )}
      {models.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-products">
          <SectionHeading id="brand-products" kicker={countLabel(models.length, unitOf(units, "products"))} title={common("products")} />
          <div className="ad-grid ad-grid--models">
            {models.map((model) => createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id, locale), locale) }))}
          </div>
        </section>
      )}
    </SiteMain>
  );
}
