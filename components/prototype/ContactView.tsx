// Επικοινωνία, drawn as the Floor + Bath design's Contact page (round 13, task 4): the hero, then the studio band (paper2): on
// the left the company's email and web lines, then one block per showroom (A-27): its name as the link to its page, its
// address and its phones, in the order the brand book's showroom card gives them (hours stand on the showroom pages); on the
// right the site's form, which sends (step 8) and attaches the saved list (R-27). The values are the seed's records, which
// the design system recorded from afoideli.gr (status review). The design's map embeds are external frames and are not
// used; the directions link stays on the showrooms' cards.
import Link from "next/link";
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import type { EnquiryType } from "@/components/ds/EnquiryForm/types";
import { Icon } from "@/components/ds/Icon";
import { AddressLines } from "@/components/ds/ShowroomCard";
import { Go } from "@/components/floor-bath/Mark";
import { PageHero } from "@/components/floor-bath/PageHero";
import { emailLink, phoneLink } from "@/components/site/contact-links";
import { CONTACT_LIST_CLASS, SiteMain } from "@/components/site/Rhythm";
import { useSiteLocale } from "@/components/site/i18n";
import type { ShowroomView } from "@/lib/content";
import type { EnquiryCategory } from "./enquiry-category";
import { prototypeEnquiryFormProps } from "./enquiry-consent";
import { liveEnquiry } from "./enquiry-live";
import { showroomHref } from "./nav";
import { homeTrail } from "./trails";
// Contact's own rules (A-27) and the form's (styles/floor-bath/enquiry.css), after the site's stylesheets.
import "@/styles/floor-bath/enquiry.css";

/**
 * What the address Contact was opened at presets (SITE_PLAN.md 1.3; contactPath): the request type, the showroom (a
 * showroom's booking link) and the category the request is about (Home's empty categories, D-07), each checked by the page
 * against what the site offers.
 */
export interface ContactPreset {
  readonly type?: EnquiryType;
  readonly showroom?: string;
  readonly category?: EnquiryCategory;
}

interface ContactViewProps {
  readonly showrooms: readonly ShowroomView[];
  readonly company: { readonly email: string; readonly web: string };
  readonly preset?: ContactPreset;
}

export function ContactView({ showrooms, company, preset = {} }: ContactViewProps): ReactElement {
  const t = useTranslations("site.contactPage");
  const common = useTranslations("site.common");
  const ds = useTranslations("ds");
  const locale = useSiteLocale();
  const form = prototypeEnquiryFormProps([{ lang: locale, type: preset.type ?? "info", title: common("yourEnquiry") }]);
  const email = emailLink(company.email);
  return (
    <SiteMain>
      <PageHero variant="stack" trail={homeTrail(locale, common)} kicker={t("kicker")} title={ds("contact")} deck={t("deck")} />
      <section className="contact-studio fb-contact-studio" id="enquiry" aria-labelledby="contact-details">
        <div className="shell contact-studio-grid">
          <aside>
            <p className="kicker">{common("enquiry")}</p>
            <h2 id="contact-details">{t("details")}</h2>
            <div className={`ad-contactlist ${CONTACT_LIST_CLASS}`}>
              <a href={email.href}>
                <Icon name="mail" className="ad-icon--sm" />
                <span>{email.label}</span>
              </a>
              <a href={`https://${company.web}`} target="_blank" rel="noopener">
                <Icon name="external" className="ad-icon--sm" />
                <span>{company.web}</span>
              </a>
            </div>
            <div className="site-contact-showrooms" id="showrooms">
              {showrooms.map((room) => (
                <div key={room.id} className="site-contactgroup">
                  <h3 className="ad-h3">
                    <Link href={showroomHref(room.id, locale)}>
                      {room.name} <Go />
                    </Link>
                  </h3>
                  <address>
                    <AddressLines lines={room.address} />
                  </address>
                  <div className={`ad-contactlist ${CONTACT_LIST_CLASS}`}>
                    {room.phones.map(phoneLink).map((phone) => (
                      <a key={phone.href} href={phone.href}>
                        <Icon name="phone" className="ad-icon--sm" />
                        <span>{phone.label}</span>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </aside>
          <EnquiryForm
            {...form}
            showrooms={showrooms.map((room) => ({ id: room.id, name: room.name }))}
            {...(preset.showroom === undefined ? {} : { showroom: preset.showroom })}
            live={{ ...liveEnquiry(locale), attachSaved: true, ...(preset.category === undefined ? {} : { category: preset.category }) }}
          />
        </div>
      </section>
    </SiteMain>
  );
}
