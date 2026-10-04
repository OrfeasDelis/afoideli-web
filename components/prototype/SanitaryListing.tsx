// Είδη υγιεινής: the Ceramica Cielo products from the supplier data, under the sub-category the supplier files them in
// (Λεκάνες – Μπιντέ, Νιπτήρες; the data has none for Μπανιέρες). The Itaca collection card leads to the collection page
// with its configurator; each washbasin's card leads to the configurator with that washbasin chosen, and the WCs, bidets
// and the floor module to their record pages. A card leads with its name as the supplier prints it, then what it is.
import { createElement, type ReactElement } from "react";
import { CollectionCard } from "@/components/ds/CollectionCard";
import { Notice } from "@/components/ds/Feedback";
import { FilterBar, type FilterFacet, type FilterItem } from "@/components/ds/FilterBar";
import { ModelCard } from "@/components/ds/ModelCard";
import { HeadRow } from "@/components/site/HeadRow";
import { getCollection } from "@/lib/content";
import { BRAND_NAMES, CIELO_ITEMS, facetsFor, imageView, productHref, valuesOf, type CatalogueItem } from "./catalogue";
import { HREF, type SanitarySub } from "./nav";

const COUNT = { one: "προϊόν", other: "προϊόντα" } as const;
const COLLECTIONS = { one: "συλλογή", other: "συλλογές" } as const;
const SERIES = "Itaca";

/** Where a washbasin's card leads: the configurator with that washbasin chosen (its type, cabinet and width). */
const CONFIGURATOR_QUERY: Readonly<Record<string, string>> = {
  "ceramica-cielo-itaca-oval-washbasin": "t=on-top",
  "ceramica-cielo-itaca-pedestal-washbasin": "t=pedestal",
  "ceramica-cielo-itaca-round-freestanding-washbasin": "t=round",
  "ceramica-cielo-itaca-washbasin-floor-cabinet-90": "t=cabinet&c=floor&w=90",
  "ceramica-cielo-itaca-washbasin-suspended-cabinet-90": "t=cabinet&c=suspended&w=90",
  "ceramica-cielo-itaca-washbasin-floor-cabinet-128": "t=cabinet&c=floor&w=128",
  "ceramica-cielo-itaca-washbasin-suspended-cabinet-128": "t=cabinet&c=suspended&w=128",
  "ceramica-cielo-itaca-washbasin-central-floor-cabinet": "t=cabinet&c=central",
  "ceramica-cielo-itaca-washbasin-symmetrical-cabinet": "t=cabinet&c=symmetrical",
};

function cardHref(item: CatalogueItem): string {
  const query = CONFIGURATOR_QUERY[item.slug];
  return query === undefined ? productHref(item) : `${HREF.itaca}?${query}#configurator`;
}

function sanitaryCard(item: CatalogueItem): ReactElement {
  const installation = item.installations.map((entry) => entry.label.el).join(" · ");
  return createElement(ModelCard, {
    key: item.id,
    id: item.id,
    brand: BRAND_NAMES[item.brand],
    collection: SERIES,
    name: item.code,
    href: cardHref(item),
    type: installation === "" ? item.type.el : `${item.type.el} · ${installation}`,
    status: item.flagged ? "Σε έλεγχο με τον κατασκευαστή" : undefined,
    image: imageView(item.image),
    imageMode: "isolated",
  });
}

async function ItacaCard(): Promise<ReactElement | null> {
  const record = await getCollection("el", "ceramica-cielo-itaca");
  if (record === null) return null;
  const card = createElement(CollectionCard, {
    id: record.id,
    brand: BRAND_NAMES["ceramica-cielo"],
    name: record.name,
    href: HREF.itaca,
    summary: record.summary,
    facts: [`${CIELO_ITEMS.length} προϊόντα`],
    colours: [],
    image: record.media.card,
    eager: true,
  });
  return (
    <section aria-labelledby="sanitary-collections">
      <HeadRow id="sanitary-collections" title="Συλλογές" count={{ value: 1, unit: COLLECTIONS }} />
      <div className="ad-grid ad-grid--collections">{card}</div>
    </section>
  );
}

interface SanitaryListingProps {
  readonly sub?: SanitarySub;
  /** The records of the other datasets filed under sanitary ware (Flow); shown under Όλα only, as the data gives them no sub-category. */
  readonly extra: readonly FilterItem[];
}

/** The brand facet when the listing holds products of more than one brand. */
function brandFacet(items: readonly CatalogueItem[], extra: readonly FilterItem[]): readonly FilterFacet[] {
  if (extra.length === 0) return [];
  const options = [...new Set(items.map((item) => item.brand))].map((id) => ({ id: id as string, label: BRAND_NAMES[id] }));
  return [{ id: "brand", label: "Brand", options: [...options, { id: "kronos", label: "Kronos" }] }];
}

export async function SanitaryListing({ sub, extra }: SanitaryListingProps): Promise<ReactElement> {
  const shown = CIELO_ITEMS.filter((item) => sub === undefined || item.sub === sub);
  const others = sub === undefined ? extra : [];
  const items: readonly FilterItem[] = [
    ...shown.map((item) => ({ id: item.id, name: item.code, values: valuesOf(item), card: sanitaryCard(item) })),
    ...others,
  ];
  if (items.length === 0) {
    return (
      <Notice title="Δεν υπάρχουν ακόμη εγγραφές">
        Τα δεδομένα του κατασκευαστή που έχουμε δεν περιλαμβάνουν προϊόντα σε αυτή την υποκατηγορία. Δεν τοποθετούμε προϊόντα με εικασία.
      </Notice>
    );
  }
  const facets = [...brandFacet(shown, others), ...facetsFor(shown, false)];
  return (
    <div className="ad-stack" style={{ gap: "var(--space-section-sm)" }}>
      {await ItacaCard()}
      <section aria-labelledby="sanitary-products">
        <HeadRow id="sanitary-products" title="Προϊόντα" count={{ value: items.length, unit: COUNT }} />
        <FilterBar facets={facets} items={items} grid="models" countUnit={COUNT} emptyTitle="Κανένα προϊόν δεν ταιριάζει με αυτά τα φίλτρα." visitHref={HREF.contact} />
      </section>
    </div>
  );
}
