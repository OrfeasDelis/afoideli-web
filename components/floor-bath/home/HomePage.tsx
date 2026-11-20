// Home, rebuilt as the Floor + Bath design's Home page (round 13, task 2): the opener with the product worlds, the category
// tiles, the dark company band with its counts and the sliding line of brands, «Τι κάνουμε», and the two showrooms. The design's
// «Moodboards & journal» section and its prototype notice are left out (the site has no Moodboard page). The data is the site's
// own (categories, showrooms, brands); the editorial strings that carry no fact are the design's copy in Greek, a draft for the
// client, kept in the section files. Templates read content only through @/lib/content and the prototype's own lists.
import type { ReactElement } from "react";
import { SiteMain } from "@/components/site/Rhythm";
import { BRANDS, linkedBrands, type BrandEntry } from "@/components/prototype/brands";
import { categoryEntries, type CategoryEntry } from "@/components/prototype/categories";
import { HREF, showroomHref } from "@/components/prototype/nav";
import { brandLogos } from "@/lib/brand-logos";
import { getSite, listShowrooms } from "@/lib/content";
import { showroomPhoto } from "@/lib/showroom-photos";
import { CategoriesSection } from "./CategoriesSection";
import { CompanyBand, type BandBrand } from "./CompanyBand";
import { Hero, type HeroWorld } from "./Hero";
import { ServicesSection } from "./ServicesSection";
import { ShowroomsSection } from "./ShowroomsSection";

/** The five product worlds of the opener, in order: the category each stands for and the photograph the design gives it
 * (the first four are the design's landing photographs, with their scene in Greek; wellness takes its category's own photograph). */
const WORLDS: readonly { readonly id: string; readonly src: string | null; readonly alt: string }[] = [
  { id: "tiles", src: "/floor-bath/landing-surfaces.jpg", alt: "Στοιβαγμένα στοιχεία από τερακότα με κάθετες και τετράγωνες οπές, σε γκριζοπράσινο φόντο" },
  { id: "sanitary", src: "/floor-bath/landing-bath.jpg", alt: "Μπάνιο με ξύλινη επένδυση και μπλε κεραμικά: διπλός νιπτήρας, καθρέπτες, λεκάνη και μπιντέ" },
  { id: "taps", src: "/floor-bath/landing-kitchens.jpg", alt: "Χειρολαβές και διακόπτες μπαταριών σε διαφορετικά φινιρίσματα μετάλλου, πάνω σε ανοιχτόχρωμη επιφάνεια" },
  { id: "kitchens", src: "/floor-bath/landing-kitchen.jpg", alt: "Κουζίνα με ξύλινα ντουλάπια, νησίδα και χάλκινα κρεμαστά φωτιστικά, δίπλα σε μεγάλο τζάμι με ελιά" },
  { id: "wellness", src: null, alt: "" },
];

function heroWorlds(entries: readonly CategoryEntry[]): readonly HeroWorld[] {
  return WORLDS.flatMap((world) => {
    const entry = entries.find((candidate) => candidate.id === world.id);
    if (entry === undefined) return [];
    const own = world.src === null ? entry.image : null;
    const src = world.src ?? own?.src ?? null;
    return [{ id: world.id, label: entry.label, href: entry.href, src, alt: own?.alt ?? world.alt, ...(own?.position === undefined ? {} : { position: own.position }) }];
  });
}

/** Logo files the band's filter (paper on ink, home.css) cannot draw: Scavolini's is a red square with white lettering, which the
 * filter turns into a solid block, so the band writes the name. */
const NOT_DRAWABLE_ON_INK: ReadonlySet<string> = new Set(["scavolini"]);

/** Every brand, in the list's order: with its logo where the band can draw one, otherwise to be written by name. */
function bandBrands(brands: readonly BrandEntry[]): readonly BandBrand[] {
  const logos = brandLogos();
  return brands.map(({ id, name, href }) => {
    const logo = NOT_DRAWABLE_ON_INK.has(id) ? undefined : logos[id];
    return { id, name, ...(href === undefined ? {} : { href }), ...(logo === undefined ? {} : { logo }) };
  });
}

export async function HomePage(): Promise<ReactElement> {
  const [entries, site, showrooms, brands] = await Promise.all([categoryEntries(), getSite("el"), listShowrooms("el"), linkedBrands()]);
  return (
    <SiteMain>
      <Hero
        title={`${site.company.name}: πλακάκια, είδη υγιεινής, κουζίνες και δάπεδα`}
        worlds={heroWorlds(entries)}
        links={[
          { label: "Όλες οι συλλογές ↗", href: HREF.collections },
          { label: "Δείτε τις κατηγορίες ↗", href: "#categories" },
        ]}
      />
      <CategoriesSection categories={entries} allHref={HREF.collections} />
      <CompanyBand
        showroomCount={showrooms.items.length}
        categoryCount={entries.length}
        brandCount={BRANDS.length}
        brands={bandBrands(brands)}
        partnersHref={HREF.brands}
      />
      <ServicesSection />
      <ShowroomsSection
        showrooms={showrooms.items.map((room) => ({ id: room.id, name: room.name, address: room.address, href: showroomHref(room.id), photo: showroomPhoto(room.id) }))}
      />
    </SiteMain>
  );
}
