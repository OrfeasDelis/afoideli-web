// The Dave Cabinet Highline model page (the system's own model composition: gallery beside the information panel, scope,
// key facts and files, enquiry, related models) and the Flow page. Flow's record is thin (a name, a type, one summary and
// one photograph), so its page shows exactly that and says what the source does not give. Where a record lists facts
// its source does not state (`unknown`), the page says so in a labelled notice instead of filling them in.
import type { ReactElement } from "react";
import { demoFile } from "@/components/ds-preview/demo/assets";
import { byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";
import { infoPanelProps } from "@/components/ds-preview/demo/props/info-panel";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { scopeProps } from "@/components/ds-preview/demo/props/scope";
import { keyFactsProps } from "@/components/ds-preview/demo/props/spec-table";
import { BackLink } from "@/components/ds/BackLink";
import { Downloads } from "@/components/ds/Downloads";
import { Notice } from "@/components/ds/Feedback";
import { Gallery } from "@/components/ds/Gallery";
import { InfoPanel } from "@/components/ds/InfoPanel";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHead } from "@/components/ds/SectionHead";
import { SetScope } from "@/components/ds/SetScope";
import { KeyFacts } from "@/components/ds/SpecTable";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { categoryHref, categoryLabel, HREF } from "./nav";
import { withPageLinks } from "./shown-links";

const LANG = "el";
const highline = byId(demo.models, "highline", "model");
const backwall = byId(demo.models, "backwall", "model");
const flow = byId(demo.models, "flow", "model");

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
  const gallery = galleryProps([required(highline.gallery, "highline gallery"), { lang: LANG }]);
  const info = infoPanelProps([highline, { lang: LANG }]);
  const files = downloadsProps([required(highline.downloads, "highline downloads"), { lang: LANG }], demoFile);
  return (
    <SiteMain>
      <div className="ad-wrap">
        <BackLink href={categoryHref("furniture")}>{categoryLabel("furniture")}</BackLink>
        <div className="ad-product" style={{ marginTop: "var(--space-2)" }}>
          <div className="ad-product__media">
            <Gallery images={gallery.images.map((entry) => (entry.shown === undefined ? entry : { ...entry, shown: withPageLinks(entry.shown) }))} />
          </div>
          <div className="ad-product__info">
            <InfoPanel {...info} item={{ ...info.item, href: HREF.highline }} enquiryHref="#enquiry" visitHref={HREF.contact} />
          </div>
        </div>
      </div>
      <section className="ad-wrap">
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
      <EnquirySection name={highline.name} />
      <section className="ad-wrap">
        <SectionHead className="site-sechead" eyebrow="Από το ίδιο πρόγραμμα" title="Σχετικά μοντέλα" />
        <div className="ad-grid ad-grid--models">
          {relatedCard(backwall, HREF.backwall)}
          {relatedCard(flow, HREF.flow)}
        </div>
      </section>
    </SiteMain>
  );
}
