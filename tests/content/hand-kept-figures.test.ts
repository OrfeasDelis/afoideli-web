// A maker's figures are shown exactly as printed, decimal mark included, in both languages, by the owner's decision.
// The collections no sidecar digests are kept by hand (tests/content/hand-kept.ts), so no digest run holds them to the
// print: where their sources name the collector's folder whose data they were made from
// (scraping/<BRAND>/<COLLECTION>/data), every decimal figure their records show is printed so in that data, its mark
// included, and a pressure and flow-rate table is the product details sheet's table, the same on the pages of both
// languages. The subjects are read from the files, never named.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { slugify } from "../../scripts/lib/digest/names.ts";
import { collectorFolder, handKeptCollections, recordsOf } from "./hand-kept.ts";

const FIGURE = /\d+[.,]\d+/g;
/** Fields no visitor reads: addresses, file paths, identifiers, states, and the notes kept for the owner. */
const NOT_SHOWN = new Set(["id", "slug", "src", "swatch", "file", "url", "sources", "unknown", "flags", "rightsSource", "status", "collection", "brand", "category", "sub", "imageMode", "use", "enquiry"]);

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

function filesUnder(dir: string): readonly string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

/** Every decimal figure the maker's data prints, as printed. */
function printedFigures(folder: string): ReadonlySet<string> {
  return new Set(filesUnder(folder).filter((file) => file.endsWith(".json")).flatMap((file) => readFileSync(file, "utf8").match(FIGURE) ?? []));
}

/** The text a visitor reads in a record, with the field each piece is in. */
function shownText(value: unknown, at: string): readonly (readonly [string, string])[] {
  if (typeof value === "string") return [[at, value]];
  if (Array.isArray(value)) return value.flatMap((item, index) => shownText(item, `${at}[${index}]`));
  if (value !== null && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => (NOT_SHOWN.has(key) ? [] : shownText(item, `${at}.${key}`)));
  }
  return [];
}

/** Each hand-kept collection whose sources name the collector's folder, with that folder's data. */
const collected = handKeptCollections().flatMap((collection) => {
  const folder = collectorFolder(collection);
  return folder !== null && existsSync(join(folder, "data")) ? [{ collection, data: join(folder, "data") }] : [];
});

describe("the hand-kept records made from a collector's data", () => {
  it("are some", () => {
    expect(collected.length).toBeGreaterThan(0);
  });

  it.each(collected.map(({ collection, data }) => [collection.data.slug, collection, data] as const))("of %s show every decimal figure as the maker prints it, the mark included", (_slug, collection, data) => {
    const printed = printedFigures(data);
    const files = recordsOf(collection);
    const unprinted = files.flatMap((record) =>
      shownText(record.data, "").flatMap(([field, text]) => (text.match(FIGURE) ?? []).filter((figure) => !printed.has(figure)).map((figure) => `${record.file}${field}: ${figure}`)),
    );

    expect(files.length).toBeGreaterThan(1);
    expect(unprinted).toEqual([]);
  });
});

interface Sheet {
  readonly art: string;
  readonly datasheet: { readonly flow?: { readonly rows: readonly { readonly pressureBar: string; readonly flowRate: string }[] } | null } | null;
}

/** The product details sheets of a collector's data that print a pressure and flow-rate table, each with its product's slug. */
const flowSheets = collected.flatMap(({ collection, data }) => {
  const sheets = join(data, "pdf");
  if (!existsSync(sheets)) return [];
  return readdirSync(sheets)
    .filter((name) => name.endsWith(".json"))
    .sort()
    .map((name) => readJson(join(sheets, name)) as Sheet)
    .filter((sheet) => (sheet.datasheet?.flow?.rows.length ?? 0) > 0)
    .map((sheet) => ({ collection, slug: `${collection.data.slug}-${slugify(sheet.art)}`, sheet }));
});

describe("the hand-kept pressure and flow-rate tables", () => {
  it("are the ones the product details sheets print, each on its own product and on no other", () => {
    const withTable = collected.flatMap(({ collection }) =>
      recordsOf(collection)
        .slice(1)
        .filter((record) => (record.data as { technical?: unknown }).technical !== undefined)
        .map((record) => record.data.slug),
    );

    expect(flowSheets.length).toBeGreaterThan(0);
    expect([...withTable].sort()).toEqual(flowSheets.map(({ slug }) => slug).sort());
  });

  it.each(flowSheets.map(({ slug, sheet }) => [slug, sheet] as const))("of %s print the pressures and flow rates as the sheet does, in both languages", (slug, sheet) => {
    const record = readJson(join("content/products", `${slug}.json`)) as { technical: { columns: unknown[]; rows: { norm: unknown; values: unknown[] }[] } };
    const rows = sheet.datasheet?.flow?.rows ?? [];

    expect(record.technical.columns).toEqual(rows.map((row) => row.pressureBar));
    expect(record.technical.rows).toHaveLength(1);
    expect(record.technical.rows[0]?.values).toEqual(rows.map((row) => row.flowRate));
    expect(record.technical.rows[0]?.norm).toBe("");
  });
});
