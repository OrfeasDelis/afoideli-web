// How the site's search reads text: «πετρα» finds «πέτρας», as the original design package's Search README asks
// (design-system/vendor/components/Search/README.md). Canonical decomposition, the combining accents of U+0300 to U+036F
// dropped (tonos, dialytika), lower case, then final sigma read as sigma: lowering the whole text first turns a capital
// Σ at the end of a word into ς, which the last step reads as σ, so «ΠΕΤΡΑΣ» and «πέτρας» fold alike (the original's
// norm(), in design-system/vendor/components/bundle.js, replaces ς before lowering and misses it). One pass over the
// whole text, not a normalisation per character, so that preparing a large list stays quick in the browser. Pure.

const COMBINING_MARKS = /[̀-ͯ]/gu;
const FINAL_SIGMA = /ς/gu;
const WHITESPACE = /\s+/u;

/** The text as the search compares it. Folding folded text changes nothing. */
export function foldText(text: string): string {
  return text.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase().replace(FINAL_SIGMA, "σ");
}

/** The query's words, folded: the trimmed query split at white space; none when it is blank. */
export function queryTokens(query: string): readonly string[] {
  return foldText(query.trim())
    .split(WHITESPACE)
    .filter((token) => token !== "");
}

/**
 * The query's words as typed, for reading them on the keyboard's other layout: without accents and in lower case,
 * each letter lowered on its own, so that a capital Σ stays σ, the S key, and only a typed ς, the W key, is ς. Folding a
 * word of these gives the word of queryTokens at the same place.
 */
export function typedWords(query: string): readonly string[] {
  return Array.from(query.trim().normalize("NFD").replace(COMBINING_MARKS, ""), (character) => character.toLowerCase())
    .join("")
    .split(WHITESPACE)
    .filter((word) => word !== "");
}
