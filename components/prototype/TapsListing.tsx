// Μπαταρίες: the Zucchetti products from the supplier data. The collections come first (Octo X, which has a page with
// its configurator, and the two companion design series Helm and Sablier, which are cards only), then every faucet as a
// card that leads with its function and installation, then its code, with filters only for the fields the data holds.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { FilterBar, type FilterItem } from "@/components/ds/FilterBar";
import { ModelCard } from "@/components/ds/ModelCard";
import { HeadRow } from "@/components/site/HeadRow";
import { SitePageNav } from "@/components/site/Rhythm";
import { getCollection } from "@/lib/content";
import { BRAND_NAMES, facetsFor, imageView, productHref, valuesOf, ZUCCHETTI_ITEMS, type CatalogueItem } from "./catalogue";
import { HREF } from "./nav";

const COUNT = { one: "προϊόν", other: "προϊόντα" } as const;
/**
 * The named design series that are not Octo X, when the listing holds products of them: Sablier's items are all accessories
 * and spare parts, which this listing leaves out. Zucchetti's other groupings in the data (Shower, Miscellaneous) are not collections.
 */
const COMPANION_SERIES = ["Helm", "Sablier"].filter((series) => ZUCCHETTI_ITEMS.some((item) => item.series === series));

/** The groups of the product listing, in this order: what the faucet is for. */
const FUNCTION_ORDER = ["basin", "bidet", "shower-bath"] as const;
const groupId = (functionId: string): string => `taps-group-${functionId}`;
const jumpTo = (id: string): `#${string}` => `#${id}`;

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

function SeriesCards({ octo }: { readonly octo: Awaited<ReturnType<typeof getCollection>> }): ReactElement {
  const octoCount = ZUCCHETTI_ITEMS.filter((item) => item.series === "Octo X").length;
  return (
    <div className="ad-grid ad-grid--collections">
      {octo !== null &&
        createElement(CollectionCard, {
          key: "octo-x",
          id: octo.id,
          brand: BRAND_NAMES.zucchetti,
          name: octo.name,
          href: HREF.octoX,
          summary: octo.summary,
          facts: [`${octoCount} προϊόντα`, finishCount(6)],
          colours: [],
          image: octo.media.card,
          eager: true,
        })}
      {COMPANION_SERIES.map((series) => {
        const items = ZUCCHETTI_ITEMS.filter((item) => item.series === series);
        return createElement(CollectionCard, {
          key: series,
          id: `zucchetti-${series.toLowerCase()}`,
          brand: BRAND_NAMES.zucchetti,
          name: series,
          href: HREF.soon,
          summary: "Συνοδευτική σειρά στον κατάλογο Octo X.",
          facts: [`${items.length} προϊόντα`],
          colours: [],
          image: imageView(items[0]?.image ?? null),
        });
      })}
    </div>
  );
}

export async function TapsListing(): Promise<ReactElement> {
  const octo = await getCollection("el", "zucchetti-octo-x");
  const ordered = FUNCTION_ORDER.flatMap((id) => ZUCCHETTI_ITEMS.filter((item) => item.function.id === id));
  const items: readonly FilterItem[] = ordered.map((item) => ({
    id: item.id,
    name: item.type.el,
    values: valuesOf(item),
    card: faucetCard(item),
    group: { id: groupId(item.function.id), title: item.function.label.el },
  }));
  const jumps = FUNCTION_ORDER.flatMap((id) => {
    const first = ordered.find((item) => item.function.id === id);
    return first === undefined ? [] : [{ href: jumpTo(groupId(id)), label: first.function.label.el }];
  });
  return (
    <div className="ad-stack" style={{ gap: "var(--space-section-sm)" }}>
      <section aria-labelledby="taps-collections">
        <HeadRow id="taps-collections" title="Συλλογές" count={{ value: 1 + COMPANION_SERIES.length, unit: { one: "συλλογή", other: "συλλογές" } }} />
        <SeriesCards octo={octo} />
      </section>
      <section aria-labelledby="taps-products">
        <HeadRow id="taps-products" title="Προϊόντα" count={{ value: items.length, unit: COUNT }} />
        <SitePageNav items={jumps} />
        <FilterBar facets={facetsFor(ZUCCHETTI_ITEMS, true)} items={items} grid="models" countUnit={COUNT} emptyTitle="Κανένα προϊόν δεν ταιριάζει με αυτά τα φίλτρα." visitHref={HREF.contact} />
      </section>
    </div>
  );
}
