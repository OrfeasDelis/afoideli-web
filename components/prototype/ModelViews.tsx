// The Dave Cabinet Highline model page, drawn as the Floor + Bath Product page (the head with the gallery beside it, the
// fact rail, the section nav, then the .lab-section blocks: cladding, scope and key facts, files; enquiry; related models) and the Flow page. Flow's record is thin (a name, a type, one summary and
// one photograph), so its page shows exactly that and says what the source does not give. Where a record lists facts
// its source does not state (`unknown`), the page says so in a labelled notice instead of filling them in.
import Link from "next/link";
import type { ReactElement } from "react";
import { demoFile } from "@/components/ds-preview/demo/assets";
import { byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";
import { galleryProps } from "@/components/ds-preview/demo/props/gallery";
import { infoPanelProps } from "@/components/ds-preview/demo/props/info-panel";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { scopeProps } from "@/components/ds-preview/demo/props/scope";
import { keyFactsProps } from "@/components/ds-preview/demo/props/spec-table";
import { Downloads } from "@/components/ds/Downloads";
import { AvailabilityNotice, Notice } from "@/components/ds/Feedback";
import { Gallery } from "@/components/ds/Gallery";
import { Button } from "@/components/ds/Button";
import { Icon } from "@/components/ds/Icon";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SwatchGroup } from "@/components/ds/Swatch";
import { FactRail, LabSection, ProductHead, SectionNav, type SectionLink } from "@/components/floor-bath/detail";
import { ModelCard } from "@/components/ds/ModelCard";
import { SetScope } from "@/components/ds/SetScope";
import { KeyFacts } from "@/components/ds/SpecTable";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { brandHref, categoryHref, categoryLabel, HREF } from "./nav";
import { withPageLinks } from "./shown-links";
import { detailTrail } from "./trails";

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

const SECTIONS: readonly SectionLink[] = [
  { id: "finishes", label: "Επένδυση" },
  { id: "specs", label: "Βασικά στοιχεία" },
  { id: "related", label: "Σχετικά μοντέλα" },
];

export function HighlineView(): ReactElement {
  const gallery = galleryProps([required(highline.gallery, "highline gallery"), { lang: LANG }]);
  const info = infoPanelProps([highline, { lang: LANG }]);
  const files = downloadsProps([required(highline.downloads, "highline downloads"), { lang: LANG }], demoFile);
  const group = info.optionGroups[0];
  return (
    <SiteMain>
      <ProductHead
        trail={detailTrail({ href: categoryHref("furniture"), label: categoryLabel("furniture") })}
        current={info.name}
        kicker={
          <>
            <Link href={brandHref(highline.brand)}>{info.brand}</Link>
            {info.programme === undefined ? null : ` · ${info.programme}`}
          </>
        }
        title={info.name}
        lead={info.summary}
        facts={<FactRail facts={[{ label: "Τύπος", value: info.type }]} />}
        actions={
          <>
            <Button variant="primary" size="lg" href="#enquiry">
              {`Ζητήστε πληροφορίες για ${info.actionName ?? info.name}`}
            </Button>
            <Button variant="secondary" href={HREF.contact}>
              Ραντεβού σε showroom
            </Button>
            <SaveToggle variant="secondary" item={{ ...info.item, href: HREF.highline }} />
          </>
        }
        media={<Gallery images={gallery.images.map((entry) => (entry.shown === undefined ? entry : { ...entry, shown: withPageLinks(entry.shown) }))} />}
      />
      <SectionNav sections={SECTIONS} />
      <LabSection id="finishes" kicker="Επιλογές" title={group?.legend ?? "Επένδυση"}>
        <div className="fb-columns">
          {group === undefined ? null : <SwatchGroup {...group} size="lg" />}
          <div className="fb-config-aside">
            <div>
              <h3 className="fb-columns__title">Χαρακτηριστικά</h3>
              <ul className="ad-features">
                {info.features.map((feature) => (
                  <li key={feature}>
                    <Icon name="check" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
            <AvailabilityNotice />
          </div>
        </div>
      </LabSection>
      <LabSection id="specs" alt kicker="Στοιχεία" title="Τι περιλαμβάνει και βασικά στοιχεία">
        <div className="fb-columns">
          <SetScope {...scopeProps([required(highline.scope, "highline scope"), { lang: LANG }])} />
          <div className="fb-config-aside">
            <KeyFacts {...keyFactsProps([required(highline.keyFacts, "highline key facts"), { lang: LANG }])} />
            <div>
              <h3 className="fb-columns__title">Αρχεία</h3>
              <Downloads {...files} enquiryHref="#enquiry" />
            </div>
            <MissingFacts facts={highline.unknown ?? []} />
          </div>
        </div>
      </LabSection>
      <EnquirySection name={highline.name} />
      <LabSection id="related" alt kicker="Από το ίδιο πρόγραμμα" title="Σχετικά μοντέλα">
        <div className="ad-grid ad-grid--models">
          {relatedCard(backwall, HREF.backwall)}
          {relatedCard(flow, HREF.flow)}
        </div>
      </LabSection>
    </SiteMain>
  );
}
