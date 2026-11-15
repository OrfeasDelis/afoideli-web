// The range of a collection, from the collected file as printed: its options (colours, or the surfaces or finishes the
// sidecar names as the options), its surfaces, one size row per surface with the printed size, thickness and the code of
// each option, the material images the sidecar proves, the thicknesses, the uses and the decors stated as printed.
// Nothing is combined that the source does not print: a size row holds only the codes its table prints.
import type { z } from "zod";
import type { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { slugify } from "../scraped/translate.ts";
import { collectedImage, greek, listed, picturePath, type Context } from "./context.ts";
import { pictureJob, type PictureJob } from "./media.ts";
import type { Collected } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { typeset, type Words } from "./text.ts";

type SiteCollection = z.output<typeof CollectionSchema>;
type Option = SiteCollection["colours"][number];
type Surface = SiteCollection["surfaces"][number];
type FormatRow = SiteCollection["formats"][string][number];
type Row = Collected["collection"]["sizes"][number];

/** The key of `formats` and `material` when the record has no surfaces (SITE_PLAN.md 2.4). */
const NO_SURFACE = "_";

export type OptionsMode = "colours" | "surfaces" | "finishes";

/** The collected list that becomes the record's options: the sidecar's choice, else finishes for a product family. */
export function optionsMode(ctx: Context): OptionsMode {
  const { collection } = ctx.collected;
  return ctx.site.options ?? (collection.colours.length === 0 && collection.finishes.length > 0 ? "finishes" : "colours");
}

interface PrintedOption {
  readonly name: string;
  readonly swatch: string | null;
}

function printedOptions(ctx: Context, mode: OptionsMode): readonly PrintedOption[] {
  const { collection } = ctx.collected;
  const list = mode === "surfaces" ? collection.surfaces : mode === "finishes" ? collection.finishes : collection.colours;
  return list.map((entry) => ({ name: entry.name, swatch: entry.swatch ?? null }));
}

/** A size or thickness in millimetres, as printed: "8 mm" is 8, "8,5 mm" is 8.5; any other unit stops the digest. */
export function millimetres(ctx: Context, field: string, printed: string): number {
  const match = /^(\d+(?:[.,]\d+)?)\s?mm$/.exec(printed.trim());
  if (match?.[1] === undefined) return refuse(ctx.files.collected, field, `"${printed}" is not printed in mm; the digest converts no unit`);
  return Number(match[1].replace(",", "."));
}

export interface RangeParts {
  readonly colours: readonly Option[];
  readonly surfaces: readonly Surface[];
  readonly formats: Readonly<Record<string, readonly FormatRow[]>>;
  readonly material: SiteCollection["material"];
  readonly thickness: readonly number[];
  readonly jobs: readonly PictureJob[];
}

/** Each option's image: the one the sidecar proves, else the swatch the collector tied; two different ones stop the digest. */
function optionImage(ctx: Context, option: PrintedOption): string | null {
  const proved = ctx.site.optionImages.find((entry) => entry.option === option.name)?.image ?? null;
  if (proved !== null && option.swatch !== null && proved !== option.swatch) {
    refuse(ctx.files.site, "optionImages", `"${option.name}" is tied to ${proved}, but collected.json ties it to ${option.swatch}`);
  }
  return proved ?? option.swatch;
}

function checkOptionImages(ctx: Context, options: readonly PrintedOption[], surfaceNames: readonly string[]): void {
  ctx.site.optionImages.forEach((entry, index) => {
    const field = `optionImages[${index}]`;
    if (!options.some((option) => option.name === entry.option)) {
      refuse(ctx.files.site, `${field}.option`, `"${entry.option}" is not an option of collected.json (${listed(options.map((option) => option.name))})`);
    }
    collectedImage(ctx, entry.image, `${field}.image`);
    const stray = entry.surfaces.find((name) => !surfaceNames.includes(name));
    if (stray !== undefined) refuse(ctx.files.site, `${field}.surfaces`, `"${stray}" is not a surface of the record (${listed(surfaceNames)})`);
  });
}

/** The sidecar's surfaces, one for each collected surface and no other, when the options are colours. */
function sidecarSurfaces(ctx: Context, mode: OptionsMode): Context["site"]["surfaces"] {
  const collected = mode === "colours" ? ctx.collected.collection.surfaces.map((surface) => surface.name) : [];
  const given = ctx.site.surfaces;
  const missing = collected.find((name) => !given.some((entry) => entry.name === name));
  if (missing !== undefined) refuse(ctx.files.site, "surfaces", `the collected surface "${missing}" has no entry`);
  const extra = given.find((entry) => !collected.includes(entry.name));
  if (extra !== undefined) refuse(ctx.files.site, "surfaces", `"${extra.name}" is not a surface of the record's options in collected.json (${listed(collected)})`);
  return given;
}

interface RowContext {
  readonly ctx: Context;
  readonly mode: OptionsMode;
  readonly optionIds: ReadonlyMap<string, string>;
  readonly surfaces: Context["site"]["surfaces"];
}

/** One size row per surface it lists, each with the codes printed for its options in that surface. */
function rowsOf(rc: RowContext, row: Row, index: number): readonly (readonly [string, FormatRow])[] {
  const { ctx, mode, optionIds, surfaces } = rc;
  const field = `collection.sizes[${index}]`;
  if (row.thickness === null) refuse(ctx.files.collected, `${field}.thickness`, "a size row without a thickness is not mapped yet: the page would show a placeholder");
  const thickness = millimetres(ctx, `${field}.thickness`, row.thickness);
  const options = mode === "surfaces" ? row.surfaces : row.colours;
  const stray = options.find((name) => !optionIds.has(name));
  if (stray !== undefined) refuse(ctx.files.collected, field, `"${stray}" is not an option of the collection (${listed([...optionIds.keys()])})`);
  const keys = mode === "colours" && surfaces.length > 0 ? row.surfaces : [null];
  const used = new Set<string>();
  const rows = keys.map((name) => {
    const surface = name === null ? undefined : surfaces.find((entry) => entry.name === name);
    if (name !== null && surface === undefined) refuse(ctx.files.collected, `${field}.surfaces`, `"${name}" is not a surface of the collection`);
    const template = surface?.codeKey ?? "{colour}";
    const codes = Object.fromEntries(
      options.flatMap((option) => {
        const key = template.replace("{colour}", option);
        const code = row.codes[key];
        if (code === undefined) return [];
        used.add(key);
        return [[optionIds.get(option) ?? option, code] as const];
      }),
    );
    const note = row.realSize == null ? {} : { note: { el: `Πραγματικό μέγεθος ${row.realSize}`, en: `Real size ${row.realSize}` } };
    return [surface?.id ?? NO_SURFACE, { format: row.size, thickness, codes, ...note }] as const;
  });
  const unused = Object.keys(row.codes).find((key) => !used.has(key));
  if (unused !== undefined) refuse(ctx.files.collected, `${field}.codes`, `"${unused}" names no colour × surface; check the sidecar's codeKey`);
  return rows;
}

function unique<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)];
}

export function mapRange(ctx: Context): RangeParts {
  const mode = optionsMode(ctx);
  const options = printedOptions(ctx, mode);
  const surfaces = sidecarSurfaces(ctx, mode);
  checkOptionImages(ctx, options, surfaces.map((surface) => surface.name));
  const optionIds = new Map(options.map((option) => [option.name, slugify(option.name)]));
  const rc: RowContext = { ctx, mode, optionIds, surfaces };
  const rows = ctx.collected.collection.sizes.flatMap((row, index) => rowsOf(rc, row, index));
  const formats = rows.reduce<Record<string, readonly FormatRow[]>>((byKey, [key, row]) => ({ ...byKey, [key]: [...(byKey[key] ?? []), row] }), {});
  const images = options.map((option) => ({ option, image: optionImage(ctx, option) }));
  const jobs = images.flatMap(({ image }) => (image === null ? [] : [pictureJob(ctx, image)]));
  const material = Object.fromEntries(
    ctx.site.optionImages
      .filter((entry) => entry.surfaces.length > 0)
      .map((entry) => {
        const src = picturePath(ctx, entry.image);
        const bySurface = entry.surfaces.map((name) => [surfaces.find((surface) => surface.name === name)?.id ?? NO_SURFACE, { src, swatch: src }] as const);
        return [optionIds.get(entry.option) ?? entry.option, Object.fromEntries(bySurface)] as const;
      }),
  );
  return {
    colours: images.map(({ option, image }) => ({
      id: slugify(option.name),
      name: option.name,
      swatch: image === null ? null : picturePath(ctx, image),
      status: "documented" as const,
      ...(ctx.site.optionsGroup === undefined ? {} : { group: ctx.site.optionsGroup }),
    })),
    surfaces: surfaces.map((surface) => ({
      id: surface.id,
      name: surface.label ?? surface.name,
      ...(surface.desc === undefined ? {} : { desc: surface.desc }),
      thickness: [...unique((formats[surface.id] ?? []).map((row) => row.thickness).filter((value): value is number => value !== null))],
    })),
    formats,
    material,
    thickness: unique(rows.map(([, row]) => row.thickness).filter((value): value is number => value !== null)),
    jobs,
  };
}

// ---------------------------------------------------------------- uses, sizes and decors, stated as printed

/** The uses the sidecar reads from the collected applications: each collected text has an entry, and each entry a text. */
export function mapApplications(ctx: Context): SiteCollection["applications"] {
  const printed = ctx.collected.collection.applications.map((entry) => entry.text);
  ctx.site.applications.forEach((entry, index) => {
    if (!printed.includes(entry.from)) refuse(ctx.files.site, `applications[${index}].from`, `"${entry.from}" is not an application of collected.json`);
  });
  const missing = printed.find((text) => !ctx.site.applications.some((entry) => entry.from === text));
  if (missing !== undefined) refuse(ctx.files.site, "applications", `"${missing}" of collected.json has no entry; map it, or give it "as": []`);
  return [...unique(ctx.site.applications.flatMap((entry) => entry.as))];
}

const plural = (count: number, one: Words, other: Words): Words => (count === 1 ? one : other);

/** The printed sizes as one key fact: Μέγεθος for one, Μεγέθη for several, as printed, each once. */
export function sizeFact(ctx: Context): readonly SiteCollection["keyFacts"][number][] {
  const sizes = unique(ctx.collected.collection.sizes.map((row) => row.size));
  if (sizes.length === 0) return [];
  const label = plural(sizes.length, { el: "Μέγεθος", en: "Size" }, { el: "Μεγέθη", en: "Sizes" });
  return [{ label, value: typeset({ el: sizes.join(" · "), en: sizes.join(" · ") }).el }];
}

const joined = (names: readonly string[], and: string): string =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;

/**
 * The decors as the source prints them: decors printed with one shared size line, colours and surface are one line, and
 * the line says which decors share them, never which takes which. A decor with codes would be a product: not mapped yet.
 */
export function decorFacts(ctx: Context): readonly Words[] {
  const { decors } = ctx.collected.collection;
  decors.forEach((decor, index) => {
    if (Object.keys(decor.codes).length > 0 || (decor.code ?? null) !== null) {
      refuse(ctx.files.collected, `collection.decors[${index}].codes`, "decors with codes are not mapped yet; they would be products of the collection");
    }
  });
  const groups = decors.reduce<readonly { readonly key: string; readonly names: readonly string[]; readonly decor: (typeof decors)[number] }[]>((list, decor) => {
    const key = JSON.stringify([decor.size, decor.thickness ?? null, decor.colours, decor.surface ?? null]);
    const found = list.find((group) => group.key === key);
    return found === undefined ? [...list, { key, names: [decor.name], decor }] : list.map((group) => (group === found ? { ...group, names: [...group.names, decor.name] } : group));
  }, []);
  return groups.map(({ names, decor }) => {
    const colours = decor.colours.length === 0 ? null : { count: decor.colours.length, names: decor.colours.join(", ") };
    const surface = decor.surface ?? null;
    const el = [decor.size, decor.thickness ?? null, colours && `σε ${colours.count} ${colours.count === 1 ? "χρώμα" : "χρώματα"} (${colours.names})`, surface && greek(ctx, surface)];
    const en = [decor.size, decor.thickness ?? null, colours && `in ${colours.count} ${colours.count === 1 ? "colour" : "colours"} (${colours.names})`, surface];
    const lead = plural(names.length, { el: "Διακοσμητικό", en: "Decorative element" }, { el: "Διακοσμητικά", en: "Decorative elements" });
    const line = (head: string, list: string, parts: readonly (string | null)[]): string => {
      const shown = parts.filter((part): part is string => part !== null && part !== "");
      return shown.length === 0 ? `${head} ${list}.` : `${head} ${list}: ${shown.join(", ")}.`;
    };
    return typeset({ el: line(lead.el, joined(names, "και"), el), en: line(lead.en, joined(names, "and"), en) });
  });
}
