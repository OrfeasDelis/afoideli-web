// Printed text set in sentence case (round 17, wave 6; the owner's answer of 22 November on Zebis Smile: «Set them in
// sentence case with accents; codes and model names stay as printed»). A maker that prints a description or a type line in
// capitals gets it shown in sentence case; the sidecar holds the transcription, so that a redigest keeps it, and
// collected.json keeps the printed capitals. A transcription is checked against the printed text: the same letters and
// digits in the same order, case, accents and punctuation aside, with a Latin capital typed inside a Greek word («ME», the
// «O» of «ΑΠO») read as the Greek letter it looks like; and every printed code, a run of letters and digits with a digit in
// it («Μ3800», «12mm», «046»), kept whole as printed. Nothing is reworded, added or dropped. Pure.
import type { Words } from "./text.ts";

/** The Latin capitals that look like Greek ones, by the Greek capital they look like. */
const LOOK_ALIKE: Readonly<Record<string, string>> = { A: "Α", B: "Β", E: "Ε", H: "Η", I: "Ι", K: "Κ", M: "Μ", N: "Ν", O: "Ο", P: "Ρ", T: "Τ", X: "Χ", Y: "Υ", Z: "Ζ" };

const LETTER_OR_DIGIT = /[\p{L}\p{N}]/u;
const MARK = /\p{M}/u;
const LATIN = /\p{Script=Latin}/u;
const GREEK = /\p{Script=Greek}/u;
/** A printed code: a run of letters and digits with a digit in it. */
const CODE = /[\p{L}\p{N}]*\p{N}[\p{L}\p{N}]*/gu;

/** A letter or digit as a transcription is compared: without its accents, in capitals, a Latin look-alike as the Greek capital. */
function plain(char: string): string {
  const upper = char.normalize("NFD").replace(/\p{M}/gu, "").toLocaleUpperCase("el");
  return LOOK_ALIKE[upper] ?? upper;
}

interface Letter {
  /** The letter or digit as written. */
  readonly char: string;
  readonly plain: string;
  /** The run of letters and digits it belongs to, counted from 1. */
  readonly word: number;
}

/** The letters and digits of a text, in order, each with the run of letters and digits it belongs to. */
function lettersOf(text: string): readonly Letter[] {
  const letters: Letter[] = [];
  let word = 0;
  let inWord = false;
  for (const char of text.normalize("NFC")) {
    if (LETTER_OR_DIGIT.test(char)) {
      if (!inWord) word += 1;
      inWord = true;
      letters.push({ char, plain: plain(char), word });
    } else if (!MARK.test(char)) {
      inWord = false;
    }
  }
  return letters;
}

const plainText = (letters: readonly Letter[]): string => letters.map((letter) => letter.plain).join("");

/** Where two plain readings part: a few letters of each from the first that differs. */
function parting(printed: string, cased: string): string {
  const [left, right] = [[...printed], [...cased]];
  const at = left.findIndex((char, index) => right[index] !== char);
  const from = at === -1 ? Math.min(left.length, right.length) : at;
  return `it reads «${right.slice(from, from + 14).join("")}» where the print reads «${left.slice(from, from + 14).join("")}»`;
}

/**
 * Why a transcription is not the printed text in sentence case, or null when it is: its letters and digits must be the
 * printed ones in their order (case, accents, punctuation and Latin look-alike capitals aside), and every printed code must
 * stand in it whole, as printed.
 */
export function sentenceCaseProblem(printed: string, cased: string): string | null {
  const printedPlain = plainText(lettersOf(printed));
  const casedPlain = plainText(lettersOf(cased));
  if (printedPlain !== casedPlain) return `its letters and digits are not the printed ones: ${parting(printedPlain, casedPlain)}`;
  const kept = new Set(cased.normalize("NFC").match(CODE) ?? []);
  const changed = (printed.normalize("NFC").match(CODE) ?? []).find((code) => !kept.has(code));
  return changed === undefined ? null : `the printed code «${changed}» is not kept as printed`;
}

/** A word of the printed text whose Latin capitals the transcription writes as Greek letters, and the word it writes. */
export interface LookAlike {
  readonly printed: string;
  readonly written: string;
}

/** The words of a text, by their run number: the letters and digits of each, joined. */
function words(letters: readonly Letter[]): ReadonlyMap<number, string> {
  return letters.reduce((map, letter) => new Map(map).set(letter.word, `${map.get(letter.word) ?? ""}${letter.char}`), new Map<number, string>());
}

/**
 * The printed words whose Latin look-alike capitals the transcription writes as Greek letters («ME» as «με»), each once, in
 * the printed order. Read only for a transcription that sentenceCaseProblem accepts, whose letters stand one for one.
 */
export function lookAlikesRead(printed: string, cased: string): readonly LookAlike[] {
  const from = lettersOf(printed);
  const to = lettersOf(cased);
  const printedWords = words(from);
  const casedWords = words(to);
  const pairs = from.flatMap((letter, index) => {
    const other = to[index];
    return other !== undefined && LATIN.test(letter.char) && GREEK.test(other.char) ? [{ printed: printedWords.get(letter.word) ?? "", written: casedWords.get(other.word) ?? "" }] : [];
  });
  return pairs.filter((pair, index) => pairs.findIndex((other) => other.printed === pair.printed) === index);
}

/** The words of a list for a sentence: «A», «A» and «B», «A», «B» and «C». */
function quoted(items: readonly string[]): string {
  const marked = items.map((item) => `«${item}»`);
  return marked.length < 2 ? marked.join("") : `${marked.slice(0, -1).join(", ")} and ${marked[marked.length - 1]}`;
}

/** The record's `unknown` sentence for what the sidecar set in sentence case: its type line, its description, or both. */
export function transcriptionNote(type: boolean, description: boolean): string | null {
  const what = type && description ? "type line and description are" : type ? "type line is" : description ? "description is" : null;
  if (what === null) return null;
  return `Its ${what} set in sentence case from the capitals the maker prints (data/site.json): the same letters and digits in the same order, only case, accents and punctuation differing; codes and names stay as printed, and collected.json keeps the printed capitals.`;
}

/** The record's `unknown` sentence for the Latin capitals a transcription wrote as Greek letters; null when it wrote none. */
export function lookAlikeNote(found: readonly LookAlike[]): string | null {
  if (found.length === 0) return null;
  return `The printed text types ${quoted(found.map((pair) => pair.printed))} with Latin capitals inside Greek; this record writes them as the Greek ${quoted(found.map((pair) => pair.written))}.`;
}

/** The look-alikes read in both languages of a transcription, each printed word once. */
export function lookAlikesOf(printed: Words, cased: Words): readonly LookAlike[] {
  const found = [...lookAlikesRead(printed.el, cased.el), ...lookAlikesRead(printed.en, cased.en)];
  return found.filter((pair, index) => found.findIndex((other) => other.printed === pair.printed) === index);
}
