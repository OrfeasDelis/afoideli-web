// The preview route's index, /ds-preview: every preview of the catalogue, by the groups of the original design
// package's preview cards, each linked in the page's language with the card's subtitle, and the index in the other
// language. The route renders it only while previews are on (DS_PREVIEW, lib/env.ts, which must be off in the
// production stage, since the gallery shows review-only supplier imagery), and never indexes it.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import type { Locale } from "@/i18n/routing";
import { PREVIEW_CATALOGUE, PREVIEW_GROUPS, previewHref, type PreviewGroup } from "./catalogue";
import { gap } from "./parts";
import type { PreviewPageProps } from "./types";

const OTHER_LANGUAGE: Readonly<Record<Locale, { readonly locale: Locale; readonly name: "langNameEl" | "langNameEn" }>> = {
  el: { locale: "en", name: "langNameEn" },
  en: { locale: "el", name: "langNameEl" },
};

/** The id of a group's heading, which names its section. */
function headingId(group: PreviewGroup): string {
  return `previews-${group.toLowerCase().replace(/\s+/g, "-")}`;
}

function Group({ group, locale }: { readonly group: PreviewGroup; readonly locale: Locale }): ReactElement {
  const entries = PREVIEW_CATALOGUE.filter((entry) => entry.group === group);
  return (
    <section aria-labelledby={headingId(group)} className="ad-stack" style={{ marginTop: gap(32) }}>
      <h2 className="ad-h3" id={headingId(group)}>
        {group}
      </h2>
      <ul className="ad-stack">
        {entries.map((entry) => (
          <li key={entry.name}>
            <Link className="ad-link" href={previewHref(locale, entry.name)}>
              {entry.title}
            </Link>
            <p className="ad-caption">{entry.subtitle}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PreviewIndex({ locale }: PreviewPageProps): ReactElement {
  const t = useTranslations("tpl.header");
  const other = OTHER_LANGUAGE[locale];
  return (
    <main id="main" className="ad-preview">
      <div className="ad-stack">
        <h1 className="ad-h1">Design system previews</h1>
        <p className="ad-body-lg ad-measure">
          The design system&apos;s own previews of its 24 components, reproduced with the site&apos;s ported components on the
          vendored demo data. Development and review builds only: never indexed, and Not found in a build made with
          DS_PREVIEW off.
        </p>
        <p className="ad-body-sm">
          <Link className="ad-link" href={previewHref(other.locale)} hrefLang={other.locale} lang={other.locale}>
            {t(other.name)}
          </Link>
        </p>
      </div>
      {PREVIEW_GROUPS.map((group) => (
        <Group key={group} group={group} locale={locale} />
      ))}
    </main>
  );
}
