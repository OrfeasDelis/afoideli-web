// The fittings page's products (round 15), after the reference's product list: every product of the record, none held
// back, grouped by the use its own type line names (productGroups), with a jump to each group when there are two or
// more. Each group has a quiet band on the system's subtle surface with its name and count, then a dense grid of cells
// sharing hairlines, four across from 1051px, three from 761px, two below (collection-fittings-products.css), each image
// fetched for that slot (CELL_SIZES). A cell is the
// system's model card (the product's image contained on the card ground with the system's inset, its code as the one
// link stretched over the cell, its type line, its save toggle) with the finishes its record documents over its corner.
// The page states the brand once, so the cells leave it out. Headings: the section's h2, each group's h3, each product's
// h4 under its group.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { ModelCard } from "@/components/ds/ModelCard";
import { countLabel } from "@/components/prototype/count-label";
import type { CollectionView, ProductCard } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { productUnits, type Family } from "../model";
import { FinishDots } from "./FinishDots";
import { CELL_SIZES, groupAnchor, type ProductGroup } from "./model";

type Units = ReturnType<typeof productUnits>;

function GroupIndex({ groups, units }: { readonly groups: readonly ProductGroup[]; readonly units: Units }): ReactElement {
  const t = useTranslations("site.collection");
  return (
    /* The jump links' own name: the page index above names the page's sections. */
    <nav className="fb-fit-index" aria-label={t("productsByUse")}>
      <ul>
        {groups.map((group) => (
          <li key={group.id}>
            <a href={`#${groupAnchor(group.id)}`}>
              <span className="fb-fit-index__name">{group.title}</span>{" "}
              <span className="fb-fit-index__count">
                {group.items.length}
                <span className="ad-sr">{` ${group.items.length === 1 ? units.one : units.other}`}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Cell({ card }: { readonly card: ProductCard }): ReactElement {
  return (
    <li className="fb-fit-cell">
      <ModelCard
        id={card.id}
        brand={card.brand.name}
        name={card.name}
        href={card.href}
        type={card.type}
        facts={card.facts ?? []}
        image={card.image}
        imageMode={card.imageMode}
        headingLevel={4}
        sizes={CELL_SIZES}
      />
      <FinishDots finishes={card.finishes ?? []} />
    </li>
  );
}

function Group({ group, units }: { readonly group: ProductGroup; readonly units: Units }): ReactElement {
  const anchor = groupAnchor(group.id);
  return (
    <section className="fb-fit-group" id={anchor} aria-labelledby={`${anchor}-title`}>
      <div className="fb-fit-group__band">
        <h3 id={`${anchor}-title`}>{group.title}</h3>
        <p className="fb-fit-group__count">{countLabel(group.items.length, units)}</p>
      </div>
      <ul className="fb-fit-grid">
        {group.items.map((card) => (
          <Cell key={card.id} card={card} />
        ))}
      </ul>
    </section>
  );
}

export interface FittingsProductsProps {
  readonly view: CollectionView;
  readonly family: Family;
  /** The products by use (productGroups): at least one group. */
  readonly groups: readonly ProductGroup[];
}

export function FittingsProducts({ view, family, groups }: FittingsProductsProps): ReactElement {
  const units = productUnits(family, useTranslations("site.collection"), useTranslations("site.units"));
  return (
    <CollectionSection id="products" kicker={countLabel(view.products.total, units)} title={units.title} className="fb-fit-products">
      {groups.length > 1 ? <GroupIndex groups={groups} units={units} /> : null}
      <div className="fb-fit-groups">
        {groups.map((group) => (
          <Group key={group.id} group={group} units={units} />
        ))}
      </div>
    </CollectionSection>
  );
}
