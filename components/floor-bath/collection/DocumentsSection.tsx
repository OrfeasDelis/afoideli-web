// Technical data and files: the downloads beside the one technical disclosure (SITE_PLAN.md 3.3 item 10 and M-8), either
// alone when the record has only one of the two. A collection's, and the draft product sheet's (round 13, task C).
import type { ReactElement } from "react";
import { Downloads } from "@/components/ds/Downloads";
import { CollectionSection } from "./CollectionSection";
import { documentsTitle, type DocumentsView } from "./model";
import { TechDisclosure } from "./TechDisclosure";

export function DocumentsSection({ view }: { readonly view: DocumentsView }): ReactElement {
  const files = view.downloads.length > 0;
  const technical = view.technical;
  return (
    <CollectionSection id="documents" kicker={technical === undefined ? "Αρχεία" : "Τεχνικά"} title={documentsTitle(view)}>
      <div className={files && technical !== undefined ? "fb-collection-docs fb-collection-docs--two" : "fb-collection-docs"}>
        {files ? <Downloads items={view.downloads} enquiryHref={view.enquiry.href} /> : null}
        {technical === undefined ? null : <TechDisclosure title="Τεχνικά χαρακτηριστικά" table={technical} />}
      </div>
    </CollectionSection>
  );
}
