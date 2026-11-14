// Home (round 12, after the reference's landing page): a photograph-only opener that fills the window, the statement in two
// columns, «Προϊόντα» as one sideways row of entry tiles (by type or by space), the kitchen programme's photograph running
// to the window's edges, «Συλλογές» as one sideways row of every collection's card, the band of the brands the business works
// with, and the invitation to visit with the two showrooms. The photographs of the slides are those of the collections the
// data has (review material, rights unconfirmed); the category and brand lines are the client's (a message of 2026-10-05);
// the statement's words are a draft for the client to rewrite. Nothing on the page is a claim the data does not support.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { ImageView } from "@/components/ds/types";
import { BrandMarquee, type MarqueeBrand } from "@/components/site/BrandMarquee";
import { CentreHead } from "@/components/site/CentreHead";
import { HomeHero, type HeroSlide } from "@/components/site/HomeHero";
import { SiteMain } from "@/components/site/Rhythm";
import { brandLogos } from "@/lib/brand-logos";
import { getCollection, type ShowroomView } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { loadCollectionEntries } from "./CollectionsView";
import { HomeBrowse, type BrowseTile } from "./HomeBrowse";
import { HomeCollections, HomeStatement, VisitBand, WideFeature } from "./HomeSections";
import { SPACES, spaceTileLine } from "./spaces";
import { categoryEntries } from "./categories";
import { BRANDS } from "./brands";
import { HREF, spaceHref } from "./nav";

const LANG = "el";
const ENQUIRY_SHOWROOM = `${HREF.contact}#enquiry`;

function marqueeBrands(): readonly MarqueeBrand[] {
  const logos = brandLogos();
  return BRANDS.map(({ id, name, href }) => ({ id, name, ...(href === undefined ? {} : { href }), logo: logos[id] ?? null }));
}

async function slides(): Promise<readonly HeroSlide[]> {
  const pierre = demo.collections.find((entry) => entry.id === "pierre-vive");
  const tiles = pierre?.media.hero;
  // The header lies over these photographs in the inverse tone (round 12), so each is dark enough along its top for paper
  // text: the faucet slide is Fantini Nostromo's, since Octo X's photograph is light throughout.
  const [itaca, nostromo] = await Promise.all([getCollection(LANG, "ceramica-cielo-itaca"), getCollection(LANG, "fantini-nostromo")]);
  const candidates: readonly { readonly id: string; readonly image: ImageView; readonly kicker: string; readonly title: string; readonly href: string }[] = [
    { id: "pierre-vive", image: tiles ? demoImage(tiles.src, localize(tiles.alt, LANG), "50% 62%") : null, kicker: "Πλακάκια", title: "Pierre Vive", href: HREF.pierreVive },
    { id: "itaca", image: itaca?.media.hero ?? null, kicker: "Είδη υγιεινής", title: "Itaca", href: HREF.itaca },
    { id: "nostromo", image: nostromo?.media.hero ?? null, kicker: "Μπαταρίες", title: "Nostromo", href: HREF.nostromo },
    { id: "kitchen", image: demoImage(demo.kitchen.media.hero.src, localize(demo.kitchen.media.hero.alt, LANG), "50% 62%"), kicker: "Κουζίνες", title: demo.kitchen.name, href: HREF.kitchen },
  ];
  return candidates.filter((entry) => entry.image !== null).map((entry) => ({ ...entry, linkLabel: `Δείτε το ${entry.title}` }));
}

/** The photograph of each space's tile: the hero of a collection the data has in it (Kore for the outdoors: its data states outdoor use). */
async function spaceTiles(): Promise<readonly BrowseTile[]> {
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

export async function HomeView({ showrooms }: { readonly showrooms: readonly ShowroomView[] }): Promise<ReactElement> {
  const [entries, heroSlides, tiles, collections] = await Promise.all([categoryEntries(), slides(), spaceTiles(), loadCollectionEntries()]);
  return (
    <SiteMain>
      <HomeHero slides={heroSlides} />
      <HomeStatement
        eyebrow="Showrooms σε Περιστέρι και Κολωνάκι"
        title="Πλακάκια, είδη υγιεινής, κουζίνες και δάπεδα"
        body="Δύο showrooms, στο Περιστέρι και στο Κολωνάκι. Δείτε τις κατηγορίες ή κλείστε ραντεβού."
        primary={{ href: "#categories", label: "Δείτε τις κατηγορίες" }}
        secondary={{ href: ENQUIRY_SHOWROOM, label: "Κλείστε ραντεβού" }}
      />
      <section className="ad-wrap" id="categories" aria-labelledby="home-categories">
        <CentreHead id="home-categories" title="Προϊόντα" />
        <HomeBrowse categories={entries} spaces={tiles} />
      </section>
      <WideFeature />
      <HomeCollections cards={collections.map((entry) => entry.card)} />
      <BrandMarquee title="Brands" brands={marqueeBrands()} link={{ href: HREF.brands, label: "Όλα τα brands" }} />
      <VisitBand showrooms={showrooms.map((room) => ({ room, photo: showroomPhoto(room.id) }))} />
    </SiteMain>
  );
}
