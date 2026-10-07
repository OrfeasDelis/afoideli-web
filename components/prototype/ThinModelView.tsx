// A model page for a thin dataset record (Flow, Dave Cabinet Backwall): a name, a type, one summary and one photograph,
// plus the line saying where its finish is shown. Laid out as the product artboard: back link, title row, wide
// photograph, a notice for what the source does not give, then the enquiry band. Nothing is filled in.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { BackLink } from "@/components/ds/BackLink";
import { Notice } from "@/components/ds/Feedback";
import { Figure } from "@/components/site/Figure";
import { SiteMain } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
import { EnquirySection } from "./EnquirySection";
import { modelHref } from "./nav";

const LANG = "el";

interface ThinModelViewProps {
  /** The model's id in the demo dataset. */
  readonly id: string;
  readonly backHref: string;
  readonly backLabel: string;
}

export function ThinModelView({ id, backHref, backLabel }: ThinModelViewProps): ReactElement {
  const model = byId(demo.models, id, "model");
  const alt = localize(model.alt, LANG);
  const image = demoImage(required(model.image, `${id} photograph`), alt);
  const finishNote = "finishNote" in model && model.finishNote ? localize(model.finishNote, LANG) : undefined;
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={backHref}>{backLabel}</BackLink>
        <TitleRow
          page="product"
          label={brandName(model.brand)}
          caption={model.programme ?? undefined}
          name={model.name}
          intro={[localize(model.type, LANG), localize(model.summary, LANG)].join(". ")}
          primary={{ href: "#enquiry", label: "Ζητήστε πληροφορίες" }}
          save={{ id: model.id, kind: "model", name: model.name, brand: brandName(model.brand), href: modelHref(model.id), ...(image ? { image: image.src } : {}) }}
        />
      </div>
      <div className="ad-wrap">
        <div className="ad-cols">
          <Figure className="ad-span-8" image={image} caption={finishNote ?? alt} ratio="3x2" eager sizes="(min-width: 1440px) 900px, (min-width: 1024px) 66vw, 100vw" />
        </div>
      </div>
      <div className="ad-wrap">
        <Notice title="Δεν αναφέρονται στην πηγή">
          Η πηγή δίνει μόνο το όνομα, τον τύπο, μία περιγραφή και μία φωτογραφία. Φινιρίσματα, διαστάσεις, κωδικοί και διαθεσιμότητα δεν εμφανίζονται.
        </Notice>
      </div>
      <EnquirySection name={model.name} />
    </SiteMain>
  );
}
