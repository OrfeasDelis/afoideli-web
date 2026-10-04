// The product categories as the menu and the Home page show them: each with its address, the brands the business carries in
// it, and a photograph. A category the data has records for takes a photograph of one of them (a tile collection, the Itaca
// scene, Octo X, a bathroom cabinet, the kitchen); the others take a freely licensed photograph from public/categories/,
// fetched by scripts/fetch-category-photos.ts, each with its credit in credits.json. They stand in until the client's own
// photographs of the materials and products replace them. Terrazzo is the system's tile look «Όψη terrazzo», shown as an
// entry of its own because the business carries it as a category (Euval).
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { ImageView } from "@/components/ds/types";
import { getCollection } from "@/lib/content";
import credits from "@/public/categories/credits.json";
import { categoryHref, categoryLabel, tileSubHref } from "./nav";

const LANG = "el";

export interface CategoryEntry {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  /** The brands the business carries in the category, as the client names them; "" when none is named. */
  readonly line: string;
  /** What the category shows, or null for the system's missing-image placeholder. */
  readonly image: ImageView;
}

/** The entries, in the order the Home page lists them; the menu takes the ones it groups. */
const ORDER = ["tiles", "terrazzo", "sanitary", "taps", "furniture", "mirrors", "enclosures", "wellness", "radiators", "kitchens", "parquet", "shading"] as const;
export type CategoryId = (typeof ORDER)[number];

/** The brands per category: the data's (Kronos, Florim, Zucchetti, Ceramica Cielo) and those the client named in a message of 2026-10-05. */
const LINES: Readonly<Partial<Record<CategoryId, string>>> = {
  tiles: "Kronos · Florim",
  terrazzo: "Euval",
  sanitary: "Ceramica Cielo",
  taps: "Zucchetti",
  wellness: "Effe",
  kitchens: "Scavolini",
  parquet: "Original Parquet",
};

/** What the freely licensed photographs show, for their alternative text. */
const WEB_ALT: Readonly<Partial<Record<CategoryId, string>>> = {
  shading: "Περσίδες παραθύρου σε όψη από τούβλο",
  enclosures: "Μπάνιο με γυάλινη καμπίνα ντους και τηλέφωνο ντους",
  mirrors: "Μπάνιο με οβάλ καθρέπτη, ξύλινο πάγκο με νιπτήρα και γυάλινη καμπίνα",
  wellness: "Σάουνα με ξύλινα καθίσματα και φωτισμό",
  radiators: "Χρωμέ θερμαντικό σώμα πετσετών σε μπάνιο με πλακάκια",
  parquet: "Παρκέ δρυός σε σχέδιο ψαροκόκαλο",
  terrazzo: "Δάπεδο terrazzo με ενθέματα και πλαίσιο",
};

function webImage(id: CategoryId): ImageView {
  const credit = credits.find((entry) => entry.id === id);
  if (credit === undefined) return null;
  return { src: `/categories/${credit.file}`, width: credit.width, height: credit.height, alt: WEB_ALT[id] ?? credit.title };
}

function demoPhoto(photo: { readonly src: string; readonly alt: { readonly el: string; readonly en: string } }, position?: string): ImageView {
  return demoImage(photo.src, localize(photo.alt, LANG), position);
}

async function recordHero(slug: string): Promise<ImageView> {
  return (await getCollection(LANG, slug))?.media.hero ?? null;
}

async function photographOf(id: CategoryId): Promise<ImageView> {
  switch (id) {
    case "tiles": {
      const hero = demo.collections.find((entry) => entry.id === "pierre-vive")?.media.hero;
      return hero === undefined || hero === null ? null : demoPhoto(hero, "50% 62%");
    }
    case "sanitary":
      return recordHero("ceramica-cielo-itaca");
    case "taps":
      return recordHero("zucchetti-octo-x");
    case "furniture": {
      const first = demo.models.find((entry) => entry.id === "highline" && "gallery" in entry);
      const photo = first !== undefined && "gallery" in first ? first.gallery?.[0] : undefined;
      return photo === undefined ? null : demoPhoto(photo);
    }
    case "kitchens":
      return demoPhoto(demo.kitchen.media.hero, "50% 62%");
    default:
      return webImage(id);
  }
}

const hrefOf = (id: CategoryId): string => (id === "terrazzo" ? tileSubHref("terrazzo") : categoryHref(id));
const labelOf = (id: CategoryId): string => (id === "terrazzo" ? "Terrazzo" : categoryLabel(id));

export async function categoryEntries(): Promise<readonly CategoryEntry[]> {
  return Promise.all(
    ORDER.map(async (id) => ({ id, label: labelOf(id), href: hrefOf(id), line: LINES[id] ?? "", image: await photographOf(id) })),
  );
}
