// The category pages of the prototype: Πλακάκια (its collections, with the filters their records' values give), Είδη
// υγιεινής (with its sub-categories), Μπαταρίες and Έπιπλα μπάνιου (collections, then products), and every other category
// (its collections). Round 17 (R-11): everything listed is a collection or product record the content layer serves at this
// stage, by the category and sub-category of the taxonomy its record names, with the demo's pages in the review stage only
// (catalogue-records.ts); the labels are the taxonomy's; a facet is offered only when the listing holds two values or more
// for it (CLAUDE.md 4). Where nothing is listed the page says so instead of showing anything. Every page in the language it
// is asked for, its words from messages (site.listing, site.common, site.units) and its addresses from nav.ts.
import type { ReactElement } from "react";
import { ArrowLink, Button } from "@/components/ds/Button";
import { CategoryTabs } from "@/components/ds/CategoryTabs";
import { Notice } from "@/components/ds/Feedback";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
import { Media, SIZES_HALF } from "@/components/ds/Media";
import { CategoryTiles } from "@/components/floor-bath/home/CategoriesSection";
import { PageHero, type Trail } from "@/components/floor-bath/PageHero";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { getSite, type CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { category as taxonomyCategory } from "@/lib/content/taxonomy";
import { categoryEntries, entryPhotoCredit } from "./categories";
import { categoryCollections, subShown } from "./catalogue-records";
import { facetsFrom, valuesFrom, type ItemOptions } from "./listing-facets";
import { siteTranslator } from "./messages";
import { categoryHref, categoryLabel, hasSubPages, labelInSentence, pageHref, sanitarySubHref, sanitarySubs, subCategoryHref, subCategoryLabel, tileSubHref, type SanitarySub, type SubShown } from "./nav";
import { LooseProducts, looseProducts, ProductListing, productCount } from "./ProductListing";
import { SiteAssist } from "./SiteAssist";
import { categoryTrail, countLabel, homeTrail } from "./trails";

export { cardWords } from "./catalogue-records";

interface PageProps {
  readonly locale: Locale;
  readonly title: string;
  readonly kicker: string;
  readonly trail?: Trail;
  readonly current?: string;
  readonly children: ReactElement | readonly ReactElement[];
  readonly more?: ReactElement;
}

/** The listing page's frame (SITE_PLAN.md 3.3, drawn as the design's Material Category): the hero with its breadcrumb, the listing, then the assist block. */
async function Page({ locale, title, kicker, trail, current, children, more }: PageProps): Promise<ReactElement> {
  const site = await getSite(locale);
  return (
    <SiteMain>
      <PageHero variant="split" size="display" trail={trail ?? homeTrail(locale, siteTranslator(locale, "site.common"))} {...(current === undefined ? {} : { current })} kicker={kicker} title={title} />
      <div className="ad-wrap">{children}</div>
      {more}
      <SiteAssist assist={site.assist} visitHref={pageHref("contact", locale)} />
    </SiteMain>
  );
}

/** The tile looks (sub-categories) in the taxonomy's order, with their labels in the page's language. */
export function tileSubs(locale: Locale): readonly { readonly id: string; readonly label: string }[] {
  return (taxonomyCategory("tiles", locale)?.subs ?? []).map(({ id, label }) => ({ id, label }));
}

/** A printed thickness as one option of the filter: «8,5 mm» and "8.5 mm" are the same option, 8.5. */
const thicknessId = (value: string): string => value.replace(/[\s ]*mm$/u, "").replace(",", ".");

/**
 * What a tile collection holds for each of the listing's facets, read from its record: its brand, its look (the taxonomy's
 * sub-category it names), its uses, its format groups and its thicknesses as printed.
 */
export function collectionOptions(view: CollectionView, locale: Locale): ItemOptions {
  const ds = siteTranslator(locale, "ds");
  const look = view.sub === null || view.category === null ? undefined : subCategoryLabel(view.category, view.sub, locale);
  return {
    brand: [{ id: view.brand.slug, label: view.brand.name }],
    look: view.sub === null || look === undefined ? [] : [{ id: view.sub, label: look }],
    app: view.applications.map((id) => ({ id, label: ds(`apps.${id}`) })),
    group: view.formatGroups.map((id) => ({ id, label: ds(`groups.${id}`) })),
    thk: view.thickness.map((value) => ({ id: thicknessId(value), label: value })),
  };
}

/** The option ids a tile collection holds, as the listing's filters read them; the same ids in both languages. */
export function recordFacetValues(view: CollectionView, locale: Locale = "el"): ReturnType<typeof valuesFrom> {
  return valuesFrom(collectionOptions(view, locale));
}

/** The tile listing's facets, in the system's order (facetConfig): brand, look, use, format, thickness. */
const TILE_FACETS = ["brand", "look", "app", "group", "thk"] as const;

/** Πλακάκια's listing: each collection's item and what it holds for each facet (the demo's in review, then the records), those of a look when one is given. */
async function tileListing(locale: Locale, sub?: string): Promise<{ readonly items: readonly FilterItem[]; readonly options: readonly ItemOptions[] }> {
  const listed = await categoryCollections("tiles", locale, sub);
  const options = listed.map(({ view }) => collectionOptions(view, locale));
  const items = listed.map(({ view, card }, index) => ({ id: view.id, name: view.name, values: valuesFrom(options[index] ?? {}), card: card(index < 3) }));
  return { items, options };
}

/** Πλακάκια's items, as the listing's filters take them. */
export async function tileItems(locale: Locale, sub?: string): Promise<readonly FilterItem[]> {
  return (await tileListing(locale, sub)).items;
}

export async function TilesView({ sub, locale }: { readonly sub?: string; readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const ds = siteTranslator(locale, "ds");
  const common = siteTranslator(locale, "site.common");
  const collections = unitOf(siteTranslator(locale, "site.units"), "collections");
  const shown = await subShown(locale);
  const subs = tileSubs(locale);
  const tabs = subs.filter((entry) => shown("tiles", entry.id));
  const { items, options } = await tileListing(locale, sub);
  const facets = facetsFrom(
    TILE_FACETS.map((id) => ({ id, label: ds(`facets.${id}`) })),
    options,
  );
  return (
    <Page
      locale={locale}
      title={categoryLabel("tiles", locale)}
      kicker={items.length === 0 ? t("nothingListed") : countLabel(items.length, collections)}
      {...(sub === undefined ? {} : { trail: categoryTrail("tiles", locale, common), current: subs.find((entry) => entry.id === sub)?.label ?? sub })}
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <CategoryTabs
          items={[{ id: "all", label: common("all"), href: pageHref("tiles", locale) }, ...tabs.map((entry) => ({ ...entry, href: tileSubHref(entry.id, locale) }))]}
          current={sub ?? "all"}
          label={t("tileTypes")}
        />
        {items.length === 0 ? (
          <div className="ad-stack">
            <p className="ad-body ad-measure">{t("notListed")}</p>
            <div className="ad-btnrow">
              <ArrowLink href={pageHref("tiles", locale)}>{t("allTiles")}</ArrowLink>
            </div>
          </div>
        ) : (
          <>
            {/* The cards' h2 (BR-19), as the taps' page titles its collections; hidden, since the h1 says it already. */}
            <h2 className="ad-sr">{common("collections")}</h2>
            <FilterBar
              facets={facets}
              items={items}
              grid="collections"
              countUnit={collections}
              emptyTitle={t("noEntriesMatch")}
              visitHref={pageHref("contact", locale)}
            />
          </>
        )}
      </div>
    </Page>
  );
}

/**
 * The sanitary ware's tabs: all, then its sub-categories that hold something, in the taxonomy's order (Λεκάνες – Μπιντέ,
 * Νιπτήρες, Μπανιέρες; round 17, D-07).
 */
function SanitaryTabs({ current, locale, shown }: { readonly current: string; readonly locale: Locale; readonly shown: SubShown }): ReactElement {
  const subs = sanitarySubs()
    .filter((id) => shown("sanitary", id))
    .map((id) => ({ id, label: subCategoryLabel("sanitary", id, locale) ?? id, href: sanitarySubHref(id, locale) }));
  return (
    <CategoryTabs
      items={[{ id: "all", label: siteTranslator(locale, "site.common")("all"), href: pageHref("sanitary", locale) }, ...subs]}
      current={current}
      label={categoryLabel("sanitary", locale)}
    />
  );
}

export async function SanitaryView({ sub, locale }: { readonly sub?: SanitarySub; readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const products = unitOf(siteTranslator(locale, "site.units"), "products");
  const count = await productCount("sanitary", locale, sub);
  const listing = await ProductListing({ category: "sanitary", ...(sub === undefined ? {} : { sub }), locale });
  if (sub === undefined && listing === null) return EmptyCategoryView({ id: "sanitary", locale });
  return (
    <Page
      locale={locale}
      title={categoryLabel("sanitary", locale)}
      kicker={countLabel(count, products)}
      {...(sub === undefined ? {} : { trail: categoryTrail("sanitary", locale, siteTranslator(locale, "site.common")), current: subCategoryLabel("sanitary", sub, locale) ?? sub })}
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <SanitaryTabs current={sub ?? "all"} locale={locale} shown={await subShown(locale)} />
        {sub !== undefined && count === 0 ? <Notice title={t("noEntriesTitle")}>{t("noEntriesText")}</Notice> : (listing ?? <></>)}
      </div>
    </Page>
  );
}

/** A listing of collections and products (Μπαταρίες, Έπιπλα μπάνιου), or the empty category's page when it holds nothing. */
async function ProductsCategoryView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement> {
  const listing = await ProductListing({ category: id, locale });
  if (listing === null) return EmptyCategoryView({ id, locale });
  const count = await productCount(id, locale);
  const kicker = count > 0 ? countLabel(count, unitOf(siteTranslator(locale, "site.units"), "products")) : countLabel((await categoryCollections(id, locale)).length, unitOf(siteTranslator(locale, "site.units"), "collections"));
  return (
    <Page locale={locale} title={categoryLabel(id, locale)} kicker={kicker}>
      {listing}
    </Page>
  );
}

export async function TapsView({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  return ProductsCategoryView({ id: "taps", locale });
}

export async function FurnitureView({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  return ProductsCategoryView({ id: "furniture", locale });
}

/**
 * The kitchens are programmes sold as compositions, so the listing is one card per programme, never a product grid: the
 * kitchen records (Poetica). Kover Kitchen Outdoor, the demo's programme, is retired (round 17, A-22).
 */
export async function KitchensView({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  return RecordsCategoryView({ id: "kitchens", locale });
}

/**
 * The tabs of a category whose sub-categories have pages of their own and no view of its own (Φυσικά υλικά, round 17, wave
 * 6): all, then each sub-category that holds something, in the taxonomy's order (D-07).
 */
function SubTabs({ id, current, locale, shown }: { readonly id: string; readonly current: string; readonly locale: Locale; readonly shown: SubShown }): ReactElement {
  const subs = (taxonomyCategory(id, locale)?.subs ?? []).filter((sub) => shown(id, sub.id)).map((sub) => ({ id: sub.id, label: sub.label, href: subCategoryHref(id, sub.id, locale) }));
  return <CategoryTabs items={[{ id: "all", label: siteTranslator(locale, "site.common")("all"), href: categoryHref(id, locale) }, ...subs]} current={current} label={categoryLabel(id, locale)} />;
}

/**
 * A category with no view of its own (round 17): its collection records as cards, read from the records so that a new
 * record joins its page with no code, as the kitchens' page lists Poetica, then the products of the category that belong
 * to no collection, which no collection page lists (wave 8, BR-06); neither, and it is EmptyCategoryView. A category whose
 * sub-categories have pages (Φυσικά υλικά) opens on their tabs, and a sub-category's page lists its own collections under
 * its category's name, the trail leading back to the category.
 */
export async function RecordsCategoryView({ id, sub, locale }: { readonly id: string; readonly sub?: string; readonly locale: Locale }): Promise<ReactElement> {
  const collections = await categoryCollections(id, locale, sub);
  const loose = sub === undefined ? await LooseProducts({ category: id, locale }) : null;
  if (sub === undefined && collections.length === 0 && loose === null) return EmptyCategoryView({ id, locale });
  const common = siteTranslator(locale, "site.common");
  const units = siteTranslator(locale, "site.units");
  // The cards' h2 (BR-19), as the taps' page titles its collections; hidden, since the h1 says it already.
  const grid = (
    <>
      <h2 className="ad-sr">{common("collections")}</h2>
      <div className="ad-grid ad-grid--collections">{collections.map(({ card }, index) => card(index < 3))}</div>
    </>
  );
  const listed = hasSubPages(id) ? (
    <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
      <SubTabs id={id} current={sub ?? "all"} locale={locale} shown={await subShown(locale)} />
      {grid}
    </div>
  ) : (
    grid
  );
  const kicker = collections.length === 0 && loose !== null ? countLabel((await looseProducts(id, locale)).length, unitOf(units, "products")) : countLabel(collections.length, unitOf(units, "collections"));
  return (
    <Page locale={locale} title={categoryLabel(id, locale)} kicker={kicker} {...(sub === undefined ? {} : { trail: categoryTrail(id, locale, common), current: subCategoryLabel(id, sub, locale) ?? sub })}>
      {loose === null ? (
        listed
      ) : (
        <div className="site-listing">
          {collections.length === 0 ? null : listed}
          {loose}
        </div>
      )}
    </Page>
  );
}

/** The view of a category's page, by its id: Πλακάκια, Είδη υγιεινής, Μπαταρίες and Έπιπλα μπάνιου have their own; every other lists its collections. */
export async function CategoryView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement> {
  if (id === "tiles") return TilesView({ locale });
  if (id === "sanitary") return SanitaryView({ locale });
  if (id === "taps") return TapsView({ locale });
  if (id === "furniture") return FurnitureView({ locale });
  return RecordsCategoryView({ id, locale });
}

/** A category with no records: its photograph and brands, an honest line, a human route and the sibling categories. */
export async function EmptyCategoryView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const common = siteTranslator(locale, "site.common");
  const entries = await categoryEntries(locale);
  const entry = entries.find((candidate) => candidate.id === id);
  const credit = entryPhotoCredit(entry);
  const label = categoryLabel(id, locale);
  return (
    <Page
      locale={locale}
      title={label}
      kicker={t("nothingListed")}
      more={
        <section className="ad-wrap" aria-labelledby="also-see">
          <SectionHeading id="also-see" title={common("seeAlso")} />
          <CategoryTiles categories={entries.filter((candidate) => candidate.id !== id)} />
        </section>
      }
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <div className="ad-cols">
          <figure className="ad-span-7">
            <Media image={entry?.image ?? null} ratio="3x2" sizes={SIZES_HALF} eager />
            {credit === null ? null : (
              <figcaption className="ad-figcaption">
                <p className="ad-caption">
                  {t("photoCredit", { brand: credit.brand, collection: credit.collection })}
                  <a href={credit.href} target="_blank" rel="noopener">
                    {common("source")}
                  </a>
                </p>
              </figcaption>
            )}
          </figure>
          <div className="ad-span-5 ad-stack">
            {entry === undefined || entry.line === "" ? null : <p className="ad-brand-label">{entry.line}</p>}
            <p className="ad-body ad-measure">{t("notListed")}</p>
            <div className="ad-btnrow">
              <Button href={pageHref("enquiry", locale)} variant="secondary">
                {t("askUs", { label: labelInSentence(label, locale) })}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
