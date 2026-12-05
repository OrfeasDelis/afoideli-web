// Integrity rule 3: the keys inside a record name the record's own options and surfaces.
// `FormatRow.codes` keys are option ids (colours on a collection, finishes on a product); `formats` keys and the
// inner keys of `material` are surface ids, or the single key "_" without surfaces; `material`'s outer keys are colour
// ids; every row label is a badge of the record's legend; a technical row has one value per column. Option and
// surface ids are unique within the record, so that each key names one option.
import { NO_SURFACE } from "../constants.ts";
import { problem } from "../problems.ts";
import type { PathSegment, Problem } from "../problems.ts";
import type { Collection, FormatLegend, FormatRow, Product, TechTable } from "../schemas/index.ts";
import type { ContentSet } from "../source.ts";
import { checkSeparate } from "./separate.ts";

function list(ids: Iterable<string>): string {
  const all = [...ids];
  return all.length ? all.join(", ") : "none";
}

function duplicates(file: string, items: readonly { readonly id: string }[], field: string): Problem[] {
  return items.flatMap((item, i) =>
    items.findIndex((other) => other.id === item.id) < i
      ? [problem(file, [field, i, "id"], "rule-3", `"${item.id}" is used by an earlier entry: ids are unique within the record`)]
      : [],
  );
}

function checkRows(
  file: string,
  base: readonly PathSegment[],
  rows: readonly FormatRow[],
  options: ReadonlySet<string>,
  legend: readonly FormatLegend[],
  optionWord: string,
): Problem[] {
  const badges = new Set(legend.map((entry) => entry.badge));
  return rows.flatMap((row, i) => [
    ...Object.keys(row.codes)
      .filter((code) => !options.has(code))
      .map((code) => problem(file, [...base, i, "codes", code], "rule-3", `"${code}" is not a ${optionWord} of this record (${list(options)})`)),
    ...(row.label === undefined || badges.has(row.label)
      ? []
      : [problem(file, [...base, i, "label"], "rule-3", `"${row.label}" is not a badge of the record's formatLegend (${list(badges)})`)]),
  ]);
}

function checkTechnical(file: string, technical: TechTable | undefined): Problem[] {
  if (!technical) return [];
  const columns = technical.columns.length;
  return technical.rows.flatMap((row, i) =>
    row.values.length === columns
      ? []
      : [problem(file, ["technical", "rows", i, "values"], "rule-3", `${row.values.length} values for ${columns} columns: one value per column`)],
  );
}

function surfaceKeyProblem(file: string, path: readonly PathSegment[], key: string, surfaces: ReadonlySet<string>): Problem[] {
  if (surfaces.size === 0) {
    return key === NO_SURFACE ? [] : [problem(file, path, "rule-3", `the collection has no surfaces, so the only key is "${NO_SURFACE}"`)];
  }
  if (surfaces.has(key)) return [];
  const message =
    key === NO_SURFACE
      ? `"${NO_SURFACE}" stands for no surfaces, but the collection has surfaces (${list(surfaces)})`
      : `"${key}" is not a surface of this collection (${list(surfaces)})`;
  return [problem(file, path, "rule-3", message)];
}

/** Each colour chart's id once, and an option's chart one of the record's charts. */
function checkCharts(file: string, data: Collection): Problem[] {
  const charts = data.charts ?? [];
  const ids = new Set(charts.map((chart) => chart.id));
  return [
    ...duplicates(file, charts, "charts"),
    ...data.colours.flatMap((colour, i) =>
      colour.chart === undefined || ids.has(colour.chart)
        ? []
        : [problem(file, ["colours", i, "chart"], "rule-3", `"${colour.chart}" is not a colour chart of this collection (${list(ids)})`)],
    ),
  ];
}

function checkCollection(file: string, data: Collection): Problem[] {
  const colours = new Set(data.colours.map((colour) => colour.id));
  const surfaces = new Set(data.surfaces.map((surface) => surface.id));
  const formats = Object.entries(data.formats).flatMap(([key, rows]) => [
    ...surfaceKeyProblem(file, ["formats", key], key, surfaces),
    ...checkRows(file, ["formats", key], rows, colours, data.formatLegend, "colour"),
  ]);
  const material = Object.entries(data.material).flatMap(([colour, bySurface]) =>
    colours.has(colour)
      ? Object.keys(bySurface).flatMap((key) => surfaceKeyProblem(file, ["material", colour, key], key, surfaces))
      : [problem(file, ["material", colour], "rule-3", `"${colour}" is not a colour of this collection (${list(colours)})`)],
  );
  return [
    ...duplicates(file, data.colours, "colours"),
    ...duplicates(file, data.surfaces, "surfaces"),
    ...formats,
    ...material,
    ...checkTechnical(file, data.technical),
    ...checkCharts(file, data),
  ];
}

/** A finish's `image` is a position in the product's gallery. */
function checkFinishImages(file: string, data: Product): Problem[] {
  const count = data.gallery.length;
  const where = count === 0 ? "its gallery is empty" : `its gallery holds ${count} (positions 0 to ${count - 1})`;
  return data.finishes.flatMap((finish, i) =>
    finish.image === undefined || finish.image < count
      ? []
      : [problem(file, ["finishes", i, "image"], "rule-3", `"${finish.image}" is not a photograph of this product: ${where}`)],
  );
}

function checkProduct(file: string, data: Product): Problem[] {
  const finishes = new Set(data.finishes.map((finish) => finish.id));
  return [
    ...duplicates(file, data.finishes, "finishes"),
    ...checkRows(file, ["formats"], data.formats, finishes, data.formatLegend, "finish"),
    ...checkFinishImages(file, data),
    ...checkTechnical(file, data.technical),
    // Colour charts are a collection's; a product holds none for a finish to name.
    ...data.finishes.flatMap((finish, i) =>
      finish.chart === undefined ? [] : [problem(file, ["finishes", i, "chart"], "rule-3", `"${finish.chart}" names a colour chart, but a product holds none`)],
    ),
    // The articles sold separately that the product takes: what a group, a size's code and a photograph may say of them.
    ...checkSeparate(file, data),
  ];
}

export function checkKeys(content: ContentSet): Problem[] {
  return [
    ...content.entities.collection.flatMap(({ file, data }) => checkCollection(file, data)),
    ...content.entities.product.flatMap(({ file, data }) => checkProduct(file, data)),
  ];
}
