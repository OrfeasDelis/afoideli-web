// The system's page index, tpl.pageNav in bundle.js (bundle.css .ad-pagenav): a row of links to the sections of the
// same page, each led by the chevron, under the label «Σε αυτή τη σελίδα», which also names the navigation. It puts a
// page's modules one step from its top (SITE_PLAN.md 3.3). Its entries are fragments of this page, so they are plain
// anchors: the browser moves to the section, with or without scripts, and no address is built. The template also sets
// the row's top margin inline; the site carries it on the class the page passes (SITE_PLAN.md M-11: .site-pagenav,
// which also raises the links to size-touch, 3.9), so the row writes no inline style.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { cx } from "@/components/ds/html";
import { Icon } from "@/components/ds/Icon";

/** One entry: a fragment of this page and its label, in the page's language. */
export interface PageNavItem {
  readonly href: `#${string}`;
  readonly label: string;
}

export interface PageNavProps {
  readonly items: readonly PageNavItem[];
  /** The page's class for the row: site-pagenav (SITE_PLAN.md M-11 and 3.9). */
  readonly className?: string;
}

export function PageNav({ items, className }: PageNavProps): ReactElement {
  const t = useTranslations("tpl.pageNav");
  const label = t("label");
  return (
    <nav className={cx("ad-pagenav", className)} aria-label={label}>
      <span className="ad-pagenav__label">{label}</span>
      {items.map(({ href, label: entry }) => (
        <a key={href} href={href}>
          <Icon name="chevron-down" className="ad-icon--sm" />
          <span>{entry}</span>
        </a>
      ))}
    </nav>
  );
}
