// Home, the landing page: the seed's statement (a labelled placeholder: the client has supplied no copy), a photograph
// that leads into Pierre Vive, every tile collection, the bathroom products, the outdoor kitchen, the brands and the
// eleven categories. Everything links to a prototype page, so each collection is one or two clicks from here. Images
// and facts are the demo dataset's (review material); the seed provides only the statement.
import { createElement, type ReactElement, type ReactNode } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { ArrowLink } from "@/components/ds/Button";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { Media } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHead } from "@/components/ds/SectionHead";
import { modelCardFor } from "./cards";
import { BRAND_IDS, brandHref, categoryLinks, collectionHref, HREF, modelHref } from "./nav";

const LANG = "el";
const SECTION_GAP = "var(--space-section-sm)";

/** A section head with an arrow link at its right, as the plan's M-3 header (a link or count on the right). */
function HeadRow({ eyebrow, title, href, label }: { readonly eyebrow: string; readonly title: string; readonly href: string; readonly label: string }): ReactElement {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "var(--space-2) var(--space-6)" }}>
      <SectionHead className="site-sechead" eyebrow={eyebrow} title={title} />
      <div style={{ marginBottom: "var(--space-8)" }}>
        <ArrowLink href={href}>{label}</ArrowLink>
      </div>
    </div>
  );
}

function Section({ children }: { readonly children: ReactNode }): ReactElement {
  return <section style={{ marginTop: SECTION_GAP }}>{children}</section>;
}

function Opener(): ReactElement {
  const collection = byId(demo.collections, "pierre-vive", "collection");
  const hero = required(collection.media.hero, "pierre-vive hero photograph");
  const image = demoImage(hero.src, localize(hero.alt, LANG), "50% 62%");
  return (
    <figure style={{ marginTop: SECTION_GAP }}>
      <Media image={image} ratio="wide" eager />
      <figcaption style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: "var(--space-2) var(--space-6)", paddingTop: "var(--space-3)" }}>
        <span className="ad-caption">{localize(hero.alt, LANG)}</span>
        <ArrowLink href={HREF.pierreVive}>Δείτε το Pierre Vive</ArrowLink>
      </figcaption>
    </figure>
  );
}

function Collections(): ReactElement {
  return (
    <Section>
      <HeadRow eyebrow="Πλακάκια" title="Συλλογές" href={HREF.tiles} label="Όλα τα πλακάκια" />
      <div className="ad-grid ad-grid--collections">
        {demo.collections.map((collection, index) =>
          createElement(CollectionCard, { key: collection.id, ...collectionCardProps([collection, { lang: LANG, href: collectionHref(collection.id), eager: index < 3 }]) }),
        )}
      </div>
    </Section>
  );
}

function Bathroom(): ReactElement {
  return (
    <Section>
      <HeadRow eyebrow="Μπάνιο" title="Προϊόντα για το μπάνιο" href={HREF.sanitary} label="Είδη υγιεινής" />
      <div className="ad-grid ad-grid--models">
        {demo.models.map((model) => createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id)) }))}
      </div>
    </Section>
  );
}

function Kitchen(): ReactElement {
  const kitchen = demo.kitchen;
  const image = demoImage(kitchen.media.hero.src, localize(kitchen.media.hero.alt, LANG), "50% 62%");
  return (
    <Section>
      <HeadRow eyebrow="Κουζίνες" title={kitchen.name} href={HREF.kitchen} label="Δείτε τη σύνθεση" />
      <figure>
        <Media image={image} ratio="wide" />
        <figcaption className="ad-caption" style={{ paddingTop: "var(--space-3)" }}>
          {localize(kitchen.summary, LANG)}
        </figcaption>
      </figure>
    </Section>
  );
}

function Brands(): ReactElement {
  return (
    <Section>
      <HeadRow eyebrow="Κατασκευαστές" title="Brands" href={HREF.brands} label="Όλα τα brands" />
      <ul className="ad-btnrow" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {BRAND_IDS.map((id) => (
          <li key={id}>
            <ArrowLink href={brandHref(id)}>{demo.brands[id].name}</ArrowLink>
          </li>
        ))}
      </ul>
    </Section>
  );
}

function Categories(): ReactElement {
  return (
    <Section>
      <SectionHead className="site-sechead" eyebrow="Προϊόντα" title="Όλες οι κατηγορίες" />
      <ul className="ad-stack" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {categoryLinks().map((category) => (
          <li
            key={category.id}
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "var(--space-2) var(--space-6)",
              paddingBottom: "var(--space-4)",
              borderBottom: "var(--border-hairline) solid var(--color-border-subtle)",
            }}
          >
            <ArrowLink href={category.href}>{category.label}</ArrowLink>
            {!category.inPrototype && <span className="ad-caption">Not in the prototype yet</span>}
          </li>
        ))}
      </ul>
    </Section>
  );
}

export function HomeView({ statement }: { readonly statement: string }): ReactElement {
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-12) var(--space-section)" }}>
        <h1 className="ad-display">{statement}</h1>
        <Opener />
        <Collections />
        <Bathroom />
        <Kitchen />
        <Brands />
        <Categories />
      </div>
    </main>
  );
}
