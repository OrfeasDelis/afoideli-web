// A technical row whose source prints no norm (DCOF, the declarations, LEED, Matheria's specific gravity) shows no norm
// under its label, on either page: the digest writes such a row's norm as null, so the view gives it as "" and the
// table's norm line stays empty, never «[PLACEHOLDER]» (round 17, wave 5). A row with a printed norm keeps it as printed.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { PLACEHOLDER } from "@/lib/content/constants";
import { readFileSync } from "node:fs";

interface StoredRow {
  readonly label: { readonly el: string; readonly en: string };
  readonly norm: string | null;
}

const storedRows = (slug: string): readonly StoredRow[] =>
  (JSON.parse(readFileSync(`content/collections/${slug}.json`, "utf8")) as { technical: { rows: StoredRow[] } }).technical.rows;

describe("a technical row that prints no norm", () => {
  it.each([
    ["mutina-faces-figures", "DCOF"],
    ["mutina-emisferi", "LEED CERTIFICATION 4.1"],
    ["euval-matheria", "Specific gravity"],
  ])("shows none on %s's pages (%s)", async (slug, label) => {
    expect(storedRows(slug).find((row) => row.label.en === label)?.norm).toBeNull();
    for (const locale of ["el", "en"] as const) {
      const view = await getCollection(locale, slug);
      const rows = view?.technical?.rows ?? [];
      const row = rows.find((item) => item.label === storedRows(slug).find((stored) => stored.label.en === label)?.label[locale]);
      expect(row?.norm, `${slug} ${locale}`).toBe("");
      expect(rows.some((item) => item.norm === PLACEHOLDER), `${slug} ${locale}`).toBe(false);
    }
  });

  it("keeps a printed norm as printed", async () => {
    const view = await getCollection("el", "euval-matheria");
    expect(view?.technical?.rows.find((row) => row.label === "Αντοχή σε κάμψη")?.norm).toBe("EN 13748-1");
  });
});
