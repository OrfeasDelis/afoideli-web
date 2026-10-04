// The Brands index and the brand pages (Kronos, Florim), as SITE_PLAN.md 3.3 composes them: a page intro, then a
// section per kind (collections with their count, products with theirs), each card leading to its page. A brand with no
// products in the data shows no products section. Everything is the demo dataset's.
import { createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demo } from "@/components/ds-preview/demo/data";
import { ArrowLink } from "@/components/ds/Button";
import { BackLink } from "@/components/ds/BackLink";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import { HeadRow } from "@/components/site/HeadRow";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { modelCardFor } from "./cards";
import { BRAND_IDS, brandHref, collectionHref, HREF, modelHref } from "./nav";

type BrandId = (typeof BRAND_IDS)[number];

function brandOf(id: BrandId): { readonly id: string; readonly name: string; readonly legal?: string } {
  return demo.brands[id];
}

const COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const PRODUCTS = { one: "προϊόν", other: "προϊόντα" } as const;
const countOf = (count: number, unit: { readonly one: string; readonly other: string }): string => `${count} ${count === 1 ? unit.one : unit.other}`;

export function BrandsIndexView(): ReactElement {
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Brands" />
        <ul className="ad-stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {BRAND_IDS.map((id) => {
            const collections = demo.collections.filter((collection) => collection.brand === id).length;
            const models = demo.models.filter((model) => model.brand === id).length;
            const counts = [collections > 0 ? countOf(collections, COLLECTIONS) : null, models > 0 ? countOf(models, PRODUCTS) : null].filter(Boolean);
            return (
              <li
                key={id}
                style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "var(--space-2) var(--space-6)", paddingBottom: "var(--space-4)", borderBottom: "var(--border-hairline) solid var(--color-border-subtle)" }}
              >
                <ArrowLink href={brandHref(id)}>{brandOf(id).name}</ArrowLink>
                <span className="ad-caption">{counts.join(" · ")}</span>
              </li>
            );
          })}
        </ul>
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
