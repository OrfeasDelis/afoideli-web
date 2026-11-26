// What the collection layouts (components/templates/collection) send to the browser: a client component's value
// imports go into the browser's bundle with everything they import in turn, so no client component of the layouts may
// reach the demo dataset (components/ds-preview/demo/data.ts, which brings in some 50 KB of the original design
// package's demo JSON for the review stage's demo products). Type-only imports are erased by the compiler and do not
// count. The walk follows the project's own modules ("@/…" and relative names), not packages.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const LAYOUTS = join(ROOT, "components", "templates", "collection");
const DEMO_DATA = join(ROOT, "components", "ds-preview", "demo", "data.ts");

/** A value import's module name: import … from "x", import "x", export … from "x"; never import type or export type. */
const VALUE_IMPORT = /^\s*(?:import|export)\s+(?!type\s)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm;
const CLIENT = /^\s*["']use client["']/;

const posix = (file: string): string => relative(ROOT, file).split(sep).join("/");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

/** The file a module name names, or null for a package. */
function resolveModule(from: string, name: string): string | null {
  const base = name.startsWith("@/") ? join(ROOT, name.slice(2)) : name.startsWith(".") ? resolve(dirname(from), name) : null;
  if (base === null) return null;
  const candidates = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile()) ?? null;
}

/** Every module a file brings into a bundle through value imports, itself included. */
function reached(file: string, seen: ReadonlySet<string> = new Set()): ReadonlySet<string> {
  if (seen.has(file)) return seen;
  const withFile = new Set([...seen, file]);
  if (!/\.tsx?$/.test(file)) return withFile;
  return [...readFileSync(file, "utf8").matchAll(VALUE_IMPORT)].reduce<ReadonlySet<string>>((all, [, name]) => {
    const target = name === undefined ? null : resolveModule(file, name);
    return target === null ? all : reached(target, all);
  }, withFile);
}

describe("the collection layouts' client components", () => {
  it("the walk finds the demo dataset behind the demo's catalogue, and skips type-only imports", () => {
    // A control for the walk: the module that hands the demo products to the catalogue reaches the dataset; the
    // breadcrumb trails, whose labels are the taxonomy's (content/taxonomy/categories.json), do not.
    expect(reached(join(ROOT, "components", "pages", "demo-catalogue.ts")).has(DEMO_DATA)).toBe(true);
    expect(reached(join(ROOT, "components", "pages", "trails.ts")).has(DEMO_DATA)).toBe(false);
    const names = [...'import type { A } from "@/x";\nimport { b } from "@/y";\nexport type { C } from "@/z";\nimport "./w";'.matchAll(VALUE_IMPORT)].map((match) => match[1]);
    expect(names).toEqual(["@/y", "./w"]);
  });

  it("reach no demo dataset through what they import", () => {
    const clients = sourceFiles(LAYOUTS).filter((file) => CLIENT.test(readFileSync(file, "utf8")));
    expect(clients.map(posix)).toEqual(expect.arrayContaining(["components/templates/collection/shared/PhotoRow.tsx", "components/templates/collection/tile/TileTabs.tsx"]));
    expect(clients.filter((file) => reached(file).has(DEMO_DATA)).map(posix)).toEqual([]);
  });
});
