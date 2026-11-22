// Round 17, wave 6 (the owner's answer of 22 November, "Put only the words in Greek («πλάτος», «μήκος»); the figures stay
// as printed"): Original Parquet prints Impregnati's sizes in English words. On the Greek page the words read in Greek and
// nothing else changes; the English page shows the printed text; collected.json keeps it; the record says so in unknown.
// Every other record's sizes are one printed string, as before.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { readdirSync, readFileSync } from "node:fs";
import { nbsp } from "../../scripts/lib/digest/text.ts";

type Text = string | { readonly el: string; readonly en: string };
interface StoredRecord {
  readonly formats: Readonly<Record<string, readonly { readonly format: Text }[]>> | readonly { readonly format: Text }[];
  readonly unknown?: readonly string[];
}

const SLUG = "original-parquet-impregnati";
const read = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));
const rowsOf = (record: StoredRecord) => (Array.isArray(record.formats) ? record.formats : Object.values(record.formats).flat());
const collected = read("scraping/ORIGINAL-PARQUET/IMPREGNATI/data/collected.json") as { collection: { sizes: { name: string; size: string }[] } };
const stored = read(`content/collections/${SLUG}.json`) as StoredRecord;

describe("Impregnati's printed English words in its sizes", () => {
  it("stores each shown row as the printed name and size in English, and the same with Greek words in Greek, each figure joined to its unit (CN-20)", () => {
    const rows = rowsOf(stored);
    expect(rows).toHaveLength(7);
    for (const { format } of rows) {
      if (typeof format === "string") throw new Error(`${format} has no Greek`);
      expect(collected.collection.sizes.some((row) => nbsp(`${row.name}: ${row.size}`) === format.en), format.en).toBe(true);
      expect(format.el).toBe(format.en.replace(/\bwidth\b/g, "πλάτος").replace(/\blength\b/g, "μήκος"));
      expect(format.el).not.toMatch(/\b(width|length)\b/);
    }
  });

  it("shows the Greek words on the Greek page and the printed English on the English page", async () => {
    const el = await getCollection("el", SLUG);
    const en = await getCollection("en", SLUG);
    expect(el?.formats._?.[0]?.format).toBe("DOGHE TOSCANE 190: πλάτος 190\u00A0mm. – μήκος 1.900\u00A0mm**");
    expect(en?.formats._?.[0]?.format).toBe("DOGHE TOSCANE 190: width 190\u00A0mm. – length 1.900\u00A0mm**");
    expect(el?.formats._?.map((row) => row.format)).toContain("TRE FORMATI 260 – 90 – 190: πλάτος 260 – 90 – 190\u00A0mm. – μήκος 1.900/2.200\u00A0mm.**");
  });

  it("keeps the printed English in collected.json", () => {
    expect(collected.collection.sizes.every((row) => /\bwidth\b/.test(row.size) && /\blength\b/.test(row.size))).toBe(true);
  });

  it("says in unknown that the Greek words translate the printed English", () => {
    expect(stored.unknown).toContain(
      "The source prints its sizes with English words: on the Greek page «width» reads «πλάτος» and «length» reads «μήκος»; the figures, units, punctuation, marks and the formats' names stay as printed, and collected.json keeps the printed text.",
    );
    expect(stored.unknown?.some((line) => line.includes("the Greek page shows them as printed"))).toBe(false);
  });

  it("leaves every other record's sizes one printed string", () => {
    const others = ["collections", "products"].flatMap((kind) =>
      readdirSync(`content/${kind}`)
        .filter((name) => name.endsWith(".json") && name !== `${SLUG}.json`)
        .map((name) => [`${kind}/${name}`, read(`content/${kind}/${name}`) as StoredRecord] as const),
    );
    const worded = others.filter(([, record]) => rowsOf(record).some((row) => typeof row.format !== "string")).map(([file]) => file);
    expect(worded).toEqual([]);
  });
});
