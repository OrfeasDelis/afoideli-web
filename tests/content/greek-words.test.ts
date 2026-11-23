// The owner's rule for the words the makers print in English inside the values a page shows (round 17: «Add Greek for the
// words; figures and names stay as printed»; wave 8, «Yes, the same rule» for 4Design's size lines and Street's «prof.»;
// wave 9, «Greek words here too» for 4Design's substrates and finish types and «Greek words through the same list, as in
// the technical tables» for Street's configurations): a word the site's list holds never reads in the maker's English on a
// Greek page. Where a record shows a key fact or a configurations cell as printed, one string for both languages, that
// string holds no word of the list: a value that holds one is stored in two languages, its English the print and its Greek
// the list's words in Greek (configuration-cells.test.ts checks those cells). The records are read from content/, never
// named here.
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { greekWords } from "../../scripts/lib/digest/words.ts";

type Text = string | { readonly el: string; readonly en: string } | null;

interface Stored {
  readonly keyFacts?: readonly { readonly label: { readonly en: string }; readonly value: Text }[];
  readonly configurations?: { readonly rows: readonly { readonly cells: Readonly<Record<string, Text>> }[] };
}

interface Shown {
  readonly where: string;
  readonly value: string;
}

const records = (): readonly { readonly file: string; readonly record: Stored }[] =>
  ["collections", "products"].flatMap((folder) =>
    readdirSync(`content/${folder}`)
      .filter((name) => name.endsWith(".json"))
      .map((name) => ({ file: `${folder}/${name}`, record: JSON.parse(readFileSync(`content/${folder}/${name}`, "utf8")) as Stored })),
  );

/** The printed strings a record shows alike on both pages, in its key facts and its configurations' cells, with where. */
const asPrinted = (file: string, record: Stored): readonly Shown[] => [
  ...(record.keyFacts ?? []).flatMap((fact) => (typeof fact.value === "string" ? [{ where: `${file} key fact «${fact.label.en}»`, value: fact.value }] : [])),
  ...(record.configurations?.rows ?? []).flatMap((row, at) =>
    Object.entries(row.cells).flatMap(([key, cell]) => (typeof cell === "string" ? [{ where: `${file} configuration ${at}, ${key}`, value: cell }] : [])),
  ),
];

describe("a word of the site's list", () => {
  it("is in no key fact or configurations cell a record shows as printed in both languages", () => {
    const shown = records().flatMap(({ file, record }) => asPrinted(file, record));
    expect(shown.length).toBeGreaterThan(100);
    expect(shown.filter(({ value }) => greekWords(value).words.length > 0).map(({ where, value }) => `${where}: ${value}`)).toEqual([]);
  });
});
