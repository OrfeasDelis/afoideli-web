// The Dave Cabinet Highline model page (the system's own model composition: gallery beside the information panel, scope,
// key facts and files, enquiry, related models) and the Flow page. Flow's record is thin (a name, a type, one summary and
// one photograph), so its page shows exactly that and says what the source does not give. Where a record lists facts
// its source does not state (`unknown`), the page says so in a labelled notice instead of filling them in.
import type { ReactElement } from "react";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";
import { infoPanelProps } from "@/components/ds-preview/demo/props/info-panel";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { scopeProps } from "@/components/ds-preview/demo/props/scope";
import { keyFactsProps } from "@/components/ds-preview/demo/props/spec-table";
import { BackLink } from "@/components/ds/BackLink";
import { EnquiryAction } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { Notice } from "@/components/ds/Feedback";
import { Gallery } from "@/components/ds/Gallery";
import { InfoPanel } from "@/components/ds/InfoPanel";
import { Media } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SectionHead } from "@/components/ds/SectionHead";
import { SetScope } from "@/components/ds/SetScope";
import { KeyFacts } from "@/components/ds/SpecTable";
import { categoryHref, categoryLabel, HREF } from "./nav";

const LANG = "el";
const highline = byId(demo.models, "highline", "model");
const backwall = byId(demo.models, "backwall", "model");
const flow = byId(demo.models, "flow", "model");

function Enquiry({ name }: { readonly name: string }): ReactElement {
  return (
    <section className="ad-section ad-section--subtle" id="enquiry">
      <div className="ad-wrap">
        <div className="ad-enquiry">
          <div className="ad-stack">
            <SectionHead className="site-sechead" eyebrow="Αίτημα" title={`Ρωτήστε για το ${name}`} />
          </div>
          <EnquiryForm {...enquiryFormProps([{ lang: LANG, type: "info", context: [name], title: "Το αίτημά σας" }])} />
        </div>
      </div>
    </section>
  );
}

/** What the source does not state, as the record lists it: said plainly, never filled in. */
function MissingFacts({ facts }: { readonly facts: readonly string[] }): ReactElement | null {
  if (facts.length === 0) return null;
  return (
    <Notice title="Δεν αναφέρονται στην πηγή">
      <ul>
        {facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
      </ul>
    </Notice>
  );
}

/** A related model's card, with the line the record gives for where its finish is shown. */
function relatedCard(model: typeof backwall | typeof flow, href: string): ReactElement {
  const facts = "finishNote" in model && model.finishNote ? [localize(model.finishNote, LANG)] : undefined;
  return <ModelCard key={model.id} {...modelCardProps([model, { lang: LANG, facts, href }])} />;
}

export function HighlineView(): ReactElement {
  const gallery = required(highline.gallery, "highline gallery");
  const info = infoPanelProps([highline, { lang: LANG }]);
  const files = downloadsProps([required(highline.downloads, "highline downloads"), { lang: LANG }], demoFile);
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingTop: "var(--space-2)" }}>
        <BackLink href={categoryHref("furniture")}>{categoryLabel("furniture")}</BackLink>
        <div className="ad-product" style={{ marginTop: "var(--space-2)" }}>
          <div className="ad-product__media">
            <Gallery {...galleryProps([gallery, { lang: LANG }])} />
          </div>
          <div className="ad-product__info">
            <InfoPanel {...info} item={{ ...info.item, href: HREF.highline }} enquiryHref="#enquiry" visitHref={HREF.contact} />
          </div>
        </div>
      </div>
      <section className="ad-wrap ad-section">
        <div className="ad-cols">
          <div className="ad-span-6">
            <SectionHead className="site-sechead" eyebrow="Περιεχόμενο" title="Τι περιλαμβάνει" />
            <SetScope {...scopeProps([required(highline.scope, "highline scope"), { lang: LANG }])} />
          </div>
          <div className="ad-span-5 ad-start-8">
            <SectionHead className="site-sechead" eyebrow="Στοιχεία" title="Βασικά στοιχεία" />
            <KeyFacts {...keyFactsProps([required(highline.keyFacts, "highline key facts"), { lang: LANG }])} />
            <h3 className="ad-h3" style={{ margin: "var(--space-10) 0 var(--space-4)" }}>
              Αρχεία
            </h3>
            <Downloads {...files} enquiryHref="#enquiry" />
            <div style={{ marginTop: "var(--space-8)" }}>
              <MissingFacts facts={highline.unknown ?? []} />
            </div>
          </div>
        </div>
      </section>
      <Enquiry name={highline.name} />
      <section className="ad-wrap ad-section">
        <SectionHead className="site-sechead" eyebrow="Από το ίδιο πρόγραμμα" title="Σχετικά μοντέλα" />
        <div className="ad-grid ad-grid--models">
          {relatedCard(backwall, HREF.backwall)}
          {relatedCard(flow, HREF.flow)}
        </div>
      </section>
    </main>
  );
}

export function FlowView(): ReactElement {
  const image = demoImage(required(flow.image, "flow photograph"), localize(flow.alt, LANG));
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingTop: "var(--space-2)" }}>
        <BackLink href={HREF.sanitary}>{categoryLabel("sanitary")}</BackLink>
        <div className="ad-cols" style={{ marginTop: "var(--space-2)", alignItems: "end" }}>
          <div className="ad-span-5 ad-stack">
            <p className="ad-brand-label">{brandName(flow.brand)}</p>
            <h1 className="ad-h1">{flow.name}</h1>
            <p className="ad-body-lg">{localize(flow.type, LANG)}</p>
            <p className="ad-body">{localize(flow.summary, LANG)}</p>
            {"finishNote" in flow && flow.finishNote && <p className="ad-caption">{localize(flow.finishNote, LANG)}</p>}
            <div className="ad-btnrow">
              <EnquiryAction variant="primary" enquiryHref="#enquiry">
                {`Ζητήστε πληροφορίες για ${flow.name}`}
              </EnquiryAction>
              <SaveToggle
                variant="secondary"
                item={{ id: flow.id, kind: "model", name: flow.name, brand: brandName(flow.brand), href: HREF.flow, ...(image ? { image: image.src } : {}) }}
              />
            </div>
          </div>
          <figure className="ad-span-6 ad-start-7">
            <Media image={image} ratio="3x2" eager />
          </figure>
        </div>
        <div style={{ marginTop: "var(--space-12)" }}>
          <Notice title="Δεν αναφέρονται στην πηγή">
            Η πηγή δίνει για το Flow μόνο το όνομα, τον τύπο, μία περιγραφή και μία φωτογραφία. Φινιρίσματα, διαστάσεις, κωδικοί και διαθεσιμότητα δεν εμφανίζονται.
          </Notice>
        </div>
      </div>
      <div style={{ marginTop: "var(--space-section-sm)" }}>
        <Enquiry name={flow.name} />
      </div>
    </main>
  );
}
