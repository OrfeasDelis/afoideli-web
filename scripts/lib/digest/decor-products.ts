// Decors printed with codes: each is a product of the collection, as the site's model has it (a decor has a
// page of its own; a colour of it never does). The decor rows are grouped by the key the sidecar names (`by`, a family such
// as Groove or Step); each group is one product record. Each row is one finish of it: the collection's colour whose name
// the row prints as whole words (or, for a family the sidecar gives variants, the variant it prints: decor-variants.ts),
// grouped by surface when the family prints more than one, coded as printed in the one size row of its size and
// thickness, its photograph the row's own; two rows that land on one finish are refused. A size whose rows print no
// thickness keeps it null, unknown, and the product's unknown says so. A row printed in two or three colours with one
// code is one finish, named by them as printed («Amaranto-Rosato»). Nothing is combined that the rows do not print. A
// family whose rows all print one drawing of the piece (the sidecar's `shared`, with the reason) shows it as the
// product's picture, tied to no finish. A row whose photograph, seen, shows another row (the sidecar's `untied`, by the
// row's code, with the note why) has none: its finish shows no picture, as a row printed without one.
import type { z } from "zod";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { fitInside } from "./measure.ts";
import { lowerFirst, slugify } from "./names.ts";
import { collectedImage, greek, listed, picturePath, type Context } from "./context.ts";
import { checkVariants, variantsNote, variantsPrinted } from "./decor-variants.ts";
import { imageRights, MAX_SIDE, pictureJob, type PictureJob } from "./media.ts";
import { NO_DESCRIPTION } from "./products.ts";
import { printedThickness, provedImage } from "./range.ts";
import type { CollectedDecorEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { nbsp, printsWords, textValue, typeset } from "./text.ts";

type SiteProduct = z.output<typeof ProductSchema>;
type Source = SiteProduct["sources"][number];


interface DecorRow {
  readonly index: number;
  readonly decor: CollectedDecorEntry;
  readonly group: string;
  readonly colour: string;
  readonly code: string;
}

/** A decor row's family (the value of the sidecar's key), the collection colour its name prints, and its code. */
function readRow(ctx: Context, by: string, colours: readonly string[], decor: CollectedDecorEntry, index: number): DecorRow {
  const field = `collection.decors[${index}]`;
  const group = (decor as Readonly<Record<string, unknown>>)[by];
  if (typeof group !== "string" || group.trim() === "") refuse(ctx.files.collected, `${field}.${by}`, `a decor product's row prints its ${by}`);
  const code = decor.code ?? null;
  if (code === null || Object.keys(decor.codes).length > 0) refuse(ctx.files.collected, `${field}.code`, "a decor product's row prints a code, one, in code");
  // A colour, as a variant, is read in the row's name as whole words: «Alba» is not printed in «Albatros».
  const named = [...colours.filter((colour) => printsWords(decor.name, colour)), ...variantsPrinted(ctx, group, decor.name)];
  const longest = named.filter((colour) => !named.some((other) => other !== colour && other.includes(colour)));
  if (longest.length === 0) refuse(ctx.files.collected, `${field}.name`, `"${decor.name}" names no colour of the collection`);
  return { index, decor, group, colour: printedColours(ctx, field, decor.name, longest), code };
}

/**
 * The colour a row's name prints: one of the collection's, or two or three of them printed together, joined by a hyphen
 * («Amaranto-Rosato», «Cotone-Rosato-Mattone»), which is one finish with the row's one code, named as printed (as
 * SensiTerre's multi-colour decors). Colours the name prints apart are refused.
 */
function printedColours(ctx: Context, field: string, name: string, colours: readonly string[]): string {
  const [only] = colours;
  if (colours.length === 1 && only !== undefined) return only;
  const ordered = [...colours].sort((a, b) => name.indexOf(a) - name.indexOf(b));
  const together = ordered.join("-");
  if (!name.includes(together)) refuse(ctx.files.collected, `${field}.name`, `"${name}" names ${colours.length === 2 ? "two" : colours.length} colours (${listed(ordered)}) of the collection apart`);
  return together;
}

const unique = <T>(values: readonly T[]): readonly T[] => [...new Set(values)];

function decorProduct(ctx: Context, name: string, rows: readonly DecorRow[], sources: readonly Source[]): { readonly record: SiteProduct; readonly jobs: readonly PictureJob[] } {
  const spec = ctx.site.decorProducts;
  if (spec === undefined) throw new Error("decorProduct: no decorProducts");
  const type = spec.types[name] ?? refuse(ctx.files.site, "decorProducts.types", `no type for "${name}" (${listed(Object.keys(spec.types))})`);
  const slug = `${ctx.site.slug}-${slugify(name)}`;
  const surfaces = unique(rows.map((row) => row.decor.surface ?? ""));
  const several = surfaces.length > 1;
  const finishId = (row: DecorRow): string => slugify(several ? `${row.colour} ${row.decor.surface ?? ""}` : row.colour);
  // A finish takes one row: two rows that land on one finish (one colour or variant in one surface, printed twice or in
  // two sizes) would give it two codes, and its size rows would keep one of them.
  rows.forEach((row) => {
    const first = rows.find((other) => finishId(other) === finishId(row));
    if (first !== undefined && first !== row) {
      refuse(ctx.files.collected, `collection.decors[${row.index}].name`, `"${row.decor.name}" lands on the finish "${finishId(row)}" of "${name}", as collection.decors[${first.index}] ("${first.decor.name}") does: a finish takes one row`);
    }
  });
  // An untied row's photograph is no picture of it (decorProducts.untied): the row is read as printed without one.
  const untied = new Map(spec.untied.map((entry) => [entry.code, entry.note]));
  const imageOf = (row: DecorRow): string | null => (row.decor.image == null || untied.has(row.code) ? null : row.decor.image);
  const rowImages = unique(rows.map(imageOf).filter((image): image is string => image !== null));
  const shared = spec.shared[name];
  // One drawing may be collected once per row under different file names: the address it came from is the picture.
  const pictures = unique(rowImages.map((file) => collectedImage(ctx, file, "decorProducts").url ?? file));
  if (shared !== undefined && pictures.length > 1) refuse(ctx.files.site, `decorProducts.shared["${name}"]`, `its rows print ${pictures.length} different photographs; tie each by the proof`);
  const images = shared === undefined ? rowImages : rowImages.slice(0, 1);
  const alt = (file: string) => {
    if (shared !== undefined) return { el: `${name}, ${lowerFirst(type.el)}`, en: `${name}, ${lowerFirst(type.en)}` };
    const row = rows.find((candidate) => imageOf(candidate) === file);
    // The surface follows the colour unless the colour's printed name already holds it («Talc Matt», Matt: «Talc Matt»).
    const surface = several && row?.decor.surface && !printsWords(row.colour, row.decor.surface, { anyCase: true }) ? ` ${row.decor.surface}` : "";
    const shown = row === undefined ? name : `${name} ${row.colour}${surface}`;
    return { el: `${shown}, ${lowerFirst(type.el)}`, en: `${shown}, ${lowerFirst(type.en)}` };
  };
  const gallery = images.map((file) => {
    const image = collectedImage(ctx, file, "decorProducts");
    if (image.width == null || image.height == null) refuse(ctx.files.collected, "collection.images", `${file} has no pixel size`);
    return { src: picturePath(ctx, file, slug), ...fitInside(image.width, image.height, MAX_SIDE), alt: alt(file), ...imageRights(ctx, image) };
  });
  const sizes = unique(rows.map((row) => JSON.stringify([row.decor.size ?? "", row.decor.thickness ?? null])));
  const formats = sizes.map((key) => {
    const [size, thickness] = JSON.parse(key) as [string, string | null];
    const members = rows.filter((row) => JSON.stringify([row.decor.size ?? "", row.decor.thickness ?? null]) === key);
    const field = `collection.decors[${members[0]?.index ?? 0}]`;
    if (size === "") refuse(ctx.files.collected, `${field}.size`, "a decor product's row prints its size");
    return {
      format: nbsp(size),
      thickness: thickness === null ? null : printedThickness(ctx, `${field}.thickness`, thickness),
      codes: Object.fromEntries(members.map((row) => [finishId(row), row.code])),
    };
  });
  const finishes = rows.map((row) => {
    const swatch = provedImage(ctx, row.colour);
    const own = imageOf(row);
    const image = own === null || shared !== undefined ? -1 : images.indexOf(own);
    const surface = row.decor.surface ?? null;
    return {
      id: finishId(row),
      name: row.colour,
      swatch: swatch === null ? null : picturePath(ctx, swatch),
      status: "documented" as const,
      note: { el: row.code, en: row.code },
      ...(several && surface !== null ? { group: typeset({ el: greek(ctx, surface), en: surface }) } : {}),
      ...(image === -1 ? {} : { image }),
    };
  });
  const sizeLabel = sizes.length === 1 ? { el: "Μέγεθος", en: "Size" } : { el: "Μεγέθη", en: "Sizes" };
  // A size whose rows print no thickness keeps it null, unknown, as a value no source gives: the record says so.
  const unthick = formats.filter((row) => row.thickness === null).map((row) => `«${row.format}»`);
  const unknown = [
    NO_DESCRIPTION,
    ...(shared === undefined ? [] : [shared]),
    ...variantsNote(ctx, name),
    ...rows.map((row) => untied.get(row.code)).filter((note): note is string => note !== undefined),
    ...(unthick.length === 0
      ? []
      : [`The source prints no thickness for the ${unthick.length === 1 ? "size" : "sizes"} ${unthick.join(", ")}: the thickness stays null, unknown (the site's placeholder in review), and the record cannot be published until a source prints it.`]),
    ...(ctx.site.copy.greek === "translated" ? [`The source prints no Greek: this record's type and surface names are translated (data/site.json) and await the owner's review.`] : []),
  ];
  const surface = surfaces.length === 1 && surfaces[0] !== "" ? (surfaces[0] ?? null) : null;
  const record: SiteProduct = {
    id: slug,
    slug,
    status: ctx.brand.status,
    sources: [...sources],
    ...(unknown.length === 0 ? {} : { unknown }),
    name,
    brand: ctx.brand.slug,
    collection: ctx.site.slug,
    category: ctx.site.category,
    type: typeset(type),
    summary: null,
    formats,
    formatLegend: [],
    finishes,
    keyFacts: [
      { label: sizeLabel, value: typeset({ el: formats.map((row) => row.format).join(" · "), en: formats.map((row) => row.format).join(" · ") }).el },
      ...(surface === null ? [] : [{ label: { el: "Επιφάνεια", en: "Surface" }, value: textValue(typeset({ el: greek(ctx, surface), en: surface })) }]),
    ],
    downloads: [],
    enquiry: { types: [...ctx.site.enquiry] },
    gallery,
    media: { card: gallery[0] ?? { src: null, width: null, height: null, alt: { el: `${name}, ${lowerFirst(type.el)}`, en: `${name}, ${lowerFirst(type.en)}` }, rights: "review" } },
    imageMode: spec.imageMode,
  };
  return { record, jobs: images.map((file) => pictureJob(ctx, file, slug)) };
}

export interface DecorProductParts {
  readonly products: readonly SiteProduct[];
  readonly jobs: readonly PictureJob[];
}

/** The decor products of a collection whose sidecar declares decorProducts; none otherwise. */
export function mapDecorProducts(ctx: Context, sources: readonly Source[]): DecorProductParts {
  const spec = ctx.site.decorProducts;
  if (spec === undefined) return { products: [], jobs: [] };
  const { decors, colours } = ctx.collected.collection;
  if (decors.length === 0) return refuse(ctx.files.site, "decorProducts", "collected.json prints no decors");
  const names = colours.map((colour) => colour.name);
  const withheld = new Set(ctx.site.withheld.map((entry) => entry.code));
  const shown = decors.flatMap((decor, index) => (decor.code != null && withheld.has(decor.code) ? [] : [{ decor, index }]));
  checkVariants(ctx, spec.by, decors, shown.map(({ decor }) => decor));
  const rows = shown.map(({ decor, index }) => readRow(ctx, spec.by, names, decor, index));
  spec.untied.forEach((entry, at) => {
    // Every row that prints the code is untied, so each must be printed with the image the entry names.
    const named = rows.filter((candidate) => candidate.code === entry.code);
    if (named.length === 0) refuse(ctx.files.site, `decorProducts.untied[${at}].code`, `no decor row the record shows prints the code ${entry.code}`);
    for (const row of named) {
      if (row.decor.image !== entry.image) refuse(ctx.files.site, `decorProducts.untied[${at}].image`, `collection.decors[${row.index}] (${entry.code}) prints ${row.decor.image ?? "no photograph"}, not ${entry.image}`);
    }
  });
  const groups = unique(rows.map((row) => row.group));
  const stray = Object.keys(spec.shared).find((family) => !groups.includes(family));
  if (stray !== undefined) refuse(ctx.files.site, `decorProducts.shared["${stray}"]`, `no decor row prints this family (${listed(groups)})`);
  const built = groups.map((group) => decorProduct(ctx, group, rows.filter((row) => row.group === group), sources));
  return { products: built.map(({ record }) => record), jobs: built.flatMap(({ jobs }) => jobs) };
}
