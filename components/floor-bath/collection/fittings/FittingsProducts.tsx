// The fittings page's products (round 15), after the reference's product list: every product of the record, none held
// back, grouped by the use its own type line names (productGroups), with a jump to each group when there are two or
// more. Each group has a quiet band on the system's subtle surface with its name and count, then a dense grid of cells
// sharing hairlines, four across from 1051px, three from 761px, two below (collection-fittings-products.css), each image
// fetched for that slot (CELL_SIZES). A cell is the
// system's model card (the product's image contained on the card ground with the system's inset, its code as the one
// link stretched over the cell, its type line, its save toggle) with the finishes its record documents over its corner.
// The page states the brand once, so the cells leave it out. Headings: the section's h2, each group's h3, each product's
// h4 under its group. Round 17: a family may group its products by the piece each is (sanitary ware: «Νιπτήρας»,
// «Λεκάνη»…), the jumps then named «Προϊόντα ανά είδος», or not at all (a series of a few accessories): one grid with no
// band over it, its products at h3 under the section's heading. A product without a photograph is listed by name
// (ProductLines) under its group's cells in the families that ask for it (`pictureless`), never as an empty frame (round
// 17, wave 3: a group may have some photographs and lack others). The tile layout draws its products here too for a
// family grouped by piece (radiators). Round 17, wave 5: a family whose renders stand in the wide frame (bathroom furniture)
// draws a grid of isolated renders in the editorial frame inside the trim test (TrimProbe); a type line every product of
// the page shares is said by no cell.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { cx } from "@/components/ds/html";
import { ModelCard } from "@/components/ds/ModelCard";
import { countLabel } from "@/components/prototype/count-label";
import type { CollectionView, ProductCard } from "@/lib/content";
import { CollectionSection } from "../CollectionSection";
import { byPicture, ProductLines } from "../shared/ProductLines";
import { firstOf, ShowAllRest } from "../shared/ShowAllRest";
import { productUnits, type Family, type ProductGrouping } from "../model";
import { FinishDots } from "./FinishDots";
import { CELL_SIZES, FEW_CELL_SIZES, fewAcross, groupAnchor, groupSpan, sharedType, WIDE_CELL_SIZES, WIDE_RENDERS_RATIO, widensRenders, type ProductGroup } from "./model";
import { TrimProbe } from "./TrimProbe";

type Units = ReturnType<typeof productUnits>;

/** The jump links' own name, by what the groups are: uses (taps), or pieces, or the kinds a maker names (round 17, wave 5). */
const INDEX_LABELS: Readonly<Record<Family["groups"], string>> = { uses: "productsByUse", pieces: "productsByPiece", none: "productsByUse", types: "productsByPiece" };

function GroupIndex({ groups, units, grouping }: { readonly groups: readonly ProductGroup[]; readonly units: Units; readonly grouping: Family["groups"] }): ReactElement {
  const t = useTranslations("site.collection");
  return (
    /* The jump links' own name: the page index above names the page's sections. */
    <nav className="fb-fit-index" aria-label={t(INDEX_LABELS[grouping])}>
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

function Cell({ card, headingLevel, sizes }: { readonly card: ProductCard; readonly headingLevel: 3 | 4; readonly sizes: string }): ReactElement {
  // Round 17, wave 4: the product's slug for an id, so that a link reaches its cell, a folded one included.
  return (
    <li className="fb-fit-cell" id={card.slug}>
      <ModelCard
        id={card.id}
        brand={card.brand.name}
        name={card.name}
        href={card.href}
        type={card.type}
        facts={card.facts ?? []}
        image={card.image}
        imageMode={card.imageMode}
        headingLevel={headingLevel}
        sizes={sizes}
      />
      <FinishDots finishes={card.finishes ?? []} />
    </li>
  );
}

interface GridProps {
  readonly items: readonly ProductCard[];
  readonly headingLevel: 3 | 4;
  /** Two or three across for a series of as many products (fewAcross); the grid's own columns otherwise. */
  readonly across?: 2 | 3 | null;
  /** Round 17, wave 5: the cells stand in the wide frame (widensRenders). */
  readonly wide?: boolean;
}

function Grid({ items, headingLevel, across = null, wide = false }: GridProps): ReactElement {
  return (
    <ul className={cx("fb-fit-grid", across !== null && `fb-fit-grid--${across}`, wide && "fb-fit-grid--wide")}>
      {items.map((card) => (
        <Cell key={card.id} card={card} headingLevel={headingLevel} sizes={wide ? WIDE_CELL_SIZES : across === null ? CELL_SIZES : FEW_CELL_SIZES[across]} />
      ))}
    </ul>
  );
}

/**
 * A group's products (round 17, wave 3): in a family that lists products without a photograph by name (`pictureless`),
 * those with one as cells and those without as lines of names under them, each in the record's order, so that no frame
 * stands empty whether a group has every photograph, some or none; elsewhere every product as a cell, as round 15 drew it.
 */
interface ProductsProps {
  readonly items: readonly ProductCard[];
  readonly family: Family;
  readonly headingLevel: 3 | 4;
  readonly few?: boolean;
}

function Products({ items, family, headingLevel, few = false }: ProductsProps): ReactElement {
  const { pictured, unpictured } = family.pictureless === "lines" ? byPicture(items) : { pictured: items, unpictured: [] };
  // Round 17, wave 4 (q-tall): the first eight cells, then the rest behind «Εμφάνιση όλων (n)», n every product of the group.
  const { first, rest } = firstOf(pictured);
  const across = few ? fewAcross(pictured.length) : null;
  // Round 17, wave 5: renders far wider than tall stand in the wide frame, each trimmed of its own ground where it may be.
  const wide = widensRenders(pictured, family.renders);
  const products = (
    <>
      {first.length === 0 ? null : <Grid items={first} headingLevel={headingLevel} across={across} wide={wide} />}
      {rest.length === 0 ? null : (
        <ShowAllRest count={items.length}>
          <Grid items={rest} headingLevel={headingLevel} across={across} wide={wide} />
        </ShowAllRest>
      )}
      {unpictured.length === 0 ? null : <ProductLines items={unpictured} headingLevel={headingLevel} brandStated />}
    </>
  );
  return wide ? <TrimProbe ratio={WIDE_RENDERS_RATIO}>{products}</TrimProbe> : products;
}

/** Round 17, wave 5: the products as the cells say them: without the type line every one of them shares (sharedType). */
function unsaid(items: readonly ProductCard[], shared: string | undefined): readonly ProductCard[] {
  return shared === undefined ? items : items.map((item) => ({ ...item, type: "" }));
}

/** Whether a group is only lines: none of its products has a photograph, and the family lists such products by name. */
const listed = (items: readonly ProductCard[], family: Family): boolean => family.pictureless === "lines" && items.every((item) => item.image === null);

/**
 * A kind's products (round 17, wave 5): a card whose type line is the kind's title leaves it out, since the band above it
 * says it; any other card keeps its own.
 */
const withoutTitle = (items: readonly ProductCard[], title: string): readonly ProductCard[] =>
  items.map((item) => (item.type.trim().toLocaleLowerCase("el") === title.trim().toLocaleLowerCase("el") ? { ...item, type: "" } : item));

interface GroupProps {
  readonly group: ProductGroup;
  readonly units: Units;
  readonly family: Family;
  readonly groups: number;
  /** The groups are the kinds a maker names on the type lines: a card's type line its kind's title says is left out. */
  readonly kinds: boolean;
  /** The type line every product of the collection shares: the head says it once, and no card repeats it. */
  readonly shared: string | undefined;
}

function Group({ group, units, family, groups, kinds, shared }: GroupProps): ReactElement {
  const anchor = groupAnchor(group.id);
  const cells = family.pictureless === "lines" ? byPicture(group.items).pictured.length : group.items.length;
  const span = groupSpan(cells, groups);
  const className = cx("fb-fit-group", listed(group.items, family) && "fb-fit-group--lines", span !== null && `fb-fit-group--span-${span}`);
  return (
    <section className={className} id={anchor} aria-labelledby={`${anchor}-title`}>
      <div className="fb-fit-group__band">
        <h3 id={`${anchor}-title`}>{group.title}</h3>
        <p className="fb-fit-group__count">{countLabel(group.items.length, units)}</p>
      </div>
      <Products items={unsaid(kinds ? withoutTitle(group.items, group.title) : group.items, shared)} family={family} headingLevel={4} />
    </section>
  );
}

export interface FittingsProductsProps {
  readonly view: CollectionView;
  readonly family: Family;
  /** How the groups were made, when not by the family's own rule (round 17, wave 5: a tile collection's kinds). */
  readonly grouping?: ProductGrouping;
  /** The products by use (productGroups): at least one group. */
  readonly groups: readonly ProductGroup[];
}

export function FittingsProducts({ view, family, grouping = family.groups, groups }: FittingsProductsProps): ReactElement {
  const units = productUnits(family, useTranslations("site.collection"), useTranslations("site.units"));
  const [only] = groups;
  const shared = sharedType(view.products.items);
  return (
    <CollectionSection id="products" kicker={countLabel(view.products.total, units)} title={units.title} className="fb-fit-products">
      {grouping === "none" && groups.length === 1 && only !== undefined ? (
        /* One grid with no band: the section's heading names it, and its products stand under it at h3. */
        <Products items={unsaid(only.items, shared)} family={family} headingLevel={3} few />
      ) : (
        <>
          {groups.length > 1 ? <GroupIndex groups={groups} units={units} grouping={grouping} /> : null}
          <div className="fb-fit-groups">
            {groups.map((group) => (
              <Group key={group.id} group={group} units={units} family={family} groups={groups.length} kinds={grouping === "types"} shared={shared} />
            ))}
          </div>
        </>
      )}
    </CollectionSection>
  );
}
