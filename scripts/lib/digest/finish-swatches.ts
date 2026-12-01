// The picture of a product's finish that is no option of the collection (products.finishSwatches): the materials of a
// part ordered separately for some of the collection's products, Fima's handles and rosettes, each shown by its own
// page's picture. A finish the collection lists takes its picture from optionImages, as the collection's own option;
// one it does not list takes it from here, by its printed name, with the proof: every product finish of that name
// shows the picture as its swatch, and the picture is written once, in the collection's folder. Each entry names a
// finish some product prints and the collection does not list, once, and a picture collected.json lists; the digest
// stops on any other, so the word never outlives its need. Without it nothing changes. Pure.
import { allImages, picturePath, type Context } from "./context.ts";
import { pictureJob, type PictureJob } from "./media.ts";
import { optionsMode } from "./range.ts";
import { refuse } from "./schemas.ts";

type Entries = NonNullable<Context["site"]["products"]>["finishSwatches"];

const entriesOf = (ctx: Context): Entries => ctx.site.products?.finishSwatches ?? [];

/** The names of the collection's own options: the list the record shows as its options. */
function optionNames(ctx: Context): ReadonlySet<string> {
  const { collection } = ctx.collected;
  const mode = optionsMode(ctx);
  const list = mode === "surfaces" ? collection.surfaces : mode === "finishes" ? collection.finishes : collection.colours;
  return new Set(list.map((option) => option.name));
}

/** Each entry names a finish some product prints and the collection does not list, once, and a picture collected.json lists. */
export function checkFinishSwatches(ctx: Context): void {
  const entries = entriesOf(ctx);
  if (entries.length === 0) return;
  const printed = new Set(ctx.collected.products.flatMap((product) => product.finishes.map((finish) => finish.name)));
  const options = optionNames(ctx);
  const images = new Set(allImages(ctx).map((image) => image.file));
  entries.forEach((entry, at) => {
    const field = `products.finishSwatches[${at}]`;
    if (!printed.has(entry.finish)) refuse(ctx.files.site, `${field}.finish`, `"${entry.finish}" is a finish of no product`);
    if (options.has(entry.finish)) refuse(ctx.files.site, `${field}.finish`, `"${entry.finish}" is an option of the collection: prove its picture in optionImages`);
    if (entries.findIndex((other) => other.finish === entry.finish) !== at) refuse(ctx.files.site, `${field}.finish`, `"${entry.finish}" is named twice`);
    if (!images.has(entry.image)) refuse(ctx.files.site, `${field}.image`, `"${entry.image}" is not an image of collected.json`);
  });
}

/** The public path of the swatch the sidecar gives a product finish by its printed name; null where it gives none. */
export function finishSwatch(ctx: Context, name: string): string | null {
  const entry = entriesOf(ctx).find((candidate) => candidate.finish === name);
  return entry === undefined ? null : picturePath(ctx, entry.image);
}

/** The pictures to write for those swatches, each once, in the collection's folder. */
export function finishSwatchJobs(ctx: Context): readonly PictureJob[] {
  return [...new Set(entriesOf(ctx).map((entry) => entry.image))].map((image) => pictureJob(ctx, image));
}
