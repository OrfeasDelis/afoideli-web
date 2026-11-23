// npm run check, the gate before a merge (CLAUDE.md 8), and the coverage step the owner asked for on 2026-11-22 (wave 8,
// CN-29: "Make coverage of the server-side code a step of the gate"). The gate runs the suite once, with coverage of the
// server-side code; each server-side folder has a threshold on all four figures; and every server-side file lies under
// one of them, so that a new folder of server code is noticed, measured and given its threshold. Its end-to-end step runs
// the Chromium projects only (the owner, 2026-11-23: "Chrome only is enough"); Firefox and WebKit stay in the
// configuration, for npm run e2e:all on a machine that has them.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { describe, expect, it } from "vitest";
import playwright from "../../playwright.config.ts";
import config from "../../vitest.config.ts";

const ROOT = join(import.meta.dirname, "..", "..");
const scripts = (JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")) as { scripts: Record<string, string> }).scripts;
const coverage = (config.test?.coverage ?? {}) as { include?: string[]; reportOnFailure?: boolean; thresholds?: Record<string, unknown> };

const SERVER_SIDE = ["proxy.ts", "instrumentation.ts", "lib/**", "app/api/**", "i18n/**", "scripts/**", "components/prototype/enquiry-action.ts"];
const FIGURES = ["statements", "branches", "functions", "lines"] as const;

/** Whether a repository path lies under a glob of the forms the thresholds use: a file, "dir/**" or "dir/*.ts". */
function under(glob: string, path: string): boolean {
  if (glob.endsWith("/**")) return path.startsWith(glob.slice(0, -2));
  if (glob.endsWith("/*.ts")) return path.startsWith(glob.slice(0, -4)) && !path.slice(glob.length - 4).includes("/") && path.endsWith(".ts");
  return path === glob;
}

function files(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    return statSync(full).isDirectory() ? files(full) : [relative(ROOT, full).split(sep).join("/")];
  });
}

/** Every source file of the server-side code, by its repository path. */
function serverFiles(): string[] {
  return SERVER_SIDE.flatMap((glob) => (glob.endsWith("/**") ? files(join(ROOT, glob.slice(0, -3))) : [glob])).filter((path) => /\.tsx?$/u.test(path));
}

describe("npm run check", () => {
  it("runs, in order, the audit, lint, the type check, the suite with coverage, the content check, the manifest check, the build, the end-to-end tests and verify", () => {
    expect(scripts.check?.split(" && ")).toEqual([
      "npm run audit",
      "npm run lint",
      "npm run typecheck",
      "npm run test:coverage",
      "npm run content:check",
      "npm run ds:verify",
      "npm run build",
      "npm run e2e",
      "npm run verify",
    ]);
    expect(scripts["test:coverage"]).toBe("vitest run --coverage");
    expect(scripts.test).toBe("vitest run");
  });
});

describe("the end-to-end step", () => {
  const projects = playwright.projects ?? [];
  const named = (script: string | undefined): string[] => [...(script ?? "").matchAll(/--project=(\S+)/gu)].map((match) => match[1] ?? "");

  it("runs the Chromium projects only, chromium and controls", () => {
    expect(scripts.e2e).toBe("playwright test --project=chromium --project=controls");
    for (const name of named(scripts.e2e)) {
      expect(projects.find((project) => project.name === name)?.use?.defaultBrowserType, name).toBe("chromium");
    }
  });

  it("keeps Firefox and WebKit in the configuration, for npm run e2e:all, which runs every project and is no step of the gate", () => {
    expect(projects.map((project) => [project.name, project.use?.defaultBrowserType])).toEqual([
      ["chromium", "chromium"],
      ["firefox", "firefox"],
      ["webkit", "webkit"],
      ["controls", "chromium"],
    ]);
    expect(scripts["e2e:all"]).toBe("playwright test");
    expect(named(scripts["e2e:all"])).toEqual([]);
    expect(scripts.check?.split(" && ")).not.toContain("npm run e2e:all");
  });
});

describe("the coverage step", () => {
  it("measures the server-side code, and reports even when a test fails", () => {
    expect(coverage.include).toEqual(SERVER_SIDE);
    expect(coverage.reportOnFailure).toBe(true);
  });

  it("gives each server-side folder a threshold on all four figures, none above 100", () => {
    const thresholds = Object.entries(coverage.thresholds ?? {});
    expect(thresholds.length).toBeGreaterThan(10);
    for (const [glob, value] of thresholds) {
      const figures = value as Record<string, unknown>;
      expect(Object.keys(figures).sort(), glob).toEqual([...FIGURES].sort());
      for (const figure of FIGURES) expect(figures[figure], `${glob} ${figure}`).toEqual(expect.any(Number));
      for (const figure of FIGURES) expect(figures[figure] as number, `${glob} ${figure}`).toBeLessThanOrEqual(100);
    }
  });

  it("leaves no server-side file outside a threshold, so that a new folder of server code is given one", () => {
    const globs = Object.keys(coverage.thresholds ?? {});
    const outside = serverFiles().filter((path) => !globs.some((glob) => under(glob, path)));
    expect(outside, "server-side files under no threshold: measure their folder and add its threshold in vitest.config.ts").toEqual([]);
  });
});
