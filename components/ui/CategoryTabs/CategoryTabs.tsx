// Category tabs: the sub-categories of a category as a row of links, the current one marked aria-current="page" and
// drawn with the 2px rule, after the original template (tpl.tabs in design-system/vendor/components/bundle.js). They
// are links to real sub-category addresses, not filters (facets belong in FilterBar), and they show no counts. From
// 1024px the row wraps; below, it scrolls on one line with an edge fade. The category pages draw them
// (components/pages/CategoryViews.tsx).
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";

/** One tab: the sub-category's id, its label as the site stores it, in sentence case, and its final address. */
export interface CategoryTab {
  readonly id: string;
  readonly label: string;
  readonly href: string;
}

export interface CategoryTabsProps {
  readonly items: readonly CategoryTab[];
  /** The id of the page's own tab; no tab is current when none has it. */
  readonly current?: string;
  /** The list's name (aria-label), such as «Είδη πλακιδίων»; without one, «Υποκατηγορίες». */
  readonly label?: string;
}

export function CategoryTabs({ items, current, label }: CategoryTabsProps): ReactElement {
  const t = useTranslations("tpl.tabs");
  return (
    // An empty name falls back to the default too, as the original template's `opts.label || …` does.
    <nav className="ad-tabs" aria-label={label || t("defaultLabel")}>
      <ul className="ad-tabs__list">
        {items.map((item) => (
          <li key={item.id}>
            <Link className="ad-tab" href={item.href} aria-current={item.id === current ? "page" : undefined}>
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
