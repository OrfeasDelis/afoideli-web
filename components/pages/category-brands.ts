// The brands the business carries in each category: pure data, so the brand list can derive from it without the content layer.
// It files a brand under its categories in the Brands index; since round 17, wave 8 (BR-04) Home's tiles name only the
// brands of what a category lists, its collections and (wave 9) its products of no collection (brands.ts,
// categoryBrandLine), never a brand from this list.
import type { NavCategoryId } from "./nav";

/**
 * The brands per category: the data's (Kronos, Florim, Zucchetti, Ceramica Cielo) and those the client named in a message of
 * 2026-10-05, and (mirrors, enclosures, radiators, shading) those the user named on 2026-11-14: Antonio Lupi for mirrors,
 * Inda for shower enclosures, Tubes for radiators, Ceràmica Ferrés for shading. Euval, named for terrazzo, stands under
 * Natural materials since the owner moved terrazzo there (round 17, wave 6).
 */
export const CATEGORY_BRAND_LINES: Readonly<Partial<Record<NavCategoryId, string>>> = {
  tiles: "Kronos · Florim",
  "natural-materials": "Euval",
  sanitary: "Ceramica Cielo",
  taps: "Zucchetti · Fantini",
  mirrors: "Antonio Lupi",
  enclosures: "Inda",
  radiators: "Tubes",
  shading: "Ceràmica Ferrés",
  wellness: "Effe",
  kitchens: "Scavolini",
  parquet: "Original Parquet",
};
