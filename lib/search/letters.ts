// Look-alike letters and the wrong keyboard (BR-03, wave 8; the owner's answer). Codes are where letters trip a visitor:
// Zebis prints «SMILE 100Ε» with a Greek capital Ε, which a Latin E does not find; a code typed while the keyboard is set to
// Greek comes out in Greek letters (ZOX5515 as ΖΟΧ5515, R97778 as Ρ97778). Two readings help:
// - a code's skeleton: each Greek letter that looks like a Latin capital (Α Β Ε Ζ Η Ι Κ Μ Ν Ο Ρ Τ Υ Χ) read as that Latin
//   letter, and the times sign × as x, on both sides, the query's code and the records' text, so «100E» finds «100Ε» and
//   «60x120» finds «60×120»;
// - the other layout of the Greek keyboard (the standard one, ELOT 928's letters): each letter read as the one on the same
//   key in the other layout, Ζ for Z, Ρ for R, Φ for F, and back, so that ΖΑΦ120 is read ZAF120 and «koyzina» is read
//   «κουζινα». The match tries it only for a word that finds nothing as typed (match.ts).
// A code is a word with figures, or one that holds Greek and Latin letters at once. Works on folded text (lower case, no
// accents); the layout reading takes the word before final sigma is folded, since ς and σ sit on different keys. Pure.

const GREEK = /\p{Script=Greek}/u;
const LATIN = /\p{Script=Latin}/u;
const DIGIT = /\p{Nd}/u;

/** Whether a folded word is a code: it holds a figure, or Greek and Latin letters together. */
export function isCodeLike(word: string): boolean {
  return DIGIT.test(word) || (GREEK.test(word) && LATIN.test(word));
}

/** Greek small letters (the search folds to lower case) that look like a Latin capital, and the times sign. */
const LOOK_ALIKE: Readonly<Record<string, string>> = {
  α: "a", β: "b", ε: "e", ζ: "z", η: "h", ι: "i", κ: "k", μ: "m", ν: "n", ο: "o", ρ: "p", τ: "t", υ: "y", χ: "x", "×": "x",
};

/** The folded text with every look-alike Greek letter read as its Latin twin. */
export function skeleton(text: string): string {
  return Array.from(text, (character) => LOOK_ALIKE[character] ?? character).join("");
}

/** The Latin keys of the standard Greek layout and the Greek letter each types (the Q key types a sign, not a letter). */
const LATIN_TO_GREEK: Readonly<Record<string, string>> = {
  a: "α", b: "β", c: "ψ", d: "δ", e: "ε", f: "φ", g: "γ", h: "η", i: "ι", j: "ξ", k: "κ", l: "λ", m: "μ",
  n: "ν", o: "ο", p: "π", r: "ρ", s: "σ", t: "τ", u: "θ", v: "ω", w: "ς", x: "χ", y: "υ", z: "ζ",
};
const GREEK_TO_LATIN: Readonly<Record<string, string>> = Object.fromEntries(Object.entries(LATIN_TO_GREEK).map(([latin, greek]) => [greek, latin]));

/** The word as if typed on the keyboard's other layout: Greek letters to their keys' Latin ones, or Latin to Greek. */
export function otherLayout(word: string): string {
  const map = GREEK.test(word) ? GREEK_TO_LATIN : LATIN_TO_GREEK;
  return Array.from(word, (character) => map[character] ?? character).join("");
}
