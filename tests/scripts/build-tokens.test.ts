// Step 1.3 (SITE_PLAN.md 4.4): scripts/build-tokens.ts writes design-system/generated/tokens.css from
// design-system/vendor/tokens.json. The tests read tokens.json themselves, so the expectations do not reuse
// the code they check. Fixtures avoid colour and font literals: npm run verify scans this file too.
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildTokensCss,
  FONT_VARIABLE,
  fontSansValue,
  main,
  OUTPUT_PATH,
  readTokenSource,
  splitFamilyList,
  TOKENS_PATH,
} from "../../scripts/build-tokens.ts";
import { VENDOR_DIR } from "../../scripts/ds-sync.ts";

interface JsonToken {
  readonly name: string;
  readonly value: string;
}
interface JsonStyle {
  readonly name: string;
  readonly fontSize: string;
  readonly lineHeight: string;
  readonly fontWeight: number;
  readonly letterSpacing: string;
}
interface TokensJson {
  readonly type: { readonly families: { readonly sans: string }; readonly groups: readonly { readonly styles: readonly JsonStyle[] }[] };
  readonly [family: string]: unknown;
}

/** The token families and their sizes, in file order, as design-system/vendor/60-token-package.md lists them. */
const FAMILY_SIZES: Readonly<Record<string, number>> = {
  color: 54,
  spacing: 18,
  radius: 2,
  shadow: 2,
  layout: 14,
  size: 12,
  border: 4,
  aspect: 6,
  duration: 3,
  easing: 2,
  zIndex: 4,
};

const tokensJson = JSON.parse(readFileSync(TOKENS_PATH, "utf8")) as TokensJson;
const jsonTokens: readonly JsonToken[] = Object.keys(FAMILY_SIZES).flatMap(
  (family) => (tokensJson[family] as { tokens: JsonToken[] }).tokens,
);
const jsonStyles: readonly JsonStyle[] = tokensJson.type.groups.flatMap((group) => group.styles);
const generated = (): string => buildTokensCss(tokensJson);

// ---------------------------------------------------------------- reading the stylesheet back

const withoutComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

/** The custom properties the :root rule declares, in order, as [name, value] pairs. */
function rootEntries(css: string): [string, string][] {
  const body = /^:root \{\n([\s\S]*?)^\}$/m.exec(withoutComments(css))?.[1] ?? "";
  return [...body.matchAll(/^\s*(--[\w-]+): (.+);$/gm)].map((m) => [m[1] ?? "", m[2] ?? ""]);
}

/** Every .type-* rule, in order, with its declarations. */
function typeRules(css: string): { name: string; declarations: Record<string, string> }[] {
  return [...withoutComments(css).matchAll(/^\.(type-[\w-]+) \{\n([\s\S]*?)^\}$/gm)].map((m) => ({
    name: m[1] ?? "",
    declarations: Object.fromEntries([...(m[2] ?? "").matchAll(/^\s*([\w-]+): (.+);$/gm)].map((d) => [d[1] ?? "", d[2] ?? ""])),
  }));
}

/** The custom properties a stylesheet declares anywhere (`--x: …`). */
function declaredProperties(css: string): Set<string> {
  return new Set([...withoutComments(css).matchAll(/(?<![\w-])(--[\w-]+)\s*:/g)].map((m) => m[1] ?? ""));
}

/** Every var() read in a stylesheet, with whether that read carries a fallback. */
function propertyReads(css: string): { name: string; hasFallback: boolean }[] {
  return [...withoutComments(css).matchAll(/var\(\s*(--[\w-]+)\s*([,)])/g)].map((m) => ({
    name: m[1] ?? "",
    hasFallback: m[2] === ",",
  }));
}

// ---------------------------------------------------------------- fixtures

const made: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "build-tokens-"));
  made.push(dir);
  return dir;
}

/** A small tokens.json: one spacing family, a family list, and the given text styles. */
function fixture(tokens: readonly JsonToken[], styles: readonly unknown[] = []): Record<string, unknown> {
  return {
    name: "Fixture",
    spacing: { note: "Fixture family.", tokens },
    type: { families: { sans: 'Face One, "Face Two", generic-face' }, groups: [{ name: "Group", styles }] },
  };
}

afterEach(() => {
  vi.restoreAllMocks();
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

// ---------------------------------------------------------------- the vendored tokens.json

describe("tokens.css from the vendored tokens.json", () => {
  it("defines the 121 tokens as custom properties in tokens.json's order, plus --font-sans", () => {
    expect(jsonTokens).toHaveLength(121);
    expect(rootEntries(generated()).map(([name]) => name)).toEqual([...jsonTokens.map((t) => `--${t.name}`), "--font-sans"]);
  });

  it("reads every token family, in the order and sizes the token package lists", () => {
    const sizes = readTokenSource(tokensJson).tokens.reduce<Record<string, number>>(
      (acc, token) => ({ ...acc, [token.family]: (acc[token.family] ?? 0) + 1 }),
      {},
    );
    expect(sizes).toEqual(FAMILY_SIZES);
    expect(Object.keys(sizes)).toEqual(Object.keys(FAMILY_SIZES));
  });

  it("keeps every alias as var() and writes every other value as tokens.json gives it", () => {
    const values = new Map(rootEntries(generated()));
    expect(jsonTokens.filter((t) => /^\{[\w-]+\}$/.test(t.value))).toHaveLength(38);
    for (const token of jsonTokens) {
      expect(values.get(`--${token.name}`), token.name).toBe(token.value.replace(/^\{([\w-]+)\}$/, "var(--$1)"));
    }
  });

  it("reads only properties it defines, apart from the next/font variable, which has a fallback", () => {
    const css = generated();
    const defined = declaredProperties(css);
    expect(propertyReads(css).filter((read) => !defined.has(read.name))).toEqual([{ name: FONT_VARIABLE, hasFallback: true }]);
  });

  it("adds --font-sans: the face next/font loads, then the fallbacks of type.families.sans", () => {
    const sans = tokensJson.type.families.sans;
    const comma = sans.indexOf(",");
    const expected = `var(${FONT_VARIABLE}, ${sans.slice(0, comma).trim()}), ${sans.slice(comma + 1).trim()}`;
    expect(FONT_VARIABLE).toBe("--font-manrope");
    expect(new Map(rootEntries(generated())).get("--font-sans")).toBe(expected);
  });

  it("writes the 21 .type-* classes with the exact values of tokens.json, in its order", () => {
    expect(jsonStyles).toHaveLength(21);
    expect(typeRules(generated())).toEqual(
      jsonStyles.map((style) => ({
        name: style.name,
        declarations: {
          "font-family": "var(--font-sans)",
          "font-size": style.fontSize,
          "line-height": style.lineHeight,
          "font-weight": String(style.fontWeight),
          "letter-spacing": style.letterSpacing,
        },
      })),
    );
  });

  it("says it is generated and declares no font faces (next/font/local owns them)", () => {
    const css = generated();
    const header = css.slice(0, css.indexOf("*/"));
    expect(css.startsWith("/*")).toBe(true);
    expect(header).toContain("Generated from design-system/vendor/tokens.json by scripts/build-tokens.ts");
    expect(header).toContain("Do not edit");
    expect(css).not.toContain(`@font-${"face"}`);
  });

  it("defines every custom property bundle.css reads, unless bundle.css declares it itself", () => {
    const bundle = readFileSync(join(VENDOR_DIR, "components", "bundle.css"), "utf8");
    const declared = new Set([...declaredProperties(readFileSync(OUTPUT_PATH, "utf8")), ...declaredProperties(bundle)]);
    const reads = propertyReads(bundle);
    expect(reads.map((read) => read.name)).toEqual(expect.arrayContaining(["--font-sans", "--color-text-primary", "--space-section"]));
    // Three per-instance parameters are set in the templates' style attributes and declared by no stylesheet;
    // bundle.css supplies their value itself, as the fallback of every read of them.
    const undeclared = reads.filter((read) => !declared.has(read.name));
    expect(undeclared.filter((read) => !read.hasFallback)).toEqual([]);
    expect([...new Set(undeclared.map((read) => read.name))].sort()).toEqual(["--ad-logo-w", "--ad-stack", "--ad-x"]);
  });

  it("matches the committed design-system/generated/tokens.css (rerun npm run tokens:build)", () => {
    expect(readFileSync(OUTPUT_PATH, "utf8")).toBe(generated());
  });

  it("is deterministic, with LF line endings and one final newline", () => {
    const css = generated();
    expect(buildTokensCss(JSON.parse(readFileSync(TOKENS_PATH, "utf8")))).toBe(css);
    expect(css).not.toContain("\r");
    expect(css.endsWith("}\n")).toBe(true);
    expect(css.endsWith("\n\n")).toBe(false);
  });
});

// ---------------------------------------------------------------- aliases and errors, on small fixtures

describe("aliases and errors", () => {
  it("keeps an alias of an alias as var(), without resolving it", () => {
    const css = buildTokensCss(
      fixture([
        { name: "space-base", value: "4px" },
        { name: "space-role", value: "{space-base}" },
        { name: "space-part", value: "{space-role}" },
        { name: "space-pair", value: "{space-base} {space-role}" },
      ]),
    );
    expect(rootEntries(css)).toEqual([
      ["--space-base", "4px"],
      ["--space-role", "var(--space-base)"],
      ["--space-part", "var(--space-role)"],
      ["--space-pair", "var(--space-base) var(--space-role)"],
      ["--font-sans", `var(${FONT_VARIABLE}, Face One), "Face Two", generic-face`],
    ]);
  });

  it("fails on an alias to an unknown token", () => {
    expect(() => buildTokensCss(fixture([{ name: "space-role", value: "{space-missing}" }]))).toThrow(
      "tokens.json: space-role refers to {space-missing}, which is not a token",
    );
  });

  it("fails on an alias cycle and names it", () => {
    const cycle = fixture([
      { name: "space-base", value: "4px" },
      { name: "space-a", value: "{space-b}" },
      { name: "space-b", value: "{space-c}" },
      { name: "space-c", value: "{space-a}" },
    ]);
    expect(() => buildTokensCss(cycle)).toThrow("tokens.json: alias cycle space-a -> space-b -> space-c -> space-a");
    expect(() => buildTokensCss(fixture([{ name: "space-a", value: "{space-a}" }]))).toThrow(
      "tokens.json: alias cycle space-a -> space-a",
    );
  });

  it("rejects a malformed tokens.json, naming the field", () => {
    const sample = { name: "type-sample", fontSize: "16px", lineHeight: "26px", fontWeight: 400 };
    expect(() => buildTokensCss([])).toThrow("tokens.json: the top level must be an object");
    expect(() => buildTokensCss(fixture([{ name: "space-a", value: "" }]))).toThrow("tokens.json: spacing.tokens[0].value must be");
    expect(() => buildTokensCss(fixture([{ name: "space-a", value: "4px; margin: 0" }]))).toThrow(
      "tokens.json: spacing.tokens[0].value must be",
    );
    expect(() => buildTokensCss(fixture([{ name: "Space A", value: "4px" }]))).toThrow("tokens.json: spacing.tokens[0].name must be");
    expect(() =>
      buildTokensCss(
        fixture([
          { name: "space-a", value: "4px" },
          { name: "space-a", value: "8px" },
        ]),
      ),
    ).toThrow("tokens.json: space-a is defined twice");
    expect(() => buildTokensCss({ ...fixture([]), spacing: { tokens: {} } })).toThrow("tokens.json: spacing.tokens must be a list");
    expect(() => buildTokensCss({ spacing: { tokens: [] } })).toThrow("tokens.json: type must be an object");
    expect(() => buildTokensCss({ ...fixture([]), type: { families: { sans: "" }, groups: [] } })).toThrow(
      "tokens.json: type.families.sans must be",
    );
    expect(() => buildTokensCss(fixture([], [sample]))).toThrow("tokens.json: type.groups[0].styles[0].letterSpacing must be");
    expect(() => buildTokensCss(fixture([], [{ ...sample, letterSpacing: "0", fontWeight: "{space-a}" }]))).toThrow(
      "tokens.json: type.groups[0].styles[0].fontWeight must be",
    );
    expect(() => buildTokensCss(fixture([], [{ ...sample, name: "heading", letterSpacing: "0" }]))).toThrow(
      "tokens.json: type.groups[0].styles[0].name must be",
    );
  });

  it("writes one class per text style with exactly its five values", () => {
    const css = buildTokensCss(
      fixture([], [{ name: "type-sample", fontSize: "16px", lineHeight: "26px", fontWeight: 400, letterSpacing: "-0.01em", usage: "x" }]),
    );
    expect(css).toContain(
      ".type-sample {\n  font-family: var(--font-sans);\n  font-size: 16px;\n  line-height: 26px;\n  font-weight: 400;\n  letter-spacing: -0.01em;\n}\n",
    );
  });

  it("splits a family list on the commas outside quotes, keeping each name as written", () => {
    expect(splitFamilyList(`Face One, "Face, Two", 'Face Three', generic-face`)).toEqual([
      "Face One",
      '"Face, Two"',
      "'Face Three'",
      "generic-face",
    ]);
    expect(() => splitFamilyList('Face One, "Face Two')).toThrow("unclosed quote");
    expect(() => splitFamilyList("Face One,, generic-face")).toThrow("empty entry");
    expect(fontSansValue(["Face One"])).toBe(`var(${FONT_VARIABLE}, Face One)`);
    expect(() => fontSansValue([])).toThrow("names no family");
  });
});

// ---------------------------------------------------------------- the command

describe("npm run tokens:build", () => {
  it("writes the stylesheet for the given tokens.json and returns 0", () => {
    const dir = tempDir();
    const input = join(dir, "tokens.json");
    const output = join(dir, "generated", "tokens.css");
    const tokens = fixture([{ name: "space-a", value: "4px" }]);
    writeFileSync(input, JSON.stringify(tokens));
    const log = vi.spyOn(console, "log").mockImplementation(() => undefined);
    expect(main(input, output)).toBe(0);
    expect(readFileSync(output, "utf8")).toBe(buildTokensCss(tokens));
    expect(log).toHaveBeenCalledWith(expect.stringContaining("1 custom properties plus --font-sans"));
  });

  it("returns 1 with the reason, and writes nothing, when tokens.json is broken", () => {
    const dir = tempDir();
    const input = join(dir, "tokens.json");
    const output = join(dir, "generated", "tokens.css");
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    writeFileSync(input, JSON.stringify(fixture([{ name: "space-a", value: "{space-b}" }])));
    expect(main(input, output)).toBe(1);
    writeFileSync(input, "{ not json");
    expect(main(input, output)).toBe(1);
    expect(existsSync(output)).toBe(false);
    expect(error.mock.calls.map((call) => String(call[0]))).toEqual([
      expect.stringContaining("space-a refers to {space-b}"),
      expect.stringContaining("is not valid JSON"),
    ]);
  });
});
