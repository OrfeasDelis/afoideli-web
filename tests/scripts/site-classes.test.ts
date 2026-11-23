// Round 17, wave 8b (RD-09): the class names the site's code can write, which npm run floor-bath:build keeps the Floor + Bath
// rules for. A name counts when it is a word of a string or template literal of the code (a className, a cx() argument, a
// constant, a classList call), and a template literal's text just before a ${...} is a prefix every name it builds starts
// with. Comments, identifiers and JSX text are not class names.
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { classNamesIn, siteClassNames, SITE_CODE_FOLDERS } from "../../scripts/lib/site-classes.ts";

describe("classNamesIn", () => {
  it("reads the words of string literals and of template literals, and the prefix before each ${...}", () => {
    const source = [
      `const a = "header header--over";`,
      `const b = 'menu-panel open';`,
      "const c = `fb-tile-slab fb-tile-slab--${status} ${extra}`;",
      `document.body.classList.add("panel-open");`,
    ].join("\n");
    const found = classNamesIn([source]);
    expect([...found.names].sort()).toEqual(["fb-tile-slab", "header", "header--over", "menu-panel", "open", "panel-open"]);
    expect(found.prefixes).toEqual(["fb-tile-slab--"]);
  });

  it("reads the strings inside a template's expressions too", () => {
    expect([...classNamesIn(["const c = `fb-a ${on ? \"fb-a--on\" : \"\"}`;"]).names].sort()).toEqual(["fb-a", "fb-a--on"]);
  });

  it("leaves out comments, identifiers and JSX text, and of a literal's words those without a class name's form", () => {
    const source = [
      "// the .journal-card is the design's",
      "/* stepper */",
      "const journal = 1;",
      "const p = <p>Journal</p>;",
      `const url = "https://example.gr/a?b=1";`,
      `const sentence = "A line, with words.";`,
    ].join("\n");
    const found = classNamesIn([source]);
    expect(found.names.has("journal-card")).toBe(false);
    expect(found.names.has("stepper")).toBe(false);
    expect(found.names.has("journal")).toBe(false);
    expect(found.names.has("Journal")).toBe(false);
    // A sentence's words count as names when they have a name's form: the scan keeps a rule too many, never one too few.
    expect([...found.names].sort()).toEqual(["A", "with"]);
    expect(found.prefixes).toEqual([]);
  });

  it("keeps a backslash's escape inside a string, and an escaped quote does not end it", () => {
    expect([...classNamesIn([`const a = "fb-x \\"fb-y\\" fb-z";`]).names].sort()).toEqual(["fb-x", "fb-z"]);
  });
});

describe("siteClassNames", () => {
  it("reads every .ts and .tsx file of the site's code folders, and nothing else", () => {
    const root = mkdtempSync(join(tmpdir(), "site-classes-"));
    try {
      mkdirSync(join(root, "components", "deep"), { recursive: true });
      mkdirSync(join(root, "tests"), { recursive: true });
      writeFileSync(join(root, "components", "deep", "a.tsx"), `export const A = () => <div className="fb-a" />;`);
      writeFileSync(join(root, "components", "b.ts"), `export const b = "fb-b";`);
      writeFileSync(join(root, "components", "c.css"), `.fb-c{}`);
      writeFileSync(join(root, "tests", "d.ts"), `const d = "fb-d";`);
      expect([...siteClassNames(root).names].sort()).toEqual(["fb-a", "fb-b"]);
      expect(SITE_CODE_FOLDERS).toEqual(["app", "components", "lib", "i18n"]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
