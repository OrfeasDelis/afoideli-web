// Round 17, wave 6 (the owner's answer of 22 November): English words a maker prints inside its sizes read in Greek on
// Greek pages, the words only. Original Parquet prints «width 190 mm. – length 1.900 mm**»; the Greek page reads «πλάτος
// 190 mm. – μήκος 1.900 mm**», and the English page the printed text. The figures, units, punctuation, marks and a
// format's name stay as printed, and collected.json keeps the printed text. Opt-in by the sidecar's sizeWords: without
// it every size stays one printed string, as before. A word is matched whole and as printed; a listed word no size prints,
// or a word a size still holds in English once the listed ones are Greek, stops the digest.
import type { Context } from "./context.ts";
import { listed } from "./context.ts";
import type { Collected } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import type { Words } from "./text.ts";

type Row = Collected["collection"]["sizes"][number];

/** What the Greek side of a size may still write in Latin letters: its units and the times sign, never a word. */
const UNITS: ReadonlySet<string> = new Set(["mm", "cm", "m", "x"]);
const LATIN_WORD = /\p{Script=Latin}+/gu;

const escaped = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A printed word, matched whole: no letter or digit right before it or right after it. */
const wholeWord = (word: string): RegExp => new RegExp(`(?<![\\p{L}\\p{N}])${escaped(word)}(?![\\p{L}\\p{N}])`, "gu");

/** The sidecar's words, longest first, so that a phrase is read before a word inside it. */
function entries(words: Readonly<Record<string, string>>): readonly (readonly [string, string])[] {
  return Object.entries(words).sort(([a], [b]) => b.length - a.length);
}

/** A printed size with each listed word in Greek; everything else as printed. */
export function greekSize(words: Readonly<Record<string, string>>, size: string): string {
  return entries(words).reduce((text, [english, greek]) => text.replace(wholeWord(english), greek), size);
}

/** Every listed word is printed in a size the record shows; a size's Greek holds no English word but its units. */
function checked(ctx: Context, words: Readonly<Record<string, string>>, size: string, field: string): string {
  const el = greekSize(words, size);
  const left = (el.match(LATIN_WORD) ?? []).find((word) => !UNITS.has(word.toLowerCase()));
  if (left !== undefined) refuse(ctx.files.site, "sizeWords", `«${left}» in ${field} has no Greek; give it in sizeWords (${listed(Object.keys(words))})`);
  return el;
}

/** The sidecar's words that no size row of collected.json prints stop the digest, so that none outlives its size. */
export function checkSizeWords(ctx: Context): void {
  const words = ctx.site.sizeWords;
  if (words === undefined) return;
  const sizes = ctx.collected.collection.sizes.map((row) => row.size);
  for (const english of Object.keys(words)) {
    if (!sizes.some((size) => wholeWord(english).test(size))) refuse(ctx.files.site, `sizeWords["${english}"]`, "no size row of collected.json prints it");
  }
}

/** A printed size as the record keeps it: the printed string, or, where the sidecar gives sizeWords, its Greek beside it. */
export function sizeText(ctx: Context, size: string, field: string): string | Words {
  const words = ctx.site.sizeWords;
  if (words === undefined) return size;
  const el = checked(ctx, words, size, field);
  return el === size ? size : { el, en: size };
}

/**
 * A size row's format: its printed name (a format the maker names, «DOGHE TOSCANE 190») before its size, in each language,
 * or the size alone. The name stays as printed on both pages (round 17, wave 5: a name is no legend badge).
 */
export function formatText(ctx: Context, row: Row, field: string): string | Words {
  const size = sizeText(ctx, row.size, `${field}.size`);
  const name = typeof row.name === "string" ? row.name.trim() : "";
  if (name === "") return size;
  return typeof size === "string" ? `${name}: ${size}` : { el: `${name}: ${size.el}`, en: `${name}: ${size.en}` };
}

/** The record's `unknown` sentence for the words it gives in Greek: which, and that the rest of each size stays as printed. */
export function sizeWordsNote(ctx: Context): readonly string[] {
  const words = ctx.site.sizeWords;
  if (words === undefined) return [];
  const pairs = Object.entries(words).map(([english, greek]) => `«${english}» reads «${greek}»`);
  const said = pairs.length < 2 ? pairs.join("") : `${pairs.slice(0, -1).join(", ")} and ${pairs[pairs.length - 1]}`;
  return [
    `The source prints its sizes with English words: on the Greek page ${said}; the figures, units, punctuation, marks and the formats' names stay as printed, and collected.json keeps the printed text.`,
  ];
}
