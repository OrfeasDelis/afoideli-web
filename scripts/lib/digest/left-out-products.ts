// The products a sidecar leaves out (products.leaveOut; scraping/README.md): a product collected.json prints that the
// editor takes off the record whole, by its printed code or its name, with the note saying why (Fima Slide's F5081/5N,
// by the owner's word of 2026-12-05). The digest drops it before the record is made, so that no product record, picture,
// card, list or count of the record holds it, and writes the note in the collection's unknown; collected.json keeps it
// as printed. A product leaves only by this key, and only whole: a name no collected product of the record has, the same
// product named twice, every product left out, and a left-out product that the sidecar or anything the digest writes
// still names stop the digest.
import type { DigestInput } from "./context.ts";
import { slugify } from "./names.ts";
import type { Collected, CollectedProductEntry, SiteSidecar } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import { escapeRegExp } from "./text.ts";

/** A product the sidecar leaves out: its place in products.leaveOut, the collected entry, the note. */
export interface LeftOut {
  readonly at: number;
  readonly product: CollectedProductEntry;
  readonly note: string;
  /** The address it would have had: the collection's (or the products' prefix), and its code, else its name (products.ts). */
  readonly slug: string;
  /** Its own pictures: the files it lists that no product the record keeps, nor the collection, lists. */
  readonly pictures: readonly string[];
}

type Products = NonNullable<SiteSidecar["products"]>;
type Named = readonly [field: string, key: string];

const isProduct = (product: CollectedProductEntry, key: string): boolean => product.code === key || product.name === key;

/** Every place the sidecar names a product by its printed code or name, with the field. */
function productKeys(site: SiteSidecar, products: Products): readonly Named[] {
  const items = Object.entries(products.items);
  const technical = products.technical;
  const slots = Object.entries(site.media).flatMap(([slot, choice]) => (Array.isArray(choice) ? choice.map((one, at) => [`media.${slot}[${at}]`, one] as const) : [[`media.${slot}`, choice] as const]));
  return [
    ...items.map(([key]): Named => [`products.items["${key}"]`, key]),
    ...items.flatMap(([key, item]) => item.related.map((entry, at): Named => [`products.items["${key}"].related[${at}].product`, entry.product])),
    ...items.flatMap(([key, item]) => Object.entries(item.captions).flatMap(([file, caption]) => caption.shows.map((row, at): Named => [`products.items["${key}"].captions["${file}"].shows[${at}].product`, row.product]))),
    ...(products.finishGroups?.withheld ?? []).map((entry, at): Named => [`products.finishGroups.withheld[${at}].product`, entry.product]),
    ...(technical === undefined ? [] : (["fixes", "leaveOut", "blanks", "unreadNorms"] as const).flatMap((list) => technical[list].flatMap((entry, at) => entry.products.map((key, k): Named => [`products.technical.${list}[${at}].products[${k}]`, key])))),
    ...slots.flatMap(([field, choice]): Named[] => (choice?.shows === undefined ? [] : [[`${field}.shows.name`, choice.shows.name]])),
  ];
}

/** A text found under a value, and its field, written as the sidecar's fields are («products.items["RV 100"].card»). */
interface Found {
  readonly at: string;
  readonly text: string;
}

/** The first text under `value` that `test` finds; null where none is. */
function namedAt(value: unknown, test: (text: string) => boolean, path = ""): Found | null {
  if (typeof value === "string") return test(value) ? { at: path, text: value } : null;
  if (value === null || typeof value !== "object") return null;
  const entries = Array.isArray(value)
    ? value.map((entry, at) => [`${path}[${at}]`, entry] as const)
    : Object.entries(value).map(([key, entry]) => [/^[A-Za-z_]\w*$/u.test(key) ? `${path}${path === "" ? "" : "."}${key}` : `${path}["${key}"]`, entry] as const);
  return entries.reduce<Found | null>((found, [at, entry]) => found ?? namedAt(entry, test, at), null);
}

/**
 * The products the sidecar leaves out, each a collected product of the record named once, so that one at least stays,
 * and one that no entry of the sidecar names (its own items, a related list, a caption, a withheld finish, a product
 * table's entry, a picture's `shows`, a slot or any picture field that holds one of its own pictures).
 */
export function leftOutProducts(input: DigestInput, collected: Collected): readonly LeftOut[] {
  const products = input.site.products;
  const entries = products?.leaveOut ?? [];
  if (products === undefined || entries.length === 0) return [];
  const file = `${input.folder}/data/${input.sidecar ?? "site.json"}`;
  const found = entries.map((entry, at) => {
    const product = collected.products.find((candidate) => isProduct(candidate, entry.product));
    if (product === undefined) refuse(file, `products.leaveOut[${at}].product`, `no collected product of this record has the code or name "${entry.product}"`);
    const first = entries.findIndex((other) => isProduct(product, other.product));
    if (first !== at) refuse(file, `products.leaveOut[${at}].product`, `"${entry.product}" names the product products.leaveOut[${first}] leaves out`);
    return { at, product, note: entry.note };
  });
  const kept = collected.products.filter((product) => !found.some((entry) => entry.product === product));
  if (kept.length === 0) refuse(file, "products.leaveOut", "every collected product of this record would be left out; a record keeps one at least");
  const { collection } = collected;
  const listed = new Set([...collection.images, ...kept.flatMap((product) => product.images)].map((image) => image.file).concat([...collection.colours, ...collection.finishes, ...collection.surfaces].flatMap((option) => option.swatch ?? [])));
  const left = found.map((entry) => ({ ...entry, slug: `${products.slugPrefix ?? input.site.slug}-${slugify(entry.product.code ?? entry.product.name)}`, pictures: entry.product.images.map((image) => image.file).filter((picture) => !listed.has(picture)) }));
  for (const [field, key] of productKeys(input.site, products)) {
    const named = left.find((entry) => isProduct(entry.product, key));
    if (named !== undefined) refuse(file, field, `names "${key}", a product products.leaveOut[${named.at}] leaves out`);
  }
  // Any field that holds a picture: the sidecar less what is never written (notes, leftOut's reasons) and the list itself.
  const shown = { ...input.site, notes: [], leftOut: {}, products: { ...products, leaveOut: [] } };
  for (const entry of left) {
    const picture = namedAt(shown, (text) => entry.pictures.includes(text));
    if (picture !== null) refuse(file, picture.at, `names "${picture.text}", a picture of the product products.leaveOut[${entry.at}] leaves out`);
  }
  return left;
}

/** The collected file without the products the sidecar leaves out. */
export function withoutLeftOut(collected: Collected, left: readonly LeftOut[]): Collected {
  return left.length === 0 ? collected : { ...collected, products: collected.products.filter((product) => !left.some((entry) => entry.product === product)) };
}

/** A code, name or picture as a whole: no letter, digit, slash or hyphen of a longer code before or after it. */
const whole = (word: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}/-])${escapeRegExp(word)}(?![\\p{L}\\p{N}/-])`, "u");
/** An address as a whole: a path's segment, no letter, digit or hyphen of a longer address before or after it. */
const segment = (slug: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}-])${escapeRegExp(slug)}(?![\\p{L}\\p{N}-])`, "u");

/** What the digest writes, as checkUnnamed reads it. */
interface Written {
  readonly collection: { readonly id: string; readonly unknown?: readonly string[] | undefined };
  readonly brand: { readonly id: string };
  readonly products: readonly { readonly id: string }[];
  readonly pictures: readonly { readonly to: string }[];
}

/**
 * Nothing the digest writes names a left-out product (its code, else its name; its address; its own pictures) but its
 * note in the collection's unknown: a shown product's text or part, a related list, a caption, the copy, a note, a picture.
 */
export function checkUnnamed(file: string, left: readonly LeftOut[], written: Written): void {
  if (left.length === 0) return;
  const notes = new Set(left.map((entry) => entry.note));
  const collection = { ...written.collection, unknown: written.collection.unknown?.map((line) => (notes.has(line) ? "" : line)) };
  const places = [
    [`the record ${collection.id}`, collection] as const,
    [`the record ${written.brand.id}`, written.brand] as const,
    ...written.products.map((product) => [`the record ${product.id}`, product] as const),
    ...written.pictures.map((picture) => [`the picture ${picture.to}`, picture] as const),
  ];
  for (const entry of left) {
    const name = entry.product.code ?? entry.product.name;
    const marks = [whole(name), segment(entry.slug), ...entry.pictures.map(whole)];
    for (const [where, value] of places) {
      const found = namedAt(value, (text) => marks.some((mark) => mark.test(text)));
      if (found !== null) refuse(file, `products.leaveOut[${entry.at}].product`, `"${name}" is left out, but ${where} still names it (${found.at})`);
    }
  }
}
