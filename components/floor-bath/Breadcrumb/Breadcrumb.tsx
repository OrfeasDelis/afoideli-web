"use client";
// The breadcrumb (Breadcrumb in the system's _ds_nav.js): every ancestor linked, the current page as text. Below 1050px only
// the parent and the current page show, with a «…» button that expands the full path (.crumb in floor-bath.css hides the
// others). Detail pages keep one back link and no breadcrumb unless a page asks for it (CLAUDE.md section 3); this is the
// component for the pages that do.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState, type ReactElement } from "react";
import type { NavLink } from "@/components/floor-bath/types";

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
  if (items.length === 0 && current === undefined) return null;
  const classes = ["crumb", expanded ? "expanded" : "", className ?? ""].filter(Boolean).join(" ");
  return (
    <nav className={classes} aria-label={t("breadcrumb")}>
      <ol>
        {items.length > 1 ? (
          <li className="crumb-more">
            <button type="button" className="hbtn" aria-label={t("breadcrumbMore")} onClick={() => setExpanded(true)}>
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
