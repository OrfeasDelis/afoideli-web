// Home: a rotating opener whose band says where the visitor has landed, the list of the product categories with a photograph
// of the one in hand, the band of the brands the business works with, and the two showrooms. The photographs of the slides
// are those of the collections the data has (review material, rights unconfirmed); the category and brand lines are the
// client's (a message of 2026-10-05); the opener's words are a draft for the client to rewrite. Nothing on the page is a
// claim the data does not support.
import type { ReactElement } from "react";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { emailLink, phoneLink } from "@/components/ds-preview/demo/props/showroom-card";
import { Media } from "@/components/ds/Media";
import { ShowroomCard } from "@/components/ds/ShowroomCard";
import type { ImageView } from "@/components/ds/types";
import { BrandMarquee, type MarqueeBrand } from "@/components/site/BrandMarquee";
import { CategoryIndex } from "@/components/site/CategoryIndex";
import { HeadRow } from "@/components/site/HeadRow";
import { HomeHero, type HeroSlide } from "@/components/site/HomeHero";
import { SiteMain } from "@/components/site/Rhythm";
import { brandLogos } from "@/lib/brand-logos";
import { getCollection, type ShowroomView } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { categoryEntries } from "./categories";
import { brandHref, HREF } from "./nav";

const LANG = "el";
const ENQUIRY_SHOWROOM = `${HREF.contact}#enquiry`;
const CATEGORIES = { one: "κατηγορία", other: "κατηγορίες" } as const;

/** The brands the business works with: the data's two, the faucet brands the system's taxonomy lists, and those the client named. */
const BRAND_NAMES = [
  "Zucchetti", "Ceramica Cielo", "Kronos", "Florim", "Antonio Lupi", "Fantini", "Fima", "Quadro", "Treemme", "Nicolazzi",
  "Effe", "Scavolini", "Original Parquet", "Euval",
] as const;

const slug = (name: string): string => name.toLowerCase().replace(/\s+/g, "-");

function marqueeBrands(): readonly MarqueeBrand[] {
  const logos = brandLogos();
  return BRAND_NAMES.map((name) => {
    const id = slug(name);
    const href = brandHref(id);
    return { id, name, href: href === HREF.soon ? HREF.brands : href, logo: logos[id] ?? null };
  });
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

function Showrooms({ showrooms }: { readonly showrooms: readonly ShowroomView[] }): ReactElement {
  return (
    <section className="ad-wrap" aria-labelledby="home-showrooms">
      <HeadRow id="home-showrooms" title="Showrooms" link={{ href: HREF.contact, label: "Επικοινωνία" }} />
      <div className="ad-cols">
        {showrooms.map((room) => {
          const photo = showroomPhoto(room.id);
          const image: ImageView = photo === null ? null : { ...photo, alt: `Το showroom στο ${room.name}` };
          return (
            <article key={room.id} className="ad-span-6 site-showroom">
              <div className="site-showroom__media">
                <Media image={image} ratio="3x2" />
                <p className="site-showroom__tag ad-h3">{room.name}</p>
              </div>
              <ShowroomCard
                name={room.name}
                address={room.address}
                hours={room.hours.map((line) => ({ days: line.days, time: line.time }))}
                phones={room.phones.map(phoneLink)}
                email={emailLink(room.email)}
                maps={room.maps}
                enquiryHref={ENQUIRY_SHOWROOM}
              />
            </article>
          );
        })}
      </div>
    </section>
  );
}

export async function HomeView({ showrooms }: { readonly showrooms: readonly ShowroomView[] }): Promise<ReactElement> {
  const [entries, heroSlides] = await Promise.all([categoryEntries(), slides()]);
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
      <section className="ad-wrap" id="categories" aria-labelledby="home-categories">
        <HeadRow id="home-categories" title="Κατηγορίες προϊόντων" count={{ value: entries.length, unit: CATEGORIES }} />
        <CategoryIndex entries={entries} />
      </section>
      <BrandMarquee title="Brands" brands={marqueeBrands()} link={{ href: HREF.brands, label: "Όλα τα brands" }} />
      <Showrooms showrooms={showrooms} />
    </SiteMain>
  );
}
