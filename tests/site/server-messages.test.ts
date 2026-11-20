// The site's message files stay on the server (round 17): next-intl gives client components their words through the
// provider, so no client component may import the message files, or the server's translator over them
// (components/prototype/messages.ts), which would put both files, every word of both languages, in the browser's bundle.
// A client component's value imports go into the bundle with everything they import in turn; type-only imports are
// erased and do not count. The walk follows the project's own modules ("@/…" and relative names), not packages.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { describe, expect, it } from "vitest";

const ROOT = join(import.meta.dirname, "..", "..");
const SERVER_ONLY = [join(ROOT, "components", "prototype", "messages.ts"), join(ROOT, "messages", "el.json"), join(ROOT, "messages", "en.json")];

/** A value import's module name: import … from "x", import "x", export … from "x"; never import type or export type. */
const VALUE_IMPORT = /^\s*(?:import|export)\s+(?!type\s)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm;
const CLIENT = /^\s*["']use client["']/;

const posix = (file: string): string => relative(ROOT, file).split(sep).join("/");

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" ? [] : sourceFiles(full);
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
function reached(file: string, seen: Set<string> = new Set()): ReadonlySet<string> {
  if (seen.has(file)) return seen;
  seen.add(file);
  if (!/\.tsx?$/.test(file)) return seen;
  for (const [, name] of readFileSync(file, "utf8").matchAll(VALUE_IMPORT)) {
    const target = name === undefined ? null : resolveModule(file, name);
    if (target !== null) reached(target, seen);
  }
  return seen;
}

const reachesMessages = (file: string): boolean => {
  const all = reached(file);
  return SERVER_ONLY.some((target) => all.has(target));
};

describe("the message files", () => {
  it("are reached, through the server's translator, by the server code that reads words outside a component", () => {
    expect(reachesMessages(join(ROOT, "components", "prototype", "collection-slots.tsx"))).toBe(true);
    expect(reachesMessages(join(ROOT, "components", "floor-bath", "home", "HomePage.tsx"))).toBe(true);
  });

  it("are reached by no client component of the site", () => {
    const clients = [...sourceFiles(join(ROOT, "components")), ...sourceFiles(join(ROOT, "app"))].filter((file) => CLIENT.test(readFileSync(file, "utf8")));
    expect(clients.map(posix)).toEqual(expect.arrayContaining(["components/floor-bath/Footer/FooterLanguages.tsx", "components/floor-bath/home/Hero.tsx", "components/prototype/configurator/ItacaConfigurator.tsx"]));
    expect(clients.filter(reachesMessages).map(posix)).toEqual([]);
  });
});
