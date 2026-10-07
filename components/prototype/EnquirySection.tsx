// The demo enquiry band every detail page ends with: the system's form (it never sends and says so) with the page's
// product attached, on the clay request band, at #enquiry.
import type { ReactElement } from "react";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { SectionHead } from "@/components/ds/SectionHead";

interface EnquirySectionProps {
  /** What the enquiry is about: the name attached to the form and used in its heading. */
  readonly name: string;
  readonly type?: "info" | "samples" | "project" | "showroom";
}

export function EnquirySection({ name, type = "info" }: EnquirySectionProps): ReactElement {
  return (
    <section className="ad-section site-section--request" id="enquiry">
      <div className="ad-wrap">
        <div className="ad-enquiry">
          <div className="ad-stack">
            <SectionHead className="site-sechead" eyebrow="Αίτημα" title={`Ρωτήστε για το ${name}`} />
          </div>
          <EnquiryForm {...enquiryFormProps([{ lang: "el", type, context: [name], title: "Το αίτημά σας" }])} />
        </div>
      </div>
    </section>
  );
}
