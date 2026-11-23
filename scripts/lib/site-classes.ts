// The class names the site's code can write (round 17, wave 8b, RD-09), which npm run floor-bath:build keeps the Floor +
// Bath rules for: every word with a class name's form of every string literal and template literal of the TypeScript in
// the site's code folders (a className, a cx() argument, a constant, a classList call), and, as a prefix, the text of a
// template literal just before each ${...} (`fb-tile-slab--${status}` writes every name that starts fb-tile-slab--). A
// comment, an identifier and JSX text are no class name. The scan keeps a rule too many (a word of a sentence that happens
// to name a class), never one too few, as long as the site writes its classes as literals, as it does.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { ClassNames } from "./css-rules.ts";

/** The folders of the site's own code, under the project's root; tests and scripts write no page. */
export const SITE_CODE_FOLDERS: readonly string[] = ["app", "components", "lib", "i18n"];

const CLASS_NAME = /^-?[_a-zA-Z][-_a-zA-Z0-9]*$/u;
/** A prefix a template completes: a class name's start that ends in a hyphen or an underscore. */
const PREFIX = /^-?[_a-zA-Z][-_a-zA-Z0-9]*[-_]$/u;

interface Literals {
  readonly texts: string[];
  readonly prefixes: string[];
}

/** A backslash's escape as the string holds it: a line break or a tab as a space (it parts words), any other as itself. */
const unescape = (text: string): string => text.replace(/\\([\s\S])/gu, (_, ch: string) => ("nrtvf0".includes(ch) ? " " : ch));

/** The index of the quote that closes the string opened at `open`, a backslash escaping the character after it. */
function stringEnd(source: string, open: number, quote: string): number {
  let at = open + 1;
  while (at < source.length && source[at] !== quote && source[at] !== "\n") at += source[at] === "\\" ? 2 : 1;
  return at;
}

/** The index just after the `}` that closes the ${ opened at `open` (the `$`). */
function expressionEnd(source: string, open: number): number {
  let depth = 1;
  let at = open + 2;
  while (at < source.length && depth > 0) {
    if (source[at] === "{") depth += 1;
    else if (source[at] === "}") depth -= 1;
    at += 1;
  }
  return at;
}

/** The texts of a source's string and template literals, and the text before each template's ${...}; comments read past. */
function literalsOf(source: string, into: Literals): void {
  let at = 0;
  while (at < source.length) {
    if (source.startsWith("//", at)) {
      const next = source.indexOf("\n", at);
      at = next === -1 ? source.length : next;
    } else if (source.startsWith("/*", at)) {
      const close = source.indexOf("*/", at + 2);
      at = close === -1 ? source.length : close + 2;
    } else if (source[at] === '"' || source[at] === "'") {
      const close = stringEnd(source, at, source[at] ?? "");
      into.texts.push(unescape(source.slice(at + 1, close)));
      at = close + 1;
    } else if (source[at] === "`") {
      let text = "";
      let cursor = at + 1;
      while (cursor < source.length && source[cursor] !== "`") {
        if (source[cursor] === "\\") {
          text += unescape(source.slice(cursor, cursor + 2));
          cursor += 2;
        } else if (source.startsWith("${", cursor)) {
          // The word the expression completes is a prefix, never a whole name: `fb-tile-slab--${status}`.
          const tail = text.split(/\s/u).at(-1) ?? "";
          into.texts.push(text.slice(0, text.length - tail.length));
          if (PREFIX.test(tail)) into.prefixes.push(tail);
          text = "";
          const close = expressionEnd(source, cursor);
          literalsOf(source.slice(cursor + 2, close - 1), into);
          cursor = close;
        } else {
          text += source[cursor];
          cursor += 1;
        }
      }
      into.texts.push(text);
      at = cursor + 1;
    } else at += 1;
  }
}

/** The class names the given sources can write. */
export function classNamesIn(sources: readonly string[]): ClassNames {
  const literals: Literals = { texts: [], prefixes: [] };
  for (const source of sources) literalsOf(source, literals);
  const names = new Set(literals.texts.flatMap((text) => text.split(/\s+/u)).filter((word) => CLASS_NAME.test(word)));
  return { names, prefixes: [...new Set(literals.prefixes)].sort() };
}

/** The .ts and .tsx files under a folder, at any depth, in a stable order. */
function codeFiles(folder: string): readonly string[] {
  let entries;
  try {
    entries = readdirSync(folder, { withFileTypes: true });
  } catch {
    return [];
  }
  return entries
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .flatMap((entry) => {
      const path = join(folder, entry.name);
      if (entry.isDirectory()) return entry.name === "node_modules" ? [] : codeFiles(path);
      return /\.tsx?$/u.test(entry.name) ? [path] : [];
    });
}

/** The class names the site's code, under `root`'s code folders, can write. */
export function siteClassNames(root: string): ClassNames {
  return classNamesIn(SITE_CODE_FOLDERS.flatMap((folder) => codeFiles(join(root, folder))).map((file) => readFileSync(file, "utf8")));
}
