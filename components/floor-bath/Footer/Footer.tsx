// The compact sitemap footer (Footer in the system's _ds_nav.js): the ink band that closes every page. The headline, four
// columns of links, an optional note under them and the bottom row (the year and the company, the place, the language
// switch, round 17). Every link and the company's name come from the site's content through the Shell; no link here is the
// design's demo data or a social profile.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { FooterColumn, NavLink } from "@/components/floor-bath/types";
import { FooterLanguages } from "./FooterLanguages";
import { withGo } from "@/components/floor-bath/Mark";

export interface FooterProps {
  readonly columns: readonly FooterColumn[];
  /** The copyright line's year. */
  readonly year: number;
  /** The company's name (Site.company.name). */
  readonly company: string;
  /** A line of small print above the bottom row, such as the photographs' status. */
  readonly note?: string;
}

function FooterLink({ link }: { readonly link: NavLink }): ReactElement {
  const content = (
    <>
      {withGo(link.label)}
      {link.meta === undefined ? null : <small>{link.meta}</small>}
    </>
  );
  return link.external === true ? (
    <a href={link.href} target="_blank" rel="noopener">
      {content}
    </a>
  ) : (
    <Link href={link.href}>{content}</Link>
  );
}

export function Footer({ columns, year, company, note }: FooterProps): ReactElement {
  const t = useTranslations("site.shell");
  return (
    <footer className="footer">
      <div className="shell">
        <div className="footer-top footer-sitemap">
          <h2>{t("footerHeadline")}</h2>
          <nav className="footer-cols" aria-label={t("footerMap")}>
            {columns.map((column) => (
              <div className="footer-col" key={column.title}>
                <p className="kicker">{column.title}</p>
                {column.links.map((link) => (
                  <FooterLink key={`${link.href} ${link.label}`} link={link} />
                ))}
              </div>
            ))}
          </nav>
        </div>
        {note === undefined ? null : <p className="photo-note">{note}</p>}
        <div className="footer-bottom">
          <span>{`© ${year} ${company}`}</span>
          <span>{t("location")}</span>
          <FooterLanguages />
        </div>
      </div>
    </footer>
  );
}
