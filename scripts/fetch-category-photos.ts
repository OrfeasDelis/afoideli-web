// Fetches the photographs of the product categories the supplier data has no photograph for (mirrors, enclosures, radiators,
// shading, wellness, parquet; terrazzo's left when the owner moved terrazzo under Natural materials, round 17, wave 6, whose
// record shows the same Matheria still): one photograph of a real collection from the brand's own site, at the direct image
// address chosen by eye (round 12, task 3), resized to at most 1600px wide (never enlarged) into public/categories/<id>-<collection>.jpg,
// with components/prototype/category-credits.json recording the brand, the collection, the collection's page, the image address and
// the rights of every one: "cleared", naming its source, for a pick the owner has cleared (the six of round 12, on his
// statement of 2026-11-23, round 17, wave 9), else "review", which the production stage does not show (CLAUDE.md 3). Run
// with `npm run fetch:category-photos`; a download that fails is reported and left without an entry, so the category shows
// the system's pending frame.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";
import { OWNER_CATEGORY_PHOTOS_STATEMENT } from "./lib/rights.ts";

const OUT = join(import.meta.dirname, "..", "public", "categories");
/** The credits beside their reader, components/prototype/categories.ts: data, never served from public/ (RD-23). */
const CREDITS = join(import.meta.dirname, "..", "components", "prototype", "category-credits.json");
const USER_AGENT = "AfoiDeliPrototype/1.0 (local review)";
const WIDTH = 1600;
const QUALITY = 82;
const PAUSE_MS = 2500;

interface Pick {
  readonly id: string;
  /** The brand as the site writes it in prose. */
  readonly brand: string;
  readonly collection: string;
  /** The collection's or product's page on the brand's site. */
  readonly sourceUrl: string;
  /** The direct address of the image. */
  readonly imageUrl: string;
  /** Who cleared its rights; a pick the owner has not cleared leaves it out and is listed under review. */
  readonly rightsSource?: string;
}

const PICKS: readonly Pick[] = [
  { id: "mirrors", brand: "Antonio Lupi", collection: "Circus", sourceUrl: "https://www.antoniolupi.it/en/products/mirrors-lamps/circus", imageUrl: "https://www.antoniolupi.it/resources/fullhd/5e6f46da66d10a004db448c8/uploads/2022/4/5/al_showroom_2020_02_13_circus_200_04_1649152683372.jpg", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT },
  { id: "enclosures", brand: "Inda", collection: "Indissima Walk In", sourceUrl: "https://www.inda.net/en/products/shower-enclosures/indissima-walk-in", imageUrl: "https://admin.inda.net//media/1723212678.png", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT },
  { id: "radiators", brand: "Tubes", collection: "Terre", sourceUrl: "https://www.tubesradiatori.com/en/products/terre/", imageUrl: "https://www.tubesradiatori.com/contrib/uploads/TUBES_TERRE_Ph_Omar-Sartor_Terracotta-smaltata-trasparente_LR_02-1.jpg", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT },
  { id: "shading", brand: "Ceràmica Ferrés", collection: "Medes", sourceUrl: "https://ceramicaferres.com/productos/medes/", imageUrl: "https://ceramicaferres.com/wp-content/uploads/2025/11/Medes-Ceramica-Ferres-02.jpg", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT },
  { id: "wellness", brand: "Effe", collection: "Yoku SH", sourceUrl: "https://www.effe.it/en-us/product/yoku-sh/", imageUrl: "https://static.effe.it/website/2021/07/Slider-Yoku-SH-1.jpg", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT },
  { id: "parquet", brand: "Original Parquet", collection: "Foyles", sourceUrl: "https://originalparquet.com/ambientazioni/", imageUrl: "https://originalparquet.com/wp-content/uploads/2025/10/Foyles-natural-oil-1.jpg", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT },
];

interface Credit extends Pick {
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly rights: "review" | "cleared";
  /** The date of the run, YYYY-MM-DD. */
  readonly retrieved: string;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

async function download(url: string): Promise<Buffer> {
  await sleep(PAUSE_MS);
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function fetchOne(pick: Pick, retrieved: string): Promise<Credit> {
  // The file is named by the category and the collection, so a new pick never reuses an address a cache still holds.
  const file = `${pick.id}-${pick.collection.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}.jpg`;
  await sharp(await download(pick.imageUrl)).resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: QUALITY, mozjpeg: true }).toFile(join(OUT, file));
  const { width = 0, height = 0 } = await sharp(join(OUT, file)).metadata();
  // The rights, then their source right after them, as a record's cleared image names it (the digest's order).
  const rights = pick.rightsSource === undefined ? { rights: "review" as const } : { rights: "cleared" as const, rightsSource: pick.rightsSource };
  return { id: pick.id, file, width, height, brand: pick.brand, collection: pick.collection, sourceUrl: pick.sourceUrl, imageUrl: pick.imageUrl, ...rights, retrieved };
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const retrieved = new Date().toISOString().slice(0, 10);
  const credits: Credit[] = [];
  const failed: string[] = [];
  for (const pick of PICKS) {
    try {
      const credit = await fetchOne(pick, retrieved);
      credits.push(credit);
      console.log(`${pick.id}: ${credit.width}x${credit.height}, ${pick.brand} ${pick.collection}`);
    } catch (error) {
      failed.push(pick.id);
      console.error(`${pick.id}: failed, ${error instanceof Error ? error.message : String(error)}`);
    }
  }
  writeFileSync(CREDITS, `${JSON.stringify(credits, null, 2)}\n`);
  if (failed.length > 0) {
    console.error(`Failed: ${failed.join(", ")}`);
    process.exitCode = 1;
  }
}

await main();
