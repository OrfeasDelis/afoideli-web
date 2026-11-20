// Μπαταρίες: the Zucchetti products from the supplier data. The collections come first (Octo X and Fantini Nostromo, each
// leading to its collection page), then every faucet as a card that leads with its function and installation, then
// its code, with filters only for the fields the data holds. A companion series (Helm) has no page, so it has no collection
// card: its products stay in the listing below, with their series label.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
import { ModelCard } from "@/components/ds/ModelCard";
import { SectionHeading } from "@/components/floor-bath/pages/SectionHeading";
import { getCollection } from "@/lib/content";
import { BRAND_NAMES, facetsFor, imageView, productHref, valuesOf, ZUCCHETTI_ITEMS, type CatalogueItem } from "./catalogue";
import { categoryRecordCards } from "./category-records";
import { collectionPageHref, HREF } from "./nav";
import { countLabel } from "./trails";
import { recordCollectionCard } from "./record-collection-card";

const COUNT = { one: "προϊόν", other: "προϊόντα" } as const;

/** The groups of the product listing, in this order: what the faucet is for. */
const FUNCTION_ORDER = ["basin", "bidet", "shower-bath"] as const;
const groupId = (functionId: string): string => `taps-group-${functionId}`;

const finishCount = (count: number): string => `${count} ${count === 1 ? "φινίρισμα" : "φινιρίσματα"}`;

/** The card of a faucet: the function and installation first, then the supplier's code and its finishes. */
export function faucetCard(item: CatalogueItem): ReactElement {
  const installation = item.installations.map((entry) => entry.label.el).join(" · ");
  return createElement(ModelCard, {
    key: item.id,
    id: item.id,
    brand: BRAND_NAMES[item.brand],
    collection: item.series,
    name: item.type.el,
    href: productHref(item),
    type: installation === "" ? item.function.label.el : `${item.function.label.el} · ${installation}`,
    facts: [`Κωδικός ${item.code}`, finishCount(item.finishes?.length ?? 0)],
    status: item.flagged ? "Σε έλεγχο με τον κατασκευαστή" : undefined,
    image: imageView(item.image),
    imageMode: "isolated",
  });
}

/** The Octo X collection's card, also on the space pages and the Collections index: it leads to the collection's page. */
export function octoCollectionCard(octo: NonNullable<Awaited<ReturnType<typeof getCollection>>>, eager = true): ReactElement {
  const octoCount = ZUCCHETTI_ITEMS.filter((item) => item.series === "Octo X").length;
  return createElement(CollectionCard, {
    key: "octo-x",
    id: octo.id,
    brand: BRAND_NAMES.zucchetti,
    name: octo.name,
    href: collectionPageHref(octo.slug),
    summary: octo.summary,
    facts: [`${octoCount} προϊόντα`, finishCount(6)],
    colours: [],
    image: octo.media.card,
    eager,
  });
}

/** The Fantini Nostromo collection's card, after Octo X: a collection of its own record, with its own page. */
export function nostromoCollectionCard(record: NonNullable<Awaited<ReturnType<typeof getCollection>>>, eager = true): ReactElement {
  return recordCollectionCard(record, HREF.nostromo, eager);
}

function SeriesCards({ cards }: { readonly cards: readonly ReactElement[] }): ReactElement {
  return <div className="ad-grid ad-grid--collections">{cards}</div>;
}

export async function TapsListing(): Promise<ReactElement> {
  const [octo, nostromo] = await Promise.all([getCollection("el", "zucchetti-octo-x"), getCollection("el", "fantini-nostromo")]);
  const lead = [...(octo === null ? [] : [octoCollectionCard(octo)]), ...(nostromo === null ? [] : [nostromoCollectionCard(nostromo)])];
  // Round 17: the other tap records follow, read from the records, so a new collection joins the page with no code.
  const series = [...lead, ...(await categoryRecordCards("taps", ["zucchetti-octo-x", "fantini-nostromo"], lead.length))];
  const ordered = FUNCTION_ORDER.flatMap((id) => ZUCCHETTI_ITEMS.filter((item) => item.function.id === id));
  const items: readonly FilterItem[] = ordered.map((item) => ({
    id: item.id,
    name: item.type.el,
    values: valuesOf(item),
    card: faucetCard(item),
    group: { id: groupId(item.function.id), title: item.function.label.el },
  }));
  return (
    <div className="site-listing">
      <section aria-labelledby="taps-collections">
        <SectionHeading id="taps-collections" title="Συλλογές" kicker={countLabel(series.length, { one: "συλλογή", other: "συλλογές" })} />
        <SeriesCards cards={series} />
      </section>
      <section aria-labelledby="taps-products">
        <SectionHeading id="taps-products" title="Προϊόντα" kicker={countLabel(items.length, COUNT)} />
        <FilterBar facets={facetsFor(ZUCCHETTI_ITEMS, true)} items={items} grid="models" countUnit={COUNT} emptyTitle="Κανένα προϊόν δεν ταιριάζει με αυτά τα φίλτρα." visitHref={HREF.contact} groupNav />
      </section>
    </div>
  );
}
