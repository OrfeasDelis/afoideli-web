// Home, built on the artboard the client picked (layout reference, Home B) and SITE_PLAN.md 3.3: a full-bleed opener
// photograph with its caption row, the centred statement with two actions, five entry tiles across, an editorial split,
// the bathroom products, the wide kitchen feature, the categories and both showrooms. The statement is the seed's
// labelled placeholder (no copy supplied); images and facts are the demo dataset's (review material).
import { createElement, type ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { byId, demo, localize, required } from "@/components/ds-preview/demo/data";
import { editorialProps } from "@/components/ds-preview/demo/props/editorial";
import { keyFactsProps } from "@/components/ds-preview/demo/props/spec-table";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { ArrowLink } from "@/components/ds/Button";
import { EditorialSplit } from "@/components/ds/EditorialSplit";
import { Media } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import { KeyFacts } from "@/components/ds/SpecTable";
import { EntryTile } from "@/components/site/EntryTile";
import { HeadRow } from "@/components/site/HeadRow";
import { OpenerFigure } from "@/components/site/OpenerFigure";
import { SiteMain } from "@/components/site/Rhythm";
import { Statement } from "@/components/site/Statement";
import type { ShowroomView } from "@/lib/content";
import { modelCardFor } from "./cards";
import { categoryLinks, cleanLabel, collectionHref, HREF, modelHref } from "./nav";

const LANG = "el";
const ENQUIRY_SHOWROOM = `${HREF.contact}#enquiry`;

function Opener(): ReactElement {
  const collection = byId(demo.collections, "pierre-vive", "collection");
  const hero = required(collection.media.hero, "pierre-vive hero photograph");
  const alt = localize(hero.alt, LANG);
  return <OpenerFigure image={demoImage(hero.src, alt, "50% 62%")} caption={alt} link={{ href: HREF.pierreVive, label: "Δείτε το Pierre Vive" }} />;
}

/** The look of a collection when the data gives one; otherwise its first documented fact. */
function tileLine(collection: (typeof demo.collections)[number]): string {
  const look = demo.categories.find((category) => category.id === "tiles")?.subs.find((sub) => sub.id === collection.sub)?.el;
  return look === undefined ? (collection.facts.el[0] ?? "") : cleanLabel(look);
}

function Tiles(): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-tiles">
      <HeadRow id="home-tiles" title="Πλακάκια ανά συλλογή" link={{ href: HREF.tiles, label: "Όλα τα πλακάκια" }} />
      <div className="ad-grid ad-grid--models site-grid--five">
        {demo.collections.map((collection, index) => {
          const card = collection.media.card ?? collection.media.hero;
          return (
            <EntryTile
              key={collection.id}
              href={collectionHref(collection.id)}
              name={collection.name}
              line={tileLine(collection)}
              image={card ? demoImage(card.src, localize(card.alt, LANG)) : null}
              eager={index < 2}
            />
          );
        })}
      </div>
    </section>
  );
}

function Editorial(): ReactElement {
  const collection = byId(demo.collections, "pierre-vive", "collection");
  const editorial = required(collection.editorial, "pierre-vive editorial block");
  const props = editorialProps([
    { lang: LANG, image: required(collection.media.editorial, "pierre-vive editorial photograph"), eyebrow: editorial.eyebrow, title: editorial.title, body: editorial.body, ratio: "ad-media--3x2", pos: "50% 55%" },
  ]);
  return (
    <section className="ad-wrap" aria-label={localize(editorial.title, LANG)}>
      <EditorialSplit {...props} link={{ href: HREF.pierreVive, label: "Δείτε το Pierre Vive" }} />
    </section>
  );
}

function Bathroom(): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-bathroom">
      <HeadRow id="home-bathroom" title="Μπάνιο" link={{ href: HREF.sanitary, label: "Είδη υγιεινής" }} />
      <div className="ad-grid ad-grid--models">
        {demo.models.map((model) => createElement(ModelCard, { key: model.id, ...modelCardFor(model, modelHref(model.id)) }))}
      </div>
    </section>
  );
}

/** The wide feature (M-9): the kitchen's photograph with its caption, then its lead and facts, read from the record. */
function Kitchen(): ReactElement {
  const kitchen = demo.kitchen;
  const image = demoImage(kitchen.media.hero.src, localize(kitchen.media.hero.alt, LANG), "50% 62%");
  return (
    <section className="ad-wrap" aria-labelledby="home-kitchen">
      <HeadRow id="home-kitchen" title={kitchen.name} />
      <figure>
        <Media image={image} ratio="wide" />
        <figcaption className="ad-figcaption">
          <p className="ad-caption">{localize(kitchen.media.hero.alt, LANG)}</p>
        </figcaption>
      </figure>
      <div className="ad-cols" style={{ marginTop: "var(--space-8)" }}>
        <p className="ad-body-lg ad-span-6">{localize(kitchen.summary, LANG)}</p>
        <div className="ad-span-5 ad-start-8 ad-stack">
          <KeyFacts {...keyFactsProps([kitchen.facts, { lang: LANG, compact: true }])} />
          <ArrowLink href={HREF.kitchen}>Δείτε τη σύνθεση</ArrowLink>
        </div>
      </div>
    </section>
  );
}

function Categories(): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-categories">
      <HeadRow id="home-categories" title="Όλες οι κατηγορίες" link={{ href: HREF.brands, label: "Brands" }} />
      <ul className="ad-cols" style={{ listStyle: "none", padding: 0, margin: 0 }}>
        {categoryLinks().map((category) => (
          <li key={category.id} className="ad-span-4">
            <ArrowLink href={category.href}>{category.label}</ArrowLink>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Showrooms({ showrooms }: { readonly showrooms: readonly ShowroomView[] }): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-showrooms">
      <HeadRow id="home-showrooms" title="Showrooms" link={{ href: HREF.contact, label: "Επικοινωνία" }} />
      <div className="ad-showrooms">
        {showrooms.map((room) => (
          <ShowroomCard
            key={room.id}
            name={room.name}
            address={room.address}
            hours={room.hours.map((line) => ({ days: line.days, time: line.time }))}
            phones={room.phones.map(phoneLink)}
            email={emailLink(room.email)}
            maps={room.maps}
            enquiryHref={ENQUIRY_SHOWROOM}
          />
        ))}
      </div>
    </section>
  );
}

export function HomeView({ statement, showrooms }: { readonly statement: string; readonly showrooms: readonly ShowroomView[] }): ReactElement {
  return (
    <SiteMain>
      <Opener />
      <Statement
        page="home"
        eyebrow="Αρχική"
        statement={statement}
        actions={{ primary: { href: ENQUIRY_SHOWROOM, label: "Κλείστε ραντεβού" }, secondary: { href: HREF.tiles, label: "Δείτε τα προϊόντα" } }}
      />
      <Tiles />
      <Editorial />
      <Bathroom />
      <Kitchen />
      <Categories />
      <Showrooms showrooms={showrooms} />
    </SiteMain>
  );
}
