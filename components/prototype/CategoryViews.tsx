// The category pages of the prototype: Πλακάκια (the demo's two tile collections that keep a demo page and the tile records
// of the content layer, with the system's filters), Είδη υγιεινής (with its three sub-categories), Μπαταρίες, Έπιπλα μπάνιου,
// Κουζίνες and the categories with no record. Everything shown is a record of the vendored demo dataset or of content/
// (review material from supplier catalogues, with sources); where neither has a record the page says so instead of showing
// one. FilterBar leaves out any facet the listing holds fewer than two values for, which is why a listing of one record
// (sanitary ware) or none (faucets) shows no filters. Round 17: every page in the language it is asked for, its words from
// messages (site.listing, site.common, site.units) and its addresses from nav.ts.
import { createElement, type ReactElement } from "react";
import { demoFacets } from "@/components/ds-preview/demo/props/filter-bar";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { demoFacetValues } from "@/components/ds-preview/demo/facets";
import { Assist } from "@/components/ds/Assist";
import { ArrowLink, Button } from "@/components/ds/Button";
import { CategoryTabs } from "@/components/ds/CategoryTabs";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { Notice } from "@/components/ds/Feedback";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
import type { FacetValues } from "@/components/ds/FilterBar/filtering";
import { Media, SIZES_HALF } from "@/components/ds/Media";
import { ModelCard } from "@/components/ds/ModelCard";
import { PageHero, type Trail } from "@/components/floor-bath/PageHero";
import { SiteMain } from "@/components/site/Rhythm";
import { unitOf } from "@/components/site/i18n";
import { getCollection, getSite, listCollections, type CollectionView } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { modelCardFor } from "./cards";
import { categoryRecordCards } from "./category-records";
import { CategoryTiles } from "@/components/floor-bath/home/CategoriesSection";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { categoryEntries, photoCredit } from "./categories";
import { siteTranslator } from "./messages";
import { categoryTrail, countLabel, homeTrail } from "./trails";
import { recordCollectionCard, type CardWords } from "./record-collection-card";
import { SanitaryListing } from "./SanitaryListing";
import { TapsListing } from "./TapsListing";
import { CIELO_ITEMS, ZUCCHETTI_ITEMS } from "./catalogue";
import {
  categoryLabel,
  cleanLabel,
  COLLECTION_IDS,
  collectionHref,
  collectionPageHref,
  labelInSentence,
  modelHref,
  pageHref,
  SANITARY_SUBS,
  sanitarySubHref,
  subCategoryLabel,
  tileSubHref,
  type SanitarySub,
} from "./nav";

/** The words a listing's cards count with, in the page's language. */
export function cardWords(locale: Locale): CardWords {
  return { collection: siteTranslator(locale, "site.collection"), units: siteTranslator(locale, "site.units") };
}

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
      <div className="ad-wrap">
        <Assist title={site.assist.title} body={site.assist.body} visitHref={pageHref("contact", locale)} />
      </div>
    </SiteMain>
  );
}

/** The tile looks (sub-categories) in the system's order, with their labels in the page's language. */
export function tileSubs(locale: Locale): readonly { readonly id: string; readonly label: string }[] {
  const tiles = demo.categories.find((category) => category.id === "tiles");
  if (tiles === undefined) throw new Error("The demo dataset has no category tiles");
  return tiles.subs.map((sub) => ({ id: sub.id, label: cleanLabel(sub[locale]) }));
}

/** What the listing's filters read of a tile record, in the demo facets' option ids (brand, look, use, format, thickness). */
export function recordFacetValues(view: CollectionView): FacetValues {
  return {
    brand: [view.brand.slug],
    look: view.sub === null ? [] : [view.sub],
    app: [...view.applications],
    group: [...view.formatGroups],
    thk: view.thickness.map((value) => value.replace(/[\s ]*mm$/u, "").replace(",", ".")),
  };
}

/** The tile records of the content layer, in its recommended order, with their whole views (a sub-category keeps its own). */
async function tileRecords(sub: string | undefined, locale: Locale): Promise<readonly CollectionView[]> {
  const cards = (await listCollections(locale, { category: "tiles" })).items;
  const views = await Promise.all(cards.map((card) => getCollection(locale, card.slug)));
  return views.filter((view): view is CollectionView => view !== null && (sub === undefined || view.sub === sub));
}

/** Πλακάκια's items: the demo collections that keep a demo page, then the tile records (Kore, Giant and Crush since round 13, task D). */
export async function tileItems(locale: Locale, sub?: string): Promise<readonly FilterItem[]> {
  const demoShown = demo.collections.filter((collection) => (COLLECTION_IDS as readonly string[]).includes(collection.id) && (sub === undefined || collection.sub === sub));
  const records = await tileRecords(sub, locale);
  const words = cardWords(locale);
  return [
    ...demoShown.map((collection, index) => ({
      id: collection.id,
      name: collection.name,
      values: demoFacetValues(collection),
      card: createElement(CollectionCard, collectionCardProps([collection, { lang: locale, href: collectionHref(collection.id, locale), eager: index < 3 }])),
    })),
    ...records.map((view, index) => ({
      id: view.id,
      name: view.name,
      values: recordFacetValues(view),
      card: recordCollectionCard(view, collectionPageHref(view.slug, locale), words, demoShown.length + index < 3),
    })),
  ];
}

export async function TilesView({ sub, locale }: { readonly sub?: string; readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const common = siteTranslator(locale, "site.common");
  const collections = unitOf(siteTranslator(locale, "site.units"), "collections");
  const subs = tileSubs(locale);
  const items = await tileItems(locale, sub);
  return (
    <Page
      locale={locale}
      title={categoryLabel("tiles", locale)}
      kicker={items.length === 0 ? t("nothingListed") : countLabel(items.length, collections)}
      {...(sub === undefined ? {} : { trail: categoryTrail("tiles", locale, common), current: subs.find((entry) => entry.id === sub)?.label ?? sub })}
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <CategoryTabs
          items={[{ id: "all", label: common("all"), href: pageHref("tiles", locale) }, ...subs.map((entry) => ({ ...entry, href: tileSubHref(entry.id, locale) }))]}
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
          <FilterBar facets={demoFacets(locale)} items={items} grid="collections" countUnit={collections} emptyTitle={t("noEntriesMatch")} visitHref={pageHref("contact", locale)} />
        )}
      </div>
    </Page>
  );
}

/** The sanitary ware's tabs: all, then the three sub-categories (Λεκάνες – Μπιντέ, Νιπτήρες, Μπανιέρες). */
function SanitaryTabs({ current, locale }: { readonly current: string; readonly locale: Locale }): ReactElement {
  const subs = SANITARY_SUBS.map((id) => ({ id, label: subCategoryLabel("sanitary", id, locale) ?? id, href: sanitarySubHref(id, locale) }));
  return (
    <CategoryTabs
      items={[{ id: "all", label: siteTranslator(locale, "site.common")("all"), href: pageHref("sanitary", locale) }, ...subs]}
      current={current}
      label={categoryLabel("sanitary", locale)}
    />
  );
}

/** The models the dataset files under a category (the data gives none a sub-category). */
function modelItems(categoryId: string, locale: Locale): readonly FilterItem[] {
  return demo.models
    .filter((model) => model.category === categoryId)
    .map((model) => ({
      id: model.id,
      name: model.name,
      values: { brand: [model.brand] },
      card: createElement(ModelCard, modelCardFor(model, modelHref(model.id, locale), locale)),
    }));
}

export function SanitaryView({ sub, locale }: { readonly sub?: SanitarySub; readonly locale: Locale }): ReactElement {
  const products = unitOf(siteTranslator(locale, "site.units"), "products");
  const count = CIELO_ITEMS.filter((item) => sub === undefined || item.sub === sub).length + (sub === undefined ? modelItems("sanitary", locale).length : 0);
  return (
    <Page
      locale={locale}
      title={categoryLabel("sanitary", locale)}
      kicker={countLabel(count, products)}
      {...(sub === undefined ? {} : { trail: categoryTrail("sanitary", locale, siteTranslator(locale, "site.common")), current: subCategoryLabel("sanitary", sub, locale) ?? sub })}
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <SanitaryTabs current={sub ?? "all"} locale={locale} />
        <SanitaryListing sub={sub} extra={modelItems("sanitary", locale)} locale={locale} />
      </div>
    </Page>
  );
}

export function TapsView({ locale }: { readonly locale: Locale }): ReactElement {
  return (
    <Page locale={locale} title={categoryLabel("taps", locale)} kicker={countLabel(ZUCCHETTI_ITEMS.length, unitOf(siteTranslator(locale, "site.units"), "products"))}>
      <TapsListing locale={locale} />
    </Page>
  );
}

export function FurnitureView({ locale }: { readonly locale: Locale }): ReactElement {
  const t = siteTranslator(locale, "site.listing");
  const products = unitOf(siteTranslator(locale, "site.units"), "products");
  const items = modelItems("furniture", locale);
  return (
    <Page locale={locale} title={categoryLabel("furniture", locale)} kicker={countLabel(items.length, products)}>
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <FilterBar facets={[]} items={items} grid="models" countUnit={products} emptyTitle={t("noEntriesMatch")} visitHref={pageHref("contact", locale)} />
        <Notice>{t("furnitureNote")}</Notice>
      </div>
    </Page>
  );
}

/** The kitchen programme's card, also on the space pages, in the page's language. */
export function kitchenCard(locale: Locale, eager = true): ReactElement {
  const kitchen = demo.kitchen;
  const image = demoImage(kitchen.media.hero.src, localize(kitchen.media.hero.alt, locale), "50% 62%");
  const facts = kitchen.facts.slice(1).map((fact) => localize(fact.value, locale));
  return (
    <CollectionCard
      id={kitchen.id}
      brand={demo.brands.kronos.name}
      name={kitchen.name}
      href={pageHref("kitchen", locale)}
      summary={localize(kitchen.summary, locale)}
      facts={facts}
      colours={[]}
      image={image}
      eager={eager}
    />
  );
}

/** The kitchens are programmes sold as compositions, so the listing is one card per programme, never a product grid. */
export async function KitchensView({ locale }: { readonly locale: Locale }): Promise<ReactElement> {
  const poetica = await getCollection(locale, "scavolini-poetica");
  const collections = unitOf(siteTranslator(locale, "site.units"), "collections");
  return (
    <Page locale={locale} title={categoryLabel("kitchens", locale)} kicker={countLabel(1 + (poetica === null ? 0 : 1), collections)}>
      <div className="ad-grid ad-grid--collections">
        {kitchenCard(locale)}
        {poetica === null ? null : recordCollectionCard(poetica, pageHref("poetica", locale), cardWords(locale))}
      </div>
    </Page>
  );
}

/**
 * A category with no view of its own (round 17): its collection records as cards, read from the records so that a new
 * record joins its page with no code, as the kitchens' page lists Poetica; none, and it is EmptyCategoryView.
 */
export async function RecordsCategoryView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement> {
  const cards = await categoryRecordCards(id, locale);
  if (cards.length === 0) return EmptyCategoryView({ id, locale });
  return (
    <Page locale={locale} title={categoryLabel(id, locale)} kicker={countLabel(cards.length, unitOf(siteTranslator(locale, "site.units"), "collections"))}>
      <div className="ad-grid ad-grid--collections">{cards}</div>
    </Page>
  );
}

/** A category with no records: its photograph and brands, an honest line, a human route and the sibling categories. */
export async function EmptyCategoryView({ id, locale }: { readonly id: string; readonly locale: Locale }): Promise<ReactElement> {
  const t = siteTranslator(locale, "site.listing");
  const common = siteTranslator(locale, "site.common");
  const entries = await categoryEntries(locale);
  const entry = entries.find((candidate) => candidate.id === id);
  const credit = photoCredit(id);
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
