// The system's footer, tpl.footer in bundle.js (Footer README; bundle.css .ad-footer): the ink band that closes every
// page. The paper lockup of the page's language with the footer line under it; the link columns; both showrooms with
// phones and hours; then the bottom line: the year and the company, the language switch, and the web address under the
// letterhead's short rule. Every value comes from content (SITE_PLAN.md 1.2, 2.6): Site.footer, Site.navigation,
// Site.company and the showroom records. The site has no social, privacy or cookies link yet, so those are optional;
// given all of them, the component writes the system's own footer. The logo is the Logo port's footer form.
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Fragment, type ReactElement } from "react";
import { Logo } from "@/components/ds/Logo";
import type { LinkView } from "@/components/ds/types";
import { FooterRoom, SEPARATOR, type FooterShowroom } from "./FooterRoom";
import { LanguageLinks, type LanguageHrefs } from "./LanguageLinks";

/** One column of links under its title, which also names the column's navigation landmark. */
export interface FooterColumn {
  readonly title: string;
  readonly links: readonly LinkView[];
}

export interface FooterProps {
  /** The line under the logo (Site.footer.line). */
  readonly line: string;
  /** The link columns in order (Site.navigation.footer): on the site, the catalogue column, then the company column. */
  readonly columns: readonly FooterColumn[];
  /**
   * Links to verified social profiles (Site.footer.social), listed after the last column's links, as the system lists
   * Facebook and Instagram after the company links. The site has none yet (SITE_PLAN.md 1.2).
   */
  readonly social?: readonly LinkView[];
  readonly showrooms: readonly FooterShowroom[];
  /** The copyright line's year: the current one, and only one (Footer README). */
  readonly year: number;
  /** The company's name (Site.company.name). */
  readonly company: string;
  /** The Privacy and Cookies pages. The site has neither yet, so its bottom line names neither (SITE_PLAN.md 5). */
  readonly privacyHref?: string;
  readonly cookiesHref?: string;
  /** This page's address in each language, for the language switch. */
  readonly languages: LanguageHrefs;
  /** The web address under the short rule (Site.company.web), and where it leads. */
  readonly web: LinkView;
}

type BottomLineProps = Pick<FooterProps, "year" | "company" | "privacyHref" | "cookiesHref" | "languages" | "web">;

function Column({ column, more }: { readonly column: FooterColumn; readonly more: readonly LinkView[] }): ReactElement {
  return (
    <nav className="ad-footer__col" aria-label={column.title}>
      <p className="ad-footer__title">{column.title}</p>
      <ul className="ad-footer__list">
        {[...column.links, ...more].map((link) => (
          <li key={`${link.href} ${link.label}`}>
            <Link href={link.href}>{link.label}</Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function BottomLine({ year, company, privacyHref, cookiesHref, languages, web }: BottomLineProps): ReactElement {
  const ds = useTranslations("ds");
  const legal: readonly LinkView[] = [
    ...(privacyHref === undefined ? [] : [{ href: privacyHref, label: ds("privacy") }]),
    ...(cookiesHref === undefined ? [] : [{ href: cookiesHref, label: ds("cookies") }]),
  ];
  return (
    <div className="ad-footer__bottom">
      <span>
        {"© "}
        <span>{year}</span>
        {` ${company}`}
        {legal.map((link) => (
          <Fragment key={link.label}>
            {SEPARATOR}
            <Link href={link.href}>{link.label}</Link>
          </Fragment>
        ))}
      </span>
      <span className="ad-lang">
        <LanguageLinks hrefs={languages} />
      </span>
      <Link className="ad-footer__url" href={web.href}>
        {web.label}
      </Link>
    </div>
  );
}

export function Footer({ line, columns, social = [], showrooms, ...bottom }: FooterProps): ReactElement {
  const ds = useTranslations("ds");
  return (
    <footer className="ad-footer ad-inverse">
      <div className="ad-wrap">
        <div className="ad-footer__grid">
          <div className="ad-footer__brand">
            <Logo ground="ink" />
            <p className="ad-footer__room" style={{ marginTop: "20px" }}>
              {line}
            </p>
          </div>
          {columns.map((column, index) => (
            <Column key={column.title} column={column} more={index === columns.length - 1 ? social : []} />
          ))}
          <div className="ad-footer__col ad-footer__col--wide">
            <p className="ad-footer__title">{ds("showrooms")}</p>
            <div className="ad-footer__rooms">
              {showrooms.map((showroom) => (
                <FooterRoom key={showroom.name} {...showroom} />
              ))}
            </div>
          </div>
        </div>
        <BottomLine {...bottom} />
      </div>
    </footer>
  );
}
