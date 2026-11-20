// The product categories as the menu and the Home page show them: each with its address, the brands the business carries in
// it, and a photograph of a real collection. A category the data has records for takes a photograph read from them through
// the adapters, with the alternative text the data gives (a still-life of SensiTerre's tile shapes, an Itaca washbasin, the
// Fantini Nostromo card image, Highline's vanity with open shelves, Poetica 6); the others take a photograph from the
// brand's own site in public/categories/, fetched by scripts/fetch-category-photos.ts, each with its brand, collection and
// source page in credits.json. These are supplier photographs, review material until their publication rights are confirmed
// (CLAUDE.md 3); they stand in until the client's own photographs replace them. Terrazzo is the system's tile look «Όψη
// terrazzo», shown as an entry of its own because the business carries it as a category (Euval). The alternative text and the
// crop position of the seven brand photographs are kept here, in one place, beside the file each names, the alternative
// text in Greek and in English (round 17: a photograph's description, which names the product it shows, is content, not
// interface; no record holds it yet, and credits.json is written whole by the fetch script).
import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import type { ImageView } from "@/components/ds/types";
import { getCollection, getProduct, listCollections } from "@/lib/content";
import type { Locale } from "@/lib/content/constants";
import credits from "@/public/categories/credits.json";
import { CATEGORY_BRAND_LINES } from "./category-brands";
import { navCategories, type NavCategoryId } from "./nav";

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

function demoPhoto(photo: { readonly src: string; readonly alt: { readonly el: string; readonly en: string } }, locale: Locale, position?: string): ImageView {
  return demoImage(photo.src, localize(photo.alt, locale), position);
}

async function recordHero(slug: string, locale: Locale): Promise<ImageView> {
  return (await getCollection(locale, slug))?.media.hero ?? null;
}

/** The first photograph of a product record's gallery, or null when the record or the file is missing. */
async function productFirstPhoto(slug: string, locale: Locale): Promise<ImageView> {
  return (await getProduct(locale, slug))?.gallery[0] ?? null;
}

/** The photograph of the demo model Highline at a position of its gallery, or null. */
function highlinePhoto(index: number, locale: Locale): ImageView {
  const model = demo.models.find((entry) => entry.id === "highline" && "gallery" in entry);
  const photo = model !== undefined && "gallery" in model ? model.gallery?.[index] : undefined;
  return photo === undefined ? null : demoPhoto(photo, locale);
}

/**
 * The card photograph of a category's first collection record, or null: a family the owner added after the brand
 * photographs were chosen (Αξεσουάρ, round 17) shows its own record's.
 */
async function firstRecordCard(id: string, locale: Locale): Promise<ImageView> {
  const first = (await listCollections(locale, { category: id })).items[0];
  return first === undefined ? null : ((await getCollection(locale, first.slug))?.media.card ?? null);
}

/** Each of the five data-backed photographs is read from its record; where the record lacks it, the category shows its earlier photograph. */
async function photographOf(id: CategoryId, locale: Locale): Promise<ImageView> {
  switch (id) {
    case "tiles": {
      const sensiTerre = demo.collections.find((entry) => entry.id === "sensiterre")?.media.configurations;
      const hero = demo.collections.find((entry) => entry.id === "pierre-vive")?.media.hero;
      if (sensiTerre !== undefined) return demoPhoto(sensiTerre, locale);
      return hero === undefined || hero === null ? null : demoPhoto(hero, locale, "50% 62%");
    }
    case "sanitary":
      return (await productFirstPhoto("ceramica-cielo-itaca-round-freestanding-washbasin", locale)) ?? recordHero("ceramica-cielo-itaca", locale);
    case "taps":
      return (await getCollection(locale, "fantini-nostromo"))?.media.card ?? recordHero("zucchetti-octo-x", locale);
    case "furniture":
      return highlinePhoto(3, locale) ?? highlinePhoto(0, locale);
    case "kitchens":
      return (await productFirstPhoto("scavolini-poetica-6", locale)) ?? demoPhoto(demo.kitchen.media.hero, locale, "50% 62%");
    default:
      return webImage(id, locale) ?? firstRecordCard(id, locale);
  }
}

/** The category list with each category's brands and photograph, in the page's language. */
export async function categoryEntries(locale: Locale): Promise<readonly CategoryEntry[]> {
  return Promise.all(
    navCategories(locale).map(async ({ id, label, href }) => ({ id, label, href, line: CATEGORY_BRAND_LINES[id] ?? "", image: await photographOf(id, locale) })),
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

/** The photographs of credits.json, in the order of the category list (the credits page prints one entry for each). */
export function photoSources(locale: Locale): readonly PhotoSource[] {
  return navCategories(locale).flatMap(({ id, label, href }) => {
    const credit = credits.find((entry) => entry.id === id);
    if (credit === undefined) return [];
    return [{ id, label, href, image: webImage(id, locale), brand: credit.brand, collection: credit.collection, sourceUrl: credit.sourceUrl }];
  });
}
