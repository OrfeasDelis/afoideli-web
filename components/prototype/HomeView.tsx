// Home: a rotating opener whose band says where the visitor has landed, the four spaces, the list of the product categories
// with a photograph of the one in hand, three collections, the kitchen programme as a wide feature, the band of the brands
// the business works with, and the invitation to visit with the two showrooms. The photographs of the slides
// are those of the collections the data has (review material, rights unconfirmed); the category and brand lines are the
// client's (a message of 2026-10-05); the opener's words are a draft for the client to rewrite. Nothing on the page is a
// claim the data does not support.
import { createElement, type ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { CollectionCard } from "@/components/ds/CollectionCard";
import type { ImageView } from "@/components/ds/types";
import { BrandMarquee, type MarqueeBrand } from "@/components/site/BrandMarquee";
import { CategoryIndex } from "@/components/site/CategoryIndex";
import { HeadRow } from "@/components/site/HeadRow";
import { HomeHero, type HeroSlide } from "@/components/site/HomeHero";
import { SiteMain } from "@/components/site/Rhythm";
import { brandLogos } from "@/lib/brand-logos";
import { getCollection, type ShowroomView } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { SpaceTiles, VisitBand, WideFeature, type SpaceTile } from "./HomeSections";
import { itacaCollectionCard } from "./SanitaryListing";
import { octoCollectionCard } from "./TapsListing";
import { SPACES, spaceTileLine } from "./spaces";
import { categoryEntries } from "./categories";
import { BRANDS } from "./brands";
import { collectionHref, HREF, spaceHref } from "./nav";

const LANG = "el";
const ENQUIRY_SHOWROOM = `${HREF.contact}#enquiry`;
const COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const CATEGORIES = { one: "κατηγορία", other: "κατηγορίες" } as const;

function marqueeBrands(): readonly MarqueeBrand[] {
  const logos = brandLogos();
  return BRANDS.map(({ id, name, href }) => ({ id, name, ...(href === undefined ? {} : { href }), logo: logos[id] ?? null }));
}

async function slides(): Promise<readonly HeroSlide[]> {
  const pierre = demo.collections.find((entry) => entry.id === "pierre-vive");
  const tiles = pierre?.media.hero;
  const [itaca, octo] = await Promise.all([getCollection(LANG, "ceramica-cielo-itaca"), getCollection(LANG, "zucchetti-octo-x")]);
  const candidates: readonly { readonly id: string; readonly image: ImageView; readonly kicker: string; readonly title: string; readonly href: string }[] = [
    { id: "pierre-vive", image: tiles ? demoImage(tiles.src, localize(tiles.alt, LANG), "50% 62%") : null, kicker: "Πλακάκια", title: "Pierre Vive", href: HREF.pierreVive },
    { id: "itaca", image: itaca?.media.hero ?? null, kicker: "Είδη υγιεινής", title: "Itaca", href: HREF.itaca },
    { id: "octo-x", image: octo?.media.hero ?? null, kicker: "Μπαταρίες", title: "Octo X", href: HREF.octoX },
    { id: "kitchen", image: demoImage(demo.kitchen.media.hero.src, localize(demo.kitchen.media.hero.alt, LANG), "50% 62%"), kicker: "Κουζίνες", title: demo.kitchen.name, href: HREF.kitchen },
  ];
  return candidates.filter((entry) => entry.image !== null).map((entry) => ({ ...entry, linkLabel: `Δείτε το ${entry.title}` }));
}

/** The photograph of each space's tile: the hero of a collection the data has in it (Kore for the outdoors: its data states outdoor use). */
async function spaceTiles(): Promise<readonly SpaceTile[]> {
  const [itaca, pierre, kore] = await Promise.all([getCollection(LANG, "ceramica-cielo-itaca"), demoHero("pierre-vive"), demoCard("kore")]);
  const images: Readonly<Record<string, ImageView>> = {
    bathroom: itaca?.media.hero ?? null,
    kitchen: demoImage(demo.kitchen.media.hero.src, localize(demo.kitchen.media.hero.alt, LANG), "50% 62%"),
    "floors-walls": pierre,
    outdoor: kore,
  };
  return SPACES.map((space) => ({ id: space.id, label: space.label, href: spaceHref(space.id), line: spaceTileLine(space), image: images[space.id] ?? null }));
}

function demoHero(id: string): ImageView {
  const hero = demo.collections.find((entry) => entry.id === id)?.media.hero;
  return hero ? demoImage(hero.src, localize(hero.alt, LANG), "50% 62%") : null;
}

function demoCard(id: string): ImageView {
  const media = demo.collections.find((entry) => entry.id === id)?.media;
  const image = media?.card ?? media?.hero;
  return image ? demoImage(image.src, localize(image.alt, LANG)) : null;
}

/** Three collections the data has in full; the client chooses the featured ones later. */
async function featuredCollections(): Promise<readonly ReactElement[]> {
  const pierre = demo.collections.find((entry) => entry.id === "pierre-vive");
  const [itaca, octo] = await Promise.all([getCollection(LANG, "ceramica-cielo-itaca"), getCollection(LANG, "zucchetti-octo-x")]);
  return [
    ...(pierre ? [createElement(CollectionCard, { key: "pierre-vive", ...collectionCardProps([pierre, { lang: LANG, href: collectionHref(pierre.id) }]) })] : []),
    ...(itaca ? [itacaCollectionCard(itaca, false)] : []),
    ...(octo ? [octoCollectionCard(octo, false)] : []),
  ];
}

export async function HomeView({ showrooms }: { readonly showrooms: readonly ShowroomView[] }): Promise<ReactElement> {
  const [entries, heroSlides, tiles, collections] = await Promise.all([categoryEntries(), slides(), spaceTiles(), featuredCollections()]);
  return (
    <SiteMain>
      <HomeHero
        slides={heroSlides}
        eyebrow="Showrooms σε Περιστέρι και Κολωνάκι"
        title="Πλακάκια, είδη υγιεινής, κουζίνες και δάπεδα"
        body="Δύο showrooms, στο Περιστέρι και στο Κολωνάκι. Δείτε τις κατηγορίες ή κλείστε ραντεβού."
        primary={{ href: "#categories", label: "Δείτε τις κατηγορίες" }}
        secondary={{ href: ENQUIRY_SHOWROOM, label: "Κλείστε ραντεβού" }}
      />
      <SpaceTiles tiles={tiles} />
      <section className="ad-wrap" id="categories" aria-labelledby="home-categories">
        <HeadRow id="home-categories" title="Ανά είδος" count={{ value: entries.length, unit: CATEGORIES }} />
        <CategoryIndex entries={entries} />
      </section>
      <section className="ad-wrap" aria-labelledby="home-collections">
        <HeadRow id="home-collections" title="Συλλογές" count={{ value: collections.length, unit: COLLECTIONS }} />
        <div className="ad-grid ad-grid--collections">{collections}</div>
      </section>
      <WideFeature />
      <BrandMarquee title="Brands" brands={marqueeBrands()} link={{ href: HREF.brands, label: "Όλα τα brands" }} />
      <VisitBand showrooms={showrooms.map((room) => ({ room, photo: showroomPhoto(room.id) }))} />
    </SiteMain>
  );
}
