// Home, rebuilt as the Floor + Bath design's Home page (round 13, task 2): the opener with the product worlds, the category
// tiles, the dark company band with its counts and the sliding line of brands, «Τι κάνουμε», and the two showrooms. The design's
// «Moodboards & journal» section and its prototype notice are left out (the site has no Moodboard page). The data is the site's
// own (categories, showrooms, brands); the editorial strings that carry no fact are the design's copy, in Greek and in the
// design's own English, a draft for the client, kept in messages (site.home). Templates read content only through @/lib/content
// and the prototype's own lists.
import type { ReactElement } from "react";
import { SiteMain } from "@/components/site/Rhythm";
import type { Translate } from "@/components/site/i18n";
import { brandPageHref, linkedBrands, type BrandEntry } from "@/components/prototype/brands";
import { categoryEntries, type CategoryEntry } from "@/components/prototype/categories";
import { siteTranslator } from "@/components/prototype/messages";
import { pageHref, showroomHref, spaceHref } from "@/components/prototype/nav";
import { SPACES, spaceLabel } from "@/components/prototype/spaces";
import { brandLogos, inkLogos } from "@/lib/brand-logos";
import { getSite, listBrandMarks, listShowrooms } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { showroomPhoto } from "@/lib/showroom-photos";
import { CategoriesSection, type CategoryTile } from "./CategoriesSection";
import { CompanyBand, type BandBrand } from "./CompanyBand";
import { Hero, type HeroWorld } from "./Hero";
import { ServicesSection } from "./ServicesSection";
import { ShowroomsSection } from "./ShowroomsSection";

/** The five product worlds of the opener, in order: the category each stands for and the photograph the design gives it
 * (the first four are the design's landing photographs, their scene in messages, site.home.worldAlt; wellness takes its
 * category's own photograph). */
const WORLDS: readonly { readonly id: string; readonly src: string | null }[] = [
  { id: "tiles", src: "/floor-bath/landing-surfaces.jpg" },
  { id: "sanitary", src: "/floor-bath/landing-bath.jpg" },
  { id: "taps", src: "/floor-bath/landing-kitchens.jpg" },
  { id: "kitchens", src: "/floor-bath/landing-kitchen.jpg" },
  { id: "wellness", src: null },
];

function heroWorlds(entries: readonly CategoryEntry[], t: Translate): readonly HeroWorld[] {
  return WORLDS.flatMap((world) => {
    const entry = entries.find((candidate) => candidate.id === world.id);
    if (entry === undefined) return [];
    const own = world.src === null ? entry.image : null;
    const src = world.src ?? own?.src ?? null;
    const alt = world.src === null ? (own?.alt ?? "") : t(`worldAlt.${world.id}`);
    return [{ id: world.id, label: entry.label, href: entry.href, src, alt, ...(own?.position === undefined ? {} : { position: own.position }) }];
  });
}

/**
 * Every brand, in the list's order: with its logo where the band can draw one, otherwise to be written by name. The band's
 * filter (paper on ink, home.css) cannot draw a mark whose brand record says it cannot stand on ink (round 17, wave 9: the
 * owner's «Move it into the brand's record»), such as lettering cut out of a red square, which it turns into a solid block.
 */
function bandBrands(brands: readonly BrandEntry[], logos: Readonly<Record<string, string>>, locale: Locale): readonly BandBrand[] {
  return brands.map((brand) => {
    const href = brandPageHref(brand, locale);
    const logo = logos[brand.id];
    return { id: brand.id, name: brand.name, ...(href === undefined ? {} : { href }), ...(logo === undefined ? {} : { logo }) };
  });
}

/**
 * The four spaces as tiles (A-17): each named in the page's language, leading to its page, with the first three of its
 * categories as its line and the photograph of its first category that has one, so no picture stands for a space it
 * does not show.
 */
function spaceTiles(entries: readonly CategoryEntry[], locale: Locale): readonly CategoryTile[] {
  const names = siteTranslator(locale, "site.spaces");
  return SPACES.map((space) => {
    const own = space.categoryIds.flatMap((id) => entries.filter((entry) => entry.id === id));
    const photographed = own.find((entry) => entry.image !== null);
    return {
      id: `space-${space.id}`,
      label: spaceLabel(space, names),
      href: spaceHref(space.id, locale),
      line: own.slice(0, 3).map((entry) => entry.label).join(" · "),
      image: photographed?.image ?? null,
    };
  });
}

export async function HomePage({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  const [entries, site, showrooms, brands, marks] = await Promise.all([categoryEntries(locale), getSite(locale), listShowrooms(locale), linkedBrands(), listBrandMarks()]);
  const t = siteTranslator(locale, "site.home");
  return (
    <SiteMain>
      <Hero
        title={t("title", { company: site.company.name })}
        worlds={heroWorlds(entries, t)}
        links={[
          { label: t("allCollections"), href: pageHref("collections", locale) },
          { label: t("seeCategories"), href: "#categories" },
        ]}
      />
      <CategoriesSection categories={entries} spaces={spaceTiles(entries, locale)} allHref={pageHref("collections", locale)} />
      <CompanyBand
        showroomCount={showrooms.items.length}
        categoryCount={entries.length}
        brandCount={brands.length}
        brands={bandBrands(brands, inkLogos(brandLogos(), marks), locale)}
        partnersHref={pageHref("brands", locale)}
      />
      <ServicesSection />
      <ShowroomsSection
        showrooms={showrooms.items.map((room) => ({ id: room.id, name: room.name, address: room.address, href: showroomHref(room.id, locale), photo: showroomPhoto(room.id) }))}
      />
    </SiteMain>
  );
}
