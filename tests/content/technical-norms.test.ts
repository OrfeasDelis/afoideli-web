// A technical row's norm has three states (round 17, wave 6), as a value cell has: printed (kept as printed); "" where the
// source prints none (DCOF and the declarations, named by their norm; Matheria's specific gravity; Street's tap holes; a
// sheet's footnote; Nostromo's flow-rate table), shown as no norm on either page and accepted by the publishing gate;
// null where the source prints one that no one has read into the record, which reads «[PLACEHOLDER]» in review and keeps
// the record from being published; a sidecar names each such norm (technical.unreadNorms), and the expected rows are read
// from the sidecars, never named here (round 17, wave 8: Glam Luxe's three were read from its rendered sheets, CN-02).
// «Not read» and «prints none» never share a value.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection, getProduct } from "@/lib/content";
import { PLACEHOLDER } from "@/lib/content/constants";
import { TechTable } from "@/lib/content/schemas/shared";
import { readContentDir } from "@/lib/content/sources/files";
import { checkContent } from "@/lib/content/sources/load";

interface StoredRow {
  readonly label: { readonly el: string; readonly en: string };
  readonly norm: string | null;
}

type Stored = { readonly technical?: { readonly rows: readonly StoredRow[] } };

const read = (folder: string, slug: string): Stored => JSON.parse(readFileSync(`content/${folder}/${slug}.json`, "utf8")) as Stored;
const storedRow = (slug: string, label: string): StoredRow | undefined => read("collections", slug).technical?.rows.find((row) => row.label.en === label);

/** Every stored technical row of every record, with its file. */
const everyRow = (): readonly { readonly file: string; readonly row: StoredRow }[] =>
  ["collections", "products"].flatMap((folder) =>
    readdirSync(`content/${folder}`)
      .filter((name) => name.endsWith(".json"))
      .flatMap((name) => (read(folder, name.replace(/\.json$/, "")).technical?.rows ?? []).map((row) => ({ file: `${folder}/${name}`, row }))),
  );

interface Sidecar {
  readonly slug: string;
  readonly technical?: { readonly unreadNorms?: readonly { readonly label: string }[] };
}

/** Every collection folder's sidecars (data/site.json, or data/site.<name>.json for a folder that holds several records). */
const sidecars = (): readonly Sidecar[] =>
  readdirSync("scraping", { withFileTypes: true })
    .filter((brand) => brand.isDirectory() && !brand.name.startsWith("_") && brand.name !== "schemas")
    .flatMap((brand) => readdirSync(`scraping/${brand.name}`, { withFileTypes: true }).filter((folder) => folder.isDirectory()).map((folder) => `scraping/${brand.name}/${folder.name}/data`))
    .filter((data) => existsSync(data))
    .flatMap((data) => readdirSync(data).filter((name) => /^site(\.[a-z0-9-]+)?\.json$/.test(name)).map((name) => JSON.parse(readFileSync(`${data}/${name}`, "utf8")) as Sidecar));

/** The norms no one has read, as the sidecars name them: [record slug, row label]. */
const UNREAD: readonly (readonly [string, string])[] = sidecars().flatMap((sidecar) => (sidecar.technical?.unreadNorms ?? []).map((entry) => [sidecar.slug, entry.label] as const));

describe("a technical row's norm", () => {
  it("is a printed string, \"\" (prints none) or null (not read); never blank space", () => {
    const table = (norm: unknown) => ({ columns: ["6 mm"], source: { el: "Φύλλο", en: "Sheet" }, rows: [{ label: { el: "Α", en: "A" }, norm, values: ["1"] }] });
    expect(TechTable.safeParse(table("ISO 10545-3")).success).toBe(true);
    expect(TechTable.safeParse(table("")).success).toBe(true);
    expect(TechTable.safeParse(table(null)).success).toBe(true);
    expect(TechTable.safeParse(table(" ")).success).toBe(false);
  });

  it.each([
    ["mutina-faces-figures", "DCOF"],
    ["mutina-din", "Red List Building Materials"],
    ["mutina-emisferi", "LEED CERTIFICATION 4.1"],
    ["euval-matheria", "Specific gravity"],
    ["antonio-lupi-street", "Solution 1"],
    ["florim-glam-luxe", "Production type"],
    ["florim-glam-luxe", "Recommended joint"],
    ["florim-sensiterre", "Recommended joint"],
    ["kronos-pierre-vive", "COMPLIANT WITH STANDARDS"],
  ])("is stored \"\" where the source prints none, and shows none on %s's pages (%s)", async (slug, label) => {
    const stored = storedRow(slug, label);
    expect(stored?.norm).toBe("");
    for (const locale of ["el", "en"] as const) {
      const rows = (await getCollection(locale, slug))?.technical?.rows ?? [];
      expect(rows.find((item) => item.label === stored?.label[locale])?.norm, `${slug} ${locale}`).toBe("");
    }
  });

  it("is stored \"\" on Nostromo's products, whose sheets print a flow-rate table without a norm", async () => {
    const product = "fantini-nostromo-5002e903wf";
    expect(read("products", product).technical?.rows.map((row) => row.norm)).toEqual([""]);
    expect((await getProduct("el", product))?.technical?.rows[0]?.norm).toBe("");
  });

  it("stays null where a sidecar names it unread, and reads [PLACEHOLDER] in review", async () => {
    for (const [slug, label] of UNREAD) {
      const stored = storedRow(slug, label);
      expect(stored?.norm, `${slug}: ${label}`).toBeNull();
      for (const locale of ["el", "en"] as const) {
        const rows = (await getCollection(locale, slug))?.technical?.rows ?? [];
        expect(rows.find((item) => item.label === stored?.label[locale])?.norm, `${slug} ${locale}`).toBe(PLACEHOLDER);
      }
    }
  });

  it("is null in no record but where a sidecar names it unread", () => {
    const nulls = everyRow()
      .filter(({ row }) => row.norm === null)
      .map(({ file, row }) => [file.replace(/^collections\/|\.json$/g, ""), row.label.en]);
    expect(sidecars().length).toBeGreaterThan(20);
    expect(nulls).toEqual(UNREAD.map(([slug, label]) => [slug, label]));
  });

  it("passes the publishing gate where it is \"\" and fails it only where it is null, on the real records published", async () => {
    const files = await readContentDir("content");
    const published = Object.fromEntries(
      Object.entries(files).map(([file, data]) => [file, /^(collections|products)\//.test(file) && typeof data === "object" && data !== null ? { ...data, status: "published" } : data]),
    );
    const norms = checkContent(published, { stage: "production" })
      .problems.filter((problem) => problem.path.endsWith(".norm"))
      .map((problem) => [problem.file, problem.path]);
    const at = (slug: string, label: string) => `technical.rows[${(read("collections", slug).technical?.rows ?? []).findIndex((row) => row.label.en === label)}].norm`;

    expect(norms).toEqual(UNREAD.map(([slug, label]) => [`collections/${slug}.json`, at(slug, label)]));
  });

  it("keeps a printed norm as printed", async () => {
    const view = await getCollection("el", "euval-matheria");
    expect(view?.technical?.rows.find((row) => row.label === "Αντοχή σε κάμψη")?.norm).toBe("EN 13748-1");
  });
});
