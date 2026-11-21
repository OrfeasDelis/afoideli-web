// The product categories as the menu and the Home page show them: each with its address, the brands the business carries in
// it, and a photograph of a real collection. A category the data has records for takes a photograph read from them, with the
// alternative text the data gives (an Itaca washbasin, the Fantini Nostromo card image, Poetica 6; in the review stage the
// demo's still-life of SensiTerre's tile shapes and Highline's vanity, demo-catalogue.ts); the others take a photograph from the
// brand's own site in public/categories/, fetched by scripts/fetch-category-photos.ts, each with its brand, collection and
// source page in credits.json. These are supplier photographs, review material until their publication rights are confirmed
// (CLAUDE.md 3); they stand in until the client's own photographs replace them. Terrazzo is the system's tile look «Όψη
// terrazzo», shown as an entry of its own because the business carries it as a category (Euval). The alternative text and the
// crop position of the seven brand photographs are kept here, in one place, beside the file each names, the alternative
// text in Greek and in English (round 17: a photograph's description, which names the product it shows, is content, not
// interface; no record holds it yet, and credits.json is written whole by the fetch script).
import type { ImageView } from "@/components/ds/types";
import { getCollection, getProduct, listCollections } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import { contactPath } from "@/lib/content/routes";
import credits from "@/public/categories/credits.json";
import { categoryBrandLine } from "./brands";
import { entryHolds } from "./catalogue-records";
import { demoCategoryPhoto } from "./demo-catalogue";
import { navCategories, promotedSubOf, type NavCategoryId, type SubShown } from "./nav";

export interface CategoryEntry {
  readonly id: string;
  readonly label: string;
  readonly href: string;
  /** The brands the business carries in the category, as the client names them, then those its records add; "" when none. */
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
  terrazzo: {
    alt: {
      el: "Πλάκα terrazzo 83.10 Koren της συλλογής Matheria της Euval, με δείγματα υφάσματος και πέτρας",
      en: "Euval Matheria collection terrazzo slab 83.10 Koren, with fabric and stone samples",
    },
    position: "60% 50%",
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

async function recordHero(slug: string, locale: Locale): Promise<ImageView> {
  return (await getCollection(locale, slug))?.media.hero ?? null;
}

/** The first photograph of a product record's gallery, or null when the record or the file is missing. */
async function productFirstPhoto(slug: string, locale: Locale): Promise<ImageView> {
  return (await getProduct(locale, slug))?.gallery[0] ?? null;
}

/**
 * The card photograph of a category's first collection record, or null: a family the owner added after the brand
 * photographs were chosen (Αξεσουάρ, round 17) shows its own record's.
 */
async function firstRecordCard(id: string, locale: Locale): Promise<ImageView> {
  const first = (await listCollections(locale, { category: id })).items[0];
  return first === undefined ? null : ((await getCollection(locale, first.slug))?.media.card ?? null);
}

/**
 * Each of the data-backed photographs is read from its record; where the record lacks it, the category shows its earlier
 * photograph. Πλακάκια and Έπιπλα μπάνιου show the demo's in the review stage, else their first record's card photograph.
 */
async function photographOf(id: CategoryId, locale: Locale): Promise<ImageView> {
  const demoPhoto = demoCategoryPhoto(id, locale);
  if (demoPhoto !== undefined) return demoPhoto;
  switch (id) {
    case "tiles":
    case "furniture":
      return firstRecordCard(id, locale);
    case "sanitary":
      return (await productFirstPhoto("ceramica-cielo-itaca-round-freestanding-washbasin", locale)) ?? recordHero("ceramica-cielo-itaca", locale);
    case "taps":
      return (await getCollection(locale, "fantini-nostromo"))?.media.card ?? recordHero("zucchetti-octo-x", locale);
    case "kitchens":
      return (await productFirstPhoto("scavolini-poetica-6", locale)) ?? recordHero("scavolini-poetica", locale);
    default:
      return webImage(id, locale) ?? firstRecordCard(id, locale);
  }
}

/**
 * The category list with each category's brands and photograph, in the page's language, as Home, a space and an empty
 * category's «see also» show it (round 17, D-07): the entries that hold something first, in the list's order, then those
 * that hold nothing, each leading to the enquiry form preset for it. Terrazzo, a tile look that the list shows as an entry
 * of its own and that the review of round 17 counted among the categories without a collection (R-20), is kept here as
 * an empty main category is, while the menu and the footer leave it out as an empty sub-category (nav.ts).
 */
export async function categoryEntries(locale: Locale): Promise<readonly CategoryEntry[]> {
  const listed = await Promise.all(navCategories(locale).map(async (entry) => ({ ...entry, held: await entryHolds(entry.id, locale) })));
  const ordered = [...listed.filter((entry) => entry.held), ...listed.filter((entry) => !entry.held)];
  return Promise.all(
    ordered.map(async ({ id, label, href, held }) => ({
      id,
      label,
      href: held ? href : contactPath(locale, { type: "info", category: id }),
      line: await categoryBrandLine(id),
      image: await photographOf(id, locale),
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

/**
 * The photographs of credits.json, in the order of the category list (the credits page prints one entry for each). An entry
 * that is a sub-category the catalogue does not show (an empty Terrazzo, D-07) has no page, and links to the enquiry form
 * preset for it, as Home's tile does.
 */
export function photoSources(locale: Locale, shown: SubShown = () => true): readonly PhotoSource[] {
  return navCategories(locale).flatMap(({ id, label, href }) => {
    const credit = credits.find((entry) => entry.id === id);
    if (credit === undefined) return [];
    const promoted = promotedSubOf(id);
    const page = promoted === undefined || shown(promoted.category, promoted.sub) ? href : contactPath(locale, { type: "info", category: id });
    return [{ id, label, href: page, image: webImage(id, locale), brand: credit.brand, collection: credit.collection, sourceUrl: credit.sourceUrl }];
  });
}
