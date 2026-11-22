// The product categories as the menu and the Home page show them: each with its address, the brands of the collections it
// lists (brands.ts, BR-04), and a photograph. A category that holds records at this stage shows its own first record's photograph (round 17,
// wave 8, CN-04, the owner's answer of 2026-11-22), with the alternative text the record gives: the card photograph of its
// first collection, else of its first product, whose rights the record states as cleared, in the listings' order read in
// Greek (lib/content's getCategoryPhotograph). That order is each record's own `order`, then its name, then its id, so a
// new collection takes a tile only by coming first on its category's page, never with a photograph that has no file or
// uncleared rights, and the owner can pin a tile by giving a collection the first `order`. A category that holds nothing
// shows a photograph from the brand's own site in public/categories/ (round 12), fetched by
// scripts/fetch-category-photos.ts, each with its brand, collection and source page in category-credits.json. These are supplier
// photographs whose rights category-credits.json records as under review: the review stage shows them, as it shows everything under
// review, and the production stage shows one only once category-credits.json records its rights as cleared (until then the tile is
// the design's dark ground with the category's name). Terrazzo was an entry of its own until the owner moved it under
// Natural materials (round 17, wave 6), so its brand photograph is gone. The alternative text and the crop position of the
// six brand photographs are kept here, in one place, beside the file each names, the alternative text in Greek and in
// English (round 17: a photograph's description, which names the product it shows, is content, not interface; no record
// holds it yet, and category-credits.json is written whole by the fetch script).
import type { ImageView } from "@/components/ds/types";
import { getCategoryPhotograph, getStage } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { contactPath } from "@/lib/content/routes";
import credits from "./category-credits.json";
import { categoryBrandLine } from "./brands";
import { categoryHolds } from "./catalogue-records";
import { navCategories, type NavCategoryId } from "./nav";

export interface CategoryEntry {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  /** The brands of the collections the category lists at this stage, in the brand list's order; "" when none (BR-04). */
  readonly line: string;
  /** What the category shows, or null for the system's missing-image placeholder. */
  readonly image: ImageView;
}

/** The entries are nav.ts's category list (the menu, the mobile navigation, the footer and Home read the same one; D-07 orders Home's). */
export type CategoryId = NavCategoryId;

/** What each brand photograph shows, for its alternative text in each language, and where its crop sits in a frame. */
const WEB_PHOTOS: Readonly<Partial<Record<CategoryId, { readonly alt: Readonly<Record<Locale, string>>; readonly position: string }>>> = {
  mirrors: {
    alt: {
      el: "Στρογγυλός καθρέπτης Circus της Antonio Lupi με περιμετρικό φωτισμό, πίσω από επιδαπέδιο νιπτήρα",
      en: "Antonio Lupi Circus round mirror with lighting around its edge, behind a floor-standing washbasin",
    },
    position: "50% 50%",
  },
  enclosures: {
    alt: {
      el: "Διαχωριστικό ντους Indissima Walk In της Inda από διάφανο γυαλί, σε ντους με επένδυση όψης terrazzo",
      en: "Inda Indissima Walk In shower screen in clear glass, in a shower clad in a terrazzo look",
    },
    position: "60% 50%",
  },
  radiators: {
    alt: {
      el: "Κάθετο θερμαντικό σώμα Terre της Tubes σε απόχρωση τερακότα, σε τοίχο στο χρώμα της άμμου",
      en: "Tubes Terre vertical radiator in a terracotta shade, on a sand-coloured wall",
    },
    position: "60% 42%",
  },
  shading: {
    alt: {
      el: "Κεραμικά στοιχεία celosía Medes της Ceràmica Ferrés σε κόκκινο και ανοιχτό πηλό, σε γκρι φόντο",
      en: "Ceràmica Ferrés Medes ceramic celosía blocks in red and light clay, on a grey ground",
    },
    position: "45% 50%",
  },
  wellness: {
    alt: { el: "Σάουνα και χαμάμ Yoku SH της Effe: ξύλινη καμπίνα με γυάλινη πρόσοψη", en: "Effe Yoku SH sauna and hammam: a timber cabin with a glass front" },
    position: "55% 60%",
  },
  parquet: {
    alt: { el: "Ξύλινο δάπεδο Foyles της Original Parquet, με γυάλινη καράφα και ποτήρι", en: "Original Parquet Foyles wooden floor, with a glass carafe and a glass" },
    position: "35% 35%",
  },
};

/** A brand photograph of credits.json in a language; null (the pending frame) when the category has no entry or no alternative text. */
function webImage(id: CategoryId, locale: Locale): ImageView {
  const credit = credits.find((entry) => entry.id === id);
  const photo = WEB_PHOTOS[id];
  if (credit === undefined || photo === undefined) return null;
  return { src: `/categories/${credit.file}`, width: credit.width, height: credit.height, alt: photo.alt[locale], position: photo.position };
}

/**
 * A category's photograph: a category that holds records shows its own first record's (getCategoryPhotograph); one that
 * holds nothing its round 12 photograph, at the production stage only once credits.json records its rights as cleared.
 */
async function photographOf(id: CategoryId, locale: Locale, held: boolean): Promise<ImageView> {
  if (held) return getCategoryPhotograph(locale, id);
  const credit = credits.find((entry) => entry.id === id);
  return credit !== undefined && getStage() === "production" && credit.rights !== "cleared" ? null : webImage(id, locale);
}

/**
 * The category list with each category's brands and photograph, in the page's language, as Home, a space and an empty
 * category's «see also» show it (round 17, D-07): the entries that hold something first, in the list's order, then those
 * that hold nothing, each leading to the enquiry form preset for it.
 */
export async function categoryEntries(locale: Locale): Promise<readonly CategoryEntry[]> {
  const listed = await Promise.all(navCategories(locale).map(async (entry) => ({ ...entry, held: await categoryHolds(entry.id, locale) })));
  const ordered = [...listed.filter((entry) => entry.held), ...listed.filter((entry) => !entry.held)];
  return Promise.all(
    ordered.map(async ({ id, label, href, held }) => ({
      id,
      label,
      href: held ? href : contactPath(locale, { type: "info", category: id }),
      line: await categoryBrandLine(id),
      image: await photographOf(id, locale, held),
    })),
  );
}

/** One category's entry, with its photograph and brands; undefined for an id the list lacks. */
export async function categoryEntry(id: string, locale: Locale): Promise<CategoryEntry | undefined> {
  return (await categoryEntries(locale)).find((entry) => entry.id === id);
}

export interface PhotoCredit {
  readonly brand: string;
  readonly collection: string;
  /** The collection's (or product's) page on the brand's site. */
  readonly href: string;
}

/** The credit under a brand photograph: the brand, the collection and the source page; null for a category whose photograph is not in credits.json. */
export function photoCredit(id: string): PhotoCredit | null {
  const credit = credits.find((entry) => entry.id === id);
  return credit === undefined ? null : { brand: credit.brand, collection: credit.collection, href: credit.sourceUrl };
}

/** The credit under an entry's photograph: its brand photograph's, only while the entry shows that photograph (wave 8). */
export function entryPhotoCredit(entry: CategoryEntry | undefined): PhotoCredit | null {
  const credit = entry === undefined ? undefined : credits.find((item) => item.id === entry.id);
  return entry === undefined || credit === undefined || entry.image?.src !== `/categories/${credit.file}` ? null : photoCredit(entry.id);
}

/** One brand photograph with everything the credits page prints of it, each value a field of credits.json. */
export interface PhotoSource {
  readonly id: CategoryId;
  /** The category it shows, and that category's page. */
  readonly label: string;
  readonly href: string;
  readonly image: ImageView;
  readonly brand: string;
  readonly collection: string;
  /** The collection's or product's page on the brand's site. */
  readonly sourceUrl: string;
}

/** The photographs of credits.json, in the order of the category list (the credits page prints one entry for each), each linking its category's page. */
export function photoSources(locale: Locale): readonly PhotoSource[] {
  return navCategories(locale).flatMap(({ id, label, href }) => {
    const credit = credits.find((entry) => entry.id === id);
    if (credit === undefined) return [];
    return [{ id, label, href, image: webImage(id, locale), brand: credit.brand, collection: credit.collection, sourceUrl: credit.sourceUrl }];
  });
}
