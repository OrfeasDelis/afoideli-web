// The range of a collection, from the collected file as printed: its options (colours, or the surfaces or finishes the
// sidecar names as the options), its surfaces, one size row per surface with the printed size, thickness and the code of
// each option, the material images the sidecar proves, the thicknesses, the uses and the decors stated as printed.
// Nothing is combined that the source does not print: a size row holds only the codes its table prints.
// Round 17: colours printed per surface («White Matt», «White Glossy») become one colour in two surfaces, read through the
// surfaces' codeKeys; every image collected.json ties to an option is shown only with the sidecar's proof (optionImages),
// and one it leaves without proof is named in `untied`; a surface only decors print needs no entry of the record.
import type { z } from "zod";
import type { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { slugify } from "./names.ts";
import { greek, isCollectedFile, listed, picturePath, type Context } from "./context.ts";
import { pictureJob, type PictureJob } from "./media.ts";
import type { Collected } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { formatText, sizeText } from "./size-words.ts";
import { escapeRegExp, nbsp, textValue, typeset, typesetText, type Words } from "./text.ts";

type SiteCollection = z.output<typeof CollectionSchema>;
type Option = SiteCollection["colours"][number];
type Surface = SiteCollection["surfaces"][number];
type FormatRow = SiteCollection["formats"][string][number];
type Row = Collected["collection"]["sizes"][number];
type SidecarSurface = Context["site"]["surfaces"][number];

/** The key of `formats` and `material` when the record has no surfaces (SITE_PLAN.md 2.4). */
const NO_SURFACE = "_";

export type OptionsMode = "colours" | "surfaces" | "finishes";

/** The collected list that becomes the record's options: the sidecar's choice, else finishes for a product family. */
export function optionsMode(ctx: Context): OptionsMode {
  const { collection } = ctx.collected;
  if (ctx.site.options === undefined && ctx.site.printedFinishes !== undefined) return "finishes";
  return ctx.site.options ?? (collection.colours.length === 0 && collection.finishes.length > 0 ? "finishes" : "colours");
}

type CollectedDocument = Collected["collection"]["documents"][number];

/** The collected document the sidecar's printedFinishes names, with its extracted text; null when it names none. */
export function printedFinishesDocument(ctx: Context): { readonly document: CollectedDocument; readonly text: string } | null {
  const printed = ctx.site.printedFinishes;
  if (printed === undefined) return null;
  const { collection, products } = ctx.collected;
  const documents = [...collection.documents, ...products.flatMap((product) => product.documents)];
  const document = documents.find((candidate) => candidate.file === printed.document);
  const text = typeof document?.textFile === "string" ? ctx.input.documentTexts[document.textFile] : undefined;
  if (document === undefined || text === undefined) refuse(ctx.files.site, "printedFinishes.document", `"${printed.document}" is not a collected document with extracted text`);
  return { document, text };
}

const squashed = (value: string): string => value.replace(/\s+/g, " ").trim();

/** The sidecar's printed finishes as options, each name and code checked against the document's text. */
function documentFinishes(ctx: Context): readonly PrintedOption[] {
  const printed = ctx.site.printedFinishes;
  if (ctx.collected.collection.finishes.length > 0) refuse(ctx.files.site, "printedFinishes", "collected.json prints the finishes already");
  const found = printedFinishesDocument(ctx);
  if (printed === undefined || found === null) return [];
  const text = squashed(found.text);
  return printed.finishes.map((finish, index) => {
    const field = `printedFinishes.finishes[${index}]`;
    if (!text.includes(squashed(finish.name))) refuse(ctx.files.site, field, `"${finish.name}" is not printed in ${printed.document}`);
    if (!new RegExp(`(^|[^A-Za-z0-9])${escapeRegExp(finish.code)}([^A-Za-z0-9]|$)`).test(text)) refuse(ctx.files.site, field, `"${finish.code}" is not printed in ${printed.document}`);
    return { name: finish.name, swatch: null, code: finish.code, surface: null, field };
  });
}

/** An option as collected.json prints it, with the surface it is printed in when colours are printed per surface. */
interface PrintedOption {
  readonly name: string;
  readonly swatch: string | null;
  readonly code: string | null;
  readonly surface: string | null;
  readonly field: string;
}

/** A codeKey as a pattern that reads the colour's name out of a printed name: "{colour} Matt" reads «White» out of «White Matt». */
function codeKeyPattern(codeKey: string): RegExp {
  return new RegExp(`^${codeKey.split("{colour}").map(escapeRegExp).join("(.+)")}$`, "u");
}

/** The collected entries of the options' list, each read into its colour and its surface when colours are printed per surface. */
function printedOptions(ctx: Context, mode: OptionsMode): readonly PrintedOption[] {
  const { collection } = ctx.collected;
  if (ctx.site.printedFinishes !== undefined) {
    if (mode !== "finishes") refuse(ctx.files.site, "printedFinishes", `the options are the ${mode}, not the finishes`);
    return documentFinishes(ctx);
  }
  const list = mode === "surfaces" ? collection.surfaces : mode === "finishes" ? collection.finishes : collection.colours;
  const at = mode === "surfaces" ? "collection.surfaces" : mode === "finishes" ? "collection.finishes" : "collection.colours";
  return list.map((entry, index) => {
    const field = `${at}[${index}]`;
    const printedCode = (entry as { readonly code?: unknown }).code;
    const option: PrintedOption = { name: entry.name, swatch: entry.swatch ?? null, code: typeof printedCode === "string" ? printedCode : null, surface: null, field };
    if (!(mode === "colours" && ctx.site.coloursBySurface)) return option;
    const read = ctx.site.surfaces.flatMap((surface) => {
      const match = codeKeyPattern(surface.codeKey).exec(entry.name);
      return match?.[1] === undefined || surface.codeKey === "{colour}" ? [] : [{ colour: match[1], surface: surface.name }];
    });
    if (read.length === 0) refuse(ctx.files.collected, `${field}.name`, `"${entry.name}" is in no surface's codeKey (${listed(ctx.site.surfaces.map((surface) => surface.codeKey))})`);
    if (read.length > 1) refuse(ctx.files.collected, `${field}.name`, `"${entry.name}" is in two surfaces' codeKeys`);
    return { ...option, name: read[0]?.colour ?? entry.name, surface: read[0]?.surface ?? null };
  });
}

/**
 * A thickness as printed: "8 mm" is 8 and "8,5 mm" is 8.5, as every record so far stores it; one printed in another unit
 * or order («10 cm», «mm. 15 (nobile 4 mm.)*», wave 5) is kept as the printed text, never converted. A value that names
 * no unit (mm or cm) stops the digest: the page could not say what it measures.
 */
export function printedThickness(ctx: Context, field: string, printed: string): number | string {
  const text = printed.trim();
  const match = /^(\d+(?:[.,]\d+)?)\s?mm$/.exec(text);
  if (match?.[1] !== undefined) return Number(match[1].replace(",", "."));
  if (!/\d/.test(text) || !/(?:^|[^a-z])(?:mm|cm)(?![a-z])/i.test(text)) return refuse(ctx.files.collected, field, `"${printed}" prints no unit (mm or cm); the digest converts no value and adds no unit`);
  return nbsp(text);
}

export interface RangeParts {
  readonly colours: readonly Option[];
  readonly surfaces: readonly Surface[];
  readonly formats: Readonly<Record<string, readonly FormatRow[]>>;
  readonly material: SiteCollection["material"];
  readonly thickness: readonly (number | string)[];
  readonly jobs: readonly PictureJob[];
}

function unique<T>(values: readonly T[]): readonly T[] {
  return [...new Set(values)];
}

/**
 * Every tie collected.json makes between an option and an image needs the sidecar's proof of the same image (for the same
 * surface when colours are printed per surface), or the image named in `untied`; a proof that names another image stops.
 */
function checkTies(ctx: Context, printed: readonly PrintedOption[]): void {
  const { optionImages, untied } = ctx.site;
  const ties = printed.filter((option) => option.swatch !== null);
  for (const option of ties) {
    const proofs = optionImages.map((entry, index) => ({ entry, index })).filter(({ entry }) => entry.option === option.name && (option.surface === null || entry.surfaces.includes(option.surface)));
    const proof = proofs[0];
    if (proof === undefined) {
      if (!untied.some((entry) => entry.image === option.swatch)) {
        refuse(ctx.files.site, "optionImages", `collected.json ties "${option.name}" to ${option.swatch}; prove it in optionImages, or list the image in untied with the reason`);
      }
    } else if (proof.entry.image !== option.swatch) {
      const what = option.surface === null ? `"${option.name}"` : `"${option.name}" in ${option.surface}`;
      refuse(ctx.files.site, `optionImages[${proof.index}]`, `${what} is tied to ${proof.entry.image}, but collected.json ties it to ${option.swatch}`);
    }
  }
  untied.forEach((entry, index) => {
    if (!ties.some((option) => option.swatch === entry.image)) refuse(ctx.files.site, `untied[${index}].image`, `"${entry.image}" is tied to no option in collected.json`);
  });
}

function checkOptionImages(ctx: Context, names: readonly string[], surfaceNames: readonly string[]): void {
  ctx.site.optionImages.forEach((entry, index) => {
    const field = `optionImages[${index}]`;
    if (!names.includes(entry.option)) refuse(ctx.files.site, `${field}.option`, `"${entry.option}" is not an option of collected.json (${listed(names)})`);
    if (!isCollectedFile(ctx, entry.image)) refuse(ctx.files.site, `${field}.image`, `"${entry.image}" is not an image of collected.json`);
    const stray = entry.surfaces.find((name) => !surfaceNames.includes(name));
    if (stray !== undefined) refuse(ctx.files.site, `${field}.surfaces`, `"${stray}" is not a surface of the record (${listed(surfaceNames)})`);
  });
}

/**
 * The sidecar's surfaces, when the options are colours: one for each collected surface but those only decors print, and
 * none for a surface collected.json does not list.
 */
function sidecarSurfaces(ctx: Context, mode: OptionsMode): Context["site"]["surfaces"] {
  const { collection } = ctx.collected;
  const decorOnly = new Set(collection.decors.flatMap((decor) => (decor.surface == null ? [] : [decor.surface])));
  const collected = mode === "colours" ? collection.surfaces.map((surface) => surface.name) : [];
  const given = ctx.site.surfaces;
  const missing = collected.find((name) => !given.some((entry) => entry.name === name) && !decorOnly.has(name));
  if (missing !== undefined) refuse(ctx.files.site, "surfaces", `the collected surface "${missing}" has no entry`);
  const extra = given.find((entry) => !collected.includes(entry.name));
  if (extra !== undefined) refuse(ctx.files.site, "surfaces", `"${extra.name}" is not a surface of the record's options in collected.json (${listed(collected)})`);
  return given;
}

interface RowContext {
  readonly ctx: Context;
  readonly mode: OptionsMode;
  readonly optionIds: ReadonlyMap<string, string>;
  readonly surfaces: readonly SidecarSurface[];
}

/** One size row per surface it lists, each with the codes printed for its options in that surface. */
function rowsOf(rc: RowContext, row: Row, index: number): readonly (readonly [string, FormatRow])[] {
  const { ctx, mode, optionIds, surfaces } = rc;
  const field = `collection.sizes[${index}]`;
  if (row.thickness === null) refuse(ctx.files.collected, `${field}.thickness`, "a size row without a thickness is not mapped yet: the page would show a placeholder");
  const thickness = printedThickness(ctx, `${field}.thickness`, row.thickness);
  const options = mode === "surfaces" ? row.surfaces : row.colours;
  const stray = options.find((name) => !optionIds.has(name));
  if (stray !== undefined) refuse(ctx.files.collected, field, `"${stray}" is not an option of the collection (${listed([...optionIds.keys()])})`);
  const keys = mode === "colours" && surfaces.length > 0 ? row.surfaces : [null];
  const used = new Set<string>();
  const withheld = new Set(ctx.site.withheld.map((entry) => entry.code));
  const dropped = new Set<string | null>();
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
        if (code !== null && withheld.has(code)) return [];
        return [[optionIds.get(option) ?? option, code] as const];
      }),
    );
    // A row whose every printed code is withheld is not shown at all.
    const printed = options.some((option) => row.codes[template.replace("{colour}", option)] !== undefined);
    if (printed && Object.keys(codes).length === 0) dropped.add(name);
    // The printed real size; its Greek is the sidecar glossary's where the glossary gives the whole printed text (round 17,
    // wave 6: Emisferi's «… with a tolerance of 5 mm (artisanal product)», which its product's facts already give in Greek).
    const note = row.realSize == null ? {} : { note: typeset({ el: `Πραγματικό μέγεθος ${ctx.site.glossary[row.realSize] ?? row.realSize}`, en: `Real size ${row.realSize}` }) };
    // A row's label is a badge of the format legend (SITE_PLAN.md 2.8, rule 3); the maker's name for the format is none,
    // so it leads the size as printed («DOGHE TOSCANE 190: width 190 mm. – length 1.900 mm**»), and the size's English
    // words read in Greek on Greek pages where the sidecar opts in (round 17, wave 6: sizeWords, size-words.ts; the Greek
    // is the site's one word list's, words.ts).
    // Round 17, wave 8 (CN-20): a figure and the unit printed after it stay on one line.
    const format = typesetText(formatText(ctx, row, field));
    return [surface?.id ?? NO_SURFACE, { format, thickness, codes, ...note }] as const;
  });
  const unused = Object.keys(row.codes).find((key) => !used.has(key));
  if (unused !== undefined) refuse(ctx.files.collected, `${field}.codes`, `"${unused}" names no colour × surface; check the sidecar's codeKey`);
  return rows.filter((_, at) => !dropped.has(keys[at] ?? null));
}

/** Whether every size row that prints a surface has all its codes withheld. */
function printedOnlyOnWithheld(ctx: Context, surface: string): boolean {
  const withheld = new Set(ctx.site.withheld.map((entry) => entry.code));
  const rows = ctx.collected.collection.sizes.filter((row) => row.surfaces.includes(surface));
  return rows.length > 0 && rows.every((row) => Object.values(row.codes).length > 0 && Object.values(row.codes).every((code) => code !== null && withheld.has(code)));
}

/**
 * The one thickness the record states where the sidecar names it (round 17, wave 6: `thickness.use`), as stored: one of
 * the forms the size rows print, which differ only by the format legend's marks; null where the sidecar names none, and the
 * record states each printed thickness once. A form no row prints, a thickness printed one way, or forms that differ by
 * more than a mark stop the digest.
 */
function statedThickness(ctx: Context): number | string | null {
  const chosen = ctx.site.thickness;
  if (chosen === undefined) return null;
  const forms = unique(ctx.collected.collection.sizes.flatMap((row) => (row.thickness === null ? [] : [row.thickness.trim()])));
  if (!forms.includes(chosen.use)) refuse(ctx.files.site, "thickness.use", `"${chosen.use}" is printed by no size row`);
  if (forms.length < 2) refuse(ctx.files.site, "thickness", "every size row prints the thickness one way; leave thickness out");
  const badges = ctx.site.formatLegend.map((entry) => entry.badge).sort((a, b) => b.length - a.length);
  const bare = (text: string): string => badges.reduce((value, badge) => value.split(badge).join(""), text).trim();
  const other = forms.find((form) => bare(form) !== bare(chosen.use));
  if (other !== undefined) refuse(ctx.files.site, "thickness.use", `"${chosen.use}" and "${other}" differ by more than the format legend's marks`);
  return printedThickness(ctx, "thickness.use", chosen.use);
}

/** A printed option's or finish's name as the record shows it: with the sidecar's Greek where it lists the name (optionNames, CN-13). */
export function optionName(ctx: Context, printed: string): string | Words {
  const greek = ctx.site.optionNames?.[printed];
  return greek === undefined ? printed : { el: greek, en: printed };
}

/** Every name the sidecar gives Greek is an option of the collection or a finish of one of its products, as printed. */
export function checkOptionNames(ctx: Context): void {
  const { collection, products } = ctx.collected;
  const printed = new Set([...collection.colours, ...collection.finishes, ...collection.surfaces, ...products.flatMap((product) => product.finishes)].map((entry) => entry.name));
  for (const name of Object.keys(ctx.site.optionNames ?? {})) {
    if (!printed.has(name)) refuse(ctx.files.site, `optionNames["${name}"]`, "no option or finish of collected.json is named so");
  }
}

/** The record's unknown sentence for the printed names it gives in Greek (of `shown`, when given: a product's finishes). */
export function optionNamesNote(ctx: Context, shown?: readonly string[]): readonly string[] {
  const pairs = Object.entries(ctx.site.optionNames ?? {}).filter(([name]) => shown === undefined || shown.includes(name));
  if (pairs.length === 0) return [];
  const list = (items: readonly string[]): string => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`);
  const printed = list(pairs.map(([name]) => `«${name}»`));
  const greek = list(pairs.map(([, el]) => `«${el}»`));
  const which = pairs.length === 1 ? "name" : "names";
  return [`On the Greek page the printed finish ${which} ${printed} ${pairs.length === 1 ? "reads" : "read"} ${greek} (data/site.json, optionNames); colour names stay as printed, and the English page shows every name as printed.`];
}

/** The proved image of an option (its first proof), or none: an unproved tie stays untied. */
export function provedImage(ctx: Context, name: string): string | null {
  return ctx.site.optionImages.find((entry) => entry.option === name)?.image ?? null;
}

export function mapRange(ctx: Context): RangeParts {
  const mode = optionsMode(ctx);
  const printed = printedOptions(ctx, mode);
  const surfaces = sidecarSurfaces(ctx, mode);
  const names = [...unique(printed.map((option) => option.name))];
  checkOptionImages(ctx, names, surfaces.map((surface) => surface.name));
  checkTies(ctx, printed);
  const optionIds = new Map(names.map((name) => [name, slugify(name)]));
  const rc: RowContext = { ctx, mode, optionIds, surfaces };
  const rows = ctx.collected.collection.sizes.flatMap((row, index) => rowsOf(rc, row, index));
  const formats = rows.reduce<Record<string, readonly FormatRow[]>>((byKey, [key, row]) => ({ ...byKey, [key]: [...(byKey[key] ?? []), row] }), {});
  const byName = ctx.site.coloursBySurface;
  const materials = ctx.site.optionImages.filter((entry) => entry.surfaces.length > 0);
  const material = materials.reduce<Record<string, Record<string, { readonly src: string; readonly swatch: string }>>>((byOption, entry) => {
    const id = optionIds.get(entry.option) ?? entry.option;
    const src = picturePath(ctx, entry.image);
    const bySurface = Object.fromEntries(entry.surfaces.map((name) => [surfaces.find((surface) => surface.name === name)?.id ?? NO_SURFACE, { src, swatch: src }]));
    return { ...byOption, [id]: { ...(byOption[id] ?? {}), ...bySurface } };
  }, {});
  const swatches = names.map((name) => provedImage(ctx, name));
  const jobs = unique([...swatches.flatMap((image) => (image === null ? [] : [image])), ...materials.map((entry) => entry.image)]).map((image) => pictureJob(ctx, image));
  // Round 17, wave 6: one thickness printed with and without a legend mark is stated once, in the form the sidecar names.
  const stated = statedThickness(ctx);
  const thicknesses = (list: readonly (number | string | null)[]): (number | string)[] => {
    const printedOnce = [...unique(list.filter((value): value is number | string => value !== null))];
    return stated === null || printedOnce.length === 0 ? printedOnce : [stated];
  };
  return {
    colours: names.map((name, index) => {
      const code = byName ? null : (printed.find((option) => option.name === name)?.code ?? null);
      const image = swatches[index] ?? null;
      return {
        id: slugify(name),
        name: optionName(ctx, name),
        swatch: image === null ? null : picturePath(ctx, image),
        status: "documented" as const,
        // A code printed as the option's name (a palette of codes only) is not repeated beside it.
        ...(code === null || code === name ? {} : { note: { el: code, en: code } }),
        ...(ctx.site.optionsGroup === undefined ? {} : { group: ctx.site.optionsGroup }),
      };
    }),
    // A surface printed only on rows whose every code is withheld (SensiTerre's brick, Matte Silk) has no row to show.
    surfaces: surfaces.filter((surface) => (formats[surface.id] ?? []).length > 0 || !printedOnlyOnWithheld(ctx, surface.name)).map((surface) => ({
      id: surface.id,
      name: surface.label ?? surface.name,
      ...(surface.desc === undefined ? {} : { desc: surface.desc }),
      thickness: thicknesses((formats[surface.id] ?? []).map((row) => row.thickness)),
    })),
    formats,
    material,
    thickness: thicknesses(rows.map(([, row]) => row.thickness)),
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

/**
 * The printed sizes as one key fact: Μέγεθος for one, Μεγέθη for several, as printed, each once; a size's English words in
 * Greek on the Greek side where the sidecar opts in (sizeWords), as its rows show them.
 */
export function sizeFact(ctx: Context): readonly SiteCollection["keyFacts"][number][] {
  // Round 17, wave 6: a record whose sizes tab lists its named formats may state no sizes key fact (sizeFact: false).
  if (!ctx.site.sizeFact) {
    if (ctx.collected.collection.sizes.length === 0) refuse(ctx.files.site, "sizeFact", "collected.json prints no size row; leave sizeFact out");
    return [];
  }
  // A row whose every printed code is withheld is not shown (rowsOf), so its size is not stated either.
  const withheld = new Set(ctx.site.withheld.map((entry) => entry.code));
  const shown = ctx.collected.collection.sizes.filter((row) => {
    const codes = Object.values(row.codes);
    return codes.length === 0 || codes.some((code) => code === null || !withheld.has(code));
  });
  const sizes = unique(shown.map((row) => row.size));
  if (sizes.length === 0) return [];
  const label = plural(sizes.length, { el: "Μέγεθος", en: "Size" }, { el: "Μεγέθη", en: "Sizes" });
  const greek = sizes.map((size) => {
    const text = sizeText(ctx, size, `collection.sizes[${ctx.collected.collection.sizes.findIndex((row) => row.size === size)}].size`);
    return typeof text === "string" ? text : text.el;
  });
  return [{ label, value: textValue(typeset({ el: greek.join(" · "), en: sizes.join(" · ") })) }];
}

const joined = (names: readonly string[], and: string): string =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} ${and} ${names[names.length - 1]}`;

const DECOR_LINES = { one: { el: "Διακοσμητικό", en: "Decorative element" }, other: { el: "Διακοσμητικά", en: "Decorative elements" } } as const;

/**
 * The decors as the source prints them: decors printed with one shared size line, colours and surface are one line, and
 * the line says which decors share them, never which takes which. A decor printed with codes is a product of the
 * collection (decor-products.ts), which the sidecar's decorProducts declares; without it the digest stops.
 */
export function decorFacts(ctx: Context): readonly Words[] {
  if (ctx.site.decorProducts !== undefined) return [];
  const { decors } = ctx.collected.collection;
  decors.forEach((decor, index) => {
    if (Object.keys(decor.codes).length > 0 || (decor.code ?? null) !== null) {
      refuse(ctx.files.collected, `collection.decors[${index}].codes`, "a decor printed with codes is a product of the collection: give decorProducts in data/site.json");
    }
  });
  const words = ctx.site.decorLines ?? DECOR_LINES;
  const groups = decors.reduce<readonly { readonly key: string; readonly names: readonly string[]; readonly decor: (typeof decors)[number] }[]>((list, decor) => {
    const key = JSON.stringify([decor.size, decor.thickness ?? null, decor.realSize ?? null, decor.colours, decor.surface ?? null]);
    const found = list.find((group) => group.key === key);
    return found === undefined ? [...list, { key, names: [decor.name], decor }] : list.map((group) => (group === found ? { ...group, names: [...group.names, decor.name] } : group));
  }, []);
  return groups.map(({ names, decor }) => {
    const colours = decor.colours.length === 0 ? null : { count: decor.colours.length, names: decor.colours.join(", ") };
    const surface = decor.surface ?? null;
    const real = decor.realSize ?? null;
    const el = [decor.size, decor.thickness ?? null, real && `πραγματικό μέγεθος ${real}`, colours && `σε ${colours.count} ${colours.count === 1 ? "χρώμα" : "χρώματα"} (${colours.names})`, surface && greek(ctx, surface)];
    const en = [decor.size, decor.thickness ?? null, real && `real size ${real}`, colours && `in ${colours.count} ${colours.count === 1 ? "colour" : "colours"} (${colours.names})`, surface];
    const lead = plural(names.length, words.one, words.other);
    const line = (head: string, list: string, parts: readonly (string | null)[]): string => {
      const shown = parts.filter((part): part is string => part !== null && part !== "");
      return shown.length === 0 ? `${head} ${list}.` : `${head} ${list}: ${shown.join(", ")}.`;
    };
    return typeset({ el: line(lead.el, joined(names, "και"), el), en: line(lead.en, joined(names, "and"), en) });
  });
}
