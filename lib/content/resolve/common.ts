// The resolvers of the shared stored types into their views: copy into the page's language, numbers formatted by
// lib/format.ts, links into final hrefs, and a null inside a declared row into "[PLACEHOLDER]". Every text a record gives
// a page, its copy, names and printed values, is drawn with each figure joined by a non-breaking space to the unit printed
// after it, so that the two stay on one line (lib/format.ts, joinUnits, the digest's own rule), through localized, text
// and texts or joinUnits itself; the stored value never changes. A code and a norm are left as printed, since a visitor
// copies them as they are, and so are addresses, ids and contact details, which are no text.
import { PLACEHOLDER } from "../constants.ts";
import { formatFileSize, formatMeasure, joinUnits } from "../../format.ts";
import { mediaAddress } from "../../media-base.ts";
import { contactPath, pagePath } from "../routes.ts";
import type {
  Action,
  Download,
  EditorialBlock,
  FormatLegend,
  FormatRow,
  ImageRef,
  LinkTarget,
  Localized,
  MaterialImage,
  NavItem,
  Option,
  ProductOption,
  SetScope,
  ShownRow,
  SpecRow,
  Surface,
  TechTable,
  Text,
} from "../schemas/index.ts";
import type {
  DownloadView,
  EditorialView,
  FormatLegendView,
  FormatRowView,
  ImageView,
  LinkView,
  MaterialView,
  NavItemView,
  OptionView,
  SetScopeView,
  ShownView,
  SpecRowView,
  SurfaceView,
  TechTableView,
} from "../views.ts";
import { hrefOf } from "./context.ts";
import type { Context } from "./context.ts";

/** What the downloads list shows for a size or languages a source does not give. */
const NONE = "—";
/** The separator in meta lines: "IT · EN", "Kronos · Washbasin". */
export const LIST_SEPARATOR = " · ";

/** A localized text in the page's language, each figure joined to the unit printed after it. */
export function localized(ctx: Context, value: Localized): string {
  return joinUnits(value[ctx.locale]);
}

export function optionalLocalized(ctx: Context, value: Localized | undefined): string | undefined {
  return value === undefined ? undefined : localized(ctx, value);
}

/** A text printed once for both languages, or written in each, as localized draws it. */
export function text(ctx: Context, value: Text): string {
  return joinUnits(typeof value === "string" ? value : value[ctx.locale]);
}

/** A value in a declared row: null is unknown and reads [PLACEHOLDER]; a published record holds none. */
export function rowValue(ctx: Context, value: Text | null): string {
  return value === null ? PLACEHOLDER : text(ctx, value);
}

export function texts(ctx: Context, values: readonly Localized[] | undefined): string[] {
  return (values ?? []).map((value) => localized(ctx, value));
}

function shownView(ctx: Context, row: ShownRow): ShownView {
  return {
    role: joinUnits(row.role),
    product: joinUnits(row.product),
    size: row.size === null ? null : joinUnits(row.size),
    href: row.ref ? hrefOf(ctx, row.ref.type, row.ref.id) : undefined,
  };
}

/**
 * The address a page writes for a file the records name by its path: under /media/, the picture store's when
 * MEDIA_BASE_URL is set (lib/media-base.ts), else the path itself, served from public/media; any other path as it is.
 */
export function pictureAddress(ctx: Context, path: string): string {
  return mediaAddress(ctx.media, path);
}

/** A swatch as a view gives it: its file's address, or null where the record names none. */
function swatchAddress(ctx: Context, swatch: string | null): string | null {
  return swatch === null ? null : pictureAddress(ctx, swatch);
}

/** An image with its file, or null: the template shows the dot-grid image placeholder in its place. */
export function imageView(ctx: Context, image: ImageRef): ImageView | null {
  if (image.src === null || image.width === null || image.height === null) return null;
  return {
    src: pictureAddress(ctx, image.src),
    width: image.width,
    height: image.height,
    alt: localized(ctx, image.alt),
    caption: optionalLocalized(ctx, image.caption),
    position: image.position,
    shown: image.shown?.map((row) => shownView(ctx, row)),
  };
}

/** An optional image: undefined when the record does not declare it, so its section does not render. */
export function optionalImage(ctx: Context, image: ImageRef | undefined): ImageView | null | undefined {
  return image === undefined ? undefined : imageView(ctx, image);
}

export function imagePair(ctx: Context, pair: readonly [ImageRef, ImageRef] | undefined): readonly [ImageView | null, ImageView | null] | undefined {
  return pair === undefined ? undefined : [imageView(ctx, pair[0]), imageView(ctx, pair[1])];
}

export function targetHref(ctx: Context, target: LinkTarget): string {
  if ("page" in target) return pagePath(target.page, ctx.locale);
  if ("external" in target) return target.external;
  return hrefOf(ctx, target.type, target.id);
}

/** An authored action. Contact with a request type or showroom carries them as its query. */
export function actionView(ctx: Context, action: Action): LinkView {
  const toContact = "page" in action.target && action.target.page === "contact" && (action.enquiry !== undefined || action.showroom !== undefined);
  return {
    label: localized(ctx, action.label),
    href: toContact ? contactPath(ctx.locale, { type: action.enquiry, showroom: action.showroom }) : targetHref(ctx, action.target),
    external: "external" in action.target,
  };
}

export function navItemView(ctx: Context, item: NavItem): NavItemView {
  return { id: item.id, label: localized(ctx, item.label), href: targetHref(ctx, item.target), external: "external" in item.target };
}

export function optionView(ctx: Context, option: Option | ProductOption): OptionView {
  const group = optionalLocalized(ctx, option.group);
  const view = {
    id: option.id,
    name: text(ctx, option.name),
    swatch: swatchAddress(ctx, option.swatch),
    status: option.status,
    note: optionalLocalized(ctx, option.note),
    ...(group === undefined ? {} : { group }),
    ...(option.chart === undefined ? {} : { chart: option.chart }),
  };
  return "image" in option && option.image !== undefined ? { ...view, image: option.image } : view;
}

/** A stored thickness in the page's language: a number of millimetres with its unit, or the text the supplier printed, its figures joined to their units. */
export function thicknessText(ctx: Context, value: number | string): string {
  return typeof value === "string" ? joinUnits(value) : formatMeasure(value, "mm", ctx.locale);
}

export function thicknessList(ctx: Context, values: readonly (number | string)[]): string[] {
  return values.map((value) => thicknessText(ctx, value));
}

export function surfaceView(ctx: Context, surface: Surface): SurfaceView {
  return { id: surface.id, name: joinUnits(surface.name), desc: optionalLocalized(ctx, surface.desc), thickness: thicknessList(ctx, surface.thickness) };
}

export function formatRowView(ctx: Context, row: FormatRow): FormatRowView {
  return {
    format: text(ctx, row.format),
    thickness: row.thickness === null ? PLACEHOLDER : thicknessText(ctx, row.thickness),
    codes: Object.fromEntries(Object.entries(row.codes).map(([option, code]) => [option, code ?? PLACEHOLDER])),
    grip: row.grip,
    label: row.label === undefined ? undefined : joinUnits(row.label),
    note: optionalLocalized(ctx, row.note),
  };
}

export function legendView(ctx: Context, legend: readonly FormatLegend[]): FormatLegendView[] {
  return legend.map((entry) => ({ badge: joinUnits(entry.badge), meaning: localized(ctx, entry.meaning) }));
}

export function materialView(ctx: Context, material: Readonly<Record<string, Readonly<Record<string, MaterialImage>>>>): Record<string, Record<string, MaterialView>> {
  return Object.fromEntries(
    Object.entries(material).map(([colour, bySurface]) => [
      colour,
      Object.fromEntries(Object.entries(bySurface).map(([surface, image]) => [surface, { src: swatchAddress(ctx, image.src), swatch: swatchAddress(ctx, image.swatch) }])),
    ]),
  );
}

export function specRows(ctx: Context, rows: readonly SpecRow[]): SpecRowView[] {
  return rows.map((row) => ({ label: localized(ctx, row.label), value: rowValue(ctx, row.value) }));
}

/**
 * A technical table in the page's language: its headings, labels and values, each a plain string as printed or in the
 * page's language (a heading may carry Greek for the words it prints). A row's norm is as printed; "" where the source
 * prints none (DCOF and the declarations, a specific gravity, a footnote), which shows no norm; null where the source
 * prints one no one has read, unknown, which reads «[PLACEHOLDER]» as an unread value does (a published record holds
 * none).
 */
export function techTableView(ctx: Context, table: TechTable | undefined): TechTableView | undefined {
  if (table === undefined) return undefined;
  return {
    columns: table.columns.map((column) => text(ctx, column)),
    rows: table.rows.map((row) => ({
      label: localized(ctx, row.label),
      norm: row.norm ?? PLACEHOLDER,
      values: row.values.map((value) => rowValue(ctx, value)),
      span: row.span,
    })),
    source: localized(ctx, table.source),
  };
}

/**
 * A download as the downloads list (components/ui/Downloads) takes it: the size written for the language, the languages
 * joined, the file as its address.
 */
export function downloadView(ctx: Context, download: Download): DownloadView {
  return {
    label: text(ctx, download.label),
    type: download.type,
    size: download.sizeBytes === null ? NONE : formatFileSize(download.sizeBytes, ctx.locale),
    lang: download.languages.length ? download.languages.join(LIST_SEPARATOR) : NONE,
    source: joinUnits(download.source),
    status: download.status,
    url: download.file === null ? "" : pictureAddress(ctx, download.file),
  };
}

export function scopeView(ctx: Context, scope: SetScope | undefined): SetScopeView | undefined {
  if (scope === undefined) return undefined;
  return { included: texts(ctx, scope.included), separate: texts(ctx, scope.separate), shown: texts(ctx, scope.shown) };
}

export function editorialView(ctx: Context, block: EditorialBlock): EditorialView {
  return {
    eyebrow: optionalLocalized(ctx, block.eyebrow),
    title: localized(ctx, block.title),
    body: localized(ctx, block.body),
    image: imageView(ctx, block.image),
    link: block.link ? actionView(ctx, block.link) : undefined,
  };
}
