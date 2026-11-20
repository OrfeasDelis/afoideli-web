// The files collected.json names, relative to the collection folder. A collector on another machine may write a file as
// an absolute path ("C:/Users/…/scraping/CERAMICA-CIELO/ENJOY/images/x.jpg"): a path that runs through the collection
// folder is read as the part after it, the path every other file of the folder is written with; any other absolute path
// stops the digest, naming the field. collected.json itself is never rewritten: this is how it is read.
import type { Collected } from "./schemas.ts";
import { refuse } from "./schemas.ts";

const ABSOLUTE = /^(?:[A-Za-z]:[\\/]|[\\/])/;

/** A file's path relative to the folder: unchanged when relative, the part after the folder when it runs through it. */
function relative(file: string, folder: string, refusal: () => never): string {
  if (!ABSOLUTE.test(file)) return file;
  const written = file.replace(/\\/g, "/");
  const at = written.lastIndexOf(`/${folder}/`);
  return at === -1 ? refusal() : written.slice(at + folder.length + 2);
}

type Fields<T> = { readonly [K in keyof T]: T[K] };

/** collected.json with every file path relative to the folder; stops on an absolute path outside it. */
export function relativePaths(collected: Collected, folder: string, file: string): Collected {
  const fix = (path: string, field: string): string =>
    relative(path, folder, () => refuse(file, field, `"${path}" is not inside ${folder}: write it relative to the collection folder`));
  const maybe = (path: string | null | undefined, field: string): string | null | undefined => (path == null ? path : fix(path, field));
  const images = <T extends { readonly file: string }>(list: readonly T[], at: string): T[] => list.map((image, index) => ({ ...image, file: fix(image.file, `${at}[${index}].file`) }));
  const documents = <T extends { readonly file?: string | null | undefined; readonly textFile?: unknown }>(list: readonly T[], at: string): T[] =>
    list.map((document, index) => ({
      ...document,
      file: maybe(document.file, `${at}[${index}].file`),
      ...(typeof document.textFile === "string" ? { textFile: fix(document.textFile, `${at}[${index}].textFile`) } : {}),
    }));
  const options = <T extends { readonly swatch?: string | null | undefined }>(list: readonly T[], at: string): T[] =>
    list.map((option, index) => ({ ...option, swatch: maybe(option.swatch, `${at}[${index}].swatch`) }));
  const { collection, products } = collected;
  const mapped: Fields<Collected> = {
    ...collected,
    collection: {
      ...collection,
      colours: options(collection.colours, "collection.colours"),
      finishes: options(collection.finishes, "collection.finishes"),
      surfaces: options(collection.surfaces, "collection.surfaces"),
      decors: collection.decors.map((decor, index) => ({ ...decor, image: maybe(decor.image, `collection.decors[${index}].image`) })),
      images: images(collection.images, "collection.images"),
      documents: documents(collection.documents, "collection.documents"),
    },
    products: products.map((product, at) => ({
      ...product,
      images: images(product.images, `products[${at}].images`),
      documents: documents(product.documents, `products[${at}].documents`),
    })),
  };
  return mapped;
}
