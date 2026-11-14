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
import { CATEGORY_BRAND_LINES } from "./category-brands";
import { navCategories, type NavCategoryId } from "./nav";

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

/** The entries are nav.ts's category list (the menu, the mobile navigation, the footer and Home read the same one). */
export type CategoryId = NavCategoryId;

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

export async function categoryEntries(): Promise<readonly CategoryEntry[]> {
  return Promise.all(
    navCategories().map(async ({ id, label, href }) => ({ id, label, href, line: CATEGORY_BRAND_LINES[id] ?? "", image: await photographOf(id) })),
  );
}

/** One category's entry, with its photograph and brands; undefined for an id the list lacks. */
export async function categoryEntry(id: string): Promise<CategoryEntry | undefined> {
  return (await categoryEntries()).find((entry) => entry.id === id);
}

export interface PhotoCredit {
  readonly creator: string;
  readonly license: string;
  /** The licence's page, or the photograph's source when the licence names none. */
  readonly href: string;
}

/** The credit a freely licensed photograph asks for (an attribution licence, CC BY or CC BY-SA); null when it asks for none. */
export function photoCredit(id: string): PhotoCredit | null {
  const credit = credits.find((entry) => entry.id === id);
  if (credit === undefined || !credit.license.startsWith("CC BY") || credit.creator === "") return null;
  return { creator: credit.creator, license: credit.license, href: credit.licenseUrl === "" ? credit.sourceUrl : credit.licenseUrl };
}

/** One freely licensed photograph with everything the credits page prints of it, each value a field of credits.json. */
export interface PhotoSource {
  readonly id: CategoryId;
  /** The category it shows, and that category's page. */
  readonly label: string;
  readonly href: string;
  readonly image: ImageView;
  /** The title as the source prints it (English). */
  readonly title: string;
  /** The creator, or "" when the source names none. */
  readonly creator: string;
  readonly license: string;
  /** The licence's page, or "" when the source gives none. */
  readonly licenseUrl: string;
  readonly sourceUrl: string;
  /** True when the file is a crop of the source image (fetch-category-photos.ts records it). */
  readonly cropped: boolean;
}

/** The photographs of credits.json, in the order of the category list (the credits page prints one entry for each). */
export function photoSources(): readonly PhotoSource[] {
  return navCategories().flatMap(({ id, label, href }) => {
    const credit = credits.find((entry) => entry.id === id);
    if (credit === undefined) return [];
    return [{ id, label, href, image: webImage(id), title: credit.title, creator: credit.creator, license: credit.license, licenseUrl: credit.licenseUrl, sourceUrl: credit.sourceUrl, cropped: credit.cropped === true }];
  });
}
