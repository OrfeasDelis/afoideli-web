// Pierre Vive, the tile collection page, as the Floor + Bath design draws a collection (Collection SensiTerre: breadcrumb, lab
// head, hero photograph, fact rail, section nav, then the .lab-section blocks, alternating): range, size matrix, decors,
// editorial, technical data and files, then the enquiry. Every value is the demo dataset's (Kronos catalogue tables); the
// system's hand-written page sentences are not carried over, and the source contradictions the dataset records (`flags`)
// are shown, not hidden.
import type { ReactElement } from "react";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { editorialProps } from "@/components/ds-preview/demo/props/editorial";
import { explorerProps } from "@/components/ds-preview/demo/props/range-explorer";
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";
import { formatMatrixProps } from "@/components/ds-preview/demo/props/format-matrix";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { techTableProps } from "@/components/ds-preview/demo/props/spec-table";
import { Button } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { Notice } from "@/components/ds/Feedback";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import { ModelCard } from "@/components/ds/ModelCard";
import { RangeExplorer } from "@/components/ds/RangeExplorer";
import { SaveToggle } from "@/components/ds/SaveButton";
import { TechTable } from "@/components/ds/SpecTable";
import { FactRail, factsFromLines, HeroMedia, LabHead, LabSection, SectionNav } from "@/components/floor-bath/detail";
import { SiteMain } from "@/components/site/Rhythm";
import { EnquirySection } from "./EnquirySection";
import { brandHref, categoryLabel, cleanLabel, HREF, modelHref, tileSubHref } from "./nav";
import { withPageLinks } from "./shown-links";
import { detailTrail } from "./trails";

const LANG = "el";
const collection = byId(demo.collections, "pierre-vive", "collection");
const SECTIONS = [
  { id: "range", label: "Χρώματα" },
  { id: "sizes", label: "Μεγέθη" },
  { id: "decors", label: "Διακοσμητικά" },
  { id: "technical", label: "Τεχνικά" },
  { id: "files", label: "Αρχεία" },
] as const;

function Head(): ReactElement {
  const source = required(collection.media.hero, "pierre-vive hero photograph");
  const alt = localize(source.alt, LANG);
  const hero = demoImage(source.src, alt, "50% 62%");
  const lookLabel = demo.categories.find((category) => category.id === "tiles")?.subs.find((sub) => sub.id === collection.sub)?.el;
  const look = lookLabel === undefined ? undefined : cleanLabel(lookLabel);
  const trail = detailTrail({ href: HREF.tiles, label: categoryLabel("tiles") }, ...(look === undefined || collection.sub === null ? [] : [{ href: tileSubHref(collection.sub), label: look }]));
  return (
    <LabHead
      trail={trail}
      current={collection.name}
      brand={{ name: brandName(collection.brand), href: brandHref(collection.brand) }}
      note={look}
      title={collection.name}
      deck={localize(collection.intro, LANG)}
      actions={
        <div className="fb-actions">
          <Button variant="primary" href="#enquiry">
            Ζητήστε δείγματα
          </Button>
          <SaveToggle
            variant="secondary"
            item={{ id: collection.id, kind: "collection", name: collection.name, brand: brandName(collection.brand), href: HREF.pierreVive, ...(hero ? { image: hero.src } : {}) }}
          />
        </div>
      }
    >
      <HeroMedia image={hero} />
      <FactRail facts={factsFromLines(collection.facts.el)} />
    </LabHead>
  );
}

/** The conflicts the dataset records between the supplier's tables, as the system shows them in drafts: open, not resolved. */
function OpenSourceIssues(): ReactElement | null {
  const flags = collection.flags ?? [];
  if (flags.length === 0) return null;
  return (
    <div className="shell fb-notice-row">
      <Notice title="Σε έλεγχο με τον κατασκευαστή">
        <ul>
          {flags.map((flag) => (
            <li key={flag}>{flag}</li>
          ))}
        </ul>
      </Notice>
    </div>
  );
}

function Range(): ReactElement {
  const props = explorerProps([collection, { lang: LANG, colour: "loire", surface: "noble" }]);
  return (
    <LabSection id="range" kicker="Γκάμα" title="Χρώματα και επιφάνειες">
      <RangeExplorer {...props} href={HREF.pierreVive} enquiryHref="#enquiry" />
    </LabSection>
  );
}

function Sizes(): ReactElement {
  return (
    <LabSection id="sizes" alt kicker="Μεγέθη" title="Μεγέθη ανά επιφάνεια και πάχος">
      <FormatMatrix {...formatMatrixProps([collection, { lang: LANG }])} />
    </LabSection>
  );
}

function Decors(): ReactElement {
  return (
    <LabSection id="decors" kicker="Διακοσμητικά" title="Διακοσμητικά και ψηφιδωτά">
      <div className="ad-grid ad-grid--models">
        {(collection.decors ?? []).map((decor) => {
          // A decor whose thickness the supplier prints two ways shows its size only.
          const facts = "flag" in decor && decor.flag ? [`${decor.format} cm`] : [`${decor.format} cm`, `${decor.thickness} mm`];
          return <ModelCard key={decor.id} {...modelCardProps([decor, { lang: LANG, facts, href: modelHref(decor.id) }])} />;
        })}
      </div>
    </LabSection>
  );
}

function Editorial(): ReactElement {
  const editorial = required(collection.editorial, "pierre-vive editorial block");
  const media = { editorial: required(collection.media.editorial, "pierre-vive editorial photograph") };
  const props = editorialProps([
    { lang: LANG, image: media.editorial, eyebrow: editorial.eyebrow, title: editorial.title, body: editorial.body, ratio: "ad-media--3x2", pos: "50% 55%" },
  ]);
  return (
    <LabSection id="editorial" alt label={localize(editorial.title, LANG)}>
      <EditorialSplit {...props} shown={withPageLinks(props.shown ?? [], { href: HREF.pierreVive, anchor: "#range" })} />
    </LabSection>
  );
}

function Technical(): ReactElement {
  return (
    <LabSection id="technical" kicker="Τεχνικά" title="Τεχνικά χαρακτηριστικά">
      <TechTable {...techTableProps([collection.technical, { lang: LANG }])} />
    </LabSection>
  );
}

function Files(): ReactElement {
  const downloads = downloadsProps([collection.downloads, { lang: LANG }], demoFile);
  return (
    <LabSection id="files" alt kicker="Αρχεία" title="Αρχεία">
      <Downloads {...downloads} enquiryHref="#enquiry" />
    </LabSection>
  );
}

export function CollectionView(): ReactElement {
  return (
    <SiteMain>
      <Head />
      <SectionNav sections={SECTIONS} />
      <OpenSourceIssues />
      <Range />
      <Sizes />
      <Decors />
      <Editorial />
      <Technical />
      <Files />
      <EnquirySection name={collection.name} type="samples" />
    </SiteMain>
  );
}
