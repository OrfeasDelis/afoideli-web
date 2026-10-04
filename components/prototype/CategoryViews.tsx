// The three category pages of the prototype: Πλακάκια (the demo's five tile collections, with the system's filters),
// Είδη υγιεινής (with its three sub-categories) and Μπαταρίες. Everything shown is a record of the vendored demo dataset
// (review material from supplier catalogues, with sources); where the dataset has no record the page says so instead of
// showing one. FilterBar leaves out any facet the listing holds fewer than two values for, which is why a listing of one
// record (sanitary ware) or none (faucets) shows no filters.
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
import { ModelCard } from "@/components/ds/ModelCard";
import { PageIntro, SiteMain } from "@/components/site/Rhythm";
import { getSite } from "@/lib/content";
import { modelCardFor } from "./cards";
import { categoryLabel, cleanLabel, collectionHref, HREF, modelHref, SANITARY_SUBS, sanitarySubHref, tileSubHref, type SanitarySub } from "./nav";

const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const COUNT_MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
const EMPTY_TITLE = "Καμία εγγραφή δεν ταιριάζει με αυτά τα φίλτρα.";

/** The listing page's frame (SITE_PLAN.md 3.3): the page intro, the listing, then the assist block, in the page rhythm. */
async function Page({ title, children }: { readonly title: string; readonly children: ReactElement | readonly ReactElement[] }): Promise<ReactElement> {
  const site = await getSite("el");
  return (
    <SiteMain>
      <div className="ad-wrap">
        <PageIntro title={title} />
        {children}
      </div>
      <div className="ad-wrap">
        <Assist title={site.assist.title} body={site.assist.body} visitHref={HREF.contact} />
      </div>
    </SiteMain>
  );
}

/** A labelled notice for what the dataset does not hold: stated plainly, never filled in. */
function NoRecords({ children }: { readonly children: string }): ReactElement {
  return <Notice title="Δεν υπάρχουν ακόμη εγγραφές">{children}</Notice>;
}

/** The tile looks (sub-categories) in the system's order, with their Greek labels. */
export function tileSubs(): readonly { readonly id: string; readonly label: string }[] {
  const tiles = demo.categories.find((category) => category.id === "tiles");
  if (tiles === undefined) throw new Error("The demo dataset has no category tiles");
  return tiles.subs.map((sub) => ({ id: sub.id, label: cleanLabel(sub.el) }));
}

export function TilesView({ sub }: { readonly sub?: string }): ReactElement {
  const subs = tileSubs();
  const shown = demo.collections.filter((collection) => sub === undefined || collection.sub === sub);
  const items: readonly FilterItem[] = shown.map((collection, index) => ({
    id: collection.id,
    name: collection.name,
    values: demoFacetValues(collection),
    card: createElement(CollectionCard, collectionCardProps([collection, { lang: "el", href: collectionHref(collection.id), eager: index < 3 }])),
  }));
  return (
    <Page title={categoryLabel("tiles")}>
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <CategoryTabs
          items={[{ id: "all", label: "Όλα", href: HREF.tiles }, ...subs.map((entry) => ({ ...entry, href: tileSubHref(entry.id) }))]}
          current={sub ?? "all"}
          label="Είδη πλακιδίων"
        />
        {items.length === 0 ? (
          <NoRecords>Το σύνολο δεδομένων του πρωτοτύπου δεν περιέχει συλλογή σε αυτή την όψη. Δεν τοποθετούμε συλλογές με εικασία.</NoRecords>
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

export function SanitaryView({ sub }: { readonly sub?: SanitarySub }): ReactElement {
  const items = sub === undefined ? modelItems("sanitary") : [];
  return (
    <Page title={categoryLabel("sanitary")}>
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <SanitaryTabs current={sub ?? "all"} />
        {items.length === 0 ? (
          <NoRecords>
            Το σύνολο δεδομένων του πρωτοτύπου δεν δίνει υποκατηγορία σε κανένα προϊόν, γι’ αυτό αυτή η καρτέλα είναι κενή. Δεν τοποθετούμε προϊόντα με εικασία.
          </NoRecords>
        ) : (
          <>
            <FilterBar
              facets={[{ id: "brand", label: "Brand", options: [{ id: "kronos", label: "Kronos" }] }]}
              items={items}
              grid="models"
              countUnit={COUNT_MODELS}
              emptyTitle={EMPTY_TITLE}
              visitHref={HREF.contact}
            />
            <Notice>Το σύνολο δεδομένων έχει μία μόνο εγγραφή στην κατηγορία· τα φίλτρα εμφανίζονται όταν υπάρχουν τουλάχιστον δύο τιμές.</Notice>
          </>
        )}
      </div>
    </Page>
  );
}

export function TapsView(): ReactElement {
  return (
    <Page title={categoryLabel("taps")}>
      <NoRecords>
        Το σύνολο δεδομένων του πρωτοτύπου δεν περιέχει μπαταρίες. Οι κάρτες ξεκινούν με τη λειτουργία και την τοποθέτηση, και τα φίλτρα (brand, λειτουργία, τοποθέτηση, φινίρισμα) θα εμφανιστούν όταν υπάρξουν εγγραφές με αυτά τα πεδία.
      </NoRecords>
    </Page>
  );
}

export function FurnitureView(): ReactElement {
  const items = modelItems("furniture");
  return (
    <Page title={categoryLabel("furniture")}>
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <FilterBar facets={[]} items={items} grid="models" countUnit={COUNT_MODELS} emptyTitle={EMPTY_TITLE} visitHref={HREF.contact} />
        <Notice>Το σύνολο δεδομένων έχει δύο εγγραφές στην κατηγορία, και οι δύο του ίδιου brand· τα φίλτρα εμφανίζονται όταν υπάρχουν τουλάχιστον δύο τιμές.</Notice>
      </div>
    </Page>
  );
}

/** The kitchens are programmes sold as compositions, so the listing is one card per programme, never a product grid. */
export function KitchensView(): ReactElement {
  const kitchen = demo.kitchen;
  const image = demoImage(kitchen.media.hero.src, localize(kitchen.media.hero.alt, "el"), "50% 62%");
  const facts = kitchen.facts.slice(1).map((fact) => localize(fact.value, "el"));
  return (
    <Page title={categoryLabel("kitchens")}>
      <div className="ad-grid ad-grid--collections">
        <CollectionCard id={kitchen.id} brand={demo.brands.kronos.name} name={kitchen.name} href={HREF.kitchen} summary={localize(kitchen.summary, "el")} facts={facts} colours={[]} image={image} eager />
      </div>
    </Page>
  );
}

/** A category the dataset holds no record for: said plainly, with a human route, never filled in. */
export function EmptyCategoryView({ id }: { readonly id: string }): ReactElement {
  return (
    <Page title={categoryLabel(id)}>
      <div className="ad-stack" style={{ gap: "var(--space-6)" }}>
        <NoRecords>Το σύνολο δεδομένων του πρωτοτύπου δεν περιέχει προϊόντα σε αυτή την κατηγορία. Δεν εμφανίζουμε προϊόντα με εικασία.</NoRecords>
        <div className="ad-btnrow">
          <Button href={HREF.contact} variant="secondary">
            Ρωτήστε μας για αυτή την κατηγορία
          </Button>
          <ArrowLink href={HREF.home}>Όλες οι κατηγορίες</ArrowLink>
        </div>
      </div>
    </Page>
  );
}
