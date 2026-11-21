"use client";
// The listing's cards in groups, under the FilterBar's one filter state: a listing of many products reads as sections,
// each with its title and its count, while the filters, the sort and the count above keep working over all of them. Each
// group is its own grid, with the cards of the items the filters leave out hidden as in the single grid (useHiddenCards);
// a group with no card left shows nothing, heading included. Groups keep the order in which they first appear in the
// listing; inside a group the cards keep the listing's order, or A–Z when the sort says so. A prototype piece
// (DECISIONS.md, round 6): the system has no grouped listing, and a page index (.site-pagenav) jumps to each group.
// Round 17 (A-07): a group of products shows its first eight cards the filters leave, then the system's «Εμφάνιση όλων (n)»
// (the swatch group's own button and words), which shows and hides the rest. Before hydration the stylesheet hides the
// same cards by position (.site-group__grid--rest), so the page does not shrink when the script takes over.
import { Fragment, useLayoutEffect, useMemo, type ReactElement } from "react";
import { useTranslations } from "next-intl";
import { useDisclosure } from "@/components/ds/behaviour/useDisclosure";
import { Button } from "@/components/ds/Button";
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

/** How many product cards a group shows before «Εμφάνιση όλων» (A-07, the owner's choice). */
export const GROUP_FIRST = 8;

/** The items a group shows: those the filters leave, the first GROUP_FIRST of them while the rest is closed. */
export function shownInGroup(items: readonly FilterItem[], visible: ReadonlySet<string>, open: boolean): ReadonlySet<string> {
  const kept = items.filter((item) => visible.has(item.id)).map((item) => item.id);
  return new Set(open ? kept : kept.slice(0, GROUP_FIRST));
}

function GroupSection({ group, items, visible, grid, countUnit }: GroupSectionProps): ReactElement {
  const t = useTranslations("tpl.swatchGroup");
  const rest = useDisclosure();
  const { "aria-expanded": expanded, onClick } = rest.buttonProps;
  const limited = grid === "models";
  const shown = useMemo(() => (limited ? shownInGroup(items, visible, rest.open) : visible), [limited, items, visible, rest.open]);
  const gridRef = useHiddenCards(items, shown);
  // From here the hidden attributes rule, not the stylesheet's count by position (which cannot see the filters).
  useLayoutEffect(() => {
    gridRef.current?.setAttribute("data-ready", "");
  }, [gridRef]);
  const count = items.filter((item) => visible.has(item.id)).length;
  const hasRest = limited && count > GROUP_FIRST;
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
      <div ref={gridRef} className={`ad-grid ad-grid--${grid}${limited ? " site-group__grid--rest" : ""}`}>
        {items.map((item) => (
          <Fragment key={item.id}>{item.card}</Fragment>
        ))}
      </div>
      {hasRest ? (
        <Button variant="ghost" className="site-group__more" behaviour={{ "aria-expanded": expanded, onClick }}>
          {t("showAll", { count: String(count) })}
        </Button>
      ) : null}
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
