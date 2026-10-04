// Kover Kitchen Outdoor, the kitchen composition page (the system's own kitchen composition: back link, the
// composition module, then a project enquiry). Every value is the demo record's, from the Kronos journal; the drawing
// shows only the photographed composition, and the total width is labelled as a calculation by the system.
import type { ReactElement } from "react";
import { byId, demo } from "@/components/ds-preview/demo/data";
import { compositionProps } from "@/components/ds-preview/demo/props/composition";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { BackLink } from "@/components/ds/BackLink";
import { CompositionModule } from "@/components/ds/CompositionModule";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { SectionHead } from "@/components/ds/SectionHead";
import { categoryLabel } from "./nav";
import { HREF } from "./nav";

const LANG = "el";
const kitchen = byId([demo.kitchen], "kover-kitchen-outdoor", "kitchen programme");

export function KitchenView(): ReactElement {
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingTop: "var(--space-2)" }}>
        <BackLink href={HREF.soon}>{categoryLabel("kitchens")}</BackLink>
        <div style={{ marginTop: "var(--space-4)" }}>
          <CompositionModule {...compositionProps([kitchen, { lang: LANG }])} enquiryHref="#enquiry" />
        </div>
        <p className="ad-caption" style={{ marginTop: "var(--space-4)" }}>
          Το κουμπί «Προσθήκη στη λίστα επιλογών» της ενότητας δεν είναι ακόμη συνδεδεμένο στο πρωτότυπο: δεν αποθηκεύει τίποτα.
        </p>
      </div>
      <section className="ad-section ad-section--subtle" id="enquiry" style={{ marginTop: "var(--space-section)" }}>
        <div className="ad-wrap">
          <div className="ad-enquiry">
            <div className="ad-stack">
              <SectionHead className="site-sechead" eyebrow="Αίτημα έργου" title="Ρωτήστε για το Kover Kitchen Outdoor" />
            </div>
            <EnquiryForm {...enquiryFormProps([{ lang: LANG, type: "project", context: [kitchen.name], title: "Στοιχεία έργου" }])} />
          </div>
        </div>
      </section>
    </main>
  );
}
