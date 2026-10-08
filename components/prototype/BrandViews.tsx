// The Brands index, one row for each of the brands the business works with (a link only where the brand has a page), and
// the Kronos and Florim pages, as SITE_PLAN.md 3.3 composes them: a page intro, then a section per kind (collections with
// their count, products with theirs), each card leading to its page. A brand with no products in the data shows no products
// section. The two pages are the demo dataset's; the pages of Zucchetti and Ceramica Cielo are BrandRecordView's.
import { createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { Assist } from "@/components/ds/Assist";
import { BackLink } from "@/components/ds/BackLink";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import type { ImageView } from "@/components/ds/types";
import { CategoryIndex } from "@/components/site/CategoryIndex";
import { HeadRow } from "@/components/site/HeadRow";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { getCollection, getSite } from "@/lib/content";
import { BRANDS, brandCategoryLine, pickPhotograph } from "./brands";
import { modelCardFor } from "./cards";
import { BRAND_IDS, collectionHref, HREF, modelHref } from "./nav";

type BrandId = (typeof BRAND_IDS)[number];

function brandOf(id: BrandId): { readonly id: string; readonly name: string; readonly legal?: string } {
  return demo.brands[id];
}

/** The collection whose hero stands for a brand with a content record. */
const RECORD_HERO: Readonly<Record<string, string>> = { zucchetti: "zucchetti-octo-x", "ceramica-cielo": "ceramica-cielo-itaca", fantini: "fantini-nostromo", scavolini: "scavolini-poetica" };

const COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const PRODUCTS = { one: "προϊόν", other: "προϊόντα" } as const;

/** A brand's photograph on the index: a collection's hero, else its first collection's card image (what the listing's card shows), from the demo dataset (Kronos, Florim) or from the brand's record. */
async function brandPhotograph(id: string): Promise<ImageView> {
  const slug = RECORD_HERO[id];
  if (slug !== undefined) return pickPhotograph((await getCollection("el", slug))?.media.hero, (await getCollection("el", slug))?.media.card);
  const own = demo.collections.filter((collection) => collection.brand === id);
  const hero = own.find((collection) => collection.media.hero)?.media.hero;
  const first = own[0];
  const card = first === undefined ? undefined : collectionCardProps([first, { lang: "el" }]).image;
  return pickPhotograph(hero === undefined ? null : demoImage(hero.src, localize(hero.alt, "el"), "50% 62%"), card);
}

export async function BrandsIndexView(): Promise<ReactElement> {
  const [site, photographs] = await Promise.all([getSite("el"), Promise.all(BRANDS.map((brand) => brandPhotograph(brand.id)))]);
  const entries = BRANDS.map((brand, index) => ({
    id: brand.id,
    label: brand.name,
    line: brandCategoryLine(brand),
    image: photographs[index] ?? null,
    ...(brand.href === undefined ? {} : { href: brand.href }),
  }));
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Brands" />
        <p className="ad-resultcount">
          <strong>{BRANDS.length}</strong> brands
        </p>
        <CategoryIndex entries={entries} />
      </div>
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
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={HREF.brands}>Brands</BackLink>
        <div style={{ marginTop: "var(--space-4)" }}>
          <PageIntro title={brand.name} intro={brand.legal} />
        </div>
      </div>
      {collections.length > 0 && (
        <section className="ad-wrap" aria-labelledby="brand-collections">
          <HeadRow id="brand-collections" title="Συλλογές" count={{ value: collections.length, unit: COLLECTIONS }} />
          <div className="ad-grid ad-grid--collections">
            {collections.map((collection, index) =>
              createElement(CollectionCard, { key: collection.id, ...collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager: index < 3 }]) }),
            )}
          </div>
        </section>
      )}
      {models.length > 0 && (
        <section className="ad-wrap" aria-labelledby="brand-products">
          <HeadRow id="brand-products" title="Προϊόντα" count={{ value: models.length, unit: PRODUCTS }} />
          <div className="ad-grid ad-grid--models">
            {models.map((model) => createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id)) }))}
          </div>
        </section>
      )}
    </SiteMain>
  );
}
