// A model page for a thin dataset record (Dave Cabinet Backwall): a name, a type, one summary and one photograph, plus
// the line saying where its finish is shown. The page shows exactly that and says what the source does not give.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { BackLink } from "@/components/ds/BackLink";
import { EnquiryAction } from "@/components/ds/Button";
import { Notice } from "@/components/ds/Feedback";
import { Media } from "@/components/ds/Media";
import { SaveToggle } from "@/components/ds/SaveButton";
import { EnquirySection } from "./EnquirySection";
import { HREF, modelHref } from "./nav";

const LANG = "el";

interface ThinModelViewProps {
  /** The model's id in the demo dataset. */
  readonly id: string;
  readonly backHref: string;
  readonly backLabel: string;
}

export function ThinModelView({ id, backHref, backLabel }: ThinModelViewProps): ReactElement {
  const model = byId(demo.models, id, "model");
  const image = demoImage(required(model.image, `${id} photograph`), localize(model.alt, LANG));
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingTop: "var(--space-2)" }}>
        <BackLink href={backHref}>{backLabel}</BackLink>
        <div className="ad-cols" style={{ marginTop: "var(--space-2)", alignItems: "center" }}>
          <div className="ad-span-5 ad-stack">
            <p className="ad-brand-label">{[brandName(model.brand), model.programme].filter(Boolean).join(" · ")}</p>
            <h1 className="ad-h1">{model.name}</h1>
            <p className="ad-body-lg">{localize(model.type, LANG)}</p>
            <p className="ad-body">{localize(model.summary, LANG)}</p>
            {"finishNote" in model && model.finishNote && <p className="ad-caption">{localize(model.finishNote, LANG)}</p>}
            <div className="ad-btnrow">
              <EnquiryAction variant="primary" enquiryHref="#enquiry">
                Ζητήστε πληροφορίες
              </EnquiryAction>
              <SaveToggle
                variant="secondary"
                item={{ id: model.id, kind: "model", name: model.name, brand: brandName(model.brand), href: modelHref(model.id), ...(image ? { image: image.src } : {}) }}
              />
            </div>
          </div>
          <figure className="ad-span-6 ad-start-7">
            <Media image={image} ratio="3x2" eager />
          </figure>
        </div>
        <div style={{ marginTop: "var(--space-12)", marginBottom: "var(--space-section-sm)" }}>
          <Notice title="Δεν αναφέρονται στην πηγή">
            Η πηγή δίνει μόνο το όνομα, τον τύπο, μία περιγραφή και μία φωτογραφία. Φινιρίσματα, διαστάσεις, κωδικοί και διαθεσιμότητα δεν εμφανίζονται.
          </Notice>
        </div>
        <p className="ad-body-sm">
          <a className="ad-link" href={HREF.highline}>
            Δείτε και το Dave Cabinet Highline από το ίδιο πρόγραμμα
          </a>
        </p>
      </div>
      <div style={{ marginTop: "var(--space-section-sm)" }}>
        <EnquirySection name={model.name} />
      </div>
    </main>
  );
}
