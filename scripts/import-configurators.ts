// Turns the supplier data collected in "product configurators/" into the prototype's own product data, written to
// prototype-data/: the listing cards for Μπαταρίες and Είδη υγιεινής, and the graph of each configurator (Zucchetti
// Octo X, Cielo Itaca). The raw files are only read. Greek copy, local image paths and finish names come from the draft
// records the folder already holds (drafts/content), which are in the seed's record shape; structure, codes and
// availability come from the raw data. Nothing is invented: a code is copied as the supplier prints it, a function or
// an installation is taken from the supplier's own category or listing words, and every record keeps its source URL.
// Usage: node scripts/import-configurators.ts   (writes prototype-data/*.json; exits 1 when a check fails)
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { imageSize } from "../lib/content/sources/image-size.ts";

const ROOT = join(import.meta.dirname, "..");
const SRC = join(ROOT, "product configurators");
const OUT = join(ROOT, "prototype-data");

export interface L { readonly el: string; readonly en: string }
export interface ImageOut { readonly src: string; readonly width: number; readonly height: number; readonly alt: L }

// ---------------------------------------------------------------- inputs

interface DraftImage { src: string; width: number; height: number; alt: L; caption?: L }
interface DraftFinish { id: string; name: string | L; swatch: string | null; note?: string | L; image?: number }
interface DraftDownload { label: L; type: string; sizeBytes: number | null; languages: string[]; source: string; status: string; file: string | null }
interface DraftRecord {
  slug: string; name: string; type: L; summary: L; category: string | null; collection: string | null;
  finishes: DraftFinish[]; gallery: DraftImage[]; downloads: DraftDownload[]; sources: { url?: string }[]; flags?: string[];
  media?: { card?: DraftImage };
}
interface RawZucchettiItem {
  slug: string; uniqueCode: string; url: string; category: string; series: string; listingName: string; description: string[]; finishCodes: string[];
}
interface RawVariant { sku: string; finishCode: string; variantStatus: boolean; mainImage: unknown }
interface RawCieloFinish { name: string; code: string; swatch: string }
interface RawCieloProduct {
  id: number; url: string; name: string; category: string; subcategory: string; descriptionLines: string[];
  dimensions: string[]; articleCodes: string[]; finishGroups: { group: string; finishes: RawCieloFinish[] }[];
}

function readJson<T>(path: string): T {
  return JSON.parse(readFileSync(path, "utf8")) as T;
}

const text = (value: string | L): L => (typeof value === "string" ? { el: value, en: value } : value);
/** The record of a Zucchetti item is keyed by the supplier code without its finish: ZAF120.X is zucchetti-zaf120. */
const recordKey = (item: { uniqueCode: string }): string => `zucchetti-${(item.uniqueCode.split(".")[0] ?? "").toLowerCase()}`;
const slugify = (value: string): string => value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const basename = (url: string): string => url.split("?")[0]?.split("/").pop() ?? url;

function loadRecords(): ReadonlyMap<string, DraftRecord> {
  const dir = join(SRC, "drafts", "content", "products");
  return new Map(readdirSync(dir).filter((n) => n.endsWith(".json")).map((n) => {
    const record = readJson<DraftRecord>(join(dir, n));
    return [record.slug, record] as const;
  }));
}

function image(record: DraftImage | undefined): ImageOut | null {
  if (record === undefined || !existsSync(join(ROOT, "public", record.src))) return null;
  return { src: record.src, width: record.width, height: record.height, alt: record.alt };
}

export interface SwatchOut { readonly src: string; readonly width: number; readonly height: number }

/** A swatch with its pixel size read from the local file, or null when the file or its size is missing. */
function swatch(src: string | null): SwatchOut | null {
  if (src === null || !existsSync(join(ROOT, "public", src))) return null;
  const size = imageSize(readFileSync(join(ROOT, "public", src)));
  return size === null ? null : { src, width: size.width, height: size.height };
}

function need<T>(value: T | undefined, what: string): T {
  if (value === undefined) throw new Error(`Import: missing ${what}`);
  return value;
}

// ---------------------------------------------------------------- Zucchetti

const FUNCTIONS: Readonly<Record<string, { id: string; label: L }>> = {
  Basin: { id: "basin", label: { el: "Νιπτήρας", en: "Basin" } },
  Bidet: { id: "bidet", label: { el: "Μπιντέ", en: "Bidet" } },
  "Shower and Bath-tub": { id: "shower-bath", label: { el: "Ντους και μπανιέρα", en: "Shower and bath" } },
};

/** An installation is only the one the supplier's own listing words state. */
function installations(listingName: string): { id: string; label: L }[] {
  const found: { id: string; label: L }[] = [];
  if (/built-in/i.test(listingName)) found.push({ id: "built-in", label: { el: "Εντοιχιζόμενη", en: "Built-in" } });
  const holes = /(\d) hole/i.exec(listingName);
  if (holes?.[1]) found.push({ id: `holes-${holes[1]}`, label: { el: `${holes[1]} οπών`, en: `${holes[1]} hole` } });
  if (/wall valve/i.test(listingName)) found.push({ id: "wall", label: { el: "Επιτοίχια", en: "Wall" } });
  if (/deck-mounted/i.test(listingName)) found.push({ id: "deck", label: { el: "Επιτραπέζιο στόμιο", en: "Deck-mounted spout" } });
  return found;
}

interface ScopeRule { test: RegExp; kind: "included" | "separate" | "combine"; label: (m: RegExpExecArray) => L }
const DIVERTERS: Readonly<Record<string, string>> = { automatic: "αυτόματος", "push-button": "με πλήκτρο", "2 way rotation": "2 διόδων, περιστρεφόμενος" };
const COMBINE: Readonly<Record<string, string>> = {
  "built-in single lever shower mixer": "εντοιχιζόμενο μίκτη ντους μίας λαβής",
  "built-in 2 handle shower mixer": "εντοιχιζόμενο μίκτη ντους δύο λαβών",
};
/** What the supplier's description says is part of the product, or is not, as explicit phrases and nothing else. */
const SCOPE_RULES: readonly ScopeRule[] = [
  { test: /\baerator\b/i, kind: "included", label: () => ({ el: "Αερατέρ", en: "Aerator" }) },
  { test: /flexible tails/i, kind: "included", label: () => ({ el: "Εύκαμπτες συνδέσεις", en: "Flexible tails" }) },
  { test: /(\d+) mm flexible hose/i, kind: "included", label: (m) => ({ el: `Εύκαμπτος σωλήνας ${m[1]} mm`, en: `${m[1]} mm flexible hose` }) },
  { test: /pull-out handshower (Z\d+\.X)/i, kind: "included", label: (m) => ({ el: `Ανασυρόμενο τηλέφωνο ντους ${m[1]}`, en: `Pull-out handshower ${m[1]}` }) },
  { test: /shut-off handshower/i, kind: "included", label: () => ({ el: "Τηλέφωνο ντους με διακόπτη", en: "Shut-off handshower" }) },
  { test: /handshower support/i, kind: "included", label: () => ({ el: "Στήριγμα τηλεφώνου ντους", en: "Handshower support" }) },
  { test: /with (automatic|push-button|2 way rotation) diverter/i, kind: "included", label: (m) => ({ el: `Εκτροπέας: ${DIVERTERS[m[1] ?? ""] ?? ""}`, en: `Diverter: ${m[1]}` }) },
  { test: /with (\d) stop valves/i, kind: "included", label: (m) => ({ el: `${m[1]} βαλβίδες διακοπής`, en: `${m[1]} stop valves` }) },
  { test: /with stop valve\./i, kind: "included", label: () => ({ el: "Βαλβίδα διακοπής", en: "Stop valve" }) },
  { test: /without pop-up waste/i, kind: "separate", label: () => ({ el: "Βαλβίδα εκκένωσης (pop-up)", en: "Pop-up waste" }) },
  {
    test: /To be combined to a (built-in single lever shower mixer|built-in 2 handle shower mixer)/i,
    kind: "combine",
    label: (m) => ({ el: `Συνδυάζεται με ${COMBINE[m[1] ?? ""] ?? ""}`, en: `To be combined with a ${m[1]}` }),
  },
];

export interface Scope { included: L[]; separate: L[]; combine: L[] }

export function scopeOf(description: readonly string[]): Scope {
  const joined = description.join(" ");
  const scope: Scope = { included: [], separate: [], combine: [] };
  for (const rule of SCOPE_RULES) {
    const match = rule.test.exec(joined);
    if (match) scope[rule.kind].push(rule.label(match));
  }
  return scope;
}

interface OctoModel {
  code: string; slug: string; sourceUrl: string; summary: L; scope: Scope; downloads: DraftDownload[];
  variants: { finish: string; sku: string; image: ImageOut | null }[];
}
interface OctoGroup { id: string; function: { id: string; label: L }; label: L; installations: { id: string; label: L }[]; models: OctoModel[] }

function buildOctoX(records: ReadonlyMap<string, DraftRecord>, items: readonly RawZucchettiItem[], variantsBySlug: ReadonlyMap<string, readonly RawVariant[]>) {
  const groups = new Map<string, OctoGroup>();
  let finishes: { id: string; code: string; name: L; swatch: SwatchOut | null }[] = [];
  for (const item of items.filter((i) => i.series === "Octo X")) {
    const record = need(records.get(recordKey(item)), `record for ${item.slug}`);
    const raw = need(variantsBySlug.get(item.slug), `variants for ${item.slug}`);
    const variants = item.finishCodes.map((code) => {
      const variant = need(raw.find((v) => v.finishCode === code && v.variantStatus), `offered variant ${item.slug} ${code}`);
      const finish = need(record.finishes.find((f) => f.id === code.toLowerCase()), `finish ${code} of ${record.slug}`);
      return { finish: finish.id, sku: variant.sku, image: image(finish.image === undefined ? undefined : record.gallery[finish.image]) };
    });
    if (finishes.length === 0) {
      finishes = item.finishCodes.map((code) => {
        const finish = need(record.finishes.find((f) => f.id === code.toLowerCase()), `finish ${code}`);
        return { id: finish.id, code, name: text(finish.name), swatch: swatch(finish.swatch) };
      });
    }
    const id = slugify(item.listingName);
    const group = groups.get(id) ?? { id, function: need(FUNCTIONS[item.category], `function of ${item.category}`), label: record.type, installations: installations(item.listingName), models: [] };
    group.models.push({ code: record.name, slug: record.slug, sourceUrl: item.url, summary: record.summary, scope: scopeOf(item.description), downloads: record.downloads, variants });
    groups.set(id, group);
  }
  return { finishes, groups: [...groups.values()] };
}

function buildZucchettiCatalogue(records: ReadonlyMap<string, DraftRecord>, items: readonly RawZucchettiItem[]) {
  return items.flatMap((item) => {
    const record = need(records.get(recordKey(item)), `record for ${item.slug}`);
    const fn = FUNCTIONS[item.category];
    if (record.category !== "taps" || fn === undefined) return [];
    return [{
      id: record.slug, slug: record.slug, brand: "zucchetti", code: record.name, series: item.series, type: record.type,
      function: fn, installations: installations(item.listingName),
      finishes: record.finishes.map((f) => ({ id: f.id, name: text(f.name) })),
      image: image(record.media?.card), sourceUrl: item.url, flagged: (record.flags?.length ?? 0) > 0,
    }];
  });
}

// ---------------------------------------------------------------- Cielo

const SUBS: Readonly<Record<string, string>> = { washbasins: "washbasins", "toilets and bidets": "wc" };
const CIELO_INSTALLATION: Readonly<Record<string, { id: string; label: L }>> = {
  "on-top washbasins": { id: "on-top", label: { el: "Επικαθήμενος", en: "On-top" } },
  "freestanding washbasins": { id: "freestanding", label: { el: "Ελεύθερος", en: "Freestanding" } },
  "washbasins with cabinets/frameworks": { id: "with-cabinet", label: { el: "Με έπιπλο", en: "With cabinet" } },
  "floor mounted wc & bidet": { id: "floor", label: { el: "Επιδαπέδιο", en: "Floor-mounted" } },
  "wall hung wc & bidet": { id: "wall-hung", label: { el: "Αιωρούμενο", en: "Wall-hung" } },
};

function cieloFunction(name: string): { id: string; label: L } {
  if (/washbasin/i.test(name)) return { id: "washbasin", label: { el: "Νιπτήρας", en: "Washbasin" } };
  if (/bidet/i.test(name)) return { id: "bidet", label: { el: "Μπιντέ", en: "Bidet" } };
  return { id: "wc", label: { el: "Λεκάνη", en: "WC" } };
}

function buildCieloCatalogue(records: ReadonlyMap<string, DraftRecord>) {
  const raw = readJson<{ products: RawCieloProduct[] }>(join(SRC, "data", "cielo-itaca.json")).products;
  return raw.flatMap((product) => {
    const record = [...records.values()].find((r) => r.sources.some((s) => s.url === product.url));
    const sub = SUBS[product.category];
    if (record === undefined || record.category !== "sanitary" || sub === undefined) return [];
    return [{
      id: record.slug, slug: record.slug, brand: "ceramica-cielo", code: record.name, type: record.type, sub,
      function: cieloFunction(product.name), installations: [need(CIELO_INSTALLATION[product.subcategory.replace("||", "/")], `installation of ${product.subcategory}`)],
      image: image(record.media?.card), sourceUrl: product.url, flagged: (record.flags?.length ?? 0) > 0,
    }];
  });
}

// ---------------------------------------------------------------- Itaca

const FINISH_GROUPS: Readonly<Record<string, { id: string; label: L }>> = {
  "Essential colors": { id: "ceramic", label: { el: "Χρώματα κεραμικού", en: "Ceramic colours" } },
  "LE ACQUE DI CIELO": { id: "ceramic", label: { el: "Χρώματα κεραμικού", en: "Ceramic colours" } },
  "LE TERRE DI CIELO": { id: "ceramic", label: { el: "Χρώματα κεραμικού", en: "Ceramic colours" } },
  "Ceramic washbasin finishes": { id: "ceramic", label: { el: "Χρώματα κεραμικού", en: "Ceramic colours" } },
  "Laquered cabinet finishes": { id: "lacquer", label: { el: "Λακαρισμένο έπιπλο", en: "Lacquered cabinet" } },
  "Lacquered finishes": { id: "fitting", label: { el: "Λακαρισμένο εξάρτημα", en: "Lacquered fitting" } },
  "Wooden cabinet finishes": { id: "wood", label: { el: "Ξύλινο έπιπλο", en: "Wooden cabinet" } },
};

interface ItacaFinish { id: string; code: string; name: L; swatch: SwatchOut | null; image: ImageOut | null }
interface ItacaProduct {
  id: string; slug: string; name: L; type: L; dimensions: string; articleCodes: string[]; sourceUrl: string;
  finishGroups: { id: string; label: L; finishes: ItacaFinish[] }[];
  gallery: ImageOut[]; image: ImageOut | null; downloads: DraftDownload[];
}

function itacaProduct(raw: RawCieloProduct, record: DraftRecord): ItacaProduct {
  // A swatch can appear in two lists of one product (a ceramic colour and a lacquer), so a finish is found by its list too.
  const family = (id: string): string => (/wooden/.test(id) ? "wood" : /lacquer/.test(id) ? "lacquer" : "ceramic");
  const bySwatch = new Map(record.finishes.map((f) => [`${family(f.id)}|${f.swatch ? basename(f.swatch) : ""}`, f] as const));
  const groups = new Map<string, { id: string; label: L; finishes: ItacaFinish[] }>();
  for (const rawGroup of raw.finishGroups) {
    const meta = need(FINISH_GROUPS[rawGroup.group], `finish group ${rawGroup.group}`);
    const group = groups.get(meta.id) ?? { id: meta.id, label: meta.label, finishes: [] };
    for (const finish of rawGroup.finishes) {
      const draft = need(bySwatch.get(`${meta.id === "fitting" ? "lacquer" : meta.id}|${basename(finish.swatch)}`), `draft finish for ${meta.id} ${finish.swatch}`);
      group.finishes.push({
        id: `${meta.id}-${finish.code.toLowerCase()}`, code: finish.code, name: text(draft.name), swatch: swatch(draft.swatch),
        image: image(draft.image === undefined ? undefined : record.gallery[draft.image]),
      });
    }
    groups.set(meta.id, group);
  }
  return {
    id: String(raw.id), slug: record.slug, name: { el: record.type.el, en: raw.name }, type: record.type,
    dimensions: raw.dimensions.join("; "), articleCodes: raw.articleCodes.map((c) => c.replace("wito", "with")), sourceUrl: raw.url,
    finishGroups: [...groups.values()], gallery: record.gallery.map((g) => image(g)).filter((g): g is ImageOut => g !== null),
    image: image(record.media?.card), downloads: record.downloads,
  };
}

/** The floor module's four code pairs, read from the supplier's lines: «left» / «right», then «art. A / B» and «art. C / D (no tap hole)». */
export function moduleCodes(lines: readonly string[]): Record<string, string[]> {
  const table: Record<string, string[]> = {};
  let side = "";
  for (const line of lines) {
    if (line === "left" || line === "right") side = line;
    const art = /^art\. (.+)$/.exec(line);
    if (art?.[1] && side) table[`${side}|${/no tap hole/.test(art[1]) ? "without" : "with"}`] = art[1].replace(/\(.*\)/, "").split("/").map((c) => c.trim());
  }
  return table;
}

function buildItaca(records: ReadonlyMap<string, DraftRecord>) {
  const data = readJson<{ collection: { name: string; designer: string; textLines: string[]; configuratorUrl: string }; products: RawCieloProduct[] }>(join(SRC, "data", "cielo-itaca.json"));
  const rawById = new Map(data.products.map((p) => [String(p.id), p] as const));
  const products: Record<string, ItacaProduct> = {};
  for (const [id, slug] of Object.entries(ITACA_SLUGS)) {
    products[id] = itacaProduct(need(rawById.get(id), `raw product ${id}`), need(records.get(slug), `record ${slug}`));
  }
  const oval = need(rawById.get("343"), "raw 343");
  const module40 = need(rawById.get("383"), "raw 383");
  const ovalCodes = oval.articleCodes.map((c) => c.replace("wito", "with"));
  return {
    collection: { id: "ceramica-cielo-itaca", name: data.collection.name, designer: data.collection.designer, sourceUrl: need(rawById.get("343"), "raw").url.replace(/\/products\/.*/, "/collections/itaca/42"), configuratorNotFetched: data.collection.configuratorUrl },
    products,
    variants: {
      "343": { overflow: { without: [need(ovalCodes[0], "ITLAO")], with: [need(oval.articleCodes[1]?.split(" ")[0], "ITLAOTR")] } },
      "383": moduleCodes(module40.descriptionLines),
    },
    symmetricalCodes: need(rawById.get("382"), "raw 382").articleCodes,
  };
}

/** Raw product id to its record: the washbasins, their cabinets and the oval's fitting, which the configurator reads. */
const ITACA_SLUGS: Readonly<Record<string, string>> = {
  "343": "ceramica-cielo-itaca-oval-washbasin", "344": "ceramica-cielo-itaca-pedestal-washbasin", "345": "ceramica-cielo-itaca-round-freestanding-washbasin",
  "350": "ceramica-cielo-itaca-washbasin-floor-cabinet-90", "352": "ceramica-cielo-itaca-washbasin-floor-cabinet-128",
  "351": "ceramica-cielo-itaca-washbasin-suspended-cabinet-90", "353": "ceramica-cielo-itaca-washbasin-suspended-cabinet-128",
  "354": "ceramica-cielo-itaca-washbasin-central-floor-cabinet", "382": "ceramica-cielo-itaca-washbasin-symmetrical-cabinet",
  "383": "ceramica-cielo-itaca-floor-module-40", "355": "ceramica-cielo-itaca-fitting-oval-washbasin",
};

// ---------------------------------------------------------------- run

function write(name: string, value: unknown): void {
  mkdirSync(OUT, { recursive: true });
  writeFileSync(join(OUT, name), `${JSON.stringify(value, null, 2)}\n`);
}

export function main(): number {
  if (!existsSync(join(SRC, "data", "zucchetti-octo-x.json"))) {
    console.error('import: "product configurators/data" is missing.');
    return 1;
  }
  const records = loadRecords();
  const octo = readJson<{ collection: { name: string; designer: string }; products: RawZucchettiItem[] }>(join(SRC, "data", "zucchetti-octo-x.json"));
  const variants = readJson<{ products: { slug: string; variants: RawVariant[] }[] }>(join(SRC, "data", "zucchetti-variants.json"));
  const variantsBySlug = new Map(variants.products.map((p) => [p.slug, p.variants] as const));
  const octoX = buildOctoX(records, octo.products, variantsBySlug);
  write("octo-x.json", {
    collection: { id: "zucchetti-octo-x", name: octo.collection.name, designer: octo.collection.designer, sourceUrl: "https://www.zucchettidesign.it/en/zucchetti/octo-x" },
    ...octoX,
  });
  write("catalogue.json", { zucchetti: buildZucchettiCatalogue(records, octo.products), cielo: buildCieloCatalogue(records) });
  write("itaca.json", buildItaca(records));
  console.log(`import: ${octoX.groups.length} Octo X groups, ${octoX.groups.reduce((n, g) => n + g.models.length, 0)} models; catalogue and Itaca written to prototype-data/.`);
  return 0;
}

if (process.argv[1] && import.meta.url === new URL(`file:///${process.argv[1].replace(/\\/g, "/")}`).href) {
  process.exitCode = main();
}
