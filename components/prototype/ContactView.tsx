// Επικοινωνία, drawn as the Floor + Bath design's Contact page (round 13, task 4): the hero, then the studio band (paper2): on
// the left the company's links, each showroom's phones and the list of showrooms (each a link to its page, with its address;
// hours stand on the showroom pages); on the right the demo form. The values are the seed's records, which the design system
// recorded from afoideli.gr (status review). The form never sends and says so. The design's map embeds are external frames and
// are not used; the directions link stays on the showrooms' cards.
import Link from "next/link";
import type { ReactElement } from "react";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { Icon } from "@/components/ds/Icon";
import { Plus } from "@/components/floor-bath/Plus";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import type { ShowroomView } from "@/lib/content";
import { prototypeEnquiryFormProps } from "./enquiry-consent";
import { showroomHref } from "./nav";
import { HOME_TRAIL } from "./trails";

interface ContactViewProps {
  readonly showrooms: readonly ShowroomView[];
  readonly company: { readonly email: string; readonly web: string };
}

const DECK = "Στείλτε μας το αίτημά σας ή επισκεφθείτε ένα από τα showrooms.";

export function ContactView({ showrooms, company }: ContactViewProps): ReactElement {
  const form = prototypeEnquiryFormProps([{ lang: "el", type: "info", title: "Το αίτημά σας" }]);
  const email = emailLink(company.email);
  return (
    <SiteMain>
      <PageHero variant="stack" trail={HOME_TRAIL} kicker="Ξεκινήστε από το αίτημά σας" title="Επικοινωνία" deck={DECK} />
      <section className="contact-studio fb-contact-studio" id="enquiry" aria-labelledby="contact-details">
        <div className="shell contact-studio-grid">
          <aside>
            <p className="kicker">Αίτημα</p>
            <h2 id="contact-details">Στοιχεία επικοινωνίας</h2>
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
            <div className="contact-location-list" id="showrooms">
              {showrooms.map((room, index) => (
                <Link key={room.id} href={showroomHref(room.id)}>
                  <span>{`${room.name} · ${room.address.join(", ")}`}</span>
                  <b>
                    {`Showroom ${String(index + 1).padStart(2, "0")}`} <Plus />
                  </b>
                </Link>
              ))}
            </div>
          </aside>
          <EnquiryForm {...form} showrooms={showrooms.map((room) => ({ id: room.id, name: room.name }))} />
        </div>
      </section>
    </SiteMain>
  );
}
