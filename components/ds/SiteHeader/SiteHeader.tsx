// The system's header, tpl.header in bundle.js (SiteHeader README; bundle.css section "header"): a skip link to #main
// as the first focusable element, then the bar: the logo linking home, the main navigation, and the tools (search,
// EL / EN, the saved list with its count, and the menu button below 1024px, where the navigation moves into MobileNav).
// The current section carries the 2px rule under its label through aria-current="page"; on a page outside the
// navigation, such as Home, none does. The header is not sticky.
//
// Everything comes from the view (SITE_PLAN.md 1.2 and 3.9): the sections in order, the current one, the home address,
// this page's address in each language, and the ids of the drawers the tools open, which the drawers register under
// (components/ds/Drawer). The site's six sections are links; a section with a panel is the system's «Προϊόντα» with its
// products panel, which the site does not render. The header is a server component; its tools, and the panel when
// there is one, are client parts (HeaderButtons, HeaderPanels).
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { LanguageLinks, type LanguageHrefs } from "@/components/ds/Footer";
import { Logo } from "@/components/ds/Logo";
import { MenuButton, SearchButton, ShortlistButton } from "./HeaderButtons";
import { HeaderPanels, PanelButton } from "./HeaderPanels";
import { isPanelSection, type HeaderSection } from "./types";

export interface SiteHeaderProps {
  /** The home page's address, for the logo link. */
  readonly homeHref: string;
  /** The sections of the main navigation, in order (Site.navigation.header). */
  readonly sections: readonly HeaderSection[];
  /** The id of the section the page belongs to (SITE_PLAN.md 1.2, «Shown as current on»); none on Home. */
  readonly current?: string;
  /** This page's address in each language (switchLocalePath). */
  readonly languages: LanguageHrefs;
  /** The id of the mobile navigation's drawer, which the menu button opens. */
  readonly drawerId?: string;
  /** The id of the search drawer; without one the search button is disabled, as tpl.header writes it. */
  readonly searchId?: string;
  /** The id of the saved list's drawer. */
  readonly listId?: string;
  /**
   * Site-level addition (round 12): a second logo link beside the first, with the paper lockup and the class site-header__logo-inverse,
   * which styles/site.css shows only where the header lies over a photograph. Without it the markup is the system's.
   */
  readonly inverseLogo?: boolean;
}

interface HeaderNavProps {
  readonly sections: readonly HeaderSection[];
  readonly current?: string;
}

function HeaderNav({ sections, current }: HeaderNavProps): ReactElement {
  const ds = useTranslations("ds");
  return (
    <nav className="ad-header__nav" aria-label={ds("mainNav")}>
      <ul>
        {sections.map((section) => (
          <li key={section.id}>
            {isPanelSection(section) ? (
              <PanelButton id={section.id} label={section.label} current={section.id === current} />
            ) : (
              <Link className="ad-navlink" href={section.href} aria-current={section.id === current ? "page" : undefined}>
                {section.label}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteHeader({ homeHref, sections, current, languages, drawerId, searchId, listId, inverseLogo }: SiteHeaderProps): ReactElement {
  const t = useTranslations("tpl.header");
  const panels = sections.filter(isPanelSection);
  const bar = (
    <div className="ad-wrap ad-header__bar">
      <Logo href={homeHref} className="ad-header__logo" />
      {inverseLogo === true ? <Logo href={homeHref} ground="ink" className="ad-header__logo site-header__logo-inverse" /> : null}
      <HeaderNav sections={sections} current={current} />
      <div className="ad-header__tools">
        <SearchButton searchId={searchId} />
        <div className="ad-lang">
          <LanguageLinks hrefs={languages} />
        </div>
        <ShortlistButton listId={listId} />
        <MenuButton drawerId={drawerId} />
      </div>
    </div>
  );
  return (
    <header className="ad-header">
      <a className="ad-skip" href="#main">
        {t("skipLink")}
      </a>
      {panels.length > 0 ? <HeaderPanels panels={panels}>{bar}</HeaderPanels> : bar}
    </header>
  );
}
