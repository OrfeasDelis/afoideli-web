// The Brands index and the brand pages (Kronos, Florim): each brand's collections and products from the demo dataset,
// as cards that lead to their pages. A brand with no products in the data shows no products section.
import { createElement, type ReactElement } from "react";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demo } from "@/components/ds-preview/demo/data";
import { ArrowLink } from "@/components/ds/Button";
import { BackLink } from "@/components/ds/BackLink";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHead } from "@/components/ds/SectionHead";
import { modelCardFor } from "./cards";
import { BRAND_IDS, brandHref, collectionHref, HREF, modelHref } from "./nav";

type BrandId = (typeof BRAND_IDS)[number];

function brandOf(id: BrandId): { readonly id: string; readonly name: string; readonly legal?: string } {
  return demo.brands[id];
}

const countOf = (count: number, one: string, other: string): string => `${count} ${count === 1 ? one : other}`;

export function BrandsIndexView(): ReactElement {
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-8) var(--space-section-sm)" }}>
        <div className="ad-stack" style={{ marginBottom: "var(--space-8)" }}>
          <h1 className="ad-h1">Brands</h1>
        </div>
        <ul className="ad-stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
          {BRAND_IDS.map((id) => {
            const brand = brandOf(id);
            const collections = demo.collections.filter((collection) => collection.brand === id).length;
            const models = demo.models.filter((model) => model.brand === id).length;
            const counts = [collections > 0 ? countOf(collections, "συλλογή", "συλλογές") : null, models > 0 ? countOf(models, "προϊόν", "προϊόντα") : null].filter(Boolean);
            return (
              <li
                key={id}
                style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "var(--space-2) var(--space-6)", paddingBottom: "var(--space-4)", borderBottom: "var(--border-hairline) solid var(--color-border-subtle)" }}
              >
                <ArrowLink href={brandHref(id)}>{brand.name}</ArrowLink>
                <span className="ad-caption">{counts.join(" · ")}</span>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}

export function BrandView({ id }: { readonly id: BrandId }): ReactElement {
  const brand = brandOf(id);
  const collections = demo.collections.filter((collection) => collection.brand === id);
  const models = demo.models.filter((model) => model.brand === id);
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-2) var(--space-section-sm)" }}>
        <BackLink href={HREF.brands}>Brands</BackLink>
        <div className="ad-stack" style={{ margin: "var(--space-4) 0 var(--space-section-sm)" }}>
          <h1 className="ad-h1">{brand.name}</h1>
          {brand.legal && <p className="ad-caption">{brand.legal}</p>}
        </div>
        {collections.length > 0 && (
          <section aria-labelledby="brand-collections" style={{ marginBottom: "var(--space-section)" }}>
            <SectionHead className="site-sechead" eyebrow="Πλακάκια" title="Συλλογές" />
            <div className="ad-grid ad-grid--collections">
              {collections.map((collection, index) =>
                createElement(CollectionCard, { key: collection.id, ...collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager: index < 3 }]) }),
              )}
            </div>
          </section>
        )}
        {models.length > 0 && (
          <section>
            <SectionHead className="site-sechead" eyebrow="Μπάνιο" title="Προϊόντα" />
            <div className="ad-grid ad-grid--models">
              {models.map((model) =>
                createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id)) }),
              )}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
