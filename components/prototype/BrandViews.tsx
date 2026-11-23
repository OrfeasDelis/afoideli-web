// The Brands index, one cell for each of the brands the business works with (a link only where the brand has a page), as
// the Floor + Bath design's Brands page composes it (round 13, task 4), and the brand facts and kicker every brand page
// states (BrandRecordView, the page of every brand record since round 17, wave 8: RD-06, CN-07). Round 17: in the page's
// language, its words from messages.
import type { ReactElement } from "react";
import { BrandDirectory, type DirectoryBrand } from "@/components/floor-bath/pages/BrandDirectory";
import type { BrandFact } from "@/components/floor-bath/pages/BrandProfileHero";
import { PageHero } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { brandLogos } from "@/lib/brand-logos";
import { getSite } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { brandCategoryLine, brandPageHref, linkedBrands, type BrandEntry } from "./brands";
import { siteTranslator } from "./messages";
import { pageHref } from "./nav";
import { SiteAssist } from "./SiteAssist";
import { homeTrail } from "./trails";

/** The facts a brand's fact rail states, all from the page's own data: its categories and the counts of what the page lists. */
export function brandFacts(entry: BrandEntry | undefined, collections: number, products: number | null, locale: Locale): readonly BrandFact[] {
  const common = siteTranslator(locale, "site.common");
  const line = entry === undefined ? "" : brandCategoryLine(entry, locale);
  return [
    ...(line === "" ? [] : [{ label: common("categories"), value: line }]),
    ...(collections === 0 ? [] : [{ label: common("collections"), value: String(collections) }]),
    ...(products === null || products === 0 ? [] : [{ label: common("products"), value: String(products) }]),
  ];
}

/** The kicker over a brand's name: the categories line, or none. */
export function brandKicker(entry: BrandEntry | undefined, locale: Locale): string {
  return entry === undefined ? "" : brandCategoryLine(entry, locale);
}

export async function BrandsIndexView({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.brandsPage");
  const common = siteTranslator(locale, "site.common");
  const site = await getSite(locale);
  const logos = brandLogos();
  const listed = await linkedBrands();
  const brands: readonly DirectoryBrand[] = listed.map((brand) => {
    const href = brandPageHref(brand, locale);
    return {
      id: brand.id,
      name: brand.name,
      line: brandCategoryLine(brand, locale),
      ...(logos[brand.id] === undefined ? {} : { logo: logos[brand.id] }),
      ...(href === undefined ? {} : { href }),
    };
  });
  return (
    <SiteMain>
      <PageHero trail={homeTrail(locale, common)} kicker={t("kicker", { count: listed.length })} title={common("brands")} deck={t("deck")} />
      <BrandDirectory brands={brands} />
      <SiteAssist assist={site.assist} visitHref={pageHref("contact", locale)} />
    </SiteMain>
  );
}
