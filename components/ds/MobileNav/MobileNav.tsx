"use client";
// The mobile navigation, tpl.mobileNav in bundle.js (MobileNav README; bundle.css .ad-drawer and .ad-navlist): below
// 1024px the header's menu button opens it by its id (SiteHeader's drawerId). A full-height panel: the logo and the
// close button, then the sections as rows at least 56px tall, EL / EN, and one phone link per showroom (SITE_PLAN.md
// 1.2: the six links as flat rows; the system's «Προϊόντα» accordion only where the view gives one). It is the 1.8
// useDrawer: a dialog with aria-modal; focus moves to its first control, stays inside and returns to the menu button;
// Escape, the scrim and the close button close it; the page behind is inert and does not scroll. A link followed
// inside it closes it (DrawerFrame), since the layout keeps it across client-side navigation.
//
// The language links keep the template's inline display: bundle.css hides .ad-lang below 1024px, where only this
// drawer shows them. The rows mark no current section, as the template marks none.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
import { useDrawer } from "@/components/ds/behaviour";
import { LanguageLinks, type LanguageHrefs } from "@/components/ds/Footer";
import { Icon } from "@/components/ds/Icon";
import { DrawerFrame, useDrawerTarget } from "@/components/ds/Drawer";
import type { LinkView } from "@/components/ds/types";
import { DrawerLogo } from "./DrawerLogo";
import { ProductsAccordion, type MobileNavProducts } from "./ProductsAccordion";

/** tpl.mobileNav's inline styles: the language links shown inside the drawer, and the space above the phones. */
const LANGUAGES_STYLE: CSSProperties = { display: "inline-flex", margin: "16px 0 8px" };
const PHONES_STYLE: CSSProperties = { marginTop: "8px" };
/** The separator between a showroom's name and its phone, as the system writes it. */
const SEPARATOR = " · ";

/** A showroom's one-tap phone link: its name, and its first phone as written, with the tel: address. */
export interface MobileNavShowroom {
  readonly name: string;
  readonly phone: LinkView;
}

export interface MobileNavProps {
  /** The drawer's id, which the header's menu button names (drawerId). */
  readonly id: string;
  /** The sections, as rows (Site.navigation.header). */
  readonly links: readonly LinkView[];
  /** The system's «Προϊόντα» accordion, first; the site gives none. */
  readonly products?: MobileNavProducts;
  /** A second accordion after it, in the same markup (a prototype extension, round 9: «Χώροι»). */
  readonly spaces?: MobileNavProducts;
  /** This page's address in each language. */
  readonly languages: LanguageHrefs;
  readonly showrooms: readonly MobileNavShowroom[];
  /** Open on first render, as the previews show it. */
  readonly open?: boolean;
  /** The accordion open on first render. */
  readonly productsOpen?: boolean;
  /** The preview form, in the page's flow and not modal. */
  readonly inline?: boolean;
}

export function MobileNav({
  id,
  links,
  products,
  spaces,
  languages,
  showrooms,
  open = false,
  productsOpen = false,
  inline = false,
}: MobileNavProps): ReactElement {
  const ds = useTranslations("ds");
  const drawer = useDrawer({ defaultOpen: open, inline });
  useDrawerTarget(id, drawer);
  return (
    <DrawerFrame id={id} label={ds("menu")} drawer={drawer} inline={inline} head={<DrawerLogo />}>
      <div className="ad-drawer__body">
        <ul className="ad-navlist">
          {products === undefined ? null : <ProductsAccordion {...products} defaultOpen={productsOpen} />}
          {spaces === undefined ? null : <ProductsAccordion {...spaces} />}
          {links.map((link) => (
            <li key={link.label}>
              <Link className="ad-navlist__item" href={link.href}>
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
        <div className="ad-lang" style={LANGUAGES_STYLE}>
          <LanguageLinks hrefs={languages} />
        </div>
        <div className="ad-contactlist" style={PHONES_STYLE}>
          {showrooms.map((showroom) => (
            <a key={showroom.phone.href} href={showroom.phone.href}>
              <Icon name="phone" className="ad-icon--sm" />
              <span>{`${showroom.name}${SEPARATOR}${showroom.phone.label}`}</span>
            </a>
          ))}
        </div>
      </div>
    </DrawerFrame>
  );
}
