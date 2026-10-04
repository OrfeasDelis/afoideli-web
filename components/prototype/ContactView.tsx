// Επικοινωνία, composed as SITE_PLAN.md 3.3 says: the page intro, then the enquiry block (the company's contact list on
// the left, the demo form on the right), then both showroom cards. The values are the seed's records, which the design
// system recorded from afoideli.gr (status review). The form never sends and says so.
import type { ReactElement } from "react";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { Icon } from "@/components/ds/Icon";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import { PageIntro, SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import type { ShowroomView } from "@/lib/content";

interface ContactViewProps {
  readonly showrooms: readonly ShowroomView[];
  readonly company: { readonly email: string; readonly web: string };
}

export function ContactView({ showrooms, company }: ContactViewProps): ReactElement {
  const form = enquiryFormProps([{ lang: "el", type: "info", title: "Το αίτημά σας" }]);
  const email = emailLink(company.email);
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Επικοινωνία" />
        <section className="ad-enquiry" id="enquiry" aria-labelledby="contact-details">
          <div className="ad-stack">
            <h2 className="ad-h3" id="contact-details">
              Στοιχεία επικοινωνίας
            </h2>
            <div className="ad-contactlist site-contactlist">
              <a href={email.href}>
                <Icon name="mail" className="ad-icon--sm" />
                <span>{email.label}</span>
              </a>
              <a href={`https://${company.web}`} target="_blank" rel="noopener">
                <Icon name="external" className="ad-icon--sm" />
                <span>{company.web}</span>
              </a>
            </div>
          </div>
          <EnquiryForm {...form} showrooms={showrooms.map((room) => ({ id: room.id, name: room.name }))} />
        </section>
      </div>
      <section className="ad-wrap" aria-labelledby="contact-showrooms">
        <SiteSectionHead eyebrow="Έκθεση" title="Showrooms" />
        <h2 className="ad-sr" id="contact-showrooms">
          Showrooms
        </h2>
        <div className="ad-showrooms">
          {showrooms.map((room) => (
            <ShowroomCard
              key={room.id}
              name={room.name}
              address={room.address}
              hours={room.hours.map((line) => ({ days: line.days, time: line.time }))}
              phones={room.phones.map(phoneLink)}
              email={emailLink(room.email)}
              maps={room.maps}
              enquiryHref="#enquiry"
            />
          ))}
        </div>
      </section>
    </SiteMain>
  );
}
