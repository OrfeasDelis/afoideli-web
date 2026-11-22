// Figures exactly as printed, in both languages (the owner's answer to CN-05, 22 November 2026). Fantini Nostromo's and
// Scavolini Poetica's records are kept by hand since round 17, wave 8 (RD-04): every decimal figure they show is printed
// so in the maker's data their records were made from (scraping/<BRAND>/<COLLECTION>/data), its mark included, and
// Nostromo's pressure and flow-rate tables are its product details sheets' tables, the same on the pages of both languages.
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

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

const records = (prefix: string): readonly string[] =>
  ["collections", "products"].flatMap((folder) =>
    readdirSync(join("content", folder))
      .filter((name) => name.startsWith(prefix) && name.endsWith(".json"))
      .map((name) => join("content", folder, name)),
  );

describe.each([
  ["Fantini Nostromo", "fantini-nostromo", "scraping/FANTINI/NOSTROMO/data"],
  ["Scavolini Poetica", "scavolini-poetica", "scraping/SCAVOLINI/POETICA/data"],
])("%s's hand-kept records", (_name, prefix, data) => {
  it("show every decimal figure as the maker prints it, the mark included", () => {
    const printed = printedFigures(data);
    const unprinted = records(prefix).flatMap((file) =>
      shownText(readJson(file), "").flatMap(([field, text]) => (text.match(FIGURE) ?? []).filter((figure) => !printed.has(figure)).map((figure) => `${file}${field}: ${figure}`)),
    );

    expect(records(prefix).length).toBeGreaterThan(5);
    expect(unprinted).toEqual([]);
  });
});

interface Sheet {
  readonly art: string;
  readonly datasheet: { readonly flow?: { readonly rows: readonly { readonly pressureBar: string; readonly flowRate: string }[] } | null } | null;
}

const slugOf = (art: string): string => `fantini-nostromo-${art.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "")}`;

const SHEETS = "scraping/FANTINI/NOSTROMO/data/pdf";
const flowTables = readdirSync(SHEETS)
  .filter((name) => name.endsWith(".json"))
  .sort()
  .map((name) => readJson(join(SHEETS, name)) as Sheet)
  .filter((sheet) => (sheet.datasheet?.flow?.rows.length ?? 0) > 0);

describe("Nostromo's pressure and flow-rate tables", () => {
  it("are the 26 its product details sheets print, each on its own product", () => {
    const withTable = readdirSync("content/products").filter((name) => name.startsWith("fantini-nostromo-") && (readJson(join("content/products", name)) as { technical?: unknown }).technical !== undefined);

    expect(flowTables).toHaveLength(26);
    expect(withTable.sort()).toEqual(flowTables.map((sheet) => `${slugOf(sheet.art)}.json`).sort());
  });

  it.each(flowTables.map((sheet) => [slugOf(sheet.art), sheet] as const))("of %s print the pressures and flow rates as the sheet does, in both languages", (slug, sheet) => {
    const record = readJson(join("content/products", `${slug}.json`)) as { technical: { columns: unknown[]; rows: { norm: unknown; values: unknown[] }[] } };
    const rows = sheet.datasheet?.flow?.rows ?? [];

    expect(record.technical.columns).toEqual(rows.map((row) => row.pressureBar));
    expect(record.technical.rows).toHaveLength(1);
    expect(record.technical.rows[0]?.values).toEqual(rows.map((row) => row.flowRate));
    expect(record.technical.rows[0]?.norm).toBe("");
  });
});
