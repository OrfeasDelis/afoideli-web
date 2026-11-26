// The type literals of the sheets of styles/ (the token file left out), for type-literals.test.ts. A value of a type
// property (font, font-size, font-weight, line-height, letter-spacing, word-spacing) is a literal when a number, or a word
// that is neither a reset nor a math function, stands outside var(), a fallback inside var() included; so is the value of
// a custom property that a hand-written sheet defines and a type property reads, through any chain of them.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const TYPE_PROPERTIES: ReadonlySet<string> = new Set(["font", "font-size", "font-weight", "line-height", "letter-spacing", "word-spacing"]);
/** The words a type value may write outside var(): the resets, `normal`, `!important` and the math functions. */
const WORDS: ReadonlySet<string> = new Set(["inherit", "initial", "unset", "revert", "revert-layer", "normal", "important", "calc", "min", "max", "clamp"]);

/** Sheet, then property, then value, then how many declarations write it. */
export type Counts = Readonly<Record<string, Readonly<Record<string, Readonly<Record<string, number>>>>>>;

interface Declaration {
  readonly sheet: string;
  readonly property: string;
  readonly value: string;
}

/** Every declaration of a stylesheet, its comments left out, its value with its spaces collapsed. */
function declarations(sheet: string, css: string): readonly Declaration[] {
  const text = css.replace(/\/\*[\s\S]*?\*\//gu, "");
  return [...text.matchAll(/(?:^|[{;])\s*(--[\w-]+|[a-z-]+)\s*:\s*([^;{}]+)/gu)].map((match) => ({
    sheet,
    property: match[1] ?? "",
    value: (match[2] ?? "").trim().replace(/\s+/gu, " "),
  }));
}

/** Where the parenthesis that opens at `open` closes. */
function closing(value: string, open: number): number {
  let depth = 0;
  for (let at = open; at < value.length; at += 1) {
    if (value[at] === "(") depth += 1;
    if (value[at] === ")") depth -= 1;
    if (depth === 0) return at;
  }
  return value.length;
}

/** The value with each var() taken out and its fallback, if it has one, kept: what the sheet itself writes. */
function outsideVar(value: string): string {
  const at = value.indexOf("var(");
  if (at === -1) return value;
  const end = closing(value, at + 3);
  const inner = value.slice(at + 4, end);
  const comma = inner.indexOf(",");
  const fallback = comma === -1 ? "" : outsideVar(inner.slice(comma + 1));
  return `${value.slice(0, at)} ${fallback} ${outsideVar(value.slice(end + 1))}`;
}

function isLiteral(value: string): boolean {
  const written = outsideVar(value);
  return /\d/u.test(written) || [...written.matchAll(/[a-z][\w-]*/giu)].some((match) => !WORDS.has(match[0].toLowerCase()));
}

const namesRead = (value: string): readonly string[] => [...value.matchAll(/var\(\s*(--[\w-]+)/gu)].map((match) => match[1] ?? "");

/** The custom properties a type value reads, through any chain of custom properties the sheets define. */
function readByType(all: readonly Declaration[], from: readonly string[], known: ReadonlySet<string> = new Set()): ReadonlySet<string> {
  const fresh = [...new Set(from)].filter((name) => !known.has(name));
  if (fresh.length === 0) return known;
  const next = all.filter((declaration) => fresh.includes(declaration.property)).flatMap((declaration) => namesRead(declaration.value));
  return readByType(all, next, new Set([...known, ...fresh]));
}

/** The type literals of the sheets, counted by sheet, property and value. */
export function typeLiterals(sheets: ReadonlyMap<string, string>): Counts {
  const all = [...sheets].flatMap(([sheet, css]) => declarations(sheet, css));
  const typed = all.filter((declaration) => TYPE_PROPERTIES.has(declaration.property));
  const custom = readByType(all, typed.flatMap((declaration) => namesRead(declaration.value)));
  const literals = all.filter((declaration) => (TYPE_PROPERTIES.has(declaration.property) || custom.has(declaration.property)) && isLiteral(declaration.value));
  return literals.reduce<Counts>((counts, { sheet, property, value }) => {
    const bySheet = counts[sheet] ?? {};
    const byProperty = bySheet[property] ?? {};
    return { ...counts, [sheet]: { ...bySheet, [property]: { ...byProperty, [value]: (byProperty[value] ?? 0) + 1 } } };
  }, {});
}

/** Each sheet, property and value that `more` counts more often than `fewer`, with both counts. */
export function excess(more: Counts, fewer: Counts): readonly string[] {
  return Object.entries(more).flatMap(([sheet, properties]) =>
    Object.entries(properties).flatMap(([property, values]) =>
      Object.entries(values).flatMap(([value, count]) => {
        const other = fewer[sheet]?.[property]?.[value] ?? 0;
        return count > other ? [`${sheet}: ${property}: ${value} (${count}, against ${other})`] : [];
      }),
    ),
  );
}

/** The token file, where every value is named once: its type values are the tokens the other sheets read. */
export const TOKEN_SHEET = "styles/tokens.css";

/** The sheets of styles/ but the token file, at any depth of the folder, by their path from the repository's root. */
export function handWrittenSheets(root: string, folder = "styles"): ReadonlyMap<string, string> {
  return new Map(
    readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry): (readonly [string, string])[] => {
      const path = `${folder}/${entry.name}`;
      if (entry.isDirectory()) return [...handWrittenSheets(root, path)];
      return entry.name.endsWith(".css") && path !== TOKEN_SHEET ? [[path, readFileSync(join(root, path), "utf8")]] : [];
    }),
  );
}
