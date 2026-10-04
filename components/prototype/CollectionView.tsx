// Pierre Vive, the tile collection page, in the order of the system's own collection composition
// (AfoiDeli.pages.collection): title row with the photograph, range, size matrix, decors, editorial, technical data and
// files, then the enquiry. Every value is the demo dataset's (Kronos catalogue tables); the system's hand-written page
// sentences are not carried over, and the source contradictions the dataset records (`flags`) are shown, not hidden.
import type { ReactElement } from "react";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { editorialProps } from "@/components/ds-preview/demo/props/editorial";
import { enquiryFormProps } from "@/components/ds-preview/demo/props/enquiry-form";
import { explorerProps } from "@/components/ds-preview/demo/props/range-explorer";
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";
import { formatMatrixProps } from "@/components/ds-preview/demo/props/format-matrix";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { techTableProps } from "@/components/ds-preview/demo/props/spec-table";
import { BackLink } from "@/components/ds/BackLink";
import { EnquiryAction } from "@/components/ds/Button";
import { Downloads } from "@/components/ds/Downloads";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { EnquiryForm } from "@/components/ds/EnquiryForm";
import { Facts } from "@/components/ds/Facts";
import { Notice } from "@/components/ds/Feedback";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import { Media } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { PageNav } from "@/components/ds/PageNav";
import { RangeExplorer } from "@/components/ds/RangeExplorer";
import { SaveToggle } from "@/components/ds/SaveButton";
import { SectionHead } from "@/components/ds/SectionHead";
import { TechTable } from "@/components/ds/SpecTable";
import { categoryLabel, cleanLabel, HREF } from "./nav";

const LANG = "el";
const collection = byId(demo.collections, "pierre-vive", "collection");

function TitleRow(): ReactElement {
  const source = required(collection.media.hero, "pierre-vive hero photograph");
  const hero = demoImage(source.src, localize(source.alt, LANG), "50% 62%");
  const look = demo.categories.find((category) => category.id === "tiles")?.subs.find((sub) => sub.id === collection.sub)?.el;
  return (
    <div className="ad-wrap" style={{ paddingTop: "var(--space-2)" }}>
      <BackLink href={HREF.tiles} caption={look === undefined ? undefined : cleanLabel(look)}>
        {categoryLabel("tiles")}
      </BackLink>
      <div className="ad-cols" style={{ marginTop: "var(--space-2)", alignItems: "end" }}>
        <div className="ad-span-5 ad-stack">
          <p className="ad-brand-label">{brandName(collection.brand)}</p>
          <h1 className="ad-h1">{collection.name}</h1>
          <p className="ad-body-lg">{localize(collection.intro, LANG)}</p>
          <Facts facts={collection.facts.el} />
          <div className="ad-btnrow">
            <EnquiryAction variant="primary" enquiryHref="#enquiry">
              Ζητήστε δείγματα
            </EnquiryAction>
            <SaveToggle
              variant="secondary"
              item={{ id: collection.id, kind: "collection", name: collection.name, brand: brandName(collection.brand), href: HREF.pierreVive, ...(hero ? { image: hero.src } : {}) }}
            />
          </div>
          <PageNav
            items={[
              { href: "#range", label: "Χρώματα" },
              { href: "#sizes", label: "Μεγέθη" },
              { href: "#decors", label: "Διακοσμητικά" },
              { href: "#technical", label: "Τεχνικά" },
              { href: "#files", label: "Αρχεία" },
            ]}
          />
        </div>
        <figure className="ad-span-6 ad-start-7">
          <Media image={hero} ratio="3x2" eager />
        </figure>
      </div>
    </div>
  );
}

/** The conflicts the dataset records between the supplier's tables, as the system shows them in drafts: open, not resolved. */
function OpenSourceIssues(): ReactElement | null {
  const flags = collection.flags ?? [];
  if (flags.length === 0) return null;
  return (
    <div className="ad-wrap" style={{ paddingTop: "var(--space-section-sm)" }}>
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
    <section className="ad-wrap ad-section" id="range">
      <SectionHead className="site-sechead" eyebrow="Γκάμα" title="Χρώματα και επιφάνειες" />
      <RangeExplorer {...props} href={HREF.pierreVive} enquiryHref="#enquiry" />
    </section>
  );
}

function Sizes(): ReactElement {
  return (
    <section className="ad-wrap" id="sizes" style={{ paddingBottom: "var(--space-section)" }}>
      <SectionHead className="site-sechead" eyebrow="Μεγέθη" title="Μεγέθη ανά επιφάνεια και πάχος" />
      <FormatMatrix {...formatMatrixProps([collection, { lang: LANG }])} />
    </section>
  );
}

function Decors(): ReactElement {
  return (
    <section className="ad-wrap" id="decors" style={{ paddingBottom: "var(--space-section)" }}>
      <SectionHead className="site-sechead" eyebrow="Διακοσμητικά" title="Διακοσμητικά και ψηφιδωτά" />
      <div className="ad-grid ad-grid--models">
        {(collection.decors ?? []).map((decor) => {
          // A decor whose thickness the supplier prints two ways shows its size only.
          const facts = "flag" in decor && decor.flag ? [`${decor.format} cm`] : [`${decor.format} cm`, `${decor.thickness} mm`];
          return <ModelCard key={decor.id} {...modelCardProps([decor, { lang: LANG, facts, href: HREF.soon }])} />;
        })}
      </div>
    </section>
  );
}

function Editorial(): ReactElement {
  const editorial = required(collection.editorial, "pierre-vive editorial block");
  const media = { editorial: required(collection.media.editorial, "pierre-vive editorial photograph") };
  return (
    <section className="ad-wrap" style={{ paddingBottom: "var(--space-section)" }}>
      <EditorialSplit
        {...editorialProps([
          { lang: LANG, image: media.editorial, eyebrow: editorial.eyebrow, title: editorial.title, body: editorial.body, ratio: "ad-media--3x2", pos: "50% 55%" },
        ])}
      />
    </section>
  );
}

function TechnicalAndFiles(): ReactElement {
  const downloads = downloadsProps([collection.downloads, { lang: LANG }], demoFile);
  return (
    <section className="ad-section ad-section--subtle" id="technical">
      <div className="ad-wrap">
        <SectionHead className="site-sechead" eyebrow="Τεχνικά" title="Τεχνικά χαρακτηριστικά" />
        <TechTable {...techTableProps([collection.technical, { lang: LANG }])} />
        <div className="ad-cols" id="files" style={{ marginTop: "var(--space-16)" }}>
          <div className="ad-span-7">
            <h3 className="ad-h3" style={{ marginBottom: "var(--space-4)" }}>
              Αρχεία
            </h3>
            <Downloads {...downloads} enquiryHref="#enquiry" />
          </div>
        </div>
      </div>
    </section>
  );
}

function Enquiry(): ReactElement {
  return (
    <section className="ad-wrap ad-section" id="enquiry">
      <div className="ad-enquiry">
        <div className="ad-stack">
          <SectionHead className="site-sechead" eyebrow="Δείγματα και πληροφορίες" title="Ρωτήστε για το Pierre Vive" />
        </div>
        <EnquiryForm {...enquiryFormProps([{ lang: LANG, type: "samples", context: [collection.name], title: "Το αίτημά σας" }])} />
      </div>
    </section>
  );
}

export function CollectionView(): ReactElement {
  return (
    <main id="main">
      <TitleRow />
      <OpenSourceIssues />
      <Range />
      <Sizes />
      <Decors />
      <Editorial />
      <TechnicalAndFiles />
      <Enquiry />
    </main>
  );
}
