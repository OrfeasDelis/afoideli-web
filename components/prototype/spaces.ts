// The four spaces the catalogue can be browsed by as well as by type (the user's round 8 decision, built in round 9): a space
// is a Greek label and the categories of nav.ts's one list it gathers. Every category sits in a space; none fits nowhere.
// A space's collections follow the categories (a category's records are its collections), except Εξωτερικοί χώροι, whose
// categories are only Σκίαστρα (no records): its collections are those whose source data states outdoor use, by the
// demo dataset's `applications` (floor, wall, outdoor, pool, worktop) and, for the kitchen, its summary («κουζίνα
// εξωτερικού χώρου»). Nothing is added by assumption: Μπαταρίες holds no kitchen faucet today, so the kitchen has none.
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { NavCategoryId, SpaceId } from "./nav";

export interface Space {
  readonly id: SpaceId;
  readonly label: string;
  readonly categoryIds: readonly NavCategoryId[];
  /** True when the space gathers the collections whose data states outdoor use, instead of those of its categories. */
  readonly outdoorUse?: true;
}

export const SPACES: readonly Space[] = [
  { id: "bathroom", label: "Μπάνιο", categoryIds: ["sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators"] },
  { id: "kitchen", label: "Κουζίνα", categoryIds: ["kitchens"] },
  { id: "floors-walls", label: "Δάπεδα και τοίχοι", categoryIds: ["tiles", "terrazzo", "parquet"] },
  { id: "outdoor", label: "Εξωτερικοί χώροι", categoryIds: ["shading"], outdoorUse: true },
];

export function spaceById(id: string): Space | undefined {
  return SPACES.find((space) => space.id === id);
}

/** A collection of a space: a tile collection or the kitchen (the demo dataset), or a content record (Itaca, Octo X). */
export interface SpaceCollectionRef {
  readonly kind: "tile" | "kitchen" | "record";
  readonly id: string;
}

/** The content records that are collections, by the category they belong to. */
const RECORD_COLLECTIONS: Readonly<Partial<Record<NavCategoryId, readonly string[]>>> = {
  sanitary: ["ceramica-cielo-itaca"],
  taps: ["zucchetti-octo-x", "fantini-nostromo"],
  kitchens: ["scavolini-poetica"],
};

/** The kitchen's summary states outdoor use in words; the programme has no `applications` field. */
const kitchenStatesOutdoor = (): boolean => localize(demo.kitchen.summary, "el").includes("εξωτερικού χώρου");

export function spaceCollectionRefs(space: Space): readonly SpaceCollectionRef[] {
  if (space.outdoorUse) {
    return [
      ...demo.collections.filter((collection) => (collection.applications ?? []).includes("outdoor")).map((collection) => ({ kind: "tile" as const, id: collection.id })),
      ...(kitchenStatesOutdoor() ? [{ kind: "kitchen" as const, id: demo.kitchen.id }] : []),
    ];
  }
  return space.categoryIds.flatMap((categoryId): readonly SpaceCollectionRef[] => {
    if (categoryId === "tiles") return demo.collections.map((collection) => ({ kind: "tile", id: collection.id }));
    // The kitchens category lists the Kover programme (the demo dataset) first, then the content records (Poetica).
    if (categoryId === "kitchens") return [{ kind: "kitchen", id: demo.kitchen.id }, ...(RECORD_COLLECTIONS.kitchens ?? []).map((id) => ({ kind: "record" as const, id }))];
    return (RECORD_COLLECTIONS[categoryId] ?? []).map((id) => ({ kind: "record" as const, id }));
  });
}

/**
 * The one line of a space's tile on Home: how many categories it gathers («7 κατηγορίες»). The count is shorter than the
 * labels joined (seven names do not fit a tile four across) and cannot be cut mid-name; the names are on the space's page.
 */
export function spaceTileLine(space: Space): string {
  const count = space.categoryIds.length;
  return `${count} ${count === 1 ? "κατηγορία" : "κατηγορίες"}`;
}
