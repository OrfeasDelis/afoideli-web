// Which colours of a collection the site shows, and how each is named. Pure.
import type { ScrapedFinish, SupplierCopy } from "./types.ts";

const CJK = /[⺀-鿿＀-￯]/;
const ITALIAN_NAME = /Italian name ([^;]+?)(?:;|$)/;

/**
 * A collection that lists its colours by door type shows the ones the catalogue prints under a door type it has wording for;
 * the colour chart's extra names (no SCAV code, internal sheet headings) are left out. Every other collection shows them all.
 */
export function shownColours(colours: readonly ScrapedFinish[], copy: SupplierCopy): readonly ScrapedFinish[] {
  const composition = copy.composition;
  if (composition === undefined) return colours;
  return colours.filter((finish) => finish.appliesTo != null && Object.hasOwn(composition.groups, finish.appliesTo));
}

/**
 * The name a colour is shown under. The supplier's English column of the catalogue picked up a Chinese name for nine colours;
 * the colour's own record notes the Italian name printed beside it, which is the same words in Latin letters, and is shown.
 */
export function colourName(finish: ScrapedFinish): string {
  if (!CJK.test(finish.name)) return finish.name;
  const italian = ITALIAN_NAME.exec(finish.note ?? "")?.[1];
  if (italian === undefined) throw new Error(`Import: the colour "${finish.name}" (${finish.id}) is not written in Latin letters and its record names no Italian name`);
  return italian.trim();
}
