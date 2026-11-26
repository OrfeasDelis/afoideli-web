// The brands the business carries in each category: pure data, so the brand list can derive from it without the content layer.
// It files a brand under its categories in the Brands index; Home's tiles name only the brands of what a category
// lists, its collections and its products of no collection (brands.ts, categoryBrandLine), never a brand from this
// list.
import type { NavCategoryId } from "./nav";

/**
 * The brands per category: those of the original demo data (Kronos, Florim, Zucchetti, Ceramica Cielo) and those the
 * owner named, among them Antonio Lupi for mirrors, Inda for shower enclosures, Tubes for radiators and Ceràmica Ferrés
 * for shading. Euval, named for terrazzo, stands under Natural materials, where the owner files real terrazzo.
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
