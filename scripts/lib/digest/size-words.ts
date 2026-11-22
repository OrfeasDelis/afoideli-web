// Round 17, wave 6 (the owner's answer of 22 November): English words a maker prints inside its sizes read in Greek on
// Greek pages, the words only. Original Parquet prints «width 190 mm. – length 1.900 mm**»; the Greek page reads «πλάτος
// 190 mm. – μήκος 1.900 mm**», and the English page the printed text. The figures, units, punctuation, marks and a
// format's name stay as printed, and collected.json keeps the printed text. Opt-in by the sidecar's sizeWords: without
// it every size stays one printed string. Wave 8 (RD-16): the Greek of each word is the site's one word list's (words.ts),
// the list the technical tables use, where each sidecar held its own; a word is matched whole and as printed. An opt-in
// where no size prints a listed word, or a size that still holds an English word once the listed ones are Greek, stops the
// digest.
import type { Context } from "./context.ts";
import type { Collected } from "./schemas.ts";
import { refuse } from "./schemas.ts";
import type { Words } from "./text.ts";
import { greekWords, wordOf } from "./words.ts";

type Row = Collected["collection"]["sizes"][number];

/** What the Greek side of a size may still write in Latin letters: its units and the times sign, never a word. */
const UNITS: ReadonlySet<string> = new Set(["mm", "cm", "m", "x"]);
const LATIN_WORD = /\p{Script=Latin}+/gu;
const WORD_LIST = "the site's word list (scripts/lib/digest/words.ts)";

/** A size's Greek holds no English word but its units. */
function checked(ctx: Context, size: string, field: string): string {
  const { el } = greekWords(size);
  const left = (el.match(LATIN_WORD) ?? []).find((word) => !UNITS.has(word.toLowerCase()));
  if (left !== undefined) refuse(ctx.files.site, "sizeWords", `«${left}» in ${field} has no Greek; add it to ${WORD_LIST}`);
  return el;
}

/** The forms of the list the printed sizes hold, each once, in order of first appearance. */
function sizeForms(ctx: Context): readonly string[] {
  return [...new Set(ctx.collected.collection.sizes.flatMap((row) => greekWords(row.size).words))];
}

/** An opt-in where no size row prints a word of the list stops the digest, so that none outlives its sizes. */
export function checkSizeWords(ctx: Context): void {
  if (!ctx.site.sizeWords) return;
  if (sizeForms(ctx).length === 0) refuse(ctx.files.site, "sizeWords", `no size row of collected.json prints a word of ${WORD_LIST}`);
}

/** A printed size as the record keeps it: the printed string, or, where the sidecar opts in, its Greek beside it. */
export function sizeText(ctx: Context, size: string, field: string): string | Words {
  if (!ctx.site.sizeWords) return size;
  const el = checked(ctx, size, field);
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
  if (!ctx.site.sizeWords) return [];
  const pairs = sizeForms(ctx).map((form) => `«${form}» reads «${wordOf(form)?.el ?? form}»`);
  const said = pairs.length < 2 ? pairs.join("") : `${pairs.slice(0, -1).join(", ")} and ${pairs[pairs.length - 1]}`;
  return [
    `The source prints its sizes with English words: on the Greek page ${said}; the figures, units, punctuation, marks and the formats' names stay as printed, and collected.json keeps the printed text.`,
  ];
}
