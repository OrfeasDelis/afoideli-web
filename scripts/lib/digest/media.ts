// The record's photographs and the pictures the script writes for them. A photograph is a file collected.json lists, in
// the slot the sidecar gives it (card, hero, portraits, wide), with the sidecar's alt text; its «Στη φωτογραφία» rows are
// its printed caption only («ROLE: product size / product size»), the printed role read through the sidecar's roles. A
// value the sidecar corrects is replaced only by the same value printed elsewhere in collected.json. Every picture is
// written under its own file's name, fitted inside 1600 px and never enlarged, its rights "review" until the brand file
// states the maker's permission (then "cleared", naming who states it).
import type { z } from "zod";
import type { CollectionSchema } from "../../../lib/content/schemas/records.ts";
import { fitInside } from "./measure.ts";
import { allImages, collectedImage, picturePath, type Context } from "./context.ts";
import type { CollectedImageEntry, PictureChoice } from "./schemas.ts";
import { refuse } from "./schemas.ts";

type SiteCollection = z.output<typeof CollectionSchema>;
type ImageRef = SiteCollection["media"]["card"];
type ShownRow = NonNullable<ImageRef["shown"]>[number];

/** The longest side a picture is written at. */
export const MAX_SIDE = 1600;

/** A picture to write: the collected file, its public path, and its pixel size as written and as collected (null: read from the file). */
export interface PictureJob {
  readonly from: string;
  readonly to: string;
  readonly width: number | null;
  readonly height: number | null;
  readonly sourceWidth: number | null;
  readonly sourceHeight: number | null;
}

/** The job for a file, in the collection's folder or in a product's; the size is collected.json's when it lists the file. */
export function pictureJob(ctx: Context, file: string, folder?: string, listed?: { readonly width?: number | null; readonly height?: number | null }): PictureJob {
  const entry = listed ?? allImages(ctx).find((image) => image.file === file);
  const width = entry?.width ?? null;
  const height = entry?.height ?? null;
  const size = width === null || height === null ? null : fitInside(width, height, MAX_SIDE);
  return { from: file, to: picturePath(ctx, file, folder), width: size?.width ?? null, height: size?.height ?? null, sourceWidth: width, sourceHeight: height };
}

/** Each picture once, by its public path, in path order; two files under one path stop the digest. */
export function uniqueJobs(ctx: Context, jobs: readonly PictureJob[]): readonly PictureJob[] {
  const byPath = new Map<string, PictureJob>();
  for (const job of jobs) {
    const known = byPath.get(job.to);
    if (known !== undefined && known.from !== job.from) refuse(ctx.files.collected, "images", `${known.from} and ${job.from} would both be written to ${job.to}: two pictures collected.json lists (the collection's, a product's, an option's) have one file name`);
    byPath.set(job.to, known ?? job);
  }
  return [...byPath.values()].sort((a, b) => a.to.localeCompare(b.to));
}

const ROLE = /^([A-Z][A-Z ]*[A-Z]):\s*(.+)$/;
const SIZE_AT_END = /\s(\d+(?:[.,]\d+)?\s?[x×]\s?\d+(?:[.,]\d+)?.*)$/;

/** The caption with the sidecar's corrections: each printed text it names is in the caption, each replacement printed elsewhere. */
function corrected(ctx: Context, choice: PictureChoice, field: string, caption: string): string {
  return choice.fixes.reduce((text, fix, index) => {
    const at = `${field}.fixes[${index}]`;
    if (!text.includes(fix.printed)) refuse(ctx.files.site, `${at}.printed`, `"${fix.printed}" is not in the caption of ${choice.file}`);
    const { collection } = ctx.collected;
    const elsewhere = [
      ...collection.images.filter((image) => image.file !== choice.file).map((image) => image.caption ?? ""),
      text.split(fix.printed).join("\u0000"),
      ...collection.sizes.map((row) => row.size),
    ];
    if (!elsewhere.some((printed) => printed.includes(fix.use))) refuse(ctx.files.site, `${at}.use`, `"${fix.use}" is not printed elsewhere in collected.json`);
    return text.split(fix.printed).join(fix.use);
  }, caption);
}

/** The printed caption as rows: a role, then each product with the size printed after it, if any; none when the sidecar says the caption is no such list. */
function shownRows(ctx: Context, choice: PictureChoice, field: string, caption: string | null | undefined): readonly ShownRow[] {
  if (caption == null || choice.caption === "none") return [];
  const parts = corrected(ctx, choice, field, caption).split(" / ");
  const rows = parts.reduce<{ readonly role: string | null; readonly rows: readonly ShownRow[] }>(
    (state, part) => {
      const labelled = ROLE.exec(part.trim());
      const printedRole = labelled?.[1] ?? null;
      const item = (labelled?.[2] ?? part).trim();
      const role = printedRole === null ? state.role : (ctx.site.roles[printedRole] ?? refuse(ctx.files.site, "roles", `no system role for the printed role "${printedRole}"`));
      if (role === null) return refuse(ctx.files.collected, "collection.images", `the caption of ${choice.file} prints no role before "${item}"`);
      const size = SIZE_AT_END.exec(item);
      const product = size === null ? item : item.slice(0, size.index).trim();
      return { role, rows: [...state.rows, { role, product, size: size?.[1]?.trim() ?? null }] };
    },
    { role: null, rows: [] },
  );
  return rows.rows;
}

/** Whether a collected picture is a drawing cut from one of the maker's documents: of kind «drawing», read from a PDF. */
export function isSheetDrawing(image: Pick<CollectedImageEntry, "kind" | "sourceUrl" | "url">): boolean {
  return image.kind === "drawing" && [image.url, image.sourceUrl].some((address) => /\.pdf(?:[#?].*)?$/iu.test(address ?? ""));
}

/**
 * The rights of a picture with a file: cleared, naming the source, when the brand file states the maker's permission. A
 * drawing cut from a data sheet names the owner's statement on such drawings, and stays under review where the brand file
 * does not state it.
 */
export function imageRights(ctx: Context, image?: Pick<CollectedImageEntry, "kind" | "sourceUrl" | "url">): { readonly rights: "cleared"; readonly rightsSource: string } | { readonly rights: "review" } {
  const rights = ctx.brand.rights;
  if (rights === undefined) return { rights: "review" };
  if (image === undefined || !isSheetDrawing(image)) return { rights: "cleared", rightsSource: rights.source };
  return rights.drawings === undefined ? { rights: "review" } : { rights: "cleared", rightsSource: rights.drawings };
}

/** The caption the sidecar names, as collected.json prints it; none where it names none. */
function namedCaption(ctx: Context, choice: PictureChoice, field: string): Pick<ImageRef, "caption"> {
  if (choice.shows === undefined) return {};
  const { name } = choice.shows;
  if (!JSON.stringify(ctx.collected).includes(JSON.stringify(name).slice(1, -1))) refuse(ctx.files.site, `${field}.shows.name`, `"${name}" is not printed in collected.json`);
  return { caption: { el: name, en: name } };
}

/** A photograph in its slot: the file fitted, the sidecar's alt text and position, the caption it names, the printed caption's rows. */
export function imageRef(ctx: Context, choice: PictureChoice, field: string): ImageRef {
  const image = collectedImage(ctx, choice.file, `${field}.file`);
  if (image.width == null || image.height == null) refuse(ctx.files.collected, "collection.images", `${choice.file} has no pixel size`);
  const shown = shownRows(ctx, choice, field, image.caption);
  return {
    src: picturePath(ctx, choice.file),
    ...fitInside(image.width, image.height, MAX_SIDE),
    alt: choice.alt,
    ...namedCaption(ctx, choice, field),
    ...(choice.position === undefined ? {} : { position: choice.position }),
    ...imageRights(ctx, image),
    ...(shown.length === 0 ? {} : { shown: [...shown] }),
  };
}

const pair = (first: ImageRef, second: ImageRef): [ImageRef, ImageRef] => [first, second];

export interface MediaParts {
  readonly media: SiteCollection["media"];
  readonly jobs: readonly PictureJob[];
}

export function mapMedia(ctx: Context): MediaParts {
  const { card, hero, portraits, wide } = ctx.site.media;
  const choices = [card, ...(hero === undefined ? [] : [hero]), ...(portraits ?? []), ...(wide === undefined ? [] : [wide])];
  return {
    media: {
      card: imageRef(ctx, card, "media.card"),
      ...(hero === undefined ? {} : { hero: imageRef(ctx, hero, "media.hero") }),
      ...(portraits === undefined ? {} : { portraits: pair(imageRef(ctx, portraits[0], "media.portraits[0]"), imageRef(ctx, portraits[1], "media.portraits[1]")) }),
      ...(wide === undefined ? {} : { wide: imageRef(ctx, wide, "media.wide") }),
    },
    jobs: choices.map((choice) => pictureJob(ctx, choice.file)),
  };
}
