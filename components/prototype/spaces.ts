// The four spaces the catalogue can be browsed by as well as by type (the user's round 8 decision, built in round 9): a space
// is a name (messages, site.spaces, in the page's language) and the categories of nav.ts's one list it gathers. Every category sits in a space; none fits nowhere.
// A space's collections follow the categories (a category's records are its collections), except Εξωτερικοί χώροι, whose
// categories are only Σκίαστρα (no records): its collections are those whose source data states outdoor use, by the
// `applications` (floor, wall, outdoor, pool, worktop) of the demo dataset and of the content records and, for the
// kitchen, its summary («κουζίνα εξωτερικού χώρου»). Nothing is added by assumption: Μπαταρίες holds no kitchen faucet
// today, so the kitchen has none.
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { Translate } from "@/components/site/i18n";
import { COLLECTION_IDS, NAV_CATEGORY_IDS, type NavCategoryId, type SpaceId } from "./nav";

export interface Space {
  readonly id: SpaceId;
  /** The space's name: its key in the site.spaces messages. */
  readonly nameKey: string;
  readonly categoryIds: readonly NavCategoryId[];
  /** True when the space gathers the collections whose data states outdoor use, instead of those of its categories. */
  readonly outdoorUse?: true;
}

export const SPACES: readonly Space[] = [
  { id: "bathroom", nameKey: "bathroom", categoryIds: ["sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "accessories"] },
  { id: "kitchen", nameKey: "kitchen", categoryIds: ["kitchens"] },
  { id: "floors-walls", nameKey: "floorsWalls", categoryIds: ["tiles", "terrazzo", "parquet"] },
  { id: "outdoor", nameKey: "outdoor", categoryIds: ["shading"], outdoorUse: true },
];

export function spaceById(id: string): Space | undefined {
  return SPACES.find((space) => space.id === id);
}

/** A space's name in the page's language, from the site.spaces messages given. */
export function spaceLabel(space: Space, t: Translate): string {
  return t(space.nameKey);
}

/** A content record that is a collection, with the category its record names (CollectionCards.loadRecordCollectionRefs). */
export interface RecordCollectionRef {
  readonly id: string;
  readonly category: NavCategoryId;
  /** True when the record's `applications` state outdoor use, which puts it in Εξωτερικοί χώροι as well. */
  readonly outdoor?: boolean;
}

/** The demo dataset's collections that still have a demo page (nav.ts); the others are content records now. */
const demoCollections = () => demo.collections.filter((collection) => (COLLECTION_IDS as readonly string[]).includes(collection.id));

/** A collection of a space: a tile collection or the kitchen (the demo dataset), or a content record with its category. */
export type SpaceCollectionRef =
  | { readonly kind: "tile" | "kitchen"; readonly id: string }
  | { readonly kind: "record"; readonly id: string; readonly category: NavCategoryId };

/** The kitchen's summary states outdoor use in words, in its Greek text; the programme has no `applications` field. */
const kitchenStatesOutdoor = (): boolean => localize(demo.kitchen.summary, "el").includes("εξωτερικού χώρου");

/** The records of one category, as space references. */
function recordsOf(records: readonly RecordCollectionRef[], categoryId: NavCategoryId): readonly SpaceCollectionRef[] {
  return records.filter((record) => record.category === categoryId).map((record) => ({ kind: "record" as const, id: record.id, category: record.category }));
}

/**
 * A space's collections. The categories' records are read from the content layer by the caller (round 13, task B: the
 * category comes from the record, so a new record joins its space with no code).
 */
export function spaceCollectionRefs(space: Space, records: readonly RecordCollectionRef[]): readonly SpaceCollectionRef[] {
  if (space.outdoorUse) {
    return [
      ...demoCollections().filter((collection) => (collection.applications ?? []).includes("outdoor")).map((collection) => ({ kind: "tile" as const, id: collection.id })),
      ...records.filter((record) => record.outdoor === true).map((record) => ({ kind: "record" as const, id: record.id, category: record.category })),
      ...(kitchenStatesOutdoor() ? [{ kind: "kitchen" as const, id: demo.kitchen.id }] : []),
    ];
  }
  return space.categoryIds.flatMap((categoryId): readonly SpaceCollectionRef[] => {
    if (categoryId === "tiles") return [...demoCollections().map((collection) => ({ kind: "tile" as const, id: collection.id })), ...recordsOf(records, categoryId)];
    // The kitchens category lists the Kover programme (the demo dataset) first, then the content records (Poetica).
    if (categoryId === "kitchens") return [{ kind: "kitchen", id: demo.kitchen.id }, ...recordsOf(records, categoryId)];
    return recordsOf(records, categoryId);
  });
}

/** The category a collection belongs to: tiles for a tile collection, kitchens for the programme, a record's own category. */
export function collectionCategoryId(ref: SpaceCollectionRef): NavCategoryId {
  if (ref.kind === "record") return ref.category;
  return ref.kind === "tile" ? "tiles" : "kitchens";
}

/**
 * Every collection the spaces hold, once each (Kover is in two spaces, the outdoor tile collections in two), in the order of
 * the category list: the tile collections, then the records of each category, the kitchen programme before Poetica. The
 * Collections index lists these; there is no second list to drift from the spaces.
 */
export function allCollectionRefs(records: readonly RecordCollectionRef[]): readonly SpaceCollectionRef[] {
  const seen = new Set<string>();
  const unique = SPACES.flatMap((space) => spaceCollectionRefs(space, records)).filter((ref) => {
    const key = `${ref.kind}:${ref.id}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  const rank = (ref: SpaceCollectionRef): number => NAV_CATEGORY_IDS.indexOf(collectionCategoryId(ref));
  return unique.map((ref, index) => ({ ref, index })).sort((a, b) => rank(a.ref) - rank(b.ref) || a.index - b.index).map(({ ref }) => ref);
}
