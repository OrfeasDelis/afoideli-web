// A collection's technical table (the site's TechTable: columns, rows of label, norm and one value per column), from the
// rows collected.json prints. The sidecar names the columns: each column's heading as printed, the row key that holds its
// value, and which rows it takes (by the value of another key, such as the sheet of a thickness). Rows that print the same
// label become one row; their norm is the one they print (a row printed without one takes it from its sibling, two
// different norms make two rows). A row with no printed label is named by its norm. A row that prints no norm holds "" (it
// is named by its norm, or its source prints none), but where the sidecar names its norm printed and unread, which stays
// null, unknown (round 17, wave 6). A row whose values are equal in every
// column spans them. A value the collector read wrong is corrected only with a value the sources print (collected.json, or
// a collected document's extracted text); a row the record does not show is left out by name, with the reason. Labels take
// their Greek from the glossary; values are kept as printed unless the glossary gives one exactly. Round 17, wave 6: a
// value the sidecar's glossary does not give whole, and every column heading, take the Greek of the site's one word list
// for the words they print (words.ts, since wave 8 the list the sizes use too), figures and names as printed; the forms it
// translated are returned with the table, for the record's unknown. A heading or value with no such word stays a plain
// string, as before.
import type { z } from "zod";
import type { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { greek, listed, type Context } from "./context.ts";
import type { CollectedTechnicalEntry, RowMatcher } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { textValue, typeset } from "./text.ts";
import { greekWords, wordPairs } from "./words.ts";

type TechTable = NonNullable<z.output<typeof CollectionSchema>["technical"]>;
type TechRow = TechTable["rows"][number];

/** The record's technical table, and the printed forms whose Greek it gives through the site's word list. */
export interface TechnicalParts {
  readonly table: TechTable;
  readonly words: readonly string[];
}

interface Glossed<T> {
  readonly value: T;
  readonly words: readonly string[];
}

interface Row {
  readonly index: number;
  readonly data: Readonly<Record<string, unknown>>;
  readonly label: string;
  readonly norm: string | null;
  /** The row prints no label: its printed norm names it. */
  readonly namedByNorm: boolean;
}

const text = (value: unknown): string | null => (typeof value === "string" && value.trim() !== "" ? value : null);

/**
 * What a row prints under a key, as a match reads it: its text, or "" where it prints none; where collected.json lists
 * several (a value printed in one cell across several columns of a page: round 17, wave 9, the owner's «a column per
 * surface»), each of them.
 */
function printedUnder(row: Readonly<Record<string, unknown>>, key: string): readonly string[] {
  const value = row[key];
  const texts = Array.isArray(value) ? value.flatMap((item) => text(item) ?? []) : [text(value) ?? ""];
  return texts.length === 0 ? [""] : texts;
}

/** Whether a row is one the match names: what it prints under each key is one of the listed values (any one, for a list). */
function matches(row: Readonly<Record<string, unknown>>, match: RowMatcher | undefined): boolean {
  return Object.entries(match ?? {}).every(([key, values]) => printedUnder(row, key).some((value) => values.includes(value)));
}

/** A row's label: its printed label, else its norm (the table names the row by it alone). */
function labelOf(row: CollectedTechnicalEntry): string | null {
  return text(row.label) ?? text(row.norm);
}

const squash = (value: string): string => value.replace(/\s+/g, " ").trim();

/** Whether the sources print a value: collected.json anywhere, or the extracted text of a collected document. */
function printedInSources(ctx: Context, value: string): boolean {
  const wanted = squash(value);
  const texts = [JSON.stringify(ctx.collected), ...Object.values(ctx.input.documentTexts)];
  return texts.some((source) => squash(source).includes(wanted));
}

/** The rows as the table reads them: those left out removed, the corrections made, each with its label and norm. */
function readRows(ctx: Context): readonly Row[] {
  const map = ctx.site.technical;
  if (map === undefined) return [];
  const all = ctx.collected.collection.technical.map((data, index) => ({ index, data: data as Readonly<Record<string, unknown>> }));
  const named = (label: string, match: RowMatcher | undefined) =>
    all.filter(({ data }) => labelOf(data as CollectedTechnicalEntry) === label && matches(data, match));
  const dropped = new Set(
    map.leaveOut.flatMap((entry, at) => {
      const found = named(entry.label, entry.rows);
      if (found.length === 0) refuse(ctx.files.site, `technical.leaveOut[${at}]`, `no row "${entry.label}" matches`);
      return found.map(({ index }) => index);
    }),
  );
  const fixed = map.fixes.reduce((rows, fix, at) => {
    const field = `technical.fixes[${at}]`;
    const found = named(fix.label, fix.rows);
    if (found.length === 0) refuse(ctx.files.site, field, `no row "${fix.label}" matches`);
    if (!printedInSources(ctx, fix.use)) refuse(ctx.files.site, `${field}.use`, `"${fix.use}" is printed neither in collected.json nor in a collected document's text`);
    return rows.map((row) => {
      if (!found.some(({ index }) => index === row.index)) return row;
      const held = text(row.data[fix.field]);
      if (held !== fix.printed) refuse(ctx.files.site, `${field}.printed`, `the row prints ${held === null ? "nothing" : `"${held}"`}, not "${fix.printed}"`);
      return { ...row, data: { ...row.data, [fix.field]: fix.use } };
    });
  }, all);
  return fixed
    .filter(({ index }) => !dropped.has(index))
    .map(({ index, data }) => {
      const entry = data as CollectedTechnicalEntry;
      const label = labelOf(entry) ?? refuse(ctx.files.collected, `collection.technical[${index}]`, "the row prints neither a label nor a norm");
      const namedByNorm = text(entry.label) === null;
      return { index, data, label, norm: namedByNorm ? null : text(entry.norm), namedByNorm };
    });
}

interface Group {
  readonly label: string;
  readonly norm: string | null;
  readonly rows: readonly Row[];
}

/** Rows of one label become one row: with the norm they print; a second norm makes a second row. */
function groupRows(rows: readonly Row[]): readonly Group[] {
  const groups = rows.reduce<readonly Group[]>((list, row) => {
    const same = list.findIndex((group) => group.label === row.label && (group.norm === row.norm || row.norm === null || group.norm === null));
    if (same === -1) return [...list, { label: row.label, norm: row.norm, rows: [row] }];
    return list.map((group, at) => (at === same ? { ...group, norm: group.norm ?? row.norm, rows: [...group.rows, row] } : group));
  }, []);
  return groups;
}

/**
 * The groups whose norm the source prints and no one has read (technical.unreadNorms): their norm stays null, unknown. Each
 * entry names rows of the table by their printed label (and which rows), none of them named by its norm, in groups that
 * print no norm.
 */
function unreadGroups(ctx: Context, rows: readonly Row[], groups: readonly Group[]): ReadonlySet<Group> {
  const entries = ctx.site.technical?.unreadNorms ?? [];
  return new Set(
    entries.flatMap((entry, at) => {
      const field = `technical.unreadNorms[${at}]`;
      const found = rows.filter((row) => row.label === entry.label && matches(row.data, entry.rows));
      if (found.length === 0) refuse(ctx.files.site, field, `no row "${entry.label}" matches`);
      if (found.some((row) => row.namedByNorm)) refuse(ctx.files.site, field, `"${entry.label}" is named by its printed norm`);
      const named = groups.filter((group) => group.rows.some((row) => found.includes(row)));
      const printed = named.find((group) => group.norm !== null);
      if (printed !== undefined) refuse(ctx.files.site, field, `"${entry.label}" prints its norm "${printed.norm ?? ""}"`);
      return named;
    }),
  );
}

/**
 * A printed value, as the record keeps it: in the sidecar glossary's Greek when the glossary has it exactly, else with the
 * word list's Greek for the words it prints; a plain string when the Greek is the printed text.
 */
function valueOf(ctx: Context, value: string): Glossed<TechRow["values"][number]> {
  const own = ctx.site.glossary[value];
  if (own !== undefined) return { value: textValue(typeset({ el: own, en: value })), words: [] };
  const glossed = greekWords(value);
  return { value: textValue(typeset({ el: glossed.el, en: value })), words: glossed.words };
}

/** A column heading: as printed, a figure joined to its unit (CN-20), with the word list's Greek for the words it prints. */
function headingOf(heading: string): Glossed<TechTable["columns"][number]> {
  const glossed = greekWords(heading);
  return { value: textValue(typeset({ el: glossed.el, en: heading })), words: glossed.words };
}

/**
 * The cells the source prints blank, kept blank (""): each must be a cell of the table that holds no value. A blank may name
 * its row's norm too (round 17, wave 5), where two rows share a label under different norms (Faces & Figures' two sheets).
 */
function withBlanks(ctx: Context, rows: readonly TechRow[]): TechRow[] {
  const map = ctx.site.technical;
  const headings = map?.columns.map((column) => column.heading) ?? [];
  return (map?.blanks ?? []).reduce<TechRow[]>((table, blank, at) => {
    const field = `technical.blanks[${at}]`;
    const column = headings.indexOf(blank.column);
    if (column === -1) refuse(ctx.files.site, `${field}.column`, `"${blank.column}" is not a column (${listed(headings)})`);
    const label = typeset({ el: blank.label, en: blank.label }).en;
    const isRow = (row: TechRow): boolean => row.label.en === label && (blank.norm === undefined || row.norm === blank.norm);
    const found = table.filter(isRow);
    if (found.length === 0) refuse(ctx.files.site, field, `no row "${blank.label}"${blank.norm === undefined ? "" : ` (${blank.norm})`} matches`);
    const held = found.map((row) => row.values[column]).find((value) => value !== null && value !== undefined);
    if (held !== undefined) refuse(ctx.files.site, field, `"${blank.label}" holds "${typeof held === "string" ? held : held.en}" in "${blank.column}"`);
    return table.map((row) => (isRow(row) ? { ...row, values: row.values.map((value, index) => (index === column ? "" : value)) } : row));
  }, [...rows]);
}

/** The forms of every glossed item, each once, in order of first appearance. */
const formsOf = (items: readonly Glossed<unknown>[]): readonly string[] => [...new Set(items.flatMap((item) => item.words))];

export function mapTechnical(ctx: Context): TechnicalParts | undefined {
  const { technical } = ctx.collected.collection;
  const map = ctx.site.technical;
  if (map === undefined) {
    if (technical.length === 0) return undefined;
    return refuse(ctx.files.site, "technical", `collected.json prints ${technical.length} technical ${technical.length === 1 ? "row" : "rows"}; give technical (its columns and source line)`);
  }
  if (technical.length === 0) return refuse(ctx.files.site, "technical", "collected.json prints no technical rows");
  const rows = readRows(ctx);
  const homeless = rows.find((row) => !map.columns.some((column) => matches(row.data, column.rows) && text(row.data[column.value]) !== null));
  if (homeless !== undefined) refuse(ctx.files.site, "technical.columns", `the row "${homeless.label}" (collection.technical[${homeless.index}]) is in no column`);
  const headings = map.columns.map((column) => headingOf(column.heading));
  const groups = groupRows(rows);
  const unread = unreadGroups(ctx, rows, groups);
  const tableRows = groups.map((group): Glossed<TechRow> => {
    const values = map.columns.map((column, at) => {
      const found = [...new Set(group.rows.filter((row) => matches(row.data, column.rows)).flatMap((row) => text(row.data[column.value]) ?? []))];
      if (found.length > 1) refuse(ctx.files.site, `technical.columns[${at}]`, `"${group.label}" has two values in "${column.heading}": ${listed(found)}`);
      return found[0] ?? null;
    });
    const span = values.length > 1 && values.every((value) => value !== null && value === values[0]);
    const cells = values.map((value) => (value === null ? { value: null, words: [] } : valueOf(ctx, value)));
    return {
      value: {
        label: typeset({ el: greek(ctx, group.label), en: group.label }),
        norm: group.norm ?? (unread.has(group) ? null : ""),
        values: cells.map((cell) => cell.value),
        ...(span ? { span: true } : {}),
      },
      words: formsOf(cells),
    };
  });
  return {
    table: { columns: headings.map((heading) => heading.value), source: typeset(map.source), rows: withBlanks(ctx, tableRows.map((row) => row.value)) },
    words: formsOf([...headings, ...tableRows]),
  };
}

/**
 * The sentence the record's unknown holds when its technical table's Greek translates printed words, in the way the
 * records mark translated copy for the owner: each word as printed and its Greek, once, in order of first appearance.
 */
export function technicalNote(forms: readonly string[]): readonly string[] {
  const listed = wordPairs(forms);
  if (listed === null) return [];
  return [
    `The source prints no Greek: on the Greek page the technical table gives the printed words ${listed}, through the site's word list (scripts/lib/digest/words.ts); figures, units, classes, codes, norms and names stay as printed, and the English page shows the table as printed. The Greek awaits the owner's review.`,
  ];
}
