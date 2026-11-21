// The four spaces the catalogue can be browsed by as well as by type (the user's round 8 decision, built in round 9): a space
// is a name (messages, site.spaces, in the page's language) and the categories of nav.ts's one list it gathers. Every category
// sits in a space; none fits nowhere. A space's collections follow the categories (a category's records are its collections),
// except Εξωτερικοί χώροι, whose categories are only Σκίαστρα (no records): its collections are those whose source data
// states outdoor use, by their records' `applications` (floor, wall, outdoor, pool, worktop). Nothing is added by
// assumption: Μπαταρίες holds no kitchen faucet today, so the kitchen has none. Round 17 (R-11): the collections are the
// catalogue's (catalogue-records.ts), records and, in the review stage, the demo's pages alike; Kover Kitchen Outdoor, the
// demo's kitchen programme, is retired (A-22), and the kitchen space holds the kitchen records.
import type { Translate } from "@/components/site/i18n";
import type { NavCategoryId, SpaceId } from "./nav";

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
  { id: "floors-walls", nameKey: "floorsWalls", categoryIds: ["tiles", "terrazzo", "natural-materials", "parquet", "wall-panels"] },
  { id: "outdoor", nameKey: "outdoor", categoryIds: ["shading"], outdoorUse: true },
];

export function spaceById(id: string): Space | undefined {
  return SPACES.find((space) => space.id === id);
}

/** A space's name in the page's language, from the site.spaces messages given. */
export function spaceLabel(space: Space, t: Translate): string {
  return t(space.nameKey);
}

/** What a space reads of a collection: its id, the category its record names, and whether its record states outdoor use. */
export interface SpaceCollection {
  readonly id: string;
  readonly category: string | null;
  readonly outdoor: boolean;
}

/** A space's collections, in the order of its categories, each category's in the catalogue's order. */
export function spaceCollections<T extends SpaceCollection>(space: Space, collections: readonly T[]): readonly T[] {
  if (space.outdoorUse) return collections.filter((collection) => collection.outdoor);
  return space.categoryIds.flatMap((id) => collections.filter((collection) => collection.category === id));
}
