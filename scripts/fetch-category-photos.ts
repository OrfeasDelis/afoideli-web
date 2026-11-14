// Fetches the photographs of the product categories the supplier data has no photograph for (shading, enclosures, mirrors,
// wellness, radiators, parquet, terrazzo): freely licensed images from Openverse and Wikimedia Commons, each chosen by eye,
// resized to 1600px wide into public/categories/, with public/categories/credits.json recording the title, creator, licence
// and source of every one (the CC BY and CC BY-SA licences ask for the credit). They are placeholders for the client's own
// photographs of the materials and products. Run with `npm run fetch:category-photos`.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import sharp from "sharp";

const OUT = join(import.meta.dirname, "..", "public", "categories");
const USER_AGENT = "AfoiDeliPrototype/1.0 (local review)";
const WIDTH = 1600;
const QUALITY = 82;
const PAUSE_MS = 2500;

interface Pick {
  readonly id: string;
  readonly source: "openverse" | "commons";
  /** An Openverse image id, or a Commons file name. */
  readonly ref: string;
  /** The title to credit, when the source gives none. */
  readonly title?: string;
  /** A crop as fractions of the image, when the whole frame would show more than the product. */
  readonly crop?: { readonly left: number; readonly top: number; readonly width: number; readonly height: number };
}

const PICKS: readonly Pick[] = [
  { id: "shading", source: "openverse", ref: "dc1ecb21-03f0-423c-b8fb-f526caabbca4", title: "Venetian blinds on a brick façade" },
  { id: "enclosures", source: "commons", ref: "USVI IMG 5251 - Clean white tiles modern shower with handheld nozzle and glass enclosure neatly arranged toiletries on the wall.jpg" },
  { id: "mirrors", source: "commons", ref: "Modern bathroom design with wooden accents and glass shower enclosure.jpg" },
  { id: "wellness", source: "openverse", ref: "36d55e8c-1dbb-4299-96f1-0c31b43379a5", title: "Heat is sauna room" },
  { id: "radiators", source: "commons", ref: "Bathroom-radiator.jpg", crop: { left: 0, top: 0, width: 0.72, height: 1 } },
  { id: "parquet", source: "openverse", ref: "b9b0a22e-6fef-4a7e-9a85-194ef26f6dc3", title: "Herringbone wood floor texture background" },
  { id: "terrazzo", source: "commons", ref: "Terrazzo Musikverein.jpg" },
];

interface Credit {
  readonly id: string;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly creator: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly sourceUrl: string;
  /** Set only when the file is a crop of the source image: the licences ask that a change is stated. */
  readonly cropped?: true;
}

interface Found {
  readonly url: string;
  readonly title: string;
  readonly creator: string;
  readonly license: string;
  readonly licenseUrl: string;
  readonly sourceUrl: string;
}

const sleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));
const plain = (html: string): string => html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();

async function getJson(url: string): Promise<unknown> {
  await sleep(PAUSE_MS);
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`${url} did not answer with JSON: ${text.slice(0, 80)}`);
  }
}

async function fromOpenverse(id: string): Promise<Found> {
  const json = (await getJson(`https://api.openverse.org/v1/images/${id}/`)) as Record<string, string | null>;
  const license = `${(json.license ?? "").toUpperCase()} ${json.license_version ?? ""}`.trim();
  return {
    url: String(json.url),
    title: plain(json.title ?? id),
    creator: json.creator ?? "",
    license: license.startsWith("CC0") ? "CC0 1.0" : `CC ${license}`,
    licenseUrl: json.license_url ?? "",
    sourceUrl: json.foreign_landing_url ?? "",
  };
}

async function fromCommons(file: string): Promise<Found> {
  const api = "https://commons.wikimedia.org/w/api.php";
  const query = `${api}?action=query&format=json&titles=${encodeURIComponent(`File:${file}`)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=2400`;
  const json = (await getJson(query)) as { query: { pages: Record<string, { imageinfo: { thumburl: string; descriptionurl: string; extmetadata: Record<string, { value: string }> }[] }> } };
  const info = Object.values(json.query.pages)[0]?.imageinfo[0];
  if (info === undefined) throw new Error(`Commons has no file ${file}`);
  const meta = info.extmetadata;
  return {
    url: info.thumburl,
    title: file.replace(/\.[a-z]+$/i, ""),
    creator: plain(meta.Artist?.value ?? ""),
    license: meta.LicenseShortName?.value ?? "",
    licenseUrl: meta.LicenseUrl?.value ?? "",
    sourceUrl: info.descriptionurl,
  };
}

async function download(url: string): Promise<Buffer> {
  await sleep(PAUSE_MS);
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT }, redirect: "follow" });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

async function main(): Promise<void> {
  mkdirSync(OUT, { recursive: true });
  const credits: Credit[] = [];
  for (const pick of PICKS) {
    const found = pick.source === "openverse" ? await fromOpenverse(pick.ref) : await fromCommons(pick.ref);
    let image = sharp(await download(found.url));
    if (pick.crop !== undefined) {
      const { width = 0, height = 0 } = await image.metadata();
      const { crop } = pick;
      image = sharp(await image.extract({ left: Math.round(crop.left * width), top: Math.round(crop.top * height), width: Math.round(crop.width * width), height: Math.round(crop.height * height) }).toBuffer());
    }
    const file = `${pick.id}.jpg`;
    await image.resize({ width: WIDTH, withoutEnlargement: true }).jpeg({ quality: QUALITY, mozjpeg: true }).toFile(join(OUT, file));
    const { width = 0, height = 0 } = await sharp(join(OUT, file)).metadata();
    credits.push({ id: pick.id, file, width, height, title: pick.title ?? found.title, creator: found.creator, license: found.license, licenseUrl: found.licenseUrl, sourceUrl: found.sourceUrl, ...(pick.crop === undefined ? {} : { cropped: true as const }) });
    console.log(`${pick.id}: ${found.license}, ${found.creator || "no creator named"}`);
  }
  writeFileSync(join(OUT, "credits.json"), `${JSON.stringify(credits, null, 2)}\n`);
}

await main();
