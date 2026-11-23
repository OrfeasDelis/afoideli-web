// A technical value cell has three states, as a norm has (technical-norms.test.ts): the value as printed; "" where the
// maker's sheet prints the cell blank or prints no such row for that column, shown empty on both pages and accepted by the
// publishing gate (round 17, wave 9: the owner's answer «Show blank cells as empty»); and null, unknown, only where the
// sidecar leaves a printed value out by name, with the reason (technical.leaveOut: «140 N/mm3», a question for the
// maker), which reads «[PLACEHOLDER]» in review and keeps the record from being published. The tables, their columns and
// the cells are read from the sidecars and the records, never named here.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { readContentDir } from "@/lib/content/sources/files";
import { checkContent } from "@/lib/content/sources/load";

type Matcher = Readonly<Record<string, readonly string[]>>;
type Cell = string | { readonly el: string; readonly en: string } | null;

interface Sidecar {
  readonly slug: string;
  readonly technical?: {
    readonly columns: readonly { readonly heading: string; readonly rows?: Matcher }[];
    readonly leaveOut?: readonly { readonly label: string; readonly rows?: Matcher }[];
    readonly blanks?: readonly { readonly label: string; readonly norm?: string; readonly column: string }[];
  };
}

interface StoredRow {
  readonly label: { readonly el: string; readonly en: string };
  readonly norm: string | null;
  readonly values: readonly Cell[];
}

/** Every collection folder's sidecars (data/site.json, or data/site.<name>.json for a folder that holds several records). */
const sidecars = (): readonly Sidecar[] =>
  readdirSync("scraping", { withFileTypes: true })
    .filter((brand) => brand.isDirectory() && !brand.name.startsWith("_") && brand.name !== "schemas")
    .flatMap((brand) => readdirSync(`scraping/${brand.name}`, { withFileTypes: true }).filter((folder) => folder.isDirectory()).map((folder) => `scraping/${brand.name}/${folder.name}/data`))
    .filter((data) => existsSync(data))
    .flatMap((data) => readdirSync(data).filter((name) => /^site(\.[a-z0-9-]+)?\.json$/.test(name)).map((name) => JSON.parse(readFileSync(`${data}/${name}`, "utf8")) as Sidecar));

/** The sidecars that map a technical table whose record is on file (a folder whose files are missing here is not digested). */
const tables = () => sidecars().filter((sidecar) => sidecar.technical !== undefined && existsSync(`content/collections/${sidecar.slug}.json`));
const rowsOf = (slug: string): readonly StoredRow[] =>
  (JSON.parse(readFileSync(`content/collections/${slug}.json`, "utf8")) as { technical?: { rows: readonly StoredRow[] } }).technical?.rows ?? [];
/** A label as the sidecar writes it: the record joins a figure to its unit with a non-breaking space. */
const plain = (label: string): string => label.replace(/ /gu, " ");
/** Whether a leaveOut entry's rows and a column's rows can name one row: under every key both name, a value in common. */
const overlap = (left: Matcher | undefined, right: Matcher | undefined): boolean =>
  Object.entries(left ?? {}).every(([key, values]) => right?.[key] === undefined || values.some((value) => right[key]?.includes(value)));

describe("a technical value cell", () => {
  it("is null in a digested record only where its sidecar leaves a printed value out, by name and with the reason", () => {
    const unexplained = tables().flatMap((sidecar) =>
      rowsOf(sidecar.slug).flatMap((row) =>
        row.values.flatMap((value, at) => {
          if (value !== null) return [];
          const column = sidecar.technical?.columns[at];
          const left = (sidecar.technical?.leaveOut ?? []).some((entry) => plain(entry.label) === plain(row.label.en) && overlap(entry.rows, column?.rows));
          return left ? [] : [`${sidecar.slug}: «${row.label.en}» under «${column?.heading ?? at}»`];
        }),
      ),
    );

    expect(tables().length).toBeGreaterThan(5);
    expect(unexplained).toEqual([]);
  });

  it("is \"\" where its sidecar names it blank, and shows nothing there on either page", async () => {
    const blanks = tables().flatMap((sidecar) => (sidecar.technical?.blanks ?? []).map((blank) => ({ sidecar, blank })));
    expect(blanks.length).toBeGreaterThan(0);
    for (const { sidecar, blank } of blanks) {
      const at = sidecar.technical?.columns.findIndex((column) => column.heading === blank.column) ?? -1;
      const rows = rowsOf(sidecar.slug)
        .map((row, index) => ({ row, index }))
        .filter(({ row }) => plain(row.label.en) === plain(blank.label) && (blank.norm === undefined || row.norm === blank.norm));
      expect(rows.length, `${sidecar.slug}: ${blank.label}`).toBeGreaterThan(0);
      for (const { row, index } of rows) {
        expect(row.values[at], `${sidecar.slug}: ${blank.label} under ${blank.column}`).toBe("");
        for (const locale of ["el", "en"] as const) expect((await getCollection(locale, sidecar.slug))?.technical?.rows[index]?.values[at]).toBe("");
      }
    }
  });

  it("stops publication only where it is null: the publishing gate on the real records published refuses those cells alone", async () => {
    const files = await readContentDir("content");
    const published = Object.fromEntries(
      Object.entries(files).map(([file, data]) => [file, /^(collections|products)\//.test(file) && typeof data === "object" && data !== null ? { ...data, status: "published" } : data]),
    );
    const refused = checkContent(published, { stage: "production" })
      .problems.filter((problem) => /^technical\.rows\[\d+\]\.values\[\d+\]$/u.test(problem.path))
      .map((problem) => `${problem.file} ${problem.path}`)
      .sort();
    const nulls = tables()
      .flatMap((sidecar) => rowsOf(sidecar.slug).flatMap((row, index) => row.values.flatMap((value, at) => (value === null ? [`collections/${sidecar.slug}.json technical.rows[${index}].values[${at}]`] : []))))
      .sort();

    expect(refused).toEqual(nulls);
  });
});
