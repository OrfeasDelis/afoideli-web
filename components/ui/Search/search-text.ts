// How the search panel reads text, as the original Search README asks: Greek matching ignores tonos and final sigma,
// «πετρα» finds «πέτρας», and the matched part of each name is underlined. It is the original AfoiDeli.norm
// (bundle.js) applied one character at a time: canonical decomposition, the combining accents of U+0300 to U+036F
// dropped (tonos, dialytika), lower case, final sigma read as sigma. (The site's search fields fold text in
// lib/search/text.ts.) Two things differ from norm, both on purpose:
// - norm lowers the case of the whole text after it replaces ς, so a capital Σ at the end of a word, which lowering
//   turns into ς there, stays ς and «ΠΕΤΡΑΣ» finds nothing. Here each character is lowered alone, with no word around
//   it, so Σ always becomes σ.
// - each folded character keeps the span of the name it came from, so the match is underlined in the name's own
//   characters also where folding changes the length (an accent written as a combining mark). The original hl() reads
//   the folded positions back in the name, which holds only while folding keeps the name's length.

/** The combining accents folding drops: tonos, dialytika and the other marks of U+0300 to U+036F. */
const COMBINING_MARKS = /[̀-ͯ]/g;
const FINAL_SIGMA = /ς/g;
const WHITESPACE = /\s+/;

/** A name folded for matching, with the span of the name that each code unit of the folded text came from. */
interface FoldedName {
  readonly text: string;
  /** Where the character that gave each code unit starts in the name. */
  readonly starts: readonly number[];
  /** Where that character ends in the name. */
  readonly ends: readonly number[];
}

/** One character (a code point) as the search compares it: no accent, lower case, σ for ς. */
function foldCharacter(character: string): string {
  return character.normalize("NFD").replace(COMBINING_MARKS, "").toLowerCase().replace(FINAL_SIGMA, "σ");
}

function foldName(name: string): FoldedName {
  const starts: number[] = [];
  const ends: number[] = [];
  let text = "";
  let offset = 0;
  for (const character of name) {
    const folded = foldCharacter(character);
    for (let unit = 0; unit < folded.length; unit += 1) {
      starts.push(offset);
      ends.push(offset + character.length);
    }
    text += folded;
    offset += character.length;
  }
  return { text, starts, ends };
}

/** The text as the search compares it. Folding folded text changes nothing. */
export function foldSearchText(text: string): string {
  return Array.from(text, foldCharacter).join("");
}

/** The query's tokens, as bindSearch splits them: the trimmed query folded, split at whitespace; none when it is blank. */
export function queryTokens(query: string): readonly string[] {
  return foldSearchText(query.trim())
    .split(WHITESPACE)
    .filter((token) => token !== "");
}

/**
 * Where the token first matches in the name, as [start, end) in the name's own characters: from the start of the first
 * matched character to the end of the last, with any accent written after it. Null when the name does not hold the
 * token, or the token is empty.
 */
export function matchRange(name: string, token: string): readonly [number, number] | null {
  if (token === "") return null;
  const folded = foldName(name);
  const index = folded.text.indexOf(token);
  if (index < 0) return null;
  const after = index + token.length;
  const end = after < folded.text.length ? Math.max(folded.starts[after], folded.ends[after - 1]) : name.length;
  return [folded.starts[index], end];
}
