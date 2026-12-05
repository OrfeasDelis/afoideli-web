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
  /** The printed codes and names of the products the record keeps that hold its code (else its name), longest first. */
  readonly masks: readonly string[];
}

type Products = NonNullable<SiteSidecar["products"]>;
type Named = readonly [field: string, key: string];

const isProduct = (product: CollectedProductEntry, key: string): boolean => product.code === key || product.name === key;
/** How a key names a product, for a refusal: its code, else its name. */
const how = (product: CollectedProductEntry, key: string): string => (product.code === key ? "the code" : "the name");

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
    const matches = collected.products.filter((candidate) => isProduct(candidate, entry.product));
    const [product] = matches;
    if (!/[\p{L}\p{N}]/u.test(entry.note)) refuse(file, `products.leaveOut[${at}].note`, "holds no letter or digit: a note says why the product is left out");
    if (product === undefined) refuse(file, `products.leaveOut[${at}].product`, `no collected product of this record has the code or name "${entry.product}"`);
    if (matches.length > 1) {
      const named = matches.map((candidate) => candidate.code ?? `«${candidate.name}»`).join(", ");
      refuse(file, `products.leaveOut[${at}].product`, `"${entry.product}" names ${matches.length} collected products (${named}): name the one to leave out by a code or name that only it prints`);
    }
    const first = entries.findIndex((other) => isProduct(product, other.product));
    if (first !== at) refuse(file, `products.leaveOut[${at}].product`, `"${entry.product}" names the product products.leaveOut[${first}] leaves out`);
    return { at, product, note: entry.note };
  });
  const kept = collected.products.filter((product) => !found.some((entry) => entry.product === product));
  if (kept.length === 0) refuse(file, "products.leaveOut", "every collected product of this record would be left out; a record keeps one at least");
  const { collection } = collected;
  const listed = new Set([...collection.images, ...kept.flatMap((product) => product.images)].map((image) => image.file).concat([...collection.colours, ...collection.finishes, ...collection.surfaces].flatMap((option) => option.swatch ?? [])));
  // A kept product's printed code or name that holds the left-out product's mark is no mention of it (checkUnnamed).
  const keptNames = kept.flatMap((product) => [product.code, product.name]).filter((text): text is string => typeof text === "string");
  const left = found.map((entry) => {
    const mark = entry.product.code ?? entry.product.name;
    // A kept product printing the mark itself would mask every mention of it: refused, as keys naming two products are.
    const same = kept.find((product) => isProduct(product, mark));
    if (same !== undefined) refuse(file, `products.leaveOut[${entry.at}].product`, `${how(entry.product, mark)} "${mark}" of the product it leaves out is ${how(same, mark)} of a product the record keeps (${same.code ?? same.name}): a mention of the one could not be told from the other`);
    return {
      ...entry,
      slug: `${products.slugPrefix ?? input.site.slug}-${slugify(mark)}`,
      pictures: entry.product.images.map((image) => image.file).filter((picture) => !listed.has(picture)),
      masks: [...new Set(keptNames.filter((text) => text.includes(mark)))].sort((a, b) => b.length - a.length),
    };
  });
  for (const [field, key] of productKeys(input.site, products)) {
    const named = left.find((entry) => isProduct(entry.product, key));
    if (named === undefined) continue;
    const other = kept.find((product) => isProduct(product, key));
    const also = other === undefined ? "" : `, and ${how(other, key)} of a product the record keeps (${other.code ?? other.name})`;
    refuse(file, field, `names "${key}", ${how(named.product, key)} of a product products.leaveOut[${named.at}] leaves out${also}`);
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
 * Nothing the digest writes names a left-out product (its code, else its name; its address, where no kept record has it;
 * its own pictures) but its note in the collection's unknown: a shown product's text or part, a related list, a caption,
 * the copy, a note, a picture. A kept product's printed code or name that holds the mark («RV 900 S», «Rivo basin with
 * shelf» beside «RV 900», «Rivo basin») is read as no mention of it.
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
    // An address a kept record has is that record's (the left-out product's own slug in its items entry, which goes with it, is not known).
    const address = written.products.some((record) => record.id === entry.slug) ? [] : [segment(entry.slug)];
    const marks = [whole(name), ...address, ...entry.pictures.map(whole)];
    const unmasked = (text: string): string => entry.masks.reduce((rest, mask) => rest.split(mask).join(" "), text);
    for (const [where, value] of places) {
      const found = namedAt(value, (text) => marks.some((mark) => mark.test(unmasked(text))));
      if (found !== null) refuse(file, `products.leaveOut[${entry.at}].product`, `"${name}" is left out, but ${where} still names it (${found.at})`);
    }
  }
}
