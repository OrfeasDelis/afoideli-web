"use client";
// MobileNav: the original design package's mobile navigation (tpl.mobileNav in
// design-system/vendor/components/bundle.js). Only the component gallery (/ds-preview) draws it: the site's menu is
// components/shell/MenuPanel. Below 1024px the original header's menu button opens it by its id (SiteHeader's
// drawerId). A full-height panel: the logo and the close button, then the sections as rows at least 56px tall, EL /
// EN, and one phone link per showroom; the «Προϊόντα» accordion only where the view gives one. It is a useDrawer
// dialog with aria-modal: focus moves to its first control, stays inside and returns to the menu button; Escape, the
// scrim and the close button close it; the page behind is inert and does not scroll. A link followed inside it closes
// it (DrawerFrame).
//
// The language links keep the template's inline display: the stylesheet hides .ad-lang below 1024px, where only this
// drawer shows them. The rows mark no current section, as the template marks none.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { CSSProperties, ReactElement } from "react";
import { useDrawer } from "@/components/ui/behaviour";
import { LanguageLinks, type LanguageHrefs } from "@/components/ui/Footer";
import { Icon } from "@/components/ui/Icon";
import { DrawerFrame, useDrawerTarget } from "@/components/ui/Drawer";
import type { LinkView } from "@/components/ui/types";
import { DrawerLogo } from "./DrawerLogo";
import { ProductsAccordion, type MobileNavProducts } from "./ProductsAccordion";

/** The original tpl.mobileNav's inline styles: the language links shown in the drawer, and the space above the phones. */
const LANGUAGES_STYLE: CSSProperties = { display: "inline-flex", margin: "16px 0 8px" };
const PHONES_STYLE: CSSProperties = { marginTop: "8px" };
/** The separator between a showroom's name and its phone, as the original writes it. */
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
  /** The original's «Προϊόντα» accordion, first. */
  readonly products?: MobileNavProducts;
  /** A second accordion after it, in the same markup («Χώροι»), an addition to the original. */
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
