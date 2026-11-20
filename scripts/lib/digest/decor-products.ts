// Decors printed with codes (round 17): each is a product of the collection, as the site's model has it (a decor has a
// page of its own; a colour of it never does). The decor rows are grouped by the key the sidecar names (`by`, a family such
// as Groove or Step); each group is one product record. Each row is one finish of it: the collection's colour whose name
// the row prints, grouped by surface when the family prints more than one, coded as printed in the one size row of its
// size and thickness, its photograph the row's own. Nothing is combined that the rows do not print. A family whose rows all
// print one drawing of the piece (the sidecar's `shared`, with the reason) shows it as the product's picture, tied to no finish.
import type { z } from "zod";
import type { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { fitInside, lowerFirst, slugify } from "../scraped/translate.ts";
import { collectedImage, greek, listed, picturePath, type Context } from "./context.ts";
import { MAX_SIDE, pictureJob, type PictureJob } from "./media.ts";
import { millimetres, provedImage } from "./range.ts";
import type { CollectedDecorEntry } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { textValue, typeset } from "./text.ts";

type SiteProduct = z.output<typeof ProductSchema>;
type Source = SiteProduct["sources"][number];

const NO_DESCRIPTION = { el: "[PLACEHOLDER] Περιγραφή προϊόντος", en: "[PLACEHOLDER] Product description" } as const;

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
  const named = colours.filter((colour) => decor.name.includes(colour));
  const longest = named.filter((colour) => !named.some((other) => other !== colour && other.includes(colour)));
  if (longest.length !== 1) {
    refuse(ctx.files.collected, `${field}.name`, `"${decor.name}" names ${longest.length === 0 ? "no colour" : `two colours (${listed(longest)})`} of the collection`);
  }
  return { index, decor, group, colour: longest[0] ?? "", code };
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
  const rowImages = unique(rows.flatMap((row) => (row.decor.image == null ? [] : [row.decor.image])));
  const shared = spec.shared[name];
  // One drawing may be collected once per row under different file names: the address it came from is the picture.
  const pictures = unique(rowImages.map((file) => collectedImage(ctx, file, "decorProducts").url ?? file));
  if (shared !== undefined && pictures.length > 1) refuse(ctx.files.site, `decorProducts.shared["${name}"]`, `its rows print ${pictures.length} different photographs; tie each by the proof`);
  const images = shared === undefined ? rowImages : rowImages.slice(0, 1);
  const alt = (file: string) => {
    if (shared !== undefined) return { el: `${name}, ${lowerFirst(type.el)}`, en: `${name}, ${lowerFirst(type.en)}` };
    const row = rows.find((candidate) => candidate.decor.image === file);
    const shown = row === undefined ? name : `${name} ${row.colour}${several && row.decor.surface ? ` ${row.decor.surface}` : ""}`;
    return { el: `${shown}, ${lowerFirst(type.el)}`, en: `${shown}, ${lowerFirst(type.en)}` };
  };
  const gallery = images.map((file) => {
    const image = collectedImage(ctx, file, "decorProducts");
    if (image.width == null || image.height == null) refuse(ctx.files.collected, "collection.images", `${file} has no pixel size`);
    return { src: picturePath(ctx, file, slug), ...fitInside(image.width, image.height, MAX_SIDE), alt: alt(file), rights: "review" as const };
  });
  const sizes = unique(rows.map((row) => JSON.stringify([row.decor.size ?? "", row.decor.thickness ?? null])));
  const formats = sizes.map((key) => {
    const [size, thickness] = JSON.parse(key) as [string, string | null];
    const members = rows.filter((row) => JSON.stringify([row.decor.size ?? "", row.decor.thickness ?? null]) === key);
    const field = `collection.decors[${members[0]?.index ?? 0}]`;
    if (size === "") refuse(ctx.files.collected, `${field}.size`, "a decor product's row prints its size");
    return {
      format: size,
      thickness: thickness === null ? null : millimetres(ctx, `${field}.thickness`, thickness),
      codes: Object.fromEntries(members.map((row) => [finishId(row), row.code])),
    };
  });
  const finishes = rows.map((row) => {
    const swatch = provedImage(ctx, row.colour);
    const image = row.decor.image == null || shared !== undefined ? -1 : images.indexOf(row.decor.image);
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
  const unknown = [
    ...(shared === undefined ? [] : [shared]),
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
    summary: { ...NO_DESCRIPTION },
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
  const rows = decors.map((decor, index) => readRow(ctx, spec.by, names, decor, index));
  const groups = unique(rows.map((row) => row.group));
  const stray = Object.keys(spec.shared).find((family) => !groups.includes(family));
  if (stray !== undefined) refuse(ctx.files.site, `decorProducts.shared["${stray}"]`, `no decor row prints this family (${listed(groups)})`);
  const built = groups.map((group) => decorProduct(ctx, group, rows.filter((row) => row.group === group), sources));
  return { products: built.map(({ record }) => record), jobs: built.flatMap(({ jobs }) => jobs) };
}
