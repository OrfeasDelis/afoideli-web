// The draft of an alternative product page layout (round 13, task C), a "sheet": one template for every product,
// generated from the content layer's ProductView alone. The review line; the title row across the page; then, from
// 1050px, the photograph stage beside one column of compact blocks (facts, options, the one action), the stage staying
// in view while the column scrolls where the window is tall enough; then, full width, the technical data in one closed
// disclosure beside the files, the related products as one row of cards, and the enquiry band. On phones the same order
// stacks. A block or section shows only when the record has data for it (model.ts); nothing branches on a slug or a
// brand. The stage and the finishes share one selection, as on the current page (SITE_PLAN.md 3.6, item 13).
import type { ReactElement } from "react";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { LayoutDraftLine } from "@/components/prototype/LayoutDraftLine";
import { FinishLinkProvider } from "@/components/site/FinishLink";
import type { ProductView } from "@/lib/content";
import { DocumentsSection } from "../collection/DocumentsSection";
import { sheetPlan, sheetRequest, stagePictures, type SheetSection } from "./model";
import { RelatedSection } from "./RelatedSection";
import { SheetPanel } from "./SheetPanel";
import { SheetStage } from "./SheetStage";
import { SheetTitle } from "./SheetTitle";

export interface ProductSheetProps {
  readonly product: ProductView;
}

function Section({ id, view }: { readonly id: SheetSection; readonly view: ProductView }): ReactElement {
  switch (id) {
    case "documents":
      return <DocumentsSection view={view} />;
    case "related":
      return <RelatedSection view={view} />;
  }
}

export function ProductSheet({ product: view }: ProductSheetProps): ReactElement {
  const plan = sheetPlan(view);
  const pictures = stagePictures(view);
  const request = sheetRequest(view);
  return (
    <main id="main" className="site-main fb-product">
      <LayoutDraftLine slug={view.slug} href={view.href} on="draft" />
      <SheetTitle view={view} />
      <FinishLinkProvider finishes={pictures.finishes}>
        <div className="shell fb-product-sheet" data-block="sheet">
          <div className="fb-product-stage">
            {plan.stage === "pending" ? null : <h2 className="ad-sr">Φωτογραφίες</h2>}
            <SheetStage pictures={pictures.images} contain={view.imageMode === "isolated"} />
          </div>
          <SheetPanel view={view} blocks={plan.panel} request={request} />
        </div>
      </FinishLinkProvider>
      {plan.sections.map((section) => (
        <Section key={section} id={section} view={view} />
      ))}
      <EnquirySection name={view.name} type={request} />
    </main>
  );
}
