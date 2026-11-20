// The related products the record names, as one compact row of the system's model cards (four across from 1050px, three,
// two on phones), each a photograph, the name as its one link, its function line and the save toggle. Where every card
// is the product's own brand, the brand line is left to the page, which states it once in the kicker.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ModelCard } from "@/components/ds/ModelCard";
import { countLabel } from "@/components/prototype/count-label";
import { unitOf } from "@/components/site/i18n";
import type { ProductView } from "@/lib/content";
import { CollectionSection } from "../collection/CollectionSection";
import { relatedTitle } from "./model";

export function RelatedSection({ view }: { readonly view: ProductView }): ReactElement {
  const t = useTranslations("site.product");
  const units = useTranslations("site.units");
  const brandStated = view.related.every((card) => card.brand.slug === view.brand.slug);
  return (
    <CollectionSection id="related" kicker={countLabel(view.related.length, unitOf(units, "products"))} title={relatedTitle(view, t)}>
      <div className={brandStated ? "fb-product-related fb-product-related--brand-stated" : "fb-product-related"}>
        {view.related.map((card) => (
          <ModelCard
            key={card.id}
            id={card.id}
            brand={card.brand.name}
            name={card.name}
            href={card.href}
            type={card.type}
            facts={card.facts ?? []}
            image={card.image}
            imageMode={card.imageMode}
          />
        ))}
      </div>
    </CollectionSection>
  );
}
