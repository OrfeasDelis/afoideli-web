"use client";
// The site-wide error page (round 17, wave 8, BR-14; the owner's answer of 22 November, "Fix all three"): the page every
// visitor sees when the site's frame itself fails (app/[locale]/error.tsx), as when the content fails its check. The frame's
// stylesheets (Floor + Bath's, loaded by the site's layout) do not load then, so the page is drawn with the first design
// system's classes, which the locale layout loads: the page's margin (.ad-wrap), the supplied logo leading home (Logo, its
// lockup in the page's language), the error page's title, sentence and two buttons, and the showrooms' phones and the
// company's email from the records (ErrorContact), as the enquiry form offers them when a request is not sent. Every word is
// the site's messages'.
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { Button } from "@/components/ds/Button";
import { Logo } from "@/components/ds/Logo";
import { useSiteLocale } from "@/components/site/i18n";
import type { ErrorContact } from "@/lib/content";
import { pagePath } from "@/lib/content/routes";
import { useErrorContact } from "./ErrorContact";

/** The showrooms' phones, each under its showroom's name, and the email, as links that call and write. */
function Contacts({ contact }: { readonly contact: ErrorContact }): ReactElement {
  const enquiry = useTranslations("site.enquiry");
  const form = useTranslations("tpl.enquiryForm");
  const email = contact.email === null ? null : emailLink(contact.email);
  return (
    <div className="ad-stack">
      <p className="ad-body">{enquiry("contactUs")}</p>
      <ul className="ad-stack">
        {contact.showrooms.map((room) => (
          <li key={room.name} className="ad-body">
            {`${room.name}: `}
            {room.phones.map(phoneLink).map((phone, index) => (
              <span key={phone.href}>
                {index > 0 ? ", " : null}
                <a className="ad-link ad-tech" href={phone.href}>
                  {phone.label}
                </a>
              </span>
            ))}
          </li>
        ))}
        {email === null ? null : (
          <li className="ad-body">
            {`${form("email")}: `}
            <a className="ad-link" href={email.href}>
              {email.label}
            </a>
          </li>
        )}
      </ul>
    </div>
  );
}

export function FramelessErrorView({ retry }: { readonly retry: () => void }): ReactElement {
  const t = useTranslations("site.error");
  const common = useTranslations("site.common");
  const locale = useSiteLocale();
  const contact = useErrorContact();
  const home = pagePath("home", locale);
  return (
    <main id="main" className="site-main">
      <div className="ad-wrap ad-stack">
        <Logo href={home} />
        <h1 className="ad-h1">{t("title")}</h1>
        <p className="ad-body-lg ad-measure">{t("deck")}</p>
        <div className="ad-btnrow">
          <Button variant="primary" behaviour={{ onClick: () => retry() }}>
            {t("retry")}
          </Button>
          <Button href={home} variant="secondary">
            {common("home")}
          </Button>
        </div>
        {contact === null || (contact.email === null && contact.showrooms.length === 0) ? null : <Contacts contact={contact} />}
      </div>
    </main>
  );
}
