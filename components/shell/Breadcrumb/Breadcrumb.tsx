"use client";
// The breadcrumb (Breadcrumb in the original layouts, design-system/floor-bath/vendor/_ds_nav.js): every ancestor
// linked, the current page as text. Below 1050px only the parent and the current page show, with a «…» button that
// expands the full path (the stylesheet's .crumb hides the others). The expanded trail no longer draws the button, so
// focus moves on to the first item it revealed, the trail's first link, rather than being lost with it. The site's
// page heads draw it in place of a single back link.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useRef, useState, type ReactElement } from "react";
import { useFocusAfterRender } from "@/components/ui/behaviour";
import type { NavLink } from "@/components/site/types";

export interface BreadcrumbProps {
  /** The ancestors, nearest the root first. */
  readonly items: readonly Pick<NavLink, "href" | "label">[];
  /** The current page's name, written as text. */
  readonly current?: string;
  readonly className?: string;
}

export function Breadcrumb({ items, current, className }: BreadcrumbProps): ReactElement | null {
  const t = useTranslations("site.shell");
  const [expanded, setExpanded] = useState(false);
  const trail = useRef<HTMLOListElement>(null);
  const focusAfterRender = useFocusAfterRender();
  if (items.length === 0 && current === undefined) return null;
  const classes = ["crumb", expanded ? "expanded" : "", className ?? ""].filter(Boolean).join(" ");
  const expand = (): void => {
    setExpanded(true);
    focusAfterRender(() => trail.current?.querySelector("a"));
  };
  return (
    <nav className={classes} aria-label={t("breadcrumb")}>
      <ol ref={trail}>
        {items.length > 1 ? (
          <li className="crumb-more">
            <button type="button" className="hbtn" aria-label={t("breadcrumbMore")} onClick={expand}>
              …
            </button>
          </li>
        ) : null}
        {items.map((item, position) => (
          <li key={`${item.href} ${item.label}`} className={position === items.length - 1 ? "crumb-parent" : undefined}>
            <Link href={item.href}>{item.label}</Link>
          </li>
        ))}
        {current === undefined ? null : (
          <li aria-current="page">
            <span>{current}</span>
          </li>
        )}
      </ol>
    </nav>
  );
}
