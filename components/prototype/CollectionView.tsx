// Pierre Vive, the tile collection page, in the order of the system's own collection composition
// (AfoiDeli.pages.collection): title row with the photograph, range, size matrix, decors, editorial, technical data and
// files, then the enquiry. Every value is the demo dataset's (Kronos catalogue tables); the system's hand-written page
// sentences are not carried over, and the source contradictions the dataset records (`flags`) are shown, not hidden.
import type { ReactElement } from "react";
import { demoFile, demoImage } from "@/components/ds-preview/demo/assets";
import { brandName, byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { editorialProps } from "@/components/ds-preview/demo/props/editorial";
import { explorerProps } from "@/components/ds-preview/demo/props/range-explorer";
import { downloadsProps } from "@/components/ds-preview/demo/props/downloads";
import { formatMatrixProps } from "@/components/ds-preview/demo/props/format-matrix";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { techTableProps } from "@/components/ds-preview/demo/props/spec-table";
import { BackLink } from "@/components/ds/BackLink";
import { Downloads } from "@/components/ds/Downloads";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { Notice } from "@/components/ds/Feedback";
import { FormatMatrix } from "@/components/ds/FormatMatrix";
import { ModelCard } from "@/components/ds/ModelCard";
import { RangeExplorer } from "@/components/ds/RangeExplorer";
import { SectionHead } from "@/components/ds/SectionHead";
import { TechTable } from "@/components/ds/SpecTable";
import { Figure } from "@/components/site/Figure";
import { SiteMain, SitePageNav } from "@/components/site/Rhythm";
import { TitleRow } from "@/components/site/TitleRow";
import { EnquirySection } from "./EnquirySection";
import { categoryLabel, cleanLabel, HREF, modelHref } from "./nav";
import { withPageLinks } from "./shown-links";

const LANG = "el";
const collection = byId(demo.collections, "pierre-vive", "collection");

function TitleBlock(): ReactElement {
  const source = required(collection.media.hero, "pierre-vive hero photograph");
  const alt = localize(source.alt, LANG);
  const hero = demoImage(source.src, alt, "50% 62%");
  const look = demo.categories.find((category) => category.id === "tiles")?.subs.find((sub) => sub.id === collection.sub)?.el;
  return (
    <>
      <div className="ad-wrap">
        <BackLink href={HREF.tiles} caption={look === undefined ? undefined : cleanLabel(look)}>
          {categoryLabel("tiles")}
        </BackLink>
        <TitleRow
          page="collection"
          label={brandName(collection.brand)}
          name={collection.name}
          intro={localize(collection.intro, LANG)}
          facts={collection.facts.el}
          primary={{ href: "#enquiry", label: "Ζητήστε δείγματα" }}
          save={{ id: collection.id, kind: "collection", name: collection.name, brand: brandName(collection.brand), href: HREF.pierreVive, ...(hero ? { image: hero.src } : {}) }}
        />
        <SitePageNav
          items={[
            { href: "#range", label: "Χρώματα" },
            { href: "#sizes", label: "Μεγέθη" },
            { href: "#decors", label: "Διακοσμητικά" },
            { href: "#technical", label: "Τεχνικά" },
            { href: "#files", label: "Αρχεία" },
          ]}
        />
      </div>
      <div className="ad-wrap">
        <Figure image={hero} caption={alt} ratio="wide" eager />
      </div>
    </>
  );
}

/** The conflicts the dataset records between the supplier's tables, as the system shows them in drafts: open, not resolved. */
function OpenSourceIssues(): ReactElement | null {
  const flags = collection.flags ?? [];
  if (flags.length === 0) return null;
  return (
    <div className="ad-wrap">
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
    <section className="ad-wrap" id="range">
      <SectionHead className="site-sechead" eyebrow="Γκάμα" title="Χρώματα και επιφάνειες" />
      <RangeExplorer {...props} href={HREF.pierreVive} enquiryHref="#enquiry" />
    </section>
  );
}

function Sizes(): ReactElement {
  return (
    <section className="ad-wrap" id="sizes">
      <SectionHead className="site-sechead" eyebrow="Μεγέθη" title="Μεγέθη ανά επιφάνεια και πάχος" />
      <FormatMatrix {...formatMatrixProps([collection, { lang: LANG }])} />
    </section>
  );
}

function Decors(): ReactElement {
  return (
    <section className="ad-wrap" id="decors">
      <SectionHead className="site-sechead" eyebrow="Διακοσμητικά" title="Διακοσμητικά και ψηφιδωτά" />
      <div className="ad-grid ad-grid--models">
        {(collection.decors ?? []).map((decor) => {
          // A decor whose thickness the supplier prints two ways shows its size only.
          const facts = "flag" in decor && decor.flag ? [`${decor.format} cm`] : [`${decor.format} cm`, `${decor.thickness} mm`];
          return <ModelCard key={decor.id} {...modelCardProps([decor, { lang: LANG, facts, href: modelHref(decor.id) }])} />;
        })}
      </div>
    </section>
  );
}

function Editorial(): ReactElement {
  const editorial = required(collection.editorial, "pierre-vive editorial block");
  const media = { editorial: required(collection.media.editorial, "pierre-vive editorial photograph") };
  const props = editorialProps([
    { lang: LANG, image: media.editorial, eyebrow: editorial.eyebrow, title: editorial.title, body: editorial.body, ratio: "ad-media--3x2", pos: "50% 55%" },
  ]);
  return (
    <section className="ad-wrap">
      <EditorialSplit {...props} shown={withPageLinks(props.shown ?? [], { href: HREF.pierreVive, anchor: "#range" })} />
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

export function CollectionView(): ReactElement {
  return (
    <SiteMain>
      <TitleBlock />
      <OpenSourceIssues />
      <Range />
      <Sizes />
      <Decors />
      <Editorial />
      <TechnicalAndFiles />
      <EnquirySection name={collection.name} type="samples" />
    </SiteMain>
  );
}
