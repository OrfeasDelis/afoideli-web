"use client";
// The mobile navigation's «Προϊόντα» row (tpl.mobileNav; MobileNav README): an accordion holding the categories, then
// «Όλα τα προϊόντα» in bold. It is the 1.8 useDisclosure, as bundle.js's [data-ad-toggle]: aria-expanded and
// aria-controls on the row's button, whose chevron bundle.css turns, `hidden` on the list. The site has no such row
// (SITE_PLAN.md 1.2: no category pages); the port keeps it for the system's previews and the deferred categories.
import Link from "next/link";
import type { ReactElement } from "react";
import { useDisclosure } from "@/components/ui/behaviour";
import { Icon } from "@/components/ui/Icon";
import type { LinkView } from "@/components/ui/types";

/** The accordion's content, as a view gives it. */
export interface MobileNavProducts {
  /** The row's label, «Προϊόντα». */
  readonly label: string;
  /** The categories. */
  readonly links: readonly LinkView[];
  /** The last link, in bold: «Όλα τα προϊόντα». None for a group that has no page of its own (the spaces, round 9). */
  readonly all?: LinkView;
}

export interface ProductsAccordionProps extends MobileNavProducts {
  /** Open on first render, as the preview shows it. Closed by default. */
  readonly defaultOpen?: boolean;
}

export function ProductsAccordion({ label, links, all, defaultOpen = false }: ProductsAccordionProps): ReactElement {
  const disclosure = useDisclosure({ defaultOpen });
  return (
    <li>
      <button type="button" className="ad-navlist__item" {...disclosure.buttonProps}>
        {label}
        <Icon name="chevron-down" />
      </button>
      <div className="ad-navlist__sub" {...disclosure.panelProps}>
        {links.map((link) => (
          <Link key={link.label} href={link.href}>
            {link.label}
          </Link>
        ))}
        {all === undefined ? null : (
          <Link href={all.href}>
            <strong>{all.label}</strong>
          </Link>
        )}
      </div>
    </li>
  );
}
