// The system's products panel, tpl.megaMenu in bundle.js (SiteHeader README, Anatomy 4; bundle.css .ad-mega): under the
// header, every category with its sub-categories in four columns, then «Όλα τα προϊόντα» and «Όλα τα brands» as arrow
// links. No images, no counts. It is a popover: `hidden` until its button in the navigation opens it (HeaderPanels).
// The site renders none (SITE_PLAN.md 1.2: no category pages); the port keeps it for the system's previews and for the
// category pages section 6 defers.
import Link from "next/link";
import type { ReactElement, Ref } from "react";
import { ArrowLink } from "@/components/ds/Button";
import type { ProductsPanelGroup, ProductsPanelView } from "./types";

export interface ProductsPanelProps extends ProductsPanelView {
  /** The panel's id, which its button's aria-controls names. */
  readonly id: string;
  readonly hidden: boolean;
  /** The popover group's ref while the panel is open, for its outside click. */
  readonly ref?: Ref<HTMLDivElement>;
}

function PanelGroup({ group }: { readonly group: ProductsPanelGroup }): ReactElement {
  return (
    <div className="ad-mega__group">
      <Link className="ad-mega__title" href={group.title.href}>
        {group.title.label}
      </Link>
      {group.links.length > 0 && (
        <ul className="ad-mega__list">
          {group.links.map((link) => (
            <li key={link.label}>
              <Link href={link.href}>{link.label}</Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ProductsPanel({ id, hidden, ref, columns, links }: ProductsPanelProps): ReactElement {
  return (
    <div className="ad-mega" id={id} hidden={hidden} ref={ref}>
      <div className="ad-wrap">
        <div className="ad-mega__grid">
          {columns.map((groups) => (
            <div key={groups.map((group) => group.title.label).join(" ")}>
              {groups.map((group) => (
                <PanelGroup key={group.title.label} group={group} />
              ))}
            </div>
          ))}
        </div>
        <div className="ad-mega__foot">
          {links.map((link) => (
            <ArrowLink key={link.label} href={link.href}>
              {link.label}
            </ArrowLink>
          ))}
        </div>
      </div>
    </div>
  );
}
