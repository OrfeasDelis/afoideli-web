// No new type value enters the stylesheets. CLAUDE.md section 3 sets text with the systems' classes and tokens; the
// component library and Floor + Bath came with literal sizes, leadings and trackings of their own, which now stand in
// the sheets of styles/ and which type-literals.json lists by sheet, property and value with their count (what counts as
// a literal is said in type-literals.ts; styles/tokens.css, where every value is named once, is left out). The check
// fails when a sheet holds a literal the list does not count, or more of one than it counts: write a class or a token of
// styles/tokens.css instead (--text-base, --leading-body, --label-size, --kicker-size, --display-tracking, --weight-*
// and the rest), or add the token there. It fails too when the list counts one the sheets no longer hold, so that the
// list only shrinks.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { type Counts, excess, handWrittenSheets, typeLiterals } from "./type-literals.ts";

const ROOT = join(import.meta.dirname, "..", "..");

describe("the stylesheets' type values", () => {
  it("are found as literals, and only those, through the custom properties a type value reads", () => {
    const fixture = [
      ".a { font-size: 13px; line-height: var(--leading-body); letter-spacing: var(--x, 0.1em); }",
      ".b { --local: 12px; --chain: var(--local); font-weight: var(--chain); font: inherit; }",
      ".b:hover { word-spacing: normal; font-size: var(--text-base) !important; }",
      "@media (min-width: 761px) { .d { line-height: 1.5; font-size: clamp(var(--a), 2vw, var(--b)); font-weight: bold; } }",
      ".e { --unread: 9px; margin: 0; }",
    ].join("\n");
    expect(typeLiterals(new Map([["x.css", fixture]]))).toEqual({
      "x.css": {
        "font-size": { "13px": 1, "clamp(var(--a), 2vw, var(--b))": 1 },
        "letter-spacing": { "var(--x, 0.1em)": 1 },
        "--local": { "12px": 1 },
        "line-height": { "1.5": 1 },
        "font-weight": { bold: 1 },
      },
    });
  });

  const counted = JSON.parse(readFileSync(join(import.meta.dirname, "type-literals.json"), "utf8")) as Counts;
  const found = typeLiterals(handWrittenSheets(ROOT));

  it("in the sheets are only those the list counts, and no more often", () => {
    expect(excess(found, counted), "a type literal the list does not hold: write the systems' class or token instead").toEqual([]);
  });

  it("in the list are all still in the sheets, so that the list only shrinks", () => {
    expect(excess(counted, found), "a type literal the sheets no longer hold: take it out of tests/lint/type-literals.json").toEqual([]);
  });
});
