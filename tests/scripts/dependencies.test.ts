// Every package the server's own code imports is one package.json lists (RD-18). npm run serve and npm run agent:* import
// @next/env to read .env.local as next start does; it was present only as next's own dependency, so an install that
// does not hoist next's dependencies (another package manager, or a later npm) would break both on the server. Code that
// runs on the server after the build (lib/, proxy.ts, instrumentation.ts, i18n/, npm run serve and the owner's agent
// commands) imports only packages of `dependencies`; every other script, packages of either list. Every package is pinned
// exactly (DECISIONS.md, 1.1), and @next/env at next's own version, so that the two never differ.
import { readdirSync, readFileSync } from "node:fs";
import { builtinModules } from "node:module";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

interface Manifest {
  readonly dependencies: Readonly<Record<string, string>>;
  readonly devDependencies: Readonly<Record<string, string>>;
}

const manifest = JSON.parse(readFileSync("package.json", "utf8")) as Manifest;

/** The TypeScript files under a folder, or the file itself. */
function sources(path: string): readonly string[] {
  if (path.endsWith(".ts")) return [path];
  return readdirSync(path, { recursive: true })
    .map(String)
    .filter((file) => /\.tsx?$/u.test(file))
    .map((file) => join(path, file));
}

/** The packages a file imports: the specifiers of its import statements and import() calls that name no file or builtin. */
function packagesOf(file: string): readonly string[] {
  const text = readFileSync(file, "utf8");
  const specifiers = [
    ...text.matchAll(/^\s*(?:import|export)\s(?:[^;'"]*?\sfrom\s)?\s*["']([^"']+)["']/gmu),
    ...text.matchAll(/\bimport\(\s*["']([^"']+)["']\s*\)/gu),
  ].map((match) => match[1] ?? "");
  return specifiers
    .filter((name) => !name.startsWith(".") && !name.startsWith("/") && !name.startsWith("@/") && !name.startsWith("node:"))
    .filter((name) => !builtinModules.includes(name.split("/")[0] ?? ""))
    .map((name) => (name.startsWith("@") ? name.split("/").slice(0, 2).join("/") : (name.split("/")[0] ?? "")));
}

const SERVER = ["lib", "proxy.ts", "instrumentation.ts", "i18n", "scripts/serve.ts", "scripts/lib/serve", "scripts/agent-owner.ts", "scripts/agent-keygen.ts"];

describe("the packages the server's code imports", () => {
  it("are all in dependencies, for the code that runs on the server after the build", () => {
    const imported = new Set(SERVER.flatMap(sources).flatMap(packagesOf));
    expect(imported.has("@next/env")).toBe(true);
    for (const name of imported) expect(manifest.dependencies[name], `${name} is imported by the server's code`).toBeDefined();
  });

  it("are all listed, for every other script", () => {
    const listed = { ...manifest.dependencies, ...manifest.devDependencies };
    for (const name of new Set(sources("scripts").flatMap(packagesOf))) expect(listed[name], `${name} is imported by scripts/`).toBeDefined();
  });

  it("keep @next/env at next's own version, each pinned exactly", () => {
    expect(manifest.dependencies["@next/env"]).toBe(manifest.dependencies.next);
    expect(manifest.dependencies.next).toMatch(/^\d+\.\d+\.\d+$/u);
  });
});
