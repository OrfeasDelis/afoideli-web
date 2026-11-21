// The collection's products: the system's model cards in a compact grid (four across, three, two on phones), each a
// photograph, the name as its one link, one line and the facts its source states, with the save toggle; the brand line
// is left to the page, which states it once. A made-to-measure family's products are compositions: the same section
// shows them as the editorial sequence (DECISIONS.md 2026-10-08), each photograph with its caption and door line, its
// id the composition's slug, which the old composition addresses lead to. From 761px two across, the first composition
// across both columns (A-08, collection.css), so each photograph is drawn at half the page from the second on.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { Media, SIZES_FULL, SIZES_HALF } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { countLabel } from "@/components/prototype/count-label";
import { compositionCaption, doorLine, photoWidth } from "@/components/prototype/poetica-editorial";
import type { CollectionView, ProductCard } from "@/lib/content";
import { CollectionSection } from "./CollectionSection";
import { byPicture, ProductLines } from "./shared/ProductLines";
import { firstOf, ShowAllRest } from "./shared/ShowAllRest";
import { productUnits, type Family } from "./model";

/** Where a composition's photograph is held in its frame: the room's working height. */
const SCENE_POSITION = "50% 60%";

function Composition({ card, index }: { readonly card: ProductCard; readonly index: number }): ReactElement {
  const width = photoWidth(index);
  const line = doorLine(card.summary, card.type);
  return (
    <figure id={card.slug} className={`site-editorial__item site-editorial__item--${width}`}>
      <Media image={card.image === null ? null : { ...card.image, position: SCENE_POSITION }} ratio="3x2" sizes={index === 0 ? SIZES_FULL : SIZES_HALF} />
      <figcaption className="site-editorial__caption">
        <p className="ad-caption">{compositionCaption(card.name, card.type)}</p>
        {line === null ? null : <p className="ad-body">{line}</p>}
      </figcaption>
    </figure>
  );
}

/** The model cards of a collection's grid. */
function Cards({ items }: { readonly items: readonly ProductCard[] }): ReactElement {
  return (
    <div className="fb-collection-grid">
      {items.map((card) => (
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
  );
}

export function ProductsSection({ view, family }: { readonly view: CollectionView; readonly family: Family }): ReactElement {
  const units = productUnits(family, useTranslations("site.collection"), useTranslations("site.units"));
  const kicker = countLabel(view.products.total, units);
  if (family.products === "compositions") {
    return (
      <CollectionSection id="products" kicker={kicker} title={units.title} bleed>
        <div className="site-editorial fb-collection-sequence">
          {view.products.items.map((card, index) => (
            <Composition key={card.id} card={card} index={index} />
          ))}
        </div>
      </CollectionSection>
    );
  }
  // Round 17, wave 4: a product without a picture is a line of its name under the cards, never an empty frame
  // (Pierre Vive's skirting), in the families that list such products by name (Family.pictureless).
  const { pictured, unpictured } = family.pictureless === "lines" ? byPicture(view.products.items) : { pictured: view.products.items, unpictured: [] };
  // Round 17, wave 4 (q-tall): the first eight cards, then the rest behind «Εμφάνιση όλων (n)».
  const { first, rest } = firstOf(pictured);
  return (
    <CollectionSection id="products" kicker={kicker} title={units.title}>
      {first.length === 0 ? null : <Cards items={first} />}
      {rest.length === 0 ? null : (
        <ShowAllRest count={view.products.items.length}>
          <Cards items={rest} />
        </ShowAllRest>
      )}
      {unpictured.length === 0 ? null : <ProductLines items={unpictured} headingLevel={3} brandStated />}
    </CollectionSection>
  );
}
