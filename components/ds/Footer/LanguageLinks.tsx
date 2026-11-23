// The system's language switch (bundle.js: the footer's, the header's and the mobile navigation's .ad-lang): «EL» and
// «EN», each a link to the same page in that language, named in its own language, and aria-current="true" on the
// page's own language, which bundle.css underlines. The container is the caller's: the footer writes span.ad-lang,
// the header and the mobile navigation div.ad-lang. The addresses come from the view (SITE_PLAN.md 1.3,
// switchLocalePath); the current language is the page's.
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactElement } from "react";

/** This page's address in each language. */
export interface LanguageHrefs {
  readonly el: string;
  /** Left out when there is no English page to go to; the link is then not written. The site's frame always gives both. */
  readonly en?: string;
}

export interface LanguageLinksProps {
  readonly hrefs: LanguageHrefs;
}

/** Each language with the messages that name it in itself (aria-label) and give its code (the link's text). */
const LANGUAGES = [
  { code: "el", name: "langNameEl", text: "langCodeEl" },
  { code: "en", name: "langNameEn", text: "langCodeEn" },
] as const;

export function LanguageLinks({ hrefs }: LanguageLinksProps): ReactElement {
  const t = useTranslations("tpl.header");
  const locale = useLocale();
  return (
    <>
      {LANGUAGES.map((language) => {
        const href = hrefs[language.code];
        return href === undefined ? null : (
          <Link
            key={language.code}
            href={href}
            lang={language.code}
            hrefLang={language.code}
            aria-label={t(language.name)}
            aria-current={language.code === locale ? "true" : undefined}
          >
            {t(language.text)}
          </Link>
        );
      })}
    </>
  );
}
