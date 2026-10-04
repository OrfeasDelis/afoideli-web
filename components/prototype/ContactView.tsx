// Επικοινωνία: both showrooms (the seed's records, whose values the design system recorded from afoideli.gr, status
// review) and the demo enquiry form, which says that nothing was sent.
import type { ReactElement } from "react";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { SectionHead } from "@/components/ds/SectionHead";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import type { ShowroomView } from "@/lib/content";

export function ContactView({ showrooms }: { readonly showrooms: readonly ShowroomView[] }): ReactElement {
  const form = enquiryFormProps([{ lang: "el", type: "info", title: "Το αίτημά σας" }]);
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-8) var(--space-section-sm)" }}>
        <div className="ad-stack" style={{ marginBottom: "var(--space-8)" }}>
          <h1 className="ad-h1">Επικοινωνία</h1>
        </div>
        <section aria-labelledby="showrooms-title">
          <h2 className="ad-h2" id="showrooms-title" style={{ marginBottom: "var(--space-6)" }}>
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
      </div>
      <section className="ad-section ad-section--subtle" id="enquiry">
        <div className="ad-wrap">
          <div className="ad-enquiry">
            <div className="ad-stack">
              <SectionHead className="site-sechead" eyebrow="Αίτημα" title="Στείλτε μας το αίτημά σας" />
            </div>
            <EnquiryForm {...form} showrooms={showrooms.map((room) => ({ id: room.id, name: room.name }))} />
          </div>
        </div>
      </section>
    </main>
  );
}
