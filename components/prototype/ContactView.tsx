// Επικοινωνία, composed as SITE_PLAN.md 3.3 says: the page intro, then the enquiry block on the clay request band (the
// contact list on the left: the company's links and each showroom's phones; the demo form on the right), then both
// showrooms, each card under its photograph with an arrow link to its page. Hours and addresses stand once, on the cards. The values are the seed's records, which the design
// system recorded from afoideli.gr (status review). The form never sends and says so.
import type { ReactElement } from "react";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { Icon } from "@/components/ds/Icon";
import { SectionHead } from "@/components/ds/SectionHead";
import { PageIntro, SiteMain, SiteSectionHead } from "@/components/site/Rhythm";
import type { ShowroomView } from "@/lib/content";
import { prototypeEnquiryFormProps } from "./enquiry-consent";
import { ShowroomEntry } from "./ShowroomEntry";

interface ContactViewProps {
  readonly showrooms: readonly ShowroomView[];
  readonly company: { readonly email: string; readonly web: string };
}

export function ContactView({ showrooms, company }: ContactViewProps): ReactElement {
  const form = prototypeEnquiryFormProps([{ lang: "el", type: "info", title: "Το αίτημά σας" }]);
  const email = emailLink(company.email);
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title="Επικοινωνία" />
      </div>
      <section className="ad-section site-section--request" id="enquiry" aria-labelledby="contact-details">
        <div className="ad-wrap">
          <div className="ad-enquiry">
            <div className="ad-stack">
              <SectionHead className="site-sechead" eyebrow="Αίτημα" title="Στοιχεία επικοινωνίας" titleId="contact-details" />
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
              {showrooms.map((room) => (
                <div key={room.id} className="site-contactgroup">
                  <h3 className="ad-h3">{room.name}</h3>
                  <div className="ad-contactlist site-contactlist">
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
            <EnquiryForm {...form} showrooms={showrooms.map((room) => ({ id: room.id, name: room.name }))} />
          </div>
        </div>
      </section>
      <section className="ad-wrap" id="showrooms" aria-labelledby="contact-showrooms">
        <SiteSectionHead eyebrow="Έκθεση" title="Showrooms" titleId="contact-showrooms" />
        <div className="ad-cols">
          {showrooms.map((room) => (
            <ShowroomEntry key={room.id} room={room} enquiryHref="#enquiry" />
          ))}
        </div>
      </section>
    </SiteMain>
  );
}
