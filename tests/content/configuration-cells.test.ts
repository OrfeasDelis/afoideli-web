// A configurations table's cells (round 17, wave 8; the owner's «Yes, the same rule» for Street's «prof.»): a cell is
// text, a plain string where the sheet's value reads one way in both languages, or Greek and English where the Greek page
// gives the printed words in Greek through the site's word list, the English the printed text; null where the row prints
// none. Every record's cells are checked as stored: a cell in two languages is its printed English with the list's words
// in Greek, nothing else changed, and each page reads its own language.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { ConfigurationTable } from "@/lib/content/schemas/records";
import { greekWords } from "../../scripts/lib/digest/words.ts";

const TABLE = {
  source: { el: "Φύλλο", en: "Sheet" },
  complete: true,
  columns: [{ key: "article", label: { el: "Κωδικοί", en: "Articles" } }],
  rows: [{ cells: { article: { el: "RIVA240 βάθος 40", en: "RIVA240 prof. 40" } } }, { cells: { article: "RIVA140" } }, { cells: { article: null } }],
};

type Cell = string | { readonly el: string; readonly en: string } | null;
type Stored = { readonly slug: string; readonly configurations?: { readonly rows: readonly { readonly cells: Readonly<Record<string, Cell>> }[] } };

const FOLDER = join(import.meta.dirname, "..", "..", "content", "collections");
const RECORDS: readonly Stored[] = readdirSync(FOLDER)
  .filter((file) => file.endsWith(".json"))
  .map((file) => JSON.parse(readFileSync(join(FOLDER, file), "utf8")) as Stored)
  .filter((record) => record.configurations !== undefined);

describe("a configurations cell", () => {
  it("is a plain string, text in both languages, or null; never empty, never one language alone", () => {
    expect(ConfigurationTable.safeParse(TABLE).success).toBe(true);
    const withCell = (cell: unknown) => ({ ...TABLE, rows: [{ cells: { article: cell } }] });
    expect(ConfigurationTable.safeParse(withCell("")).success).toBe(false);
    expect(ConfigurationTable.safeParse(withCell({ el: "RIVA240 βάθος 40" })).success).toBe(false);
    expect(ConfigurationTable.safeParse(withCell({ el: "RIVA240 βάθος 40", en: "RIVA240 prof. 40", it: "RIVA240 prof. 40" })).success).toBe(false);
    expect(ConfigurationTable.safeParse(withCell(40)).success).toBe(false);
  });

  it("holds, in every record where it is written in two languages, its printed English with the word list's Greek and nothing else", () => {
    expect(RECORDS.length).toBeGreaterThan(0);
    const both = RECORDS.flatMap((record) => (record.configurations?.rows ?? []).flatMap((row) => Object.values(row.cells))).filter(
      (cell): cell is { el: string; en: string } => cell !== null && typeof cell === "object",
    );
    for (const cell of both) {
      const glossed = greekWords(cell.en);
      expect(glossed.words.length, cell.en).toBeGreaterThan(0);
      expect(cell.el, cell.en).toBe(glossed.el);
    }
  });

  it("reads on each record's pages in each page's language", async () => {
    for (const record of RECORDS) {
      const el = (await getCollection("el", record.slug))?.configurations?.rows ?? [];
      const en = (await getCollection("en", record.slug))?.configurations?.rows ?? [];
      (record.configurations?.rows ?? []).forEach((row, at) => {
        for (const [key, cell] of Object.entries(row.cells)) {
          const shown = { el: el[at]?.cells[key], en: en[at]?.cells[key] };
          if (cell === null || typeof cell === "string") expect(shown, `${record.slug} ${at} ${key}`).toEqual({ el: cell, en: cell });
          else expect(shown, `${record.slug} ${at} ${key}`).toEqual(cell);
        }
      });
    }
  });
});
