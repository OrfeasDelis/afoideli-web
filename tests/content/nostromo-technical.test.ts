// Fantini Nostromo's product records come from the scraped importer (scripts/import-scraped.ts), which cannot run in full
// here: the scraped photographs are not in the checkout, and the records carry hand-set fields the importer does not write
// (S-04's uses, S-03's summaries). Their technical tables, though, are exactly what the importer maps from the scraped
// records: this test holds them to it, so a table changes only through the importer's mapping (round 17, wave 6: the flow-
// rate table prints no norm, written "").
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { FANTINI_NOSTROMO } from "../../scripts/lib/scraped/fantini-nostromo.ts";
import { mapProduct } from "../../scripts/lib/scraped/map-record.ts";
import type { MapContext, ScrapedBrand, ScrapedCollection, ScrapedProduct, SpecLabels } from "../../scripts/lib/scraped/types.ts";

const FOLDER = "scraping/FANTINI/NOSTROMO";
const RECORDS = join(FOLDER, "records");

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const only = (dir: string): string => {
  const [name] = readdirSync(dir).filter((file) => file.endsWith(".json"));
  if (name === undefined) throw new Error(`no record in ${dir}`);
  return join(dir, name);
};

const brand = readJson<ScrapedBrand>(only(join(RECORDS, "brand")));
const collection = readJson<ScrapedCollection>(only(join(RECORDS, "collection")));
const categories = readJson<readonly { readonly id: string; readonly specs: readonly { key: string; el: string; en: string }[] }[]>("scraping/schemas/categories.json");
const specLabels: SpecLabels = Object.fromEntries((categories.find((entry) => entry.id === collection.category)?.specs ?? []).map((spec) => [spec.key, { el: spec.el, en: spec.en }]));
const context: MapContext = { copy: FANTINI_NOSTROMO, folder: FOLDER, brandLegal: brand.legal, specLabels };

const products = readdirSync(join(RECORDS, "product"))
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => readJson<ScrapedProduct>(join(RECORDS, "product", name)));
const withTable = products.filter((product) => product.technical !== null && product.technical !== undefined);

describe("Nostromo's technical tables", () => {
  it("are on 26 products", () => {
    expect(withTable).toHaveLength(26);
  });

  it.each(withTable.map((product) => [product.slug, product] as const))("of %s are the importer's mapping of its scraped record", (slug, product) => {
    const record = readJson<{ readonly technical?: unknown }>(join("content/products", `${slug}.json`));

    expect(record.technical).toEqual(mapProduct(product, context).technical);
  });

  it("print no norm, so every row is stored \"\"", () => {
    const norms = withTable.flatMap((product) => (readJson<{ technical: { rows: { norm: string | null }[] } }>(join("content/products", `${product.slug}.json`)).technical.rows ?? []).map((row) => row.norm));

    expect(new Set(norms)).toEqual(new Set([""]));
  });
});
