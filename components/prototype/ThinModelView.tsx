// A model page for a thin dataset record (Flow, Dave Cabinet Backwall): a name, a type, one summary and one photograph,
// plus the line saying where its finish is shown. Laid out as the Floor + Bath Product page: breadcrumb, the head with the
// photograph beside it, a notice for what the source does not give, then the enquiry band. Nothing is filled in.
import Link from "next/link";
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { Button } from "@/components/ds/Button";
import { Notice } from "@/components/ds/Feedback";
import { SaveToggle } from "@/components/ds/SaveButton";
import { FactRail, ProductHead } from "@/components/floor-bath/detail";
import { Figure } from "@/components/site/Figure";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { brandHref, modelHref } from "./nav";
import { detailTrail } from "./trails";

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
      <ProductHead
        trail={detailTrail({ href: backHref, label: backLabel })}
        current={model.name}
        kicker={
          <>
            <Link href={brandHref(model.brand)}>{brandName(model.brand)}</Link>
            {model.programme ? ` · ${model.programme}` : null}
          </>
        }
        title={model.name}
        lead={localize(model.summary, LANG)}
        facts={<FactRail facts={[{ label: "Τύπος", value: localize(model.type, LANG) }]} />}
        actions={
          <>
            <Button variant="primary" size="lg" href="#enquiry">
              Ζητήστε πληροφορίες
            </Button>
            <SaveToggle variant="secondary" item={{ id: model.id, kind: "model", name: model.name, brand: brandName(model.brand), href: modelHref(model.id), ...(image ? { image: image.src } : {}) }} />
          </>
        }
        media={<Figure image={image} caption={finishNote ?? alt} ratio="3x2" eager sizes="(min-width: 1050px) 55vw, 100vw" />}
      />
      <div className="shell fb-notice-row">
        <Notice title="Δεν αναφέρονται στην πηγή">
          Η πηγή δίνει μόνο το όνομα, τον τύπο, μία περιγραφή και μία φωτογραφία. Φινιρίσματα, διαστάσεις, κωδικοί και διαθεσιμότητα δεν εμφανίζονται.
        </Notice>
      </div>
      <EnquirySection name={model.name} />
    </SiteMain>
  );
}
