"use client";
// The mobile navigation's «Προϊόντα» row (the original tpl.mobileNav): an accordion holding the categories, then
// «Όλα τα προϊόντα» in bold. It is a useDisclosure, as the original bundle.js's [data-ad-toggle]: aria-expanded and
// aria-controls on the row's button, whose chevron the stylesheet turns, `hidden` on the list. Like MobileNav, only
// the component gallery draws it.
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
  /** The last link, in bold: «Όλα τα προϊόντα». None for a group that has no page of its own (the spaces). */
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
