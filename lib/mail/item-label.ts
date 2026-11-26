// What an enquiry calls a record of the site: the words the email writes for an attached record and the chip of a
// product's band shows, built on the server from the record's own names in content, never from words the request
// carries, so that no visitor can write lines the email presents as the site's own. A brand is its name; a collection is
// its brand's name and its own («Kronos Kore»); a product is its brand's name and its own («Ceramica Cielo Back to wall
// one hole bidet»), and, by the owner's choice, a product whose name is only a code (no lower-case letter: «24028436»,
// «42021804WF», «KR BMD») also carries its collection's name («Fantini Nostromo 24028436»), so that the owner reads what
// it is. A name that already begins with
// the brand's or the collection's name does not repeat it («Decor Walther BROWNIE AWB» in the Brownie collection).
// Pure, with no Node built-ins, so the product sheet and the server share it.

/** The names a label is made of: a record's own, and its brand's and collection's where it has them. */
export interface RecordNames {
  readonly name: string;
  readonly brand?: string | null;
  readonly collection?: string | null;
}

/** Whether a product's name is only a code: it holds no lower-case letter, in any script. */
export function isCodeName(name: string): boolean {
  return name.trim() !== "" && !/\p{Ll}/u.test(name);
}

const startsWithName = (text: string, prefix: string): boolean => text.toLocaleLowerCase("el").startsWith(prefix.toLocaleLowerCase("el"));

/** The name with the given names before it, each left out where the name, or the next part, already begins with it. */
function prefixed(name: string, parts: readonly (string | null | undefined)[]): string {
  return parts.reduceRight<string>((text, part) => (part === null || part === undefined || part.trim() === "" || startsWithName(text, part) ? text : `${part} ${text}`), name);
}

/** A collection's or a brand's label: the brand's name before the record's own. */
export function recordLabel(names: RecordNames): string {
  return prefixed(names.name, [names.brand]);
}

/** A product's label: its brand's name before its own, and its collection's too when its name is only a code. */
export function productLabel(names: RecordNames): string {
  return prefixed(names.name, isCodeName(names.name) ? [names.brand, names.collection] : [names.brand]);
}

/** What a product's band is about, in its chip and heading: the product's own name, or its full label when that is only a code. */
export function productRequestName(names: RecordNames): string {
  return isCodeName(names.name) ? productLabel(names) : names.name;
}
