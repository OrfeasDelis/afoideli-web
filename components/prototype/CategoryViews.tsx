// The three category pages of the prototype: Πλακάκια (the demo's two tile collections that keep a demo page and the tile
// records of the content layer, with the system's filters), Είδη υγιεινής (with its three sub-categories) and Μπαταρίες.
// Everything shown is a record of the vendored demo dataset or of content/ (review material from supplier catalogues,
// with sources); where neither has a record the page says so instead of showing one. FilterBar leaves out any facet the
// listing holds fewer than two values for, which is why a listing of one record (sanitary ware) or none (faucets) shows
// no filters.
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
import { getCollection, getSite, listCollections, type CollectionView } from "@/lib/content";
import { modelCardFor } from "./cards";
import { CategoryTiles } from "@/components/floor-bath/home/CategoriesSection";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { categoryEntries, photoCredit } from "./categories";
import { categoryTrail, countLabel, HOME_TRAIL } from "./trails";
import { recordCollectionCard } from "./record-collection-card";
import { SanitaryListing } from "./SanitaryListing";
import { TapsListing } from "./TapsListing";
import { CIELO_ITEMS, ZUCCHETTI_ITEMS } from "./catalogue";
import { categoryCollectionCards } from "./category-collections";
import {
  categoryLabel,
  cleanLabel,
  COLLECTION_IDS,
  collectionHref,
  collectionPageHref,
  HREF,
  modelHref,
  labelInSentence,
  SANITARY_SUBS,
  sanitarySubHref,
  tileSubHref,
  type SanitarySub,
} from "./nav";

const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const COUNT_MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
/** What a category with no records says: plainly, with no claim about stock or the showrooms. */
const NOT_LISTED = "Τα προϊόντα αυτής της κατηγορίας δεν έχουν καταχωριστεί ακόμη στον ιστότοπο.";
const EMPTY_TITLE = "Καμία εγγραφή δεν ταιριάζει με αυτά τα φίλτρα.";

/** The kicker of a category or sub-category with nothing listed under it. */
const NO_LISTED_PRODUCTS = "Χωρίς καταχωρισμένα προϊόντα";

/** The listing page's frame (SITE_PLAN.md 3.3, drawn as the design's Material Category): the hero with its breadcrumb, the listing, then the assist block. */
async function Page({ title, kicker, trail, current, children, more }: { readonly title: string; readonly kicker: string; readonly trail?: Trail; readonly current?: string; readonly children: ReactElement | readonly ReactElement[]; readonly more?: ReactElement }): Promise<ReactElement> {
  const site = await getSite("el");
  return (
    <SiteMain>
      <PageHero variant="split" size="display" trail={trail ?? HOME_TRAIL} {...(current === undefined ? {} : { current })} kicker={kicker} title={title} />
      <div className="ad-wrap">{children}</div>
      {more}
      <div className="ad-wrap">
        <Assist title={site.assist.title} body={site.assist.body} visitHref={HREF.contact} />
      </div>
    </SiteMain>
  );
}

/** The tile looks (sub-categories) in the system's order, with their Greek labels. */
export function tileSubs(): readonly { readonly id: string; readonly label: string }[] {
  const tiles = demo.categories.find((category) => category.id === "tiles");
  if (tiles === undefined) throw new Error("The demo dataset has no category tiles");
  return tiles.subs.map((sub) => ({ id: sub.id, label: cleanLabel(sub.el) }));
}

/** What the listing's filters read of a tile record, in the demo facets' option ids (brand, look, use, format, thickness). */
export function recordFacetValues(view: CollectionView): FacetValues {
  return {
    brand: [view.brand.slug],
    look: view.sub === null ? [] : [view.sub],
    app: [...view.applications],
    group: [...view.formatGroups],
    thk: view.thickness.map((value) => value.replace(/[\s ]*mm$/u, "").replace(",", ".")),
  };
}

/** The tile records of the content layer, in its recommended order, with their whole views (a sub-category keeps its own). */
async function tileRecords(sub: string | undefined): Promise<readonly CollectionView[]> {
  const cards = (await listCollections("el", { category: "tiles" })).items;
  const views = await Promise.all(cards.map((card) => getCollection("el", card.slug)));
  return views.filter((view): view is CollectionView => view !== null && (sub === undefined || view.sub === sub));
}

/** Πλακάκια's items: the demo collections that keep a demo page, then the tile records (Kore, Giant and Crush since round 13, task D). */
export async function tileItems(sub?: string): Promise<readonly FilterItem[]> {
  const demoShown = demo.collections.filter((collection) => (COLLECTION_IDS as readonly string[]).includes(collection.id) && (sub === undefined || collection.sub === sub));
  const records = await tileRecords(sub);
  return [
    ...demoShown.map((collection, index) => ({
      id: collection.id,
      name: collection.name,
      values: demoFacetValues(collection),
      card: createElement(CollectionCard, collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager: index < 3 }])),
    })),
    ...records.map((view, index) => ({
      id: view.id,
      name: view.name,
      values: recordFacetValues(view),
      card: recordCollectionCard(view, collectionPageHref(view.slug), demoShown.length + index < 3),
    })),
  ];
}

export async function TilesView({ sub }: { readonly sub?: string }): Promise<ReactElement> {
  const subs = tileSubs();
  const items = await tileItems(sub);
  return (
    <Page
      title={categoryLabel("tiles")}
      kicker={items.length === 0 ? NO_LISTED_PRODUCTS : countLabel(items.length, COUNT_COLLECTIONS)}
      {...(sub === undefined ? {} : { trail: categoryTrail("tiles"), current: subs.find((entry) => entry.id === sub)?.label ?? sub })}
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <CategoryTabs
          items={[{ id: "all", label: "Όλα", href: HREF.tiles }, ...subs.map((entry) => ({ ...entry, href: tileSubHref(entry.id) }))]}
          current={sub ?? "all"}
          label="Είδη πλακιδίων"
        />
        {items.length === 0 ? (
          <div className="ad-stack">
            <p className="ad-body ad-measure">{NOT_LISTED}</p>
            <div className="ad-btnrow">
              <ArrowLink href={HREF.tiles}>Όλα τα πλακάκια</ArrowLink>
            </div>
          </div>
        ) : (
          <FilterBar facets={demoFacets("el")} items={items} grid="collections" countUnit={COUNT_COLLECTIONS} emptyTitle={EMPTY_TITLE} visitHref={HREF.contact} />
        )}
      </div>
    </Page>
  );
}

/** The sanitary ware's tabs: all, then the three sub-categories (Λεκάνες – Μπιντέ, Νιπτήρες, Μπανιέρες). */
function SanitaryTabs({ current }: { readonly current: string }): ReactElement {
  const sanitary = demo.categories.find((category) => category.id === "sanitary");
  if (sanitary === undefined) throw new Error("The demo dataset has no category sanitary");
  const subs = SANITARY_SUBS.map((id) => ({ id, label: sanitary.subs.find((sub) => sub.id === id)?.el ?? id }));
  const hrefs: Readonly<Record<string, string>> = { all: HREF.sanitary, ...Object.fromEntries(SANITARY_SUBS.map((id) => [id, sanitarySubHref(id)])) };
  return (
    <CategoryTabs
      items={[{ id: "all", label: "Όλα", href: HREF.sanitary }, ...subs.map((sub) => ({ ...sub, href: hrefs[sub.id] ?? HREF.soon }))]}
      current={current}
      label="Είδη υγιεινής"
    />
  );
}

/** The models the dataset files under a category (the data gives none a sub-category). */
function modelItems(categoryId: string): readonly FilterItem[] {
  return demo.models
    .filter((model) => model.category === categoryId)
    .map((model) => ({
      id: model.id,
      name: model.name,
      values: { brand: [model.brand] },
      card: createElement(ModelCard, modelCardFor(model, modelHref(model.id))),
    }));
}

/** The label of a sanitary sub-category, as its tab reads. */
function sanitarySubLabel(sub: SanitarySub): string {
  return demo.categories.find((category) => category.id === "sanitary")?.subs.find((entry) => entry.id === sub)?.el ?? sub;
}

export function SanitaryView({ sub }: { readonly sub?: SanitarySub }): ReactElement {
  const count = CIELO_ITEMS.filter((item) => sub === undefined || item.sub === sub).length + (sub === undefined ? modelItems("sanitary").length : 0);
  return (
    <Page
      title={categoryLabel("sanitary")}
      kicker={countLabel(count, COUNT_MODELS)}
      {...(sub === undefined ? {} : { trail: categoryTrail("sanitary"), current: cleanLabel(sanitarySubLabel(sub)) })}
    >
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <SanitaryTabs current={sub ?? "all"} />
        <SanitaryListing sub={sub} extra={modelItems("sanitary")} />
      </div>
    </Page>
  );
}

export function TapsView(): ReactElement {
  return (
    <Page title={categoryLabel("taps")} kicker={countLabel(ZUCCHETTI_ITEMS.length, COUNT_MODELS)}>
      <TapsListing />
    </Page>
  );
}

export async function FurnitureView(): Promise<ReactElement> {
  const items = modelItems("furniture");
  const collections = await categoryCollectionCards("furniture");
  return (
    <Page title={categoryLabel("furniture")} kicker={countLabel(items.length, COUNT_MODELS)}>
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <CollectionsSection cards={collections} />
        <FilterBar facets={[]} items={items} grid="models" countUnit={COUNT_MODELS} emptyTitle={EMPTY_TITLE} visitHref={HREF.contact} />
        <Notice>Το σύνολο δεδομένων έχει δύο εγγραφές στην κατηγορία, και οι δύο του ίδιου brand· τα φίλτρα εμφανίζονται όταν υπάρχουν τουλάχιστον δύο τιμές.</Notice>
      </div>
    </Page>
  );
}

/** The kitchen programme's card, also on the space pages. */
export function kitchenCard(eager = true): ReactElement {
  const kitchen = demo.kitchen;
  const image = demoImage(kitchen.media.hero.src, localize(kitchen.media.hero.alt, "el"), "50% 62%");
  const facts = kitchen.facts.slice(1).map((fact) => localize(fact.value, "el"));
  return <CollectionCard id={kitchen.id} brand={demo.brands.kronos.name} name={kitchen.name} href={HREF.kitchen} summary={localize(kitchen.summary, "el")} facts={facts} colours={[]} image={image} eager={eager} />;
}

/**
 * The kitchens are programmes sold as compositions, so the listing is one card per programme, never a product grid: the
 * demo's programme, then every kitchens record the content layer serves (round 18; Poetica today).
 */
export async function KitchensView(): Promise<ReactElement> {
  const records = await categoryCollectionCards("kitchens");
  return (
    <Page title={categoryLabel("kitchens")} kicker={countLabel(1 + records.length, COUNT_COLLECTIONS)}>
      <div className="ad-grid ad-grid--collections">
        {kitchenCard()}
        {records}
      </div>
    </Page>
  );
}

/** A category's collection records as a section of their own, under the page's own listing; nothing when no record names it. */
function CollectionsSection({ cards }: { readonly cards: readonly ReactElement[] }): ReactElement | null {
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="category-collections">
      <SectionHeading id="category-collections" title="Συλλογές" kicker={countLabel(cards.length, COUNT_COLLECTIONS)} />
      <div className="ad-grid ad-grid--collections">{cards}</div>
    </section>
  );
}

/**
 * A category with no listing of its own. With collection records (round 18) it lists them, one card each under the
 * page's count, as Κουζίνες does. With none: its photograph and brands, an honest line, a human route and the sibling categories.
 */
export async function EmptyCategoryView({ id }: { readonly id: string }): Promise<ReactElement> {
  const collections = await categoryCollectionCards(id);
  const label = categoryLabel(id);
  if (collections.length > 0) {
    return (
      <Page title={label} kicker={countLabel(collections.length, COUNT_COLLECTIONS)}>
        <div className="ad-grid ad-grid--collections">{collections}</div>
      </Page>
    );
  }
  const entries = await categoryEntries();
  const entry = entries.find((candidate) => candidate.id === id);
  const credit = photoCredit(id);
  return (
    <Page
      title={label}
      kicker={NO_LISTED_PRODUCTS}
      more={
        <section className="ad-wrap" aria-labelledby="also-see">
          <SectionHeading id="also-see" title="Δείτε επίσης" />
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
                  {`Φωτογραφία: ${credit.brand}, ${credit.collection} · `}
                  <a href={credit.href} target="_blank" rel="noopener">
                    Πηγή
                  </a>
                </p>
              </figcaption>
            )}
          </figure>
          <div className="ad-span-5 ad-stack">
            {entry === undefined || entry.line === "" ? null : <p className="ad-brand-label">{entry.line}</p>}
            <p className="ad-body ad-measure">{NOT_LISTED}</p>
            <div className="ad-btnrow">
              <Button href={HREF.enquiry} variant="secondary">
                {`Ρωτήστε μας για ${labelInSentence(label)}`}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </Page>
  );
}
