// The Brands index, one cell for each of the brands the business works with (a link only where the brand has a page), and
// the Kronos and Florim pages, as the Floor + Bath design's Brands and Brand Profile pages compose them (round 13, task 4): the
// hero, then a section per kind (collections with their count, products with theirs), each card leading to its page. A brand with no products in the data shows no products
// section. The two pages are the demo dataset's; the pages of Zucchetti and Ceramica Cielo are BrandRecordView's.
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
import { brandLogos } from "@/lib/brand-logos";
import { getSite } from "@/lib/content";
import { BRANDS, brandCategoryLine } from "./brands";
import { modelCardFor } from "./cards";
import { BRAND_IDS, collectionHref, HREF, modelHref } from "./nav";
import { BRANDS_TRAIL, countLabel, HOME_TRAIL } from "./trails";

type BrandId = (typeof BRAND_IDS)[number];

function brandOf(id: BrandId): { readonly id: string; readonly name: string; readonly legal?: string } {
  return demo.brands[id];
}

export const COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
export const PRODUCTS = { one: "προϊόν", other: "προϊόντα" } as const;
const BRANDS_DECK = "Τα brands με τα οποία συνεργαζόμαστε, με τις κατηγορίες στις οποίες τα παρουσιάζουμε. Όπου υπάρχει σελίδα brand, ανοίγει από τη λίστα.";

/** The facts a brand's fact rail states, all from the page's own data: its categories and the counts of what the page lists. */
export function brandFacts(id: string, collections: number, products: number | null): readonly BrandFact[] {
  const entry = BRANDS.find((brand) => brand.id === id);
  const line = entry === undefined ? "" : brandCategoryLine(entry);
  return [
    ...(line === "" ? [] : [{ label: "Κατηγορίες", value: line }]),
    ...(collections === 0 ? [] : [{ label: "Συλλογές", value: String(collections) }]),
    ...(products === null || products === 0 ? [] : [{ label: "Προϊόντα", value: String(products) }]),
  ];
}

/** The kicker over a brand's name: the categories line, or none. */
export function brandKicker(id: string): string {
  const entry = BRANDS.find((brand) => brand.id === id);
  return entry === undefined ? "" : brandCategoryLine(entry);
}

export async function BrandsIndexView(): Promise<ReactElement> {
  const site = await getSite("el");
  const logos = brandLogos();
  const brands: readonly DirectoryBrand[] = BRANDS.map((brand) => ({
    id: brand.id,
    name: brand.name,
    line: brandCategoryLine(brand),
    ...(logos[brand.id] === undefined ? {} : { logo: logos[brand.id] }),
    ...(brand.href === undefined ? {} : { href: brand.href }),
  }));
  return (
    <SiteMain>
      <PageHero trail={HOME_TRAIL} kicker={`${BRANDS.length} brands`} title="Brands" deck={BRANDS_DECK} />
      <BrandDirectory brands={brands} />
      <div className="ad-wrap">
        <Assist title={site.assist.title} body={site.assist.body} visitHref={HREF.contact} />
      </div>
    </SiteMain>
  );
}

export function BrandView({ id }: { readonly id: BrandId }): ReactElement {
  const brand = brandOf(id);
  const collections = demo.collections.filter((collection) => collection.brand === id);
  const models = demo.models.filter((model) => model.brand === id);
  const logo = brandLogos()[id];
  return (
    <SiteMain>
      <BrandProfileHero
        trail={BRANDS_TRAIL}
        name={brand.name}
        kicker={brandKicker(id)}
        {...(brand.legal === undefined ? {} : { deck: brand.legal })}
        {...(logo === undefined ? {} : { logo })}
        facts={brandFacts(id, collections.length, models.length)}
      />
      {collections.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-collections">
          <SectionHeading id="brand-collections" kicker={countLabel(collections.length, COLLECTIONS)} title="Συλλογές" />
          <div className="ad-grid ad-grid--collections">
            {collections.map((collection, index) =>
              createElement(CollectionCard, { key: collection.id, ...collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager: index < 3 }]) }),
            )}
          </div>
        </section>
      )}
      {models.length > 0 && (
        <section className="shell fb-brand-section" aria-labelledby="brand-products">
          <SectionHeading id="brand-products" kicker={countLabel(models.length, PRODUCTS)} title="Προϊόντα" />
          <div className="ad-grid ad-grid--models">
            {models.map((model) => createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id)) }))}
          </div>
        </section>
      )}
    </SiteMain>
  );
}
