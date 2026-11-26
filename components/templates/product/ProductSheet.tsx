// The product page (round 13, task C, as a draft; every product's page since round 14, task E), a "sheet": one template
// for every product, generated from the content layer's ProductView alone. Round 17, wave 9 (the owner, 23 November:
// "Remove it; a future configurator brings its own"): the sheet has no configurator slot, which no page had filled since
// D-09 moved Octo X's configurator to its collection page; the collection page keeps its own. The title row across the
// page; then, from 761px, the photograph stage beside one column of compact blocks (facts, the one action, options), the
// stage staying in view while the column scrolls where the window is tall enough; then, full width, the technical data in
// one closed disclosure beside the files, the related products as one row of cards, and the enquiry band. On phones the
// same order stacks. A block or section shows only when the record has data for it (model.ts); nothing branches on a slug
// or a brand. The stage and the finishes share one selection (SITE_PLAN.md 3.6, item 13).
import { useTranslations } from "next-intl";
import type { ReactElement } from "react";
import { EnquirySection } from "@/components/prototype/EnquirySection";
import { FinishLinkProvider } from "@/components/site/FinishLink";
import type { ProductView } from "@/lib/content";
import { productRequestName } from "@/lib/mail/item-label";
import { DocumentsSection } from "../collection/DocumentsSection";
import { WIDE_RENDERS_RATIO } from "../collection/fittings/model";
import { TrimProbe } from "../collection/fittings/TrimProbe";
import { probesStage, sheetPlan, sheetRequest, stageFrame, stageOpening, stagePictures, type SheetSection } from "./model";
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
  const t = useTranslations("site.product");
  const common = useTranslations("site.common");
  const plan = sheetPlan(view, t);
  const pictures = stagePictures(view);
  const request = sheetRequest(view);
  return (
    <main id="main" className="site-main fb-product">
      <SheetTitle view={view} />
      <FinishLinkProvider finishes={pictures.finishes} opens={stageOpening(view)}>
        <div className="shell fb-product-sheet" data-block="sheet">
          <div className="fb-product-stage">
            {plan.stage === "pending" ? null : <h2 className="ad-sr">{common("photos")}</h2>}
            {probesStage(view) ? (
              <TrimProbe ratio={WIDE_RENDERS_RATIO}>
                <SheetStage pictures={pictures.images} contain={view.imageMode === "isolated"} ratio={stageFrame(view, pictures.images)} />
              </TrimProbe>
            ) : (
              <SheetStage pictures={pictures.images} contain={view.imageMode === "isolated"} ratio={stageFrame(view, pictures.images)} />
            )}
          </div>
          <SheetPanel view={view} blocks={plan.panel} request={request} />
        </div>
      </FinishLinkProvider>
      {plan.sections.map((section) => (
        <Section key={section} id={section} view={view} />
      ))}
      <EnquirySection name={productRequestName({ name: view.name, brand: view.brand.name, collection: view.collection?.name ?? null })} type={request} />
    </main>
  );
}
