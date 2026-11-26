// The preview route's own copy keeps every number with its unit, as the content rules ask of the whole site: where the
// original design package's previews write a plain space between the two, the route writes a non-breaking one, so that
// a line never breaks between a value and its unit. The copy is what the files of components/ds-preview write
// themselves: their JSX text, as React renders it, and their strings, read with the TypeScript parser so that comments
// do not count. The demo folder is left out: it holds the original's data and the templates' own arguments, which the
// previews show as the original writes them. No colour or font literal appears here: npm run verify scans this file too.
import { readdirSync, readFileSync } from "node:fs";
import { join, sep } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const PREVIEW_DIR = "components/ds-preview";
const DEMO_DIR = `${PREVIEW_DIR}/demo/`;

/**
 * A number, or the start of a piece of copy (which follows a value, as in `${size} mm` or {size} mm), then a space a
 * line may break at, then a unit. U+00A0, U+2007 and U+202F do not break.
 */
const BREAKABLE_UNIT = /(?:^|\d)[^\S   ]+(?:mm|cm|m²|m)(?![\p{L}\p{N}])/u;

/** JSX text as React renders it: lines trimmed of the spaces where they meet, empty lines dropped, the rest joined by one space. */
function renderedJsxText(raw: string): string {
  const lines = raw.split(/\r?\n/);
  return lines
    .map((line, index) => (index > 0 ? line.replace(/^[ \t]+/, "") : line))
    .map((line, index) => (index < lines.length - 1 ? line.replace(/[ \t]+$/, "") : line))
    .filter((line) => line !== "")
    .join(" ");
}

/** The copy a source text writes: its JSX text as rendered, its strings, and the text of its template literals. */
function copyOf(text: string): readonly string[] {
  const source = ts.createSourceFile("copy.tsx", text, ts.ScriptTarget.Latest, false, ts.ScriptKind.TSX);
  const pieces: string[] = [];
  const read = (node: ts.Node): void => {
    if (ts.isJsxText(node)) pieces.push(renderedJsxText(node.text));
    else if (ts.isStringLiteral(node) || ts.isTemplateLiteralToken(node)) pieces.push(node.text);
    ts.forEachChild(node, read);
  };
  read(source);
  return pieces;
}

/** The pieces of copy in a source text that leave a unit after a space a line may break at. */
function breakableUnits(text: string): readonly string[] {
  return copyOf(text).filter((piece) => BREAKABLE_UNIT.test(piece));
}

/** The files that write the route's own copy, from the repository's root: every source file of the route outside the demo folder. */
const COPY_FILES = readdirSync(join(ROOT, PREVIEW_DIR), { recursive: true, encoding: "utf8" })
  .map((entry) => `${PREVIEW_DIR}/${entry.split(sep).join("/")}`)
  .filter((file) => /\.tsx?$/.test(file) && !file.startsWith(DEMO_DIR))
  .sort();

describe("the preview route's own copy", () => {
  it("is read from the route's pages and parts, not from the demo's data and adapters", () => {
    expect(COPY_FILES).toEqual(expect.arrayContaining([`${PREVIEW_DIR}/parts.tsx`, `${PREVIEW_DIR}/pages/LogoPreview.tsx`]));
    expect(COPY_FILES.filter((file) => file.includes("/demo/"))).toEqual([]);
  });

  it("finds a unit after a breakable space in JSX text, a string or a template, and not in a comment", () => {
    const sample = [
      "// A comment may say 30 mm.",
      "const caption = <p>Print minimum 30 mm wide, at most 40 mm, {size} cm</p>;",
      "const wrapped = <p>Print minimum 30",
      "  mm wide</p>;",
      'const label = "120×280 cm";',
      "const facts = `${format} cm · ${thickness} mm`;",
      'const kept = [`${size} mm`, "12 m²", "3 metres", "2 marks"];',
      "const entity = <p>Print minimum 30&nbsp;mm wide</p>;",
    ].join("\n");
    expect(breakableUnits(sample)).toEqual([
      "Print minimum 30 mm wide, at most 40 mm, ",
      " cm",
      "Print minimum 30 mm wide",
      "120×280 cm",
      " cm · ",
    ]);
  });

  it.each(COPY_FILES)("%s keeps every number with its unit by a non-breaking space", (file) => {
    expect(breakableUnits(readFileSync(join(ROOT, file), "utf8"))).toEqual([]);
  });
});
