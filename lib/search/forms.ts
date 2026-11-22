// Word forms (BR-03, wave 8; the owner's answer: «word forms»). A Greek visitor types «κουζίνα», «βρύσες», «έπιπλο μπάνιου»;
// the records write «Κουζίνες», «μπαταρία», «Έπιπλα μπάνιου». The search finds a word of the query anywhere in a result's
// folded words, so a word is matched by its stem, the part its forms share: the longest inflectional ending is taken off,
// as long as at least three letters stay. The endings are the nominal ones of Modern Greek (nouns and adjectives: -ος -ου
// -οι -ων -ους, -α -ας -ες, -η -ης -εις, -ι, -μα -ματα -ματος), folded as the search folds (no accents, σ for ς). The ι
// of -ια, -ιο, -ιου, -ιων stays in the stem: «πλακάκια» is read «πλακακι», which every form but the singular holds and
// the singular «πλακάκι» is read «πλακακ», and «χρώμιο» (chrome) is not cut to «χρωμ», which would find «χρώματα»
// (colours). An English word loses its plural -s (not -ss, -us, -is) or -ies. A code, a word with figures or of mixed
// letters, is never cut (letters.ts reads codes). Applied to the query alone: the records keep their own words. Pure.
import { isCodeLike } from "./letters.ts";

/** The fewest letters a stem keeps. */
const MIN_STEM = 3;

/** Greek endings, folded, longest first, so that the longest that fits comes off. */
const GREEK_ENDINGS: readonly string[] = [
  "ατων", "ατοσ",
  "ατα", "ουσ", "εισ", "εων",
  "ων", "ου", "οι", "οσ", "ησ", "εσ", "ασ", "ει",
  "α", "η", "ο", "ε", "ι", "υ", "ω",
];

const GREEK_LETTER = /\p{Script=Greek}/u;
const LATIN_WORD = /^\p{Script=Latin}+$/u;

function greekStem(word: string): string {
  const ending = GREEK_ENDINGS.find((candidate) => word.endsWith(candidate) && word.length - candidate.length >= MIN_STEM);
  return ending === undefined ? word : word.slice(0, -ending.length);
}

function englishStem(word: string): string {
  if (word.endsWith("ies") && word.length - 3 >= 4) return word.slice(0, -3);
  if (word.endsWith("s") && !/(?:ss|us|is)$/u.test(word) && word.length - 1 >= MIN_STEM) return word.slice(0, -1);
  return word;
}

/** The stem of a folded word of the query: its forms' shared part; a code or a short word as it is. */
export function wordStem(word: string): string {
  if (isCodeLike(word)) return word;
  if (GREEK_LETTER.test(word)) return greekStem(word);
  return LATIN_WORD.test(word) ? englishStem(word) : word;
}
