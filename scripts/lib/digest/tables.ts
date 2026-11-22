// Two record fields for what a maker prints as neither a range nor products (round 17, wave 5: Antonio Lupi). Street's
// sheet prints configurations, one per page: the record keeps them as a table, each cell the printed value, in the
// columns the sidecar names, and says when rows are still unread. Collage prints its model codes only in photograph
// captions: the record keeps each code as printed with the photographs whose caption names it, as empty frames while
// they are not on file, and the builds its sheet prints, in facts whose measures collected.json prints.
import type { z } from "zod";
import type { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import type { Context } from "./context.ts";
import { refuse } from "./schemas.ts";
import { checkCopy, printedText, textValue, typeset } from "./text.ts";
import { greekWords } from "./words.ts";

type SiteCollection = z.output<typeof CollectionSchema>;
type ConfigurationTable = NonNullable<SiteCollection["configurations"]>;
type Row = Readonly<Record<string, unknown>>;

/** The record's configurations table, and the printed forms whose Greek a column the sidecar marks gives (round 17, wave 8). */
export interface ConfigurationParts {
  readonly table: ConfigurationTable;
  readonly words: readonly string[];
}

const list = (value: unknown): readonly Row[] => (Array.isArray(value) ? (value as readonly Row[]) : []);

/** A printed cell: text as printed, a number as written, a list of printed lines joined; null where the row prints none. */
function cell(value: unknown): string | null {
  if (typeof value === "number") return String(value);
  if (typeof value === "string") return value.trim() === "" ? null : value;
  if (Array.isArray(value)) {
    const lines = value.filter((line): line is string => typeof line === "string" && line.trim() !== "");
    return lines.length === 0 ? null : lines.join(" · ");
  }
  return null;
}

/**
 * A cell of a column the sidecar marks `words: true`: the printed text with the site's word list's Greek for the words it
 * prints, the English the printed text (a plain string where it prints none of them); and the forms it found.
 */
function worded(value: string | null): { readonly cell: ConfigurationTable["rows"][number]["cells"][string]; readonly words: readonly string[] } {
  if (value === null) return { cell: null, words: [] };
  const glossed = greekWords(value);
  return { cell: textValue(typeset({ el: glossed.el, en: value })), words: glossed.words };
}

export function mapConfigurations(ctx: Context): ConfigurationParts | undefined {
  const rows = list((ctx.collected.collection as unknown as Row).configurations);
  const map = ctx.site.configurations;
  if (map === undefined) {
    if (rows.length > 0) refuse(ctx.files.site, "configurations", `collected.json prints ${rows.length} configurations; give configurations`);
    return undefined;
  }
  if (!map.complete && map.note === undefined) refuse(ctx.files.site, "configurations.note", "a table that is not complete says why");
  map.columns.forEach((column, at) => {
    if (!rows.some((row) => cell(row[column.value]) !== null)) refuse(ctx.files.site, `configurations.columns[${at}].value`, `no configuration prints "${column.value}"`);
  });
  // A misprinted cell is shown as the maker's own words printed under the same column on another row, never as new words.
  map.fixes.forEach((fix, at) => {
    const field = `configurations.fixes[${at}]`;
    if (!map.columns.some((column) => column.value === fix.value)) refuse(ctx.files.site, `${field}.value`, `"${fix.value}" is not a column of the table`);
    const cells = rows.map((row) => cell(row[fix.value]));
    if (!cells.includes(fix.printed)) refuse(ctx.files.site, `${field}.printed`, `no configuration prints "${fix.printed}" under "${fix.value}"`);
    if (!cells.includes(fix.use)) refuse(ctx.files.site, `${field}.use`, `no configuration prints "${fix.use}" under "${fix.value}"`);
  });
  const shown = (key: string, value: string | null): string | null =>
    value === null ? null : (map.fixes.find((fix) => fix.value === key && fix.printed === value)?.use ?? value);
  // Round 17, wave 8: a marked column's cells take the word list's Greek; the mark on a column that prints none of its words is refused.
  const cells = rows.map((row) =>
    map.columns.map((column) => {
      const value = shown(column.value, cell(row[column.value]));
      return { key: column.value, ...(column.words === true ? worded(value) : { cell: value, words: [] }) };
    }),
  );
  map.columns.forEach((column, at) => {
    if (column.words !== true) return;
    const found = cells.some((row) => row.some((entry) => entry.key === column.value && entry.words.length > 0));
    if (!found) refuse(ctx.files.site, `configurations.columns[${at}].words`, `no configuration prints a word of the site's word list under "${column.value}"`);
  });
  return {
    table: {
      source: map.source,
      complete: map.complete,
      ...(map.note === undefined ? {} : { note: map.note }),
      columns: map.columns.map((column) => ({ key: column.value, label: column.label })),
      rows: cells.map((row) => ({ cells: Object.fromEntries(row.map((entry) => [entry.key, entry.cell])) })),
    },
    words: [...new Set(cells.flatMap((row) => row.flatMap((entry) => entry.words)))],
  };
}

export function mapCodes(ctx: Context): SiteCollection["codes"] {
  const collection = ctx.collected.collection as unknown as Row;
  const models = list(collection.models);
  const versions = list(collection.versions);
  const map = ctx.site.codes;
  if (map === undefined) {
    if (models.length > 0) refuse(ctx.files.site, "codes", `collected.json prints ${models.length} codes; give codes`);
    return undefined;
  }
  // The measures a build's facts may repeat: everything the digest reads as printed, and the versions as the sheet prints them.
  const printed = `${printedText(ctx)}|${JSON.stringify(versions).toLowerCase().replace(/[\s ]+/g, "").replace(/×/g, "x")}`;
  const builds = map.builds.map((build, at) => {
    if (!versions.some((version) => version.name === build.version)) refuse(ctx.files.site, `codes.builds[${at}].version`, `no version of collected.json is "${build.version}"`);
    build.facts.forEach((fact, index) => checkCopy(ctx, `codes.builds[${at}].facts[${index}]`, fact, printed));
    return { name: build.name, facts: build.facts.map((fact) => typeset(fact)) };
  });
  const images = ctx.collected.collection.images;
  const codes = models.map((model) => {
    const code = String(model.code);
    const photos = (Array.isArray(model.images) ? (model.images as readonly string[]) : []).map((file) => {
      const image = images.find((entry) => entry.file === file);
      if (image === undefined) refuse(ctx.files.collected, "collection.models", `"${file}" of ${code} is not an image of collected.json`);
      const caption = image.caption ?? code;
      return {
        src: null,
        width: null,
        height: null,
        alt: { el: `${ctx.brand.name} ${code}`, en: `${ctx.brand.name} ${code}` },
        caption: { el: caption, en: caption },
        rights: "review" as const,
      };
    });
    return { code, photos };
  });
  return { source: map.source, ...(map.note === undefined ? {} : { note: map.note }), codes, builds };
}
