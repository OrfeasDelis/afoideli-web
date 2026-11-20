"use client";
// One category of the menu panel: a details whose summary holds the category's link and a + (hidden above 1050px, where every
// category is open and the link works as a link). Below 1050px the summary toggles the accordion and its link is inert
// (.menu-col summary a in floor-bath.css), the category's own page is then the first row, «Άνοιγμα: … ↗». The details' open
// state is the panel's (controlled), so the summary's native toggle is always prevented.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { MouseEvent, ReactElement } from "react";
import { Plus } from "@/components/floor-bath/Plus";
import type { MenuGroup } from "@/components/floor-bath/types";
import { withGo } from "@/components/floor-bath/Mark";

export interface MenuGroupViewProps {
  readonly group: MenuGroup;
  /** Below 1050px: an accordion. */
  readonly mobile: boolean;
  readonly open: boolean;
  readonly onToggle: () => void;
  /** The address of the page the visitor is on, to mark its link as current. */
  readonly currentHref?: string;
}

export function MenuGroupView({ group, mobile, open, onToggle, currentHref }: MenuGroupViewProps): ReactElement {
  const t = useTranslations("site.shell");
  const current = (href: string): "page" | undefined => (href === currentHref ? "page" : undefined);
  const onSummaryClick = (event: MouseEvent<HTMLElement>): void => {
    const onLink = event.target instanceof Element && event.target.closest("a") !== null;
    if (mobile) {
      event.preventDefault();
      onToggle();
    } else if (!onLink) {
      event.preventDefault();
    }
  };
  return (
    <details className={group.title.href === currentHref ? "menu-col is-current" : "menu-col"} open={open}>
      <summary onClick={onSummaryClick}>
        <Link href={group.title.href} aria-current={current(group.title.href)}>
          {group.title.label}
        </Link>
        <Plus />
      </summary>
      {mobile ? (
        <div className="menu-row">
          <Link href={group.title.href}>
            <span>{withGo(t("openCategory", { name: group.title.label }))}</span>
          </Link>
        </div>
      ) : null}
      {group.links.map((link) => (
        <div key={link.href} className={link.href === currentHref ? "menu-row is-current" : "menu-row"}>
          <Link href={link.href} aria-current={current(link.href)}>
            <span>{link.label}</span>
            {link.meta === undefined ? null : <small>{link.meta}</small>}
          </Link>
        </div>
      ))}
    </details>
  );
}
