// The content boundary (eslint.config.mjs): app/** and components/** may not import content/**, the adapters
// (lib/content/sources), the schemas, the integrity pass or node:fs; they read content through @/lib/content and the
// pure @/lib/content/routes only, so that a page sees the data layer's views, never how content is stored. The first
// part runs ESLint's Node API on small fixtures with the project's configuration; the second repeats the check over the
// files themselves, without trusting the rule.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const RULES = new Set(["no-restricted-imports", "no-restricted-syntax"]);
const TEMPLATES = ["app/[locale]/boundary-fixture.tsx", "components/site/boundary-fixture.tsx"];

/** Every import specifier the boundary forbids, as a template would write it. node:module's createRequire loads fs. */
const FORBIDDEN = [
  "@/content/brands/brand-a.json",
  "../../content/products/brand-a-product-1.json",
  "@/content",
  "@/lib/content/sources/json",
  "@/lib/content/sources/memory.ts",
  "@/lib/content/sources",
  "../../lib/content/sources/files",
  "@/lib/content/schemas",
  "@/lib/content/schemas/records.ts",
  "@/lib/content/integrity",
  "../../lib/content/integrity/gates.ts",
  "node:fs",
  "fs",
  "fs/promises",
  "node:fs/promises",
  "node:module",
  "module",
];

/**
 * The other ways to reach a forbidden module: import types, import-equals, dynamic imports in backticks, a module name
 * computed at run time (which no rule can check, so a template never writes one), and Node's loader that needs no import.
 */
const FORBIDDEN_FORMS = [
  'export type B = import("@/lib/content/schemas").Brand;',
  'export type J = typeof import("@/lib/content/sources/json");',
  'export type F = typeof import("node:fs");',
  "export const read = () => import(`node:fs`);",
  "export const settings = () => import(`@/content/site/settings.json`);",
  "export const json = () => import(`@/lib/content/sources/json`);",
  'import fs = require("node:fs");\nexport const files = fs;',
  'import schemas = require("@/lib/content/schemas");\nexport const all = schemas;',
  "export const page = (key: string) => import(`@/content/pages/${key}.json`);",
  'export const load = (name: string) => import("@/content/" + name);',
  "export const any = (name: string) => import(name);",
  "export const req = (name: string) => require(`${name}`);",
  'export const fs = process.getBuiltinModule("node:fs");',
];

const ALLOWED = ["@/lib/content", "@/lib/content/routes", "../../lib/content/routes.ts", "@/lib/format", "next/link", "react"];

let eslint: ESLint;

beforeAll(() => {
  eslint = new ESLint({ cwd: ROOT, overrideConfigFile: join(ROOT, "eslint.config.mjs") });
});

async function boundaryMessages(code: string, file: string): Promise<string[]> {
  const [result] = await eslint.lintText(code, { filePath: join(ROOT, file) });
  return (result?.messages ?? []).filter((message) => message.ruleId !== null && RULES.has(message.ruleId)).map((message) => message.message);
}

describe("the lint rule", () => {
  it.each(FORBIDDEN)("forbids %s in app/** and components/**", async (specifier) => {
    const code = `import data from "${specifier}";\nexport const value = data;\n`;
    for (const file of TEMPLATES) expect(await boundaryMessages(code, file), file).toHaveLength(1);
  });

  it("forbids type-only imports, re-exports, dynamic imports and require() too", async () => {
    const code = [
      'import type { Brand } from "@/lib/content/schemas";',
      'export { createJsonSource } from "@/lib/content/sources/json";',
      'export const load = () => import("@/content/site/settings.json");',
      'export const read = () => import("node:fs");',
      'export const fs = require("fs");',
      "export type B = Brand;",
    ].join("\n");
    expect(await boundaryMessages(code, "components/ui/boundary-fixture.tsx")).toHaveLength(5);
  });

  it.each(FORBIDDEN_FORMS)("forbids %s", async (code) => {
    for (const file of TEMPLATES) expect(await boundaryMessages(code, file), file).toHaveLength(1);
  });

  it("stays silent for the data layer, the pure routes and everything else", async () => {
    const code = `${ALLOWED.map((specifier, i) => `import * as m${i} from "${specifier}";`).join("\n")}\nexport const all = [${ALLOWED.map((_, i) => `m${i}`).join(", ")}];\n`;
    expect(await boundaryMessages(code, "app/[locale]/boundary-fixture.tsx")).toEqual([]);
    const forms = [
      'export const load = () => import("@/lib/content");',
      'export const routes = () => import("@/lib/content/routes");',
      'export type V = import("@/lib/content").BrandView;',
      'export type I = import("next/image").StaticImageData;',
    ].join("\n");
    expect(await boundaryMessages(forms, "components/site/boundary-fixture.tsx")).toEqual([]);
  });

  it("applies to templates only: the layer and its scripts may read files", async () => {
    const code = 'import { readFileSync } from "node:fs";\nimport { createJsonSource } from "./sources/json.ts";\nexport const x = [readFileSync, createJsonSource];\n';
    expect(await boundaryMessages(code, "lib/content/boundary-fixture.ts")).toEqual([]);
    expect(await boundaryMessages(code, "scripts/boundary-fixture.ts")).toEqual([]);
  });
});

// ---------------------------------------------------------------- the files themselves

/** A module name as written: in double or single quotes, or in backticks without ${…}. */
const NAME = String.raw`(?:"([^"]*)"|'([^']*)'|\`([^\`$]*)\`)`;
const SPECIFIER = new RegExp(
  String.raw`\bimport\s+(?:type\s+)?(?:[^"'\`;]*?\sfrom\s+)?${NAME}|\bexport\s+[^;]*?\sfrom\s+${NAME}|\b(?:import|require|getBuiltinModule)\s*\(\s*${NAME}`,
  "g",
);
/** import(…) or require(…) whose module is not a written name: a template with ${…}, a variable, a sum. */
const COMPUTED = new RegExp(String.raw`\b(?:import|require)\s*\((?!\s*${NAME}\s*[,)])[^)\n]*\)?`, "g");
const LOADER = /\bgetBuiltinModule\b/g;
const FORBIDDEN_SPECIFIER =
  /^(?:(?:@\/|(?:\.\.\/)+)(?:content(?:\/|$)|lib\/content\/(?:sources|schemas|integrity)(?:\/|$))|(?:node:)?(?:fs(?:\/promises)?|module)$)/;

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(?:tsx?|jsx?|mjs|cjs)$/.test(entry.name) ? [full] : [];
  });
}

function importSpecifiers(text: string): string[] {
  return [...text.matchAll(SPECIFIER)].map((match) => match.slice(1).find((group) => group !== undefined) ?? "");
}

/** What a file does that the boundary forbids: a forbidden module named, a module name computed, the loader used. */
function breaches(text: string): string[] {
  return [
    ...importSpecifiers(text).filter((specifier) => FORBIDDEN_SPECIFIER.test(specifier)),
    ...[...text.matchAll(COMPUTED)].map((match) => `${match[0]} (a computed module name)`),
    ...[...text.matchAll(LOADER)].map((match) => match[0]),
  ];
}

describe("app/** and components/**", () => {
  it("the scan reads every form of import", () => {
    const sample = [
      'import { a } from "@/lib/content";',
      'import type { B } from "@/lib/content/schemas";',
      'import "server-only";',
      'export * from "../../content/x.json";',
      'const c = await import("node:fs");',
      'const d = require("fs");',
      "const e = await import(`@/lib/content/sources/json`);",
      'type F = typeof import("@/lib/content/routes");',
      'import g = require("node:module");',
    ].join("\n");
    expect(importSpecifiers(sample)).toEqual([
      "@/lib/content",
      "@/lib/content/schemas",
      "server-only",
      "../../content/x.json",
      "node:fs",
      "fs",
      "@/lib/content/sources/json",
      "@/lib/content/routes",
      "node:module",
    ]);
    expect(breaches(sample)).toEqual(["@/lib/content/schemas", "../../content/x.json", "node:fs", "fs", "@/lib/content/sources/json", "node:module"]);
    expect(FORBIDDEN.every((specifier) => FORBIDDEN_SPECIFIER.test(specifier))).toBe(true);
    expect(ALLOWED.some((specifier) => FORBIDDEN_SPECIFIER.test(specifier))).toBe(false);
  });

  it("the scan finds a computed module name and the loader that needs no import", () => {
    const sample = [
      "const h = await import(`@/content/pages/${key}.json`);",
      "const i = require(name);",
      'const j = await import("@/content/" + name);',
      'const k = process.getBuiltinModule("fs");',
      'const l = await import("@/lib/content", { with: { type: "json" } });',
    ].join("\n");
    expect(breaches(sample)).toEqual([
      "@/content/",
      "fs",
      "import(`@/content/pages/${key}.json`) (a computed module name)",
      "require(name) (a computed module name)",
      'import("@/content/" + name) (a computed module name)',
      "getBuiltinModule",
    ]);
  });

  it("import no content file, adapter, schema, integrity module or file system module", () => {
    const files = [...sourceFiles(join(ROOT, "app")), ...sourceFiles(join(ROOT, "components"))];
    expect(files.length).toBeGreaterThan(0);
    const offending = files.flatMap((file) => breaches(readFileSync(file, "utf8")).map((breach) => `${relative(ROOT, file).split(sep).join("/")}: ${breach}`));
    expect(offending).toEqual([]);
  });
});
