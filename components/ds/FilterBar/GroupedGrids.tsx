"use client";
// The listing's cards in groups, under the FilterBar's one filter state: a listing of many products reads as sections,
// each with its title and its count, while the filters, the sort and the count above keep working over all of them. Each
// group is its own grid, with the cards of the items the filters leave out hidden as in the single grid (useHiddenCards);
// a group with no card left shows nothing, heading included. Groups keep the order in which they first appear in the
// listing; inside a group the cards keep the listing's order, or A–Z when the sort says so. A prototype piece
// (DECISIONS.md, round 6): the system has no grouped listing, and a page index (.site-pagenav) jumps to each group.
import { Fragment, type ReactElement } from "react";
import { PageNav } from "@/components/ds/PageNav";
import { PAGE_NAV_CLASS } from "@/components/site/Rhythm/classes";
import type { FilterItem } from "./FilterBar";
import type { CountUnit } from "./ListHead";
import { useHiddenCards } from "./useHiddenCards";

/** The group an item sits in: an id for the page index to jump to, and the title shown. */
export interface FilterGroup {
  readonly id: string;
  readonly title: string;
}

export interface GroupedGridsProps {
  /** The listing as sorted: each item with its group. */
  readonly items: readonly FilterItem[];
  readonly visible: ReadonlySet<string>;
  readonly grid: "collections" | "models";
  readonly countUnit: CountUnit;
}

interface GroupSectionProps {
  readonly group: FilterGroup;
  readonly items: readonly FilterItem[];
  readonly visible: ReadonlySet<string>;
  readonly grid: "collections" | "models";
  readonly countUnit: CountUnit;
}

function GroupSection({ group, items, visible, grid, countUnit }: GroupSectionProps): ReactElement {
  const gridRef = useHiddenCards(items, visible);
  const count = items.filter((item) => visible.has(item.id)).length;
  return (
    <section className="site-group" id={group.id} aria-labelledby={`${group.id}-title`} hidden={count === 0}>
      <div className="site-headrow">
        <h3 className="ad-h3" id={`${group.id}-title`}>
          {group.title}
        </h3>
        <p className="ad-resultcount">
          <strong>{count}</strong>
          {` ${count === 1 ? countUnit.one : countUnit.other}`}
        </p>
      </div>
      <div ref={gridRef} className={`ad-grid ad-grid--${grid}`}>
        {items.map((item) => (
          <Fragment key={item.id}>{item.card}</Fragment>
        ))}
      </div>
    </section>
  );
}

/** The groups in the order they first appear, each with its items in the order given. */
function groupsOf(items: readonly FilterItem[]): readonly { readonly group: FilterGroup; readonly items: readonly FilterItem[] }[] {
  const order: FilterGroup[] = [];
  const byId = new Map<string, FilterItem[]>();
  for (const item of items) {
    const group = item.group;
    if (group === undefined) throw new Error(`Item ${item.id} has no group in a grouped listing`);
    const members = byId.get(group.id);
    if (members === undefined) {
      order.push(group);
      byId.set(group.id, [item]);
    } else {
      members.push(item);
    }
  }
  return order.map((group) => ({ group, items: byId.get(group.id) ?? [] }));
}

/**
 * The page index of a grouped listing: a jump to each group that has a card showing, so that a filter which empties a
 * group removes its link with its heading. Nothing is drawn while fewer than two groups are showing.
 */
export function GroupNav({ items, visible }: Pick<GroupedGridsProps, "items" | "visible">): ReactElement | null {
  const shown = groupsOf(items).filter(({ items: members }) => members.some((item) => visible.has(item.id)));
  if (shown.length < 2) return null;
  return <PageNav items={shown.map(({ group }) => ({ href: `#${group.id}`, label: group.title }))} className={PAGE_NAV_CLASS} />;
}

export function GroupedGrids({ items, visible, grid, countUnit }: GroupedGridsProps): ReactElement {
  return (
    <div className="site-groups">
      {groupsOf(items).map(({ group, items: members }) => (
        <GroupSection key={group.id} group={group} items={members} visible={visible} grid={grid} countUnit={countUnit} />
      ))}
    </div>
  );
}
