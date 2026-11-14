// Kover Kitchen Outdoor, the kitchen composition page (the system's own kitchen composition: back link, the
// composition module, then a project enquiry). Every value is the demo record's, from the Kronos journal; the drawing
// shows only the photographed composition, and the total width is labelled as a calculation by the system.
import type { ReactElement } from "react";
import { byId, demo } from "@/components/ds-preview/demo/data";
import { compositionProps } from "@/components/ds-preview/demo/props/composition";
import { BackLink } from "@/components/ds/BackLink";
import { CompositionModule } from "@/components/ds/CompositionModule";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { categoryHref, categoryLabel } from "./nav";
import { withPageLinks } from "./shown-links";

const LANG = "el";
const kitchen = byId([demo.kitchen], "kover-kitchen-outdoor", "kitchen programme");

export function KitchenView(): ReactElement {
  const composition = compositionProps([kitchen, { lang: LANG }]);
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={categoryHref("kitchens")}>{categoryLabel("kitchens")}</BackLink>
        <div style={{ marginTop: "var(--space-4)" }}>
          <CompositionModule {...composition} shown={withPageLinks(composition.shown ?? [])} enquiryHref="#enquiry" headingLevel="h1" />
        </div>
        <p className="ad-caption" style={{ marginTop: "var(--space-4)" }}>
          Το κουμπί «Προσθήκη στη λίστα επιλογών» της ενότητας δεν είναι ακόμη συνδεδεμένο στο πρωτότυπο: δεν αποθηκεύει τίποτα.
        </p>
      </div>
      <EnquirySection name={kitchen.name} type="project" />
    </SiteMain>
  );
}
