// The three category pages of the prototype: Πλακάκια (the demo's five tile collections, with the system's filters),
// Είδη υγιεινής (with its three sub-categories) and Μπαταρίες. Everything shown is a record of the vendored demo dataset
// (review material from supplier catalogues, with sources); where the dataset has no record the page says so instead of
// showing one. FilterBar leaves out any facet the listing holds fewer than two values for, which is why a listing of one
// record (sanitary ware) or none (faucets) shows no filters.
import { createElement, type ReactElement } from "react";
import { demoFacets } from "@/components/ds-preview/demo/props/filter-bar";
import { collectionCardProps } from "@/components/ds-preview/demo/props/collection-card";
import { modelCardProps } from "@/components/ds-preview/demo/props/model-card";
import { demo } from "@/components/ds-preview/demo/data";
import { demoFacetValues } from "@/components/ds-preview/demo/facets";
import { CategoryTabs } from "@/components/ds/CategoryTabs";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { Notice } from "@/components/ds/Feedback";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
import { ModelCard } from "@/components/ds/ModelCard";
import { categoryLabel, cleanLabel, collectionHref, HREF, modelHref, SANITARY_SUBS, sanitarySubHref, tileSubHref, type SanitarySub } from "./nav";

const COUNT_COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const COUNT_MODELS = { one: "προϊόν", other: "προϊόντα" } as const;
const EMPTY_TITLE = "Καμία εγγραφή δεν ταιριάζει με αυτά τα φίλτρα.";

function Page({ title, children }: { readonly title: string; readonly children: ReactElement | readonly ReactElement[] }): ReactElement {
  return (
    <main id="main">
      <div className="ad-wrap" style={{ paddingBlock: "var(--space-8) var(--space-section-sm)" }}>
        <div className="ad-stack" style={{ marginBottom: "var(--space-6)" }}>
          <h1 className="ad-h1">{title}</h1>
        </div>
        {children}
      </div>
    </main>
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

/** The models the dataset files under sanitary ware (the data gives none a sub-category). */
function sanitaryModels(): readonly FilterItem[] {
  return demo.models
    .filter((model) => model.category === "sanitary")
    .map((model) => ({
      id: model.id,
      name: model.name,
      values: { brand: [model.brand] },
      card: createElement(
        ModelCard,
        modelCardProps([model, { lang: "el", href: modelHref(model.id), facts: "finishNote" in model && model.finishNote ? [model.finishNote.el] : undefined }]),
      ),
    }));
}

export function SanitaryView({ sub }: { readonly sub?: SanitarySub }): ReactElement {
  const items = sub === undefined ? sanitaryModels() : [];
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
