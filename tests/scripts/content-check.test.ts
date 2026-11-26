// npm run content:check (scripts/content-check.ts): the schemas and the integrity pass without a build, problems
// printed by file, exit 1 when there are any; --stage=production adds the publish gates; --dir checks another content
// folder. A missing content folder is reported and fails. By the owner's decision a content folder holds no placeholder
// record, since placeholder records are test fixtures: the check refuses one at both stages, by the rule the agent API
// refuses one with (lib/content/integrity/placeholder-records.ts); a valid folder here is the fixtures' records in
// review.
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ROOT, main, parseArgs } from "../../scripts/content-check.ts";
import { contentFiles, setIn, writeContent } from "../content/fixtures";
import type { Files } from "../content/fixtures";

/** The fixtures' records with status placeholder, put in review: a folder content:check passes. */
function inReview(files: Files): Files {
  return Object.fromEntries(
    Object.entries(files).map(([file, value]) => [file, typeof value === "object" && value !== null && (value as { status?: unknown }).status === "placeholder" ? { ...value, status: "review" } : value]),
  );
}

const made: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "content-check-"));
  made.push(dir);
  return dir;
}
afterEach(() => {
  vi.restoreAllMocks();
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

async function run(argv: readonly string[], env: Readonly<Record<string, string | undefined>> = {}): Promise<{ code: number; output: string }> {
  const lines: string[] = [];
  vi.spyOn(console, "log").mockImplementation((...parts: unknown[]) => void lines.push(parts.join(" ")));
  vi.spyOn(console, "error").mockImplementation((...parts: unknown[]) => void lines.push(parts.join(" ")));
  const code = await main(argv, env);
  return { code, output: lines.join("\n") };
}

describe("parseArgs", () => {
  it("checks content/ and public/ of the project in the review stage by default", () => {
    expect(parseArgs([], {})).toEqual({ stage: "review", dir: join(ROOT, "content"), publicDir: join(ROOT, "public") });
  });

  it("takes the stage from SITE_STAGE or --stage, and the folders from --dir and --public", () => {
    const dir = tempDir();
    expect(parseArgs([], { SITE_STAGE: "production" }).stage).toBe("production");
    expect(parseArgs(["--stage=review"], { SITE_STAGE: "production" }).stage).toBe("review");
    expect(parseArgs([`--dir=${join(dir, "content")}`], {})).toMatchObject({ dir: join(dir, "content"), publicDir: join(dir, "public") });
    expect(parseArgs([`--dir=${dir}`, `--public=${join(dir, "assets")}`], {}).publicDir).toBe(join(dir, "assets"));
  });

  it("reads a --stage that npm kept as its own config, so `npm run content:check --stage=production` never skips the gates", () => {
    expect(parseArgs([], { npm_config_stage: "production" }).stage).toBe("production");
    expect(parseArgs([], { npm_config_stage: "production", SITE_STAGE: "review" }).stage).toBe("production");
    expect(parseArgs(["--stage=review"], { npm_config_stage: "production" }).stage).toBe("review");
    expect(() => parseArgs([], { npm_config_stage: "bogus" })).toThrow(/--stage must be one of review, production \(got "bogus"\)/);
  });

  it("refuses an unknown stage or argument", () => {
    expect(() => parseArgs(["--stage=staging"], {})).toThrow(/--stage must be one of review, production/);
    expect(() => parseArgs([], { SITE_STAGE: "staging" })).toThrow(/SITE_STAGE must be one of review, production/);
    expect(() => parseArgs(["--fix"], {})).toThrow(/unknown argument --fix/);
  });
});

describe("main", () => {
  it("passes a valid content folder", async () => {
    const dir = writeContent(tempDir(), inReview(contentFiles()));
    const { code, output } = await run([`--dir=${dir}`]);
    expect(code).toBe(0);
    expect(output).toContain("no problems");
    expect(output).toContain("stage: review");
  });

  it("prints every problem under its file with the field path, and fails", async () => {
    let files = setIn(inReview(contentFiles()), "brands/brand-a.json", ["slug"], "Brand A");
    files = setIn(files, "collections/brand-a-collection-1.json", ["formats", "surface-1", 0, "codes", "colour-9"], null);
    const dir = writeContent(tempDir(), files);
    const { code, output } = await run([`--dir=${dir}`]);
    expect(code).toBe(1);
    expect(output).toContain("2 problems in 2 files");
    expect(output).toMatch(/brands\/brand-a\.json\n {2}- slug: "Brand A" must be lowercase/);
    expect(output).toMatch(/collections\/brand-a-collection-1\.json\n {2}- formats\.surface-1\[0\]\.codes\.colour-9: "colour-9" is not a colour/);
  });

  it("refuses a placeholder record, naming its file and status, in the review stage and at the production stage", async () => {
    const review = writeContent(tempDir(), setIn(inReview(contentFiles()), "brands/brand-a.json", ["status"], "placeholder"));
    const line = /brands\/brand-a\.json\n {2}- status: content\/ holds no placeholder record: write it with status "review", .* \(gate-placeholder\)/u;

    const inReviewStage = await run([`--dir=${review}`]);
    expect(inReviewStage.code).toBe(1);
    expect(inReviewStage.output).toContain("1 problem in 1 file (stage: review)");
    expect(inReviewStage.output).toMatch(line);

    const published = writeContent(tempDir(), setIn(contentFiles("production"), "brands/brand-a.json", ["status"], "placeholder"));
    const atProduction = await run([`--dir=${published}`, "--stage=production"]);
    expect(atProduction.code).toBe(1);
    expect(atProduction.output).toContain("(stage: production)");
    expect(atProduction.output).toMatch(line);
  });

  it("adds the publish gates with --stage=production", async () => {
    const dir = writeContent(tempDir(), contentFiles());
    const { code, output } = await run([`--dir=${dir}`, "--stage=production"]);
    expect(code).toBe(1);
    expect(output).toContain("stage: production");
    expect(output).toContain("site/settings.json\n  - status:");
    expect(await run([`--dir=${writeContent(tempDir(), contentFiles("production"))}`, "--stage=production"])).toMatchObject({ code: 0 });
  });

  it("says so when there is no content folder yet, and fails", async () => {
    const missing = join(tempDir(), "content");
    const { code, output } = await run([`--dir=${missing}`]);
    expect(code).toBe(1);
    expect(output).toContain(`no content folder at ${missing}`);
  });

  it("fails on a usage error, with the usage", async () => {
    const { code, output } = await run(["--stage=staging"]);
    expect(code).toBe(1);
    expect(output).toContain("usage: node scripts/content-check.ts");
  });
});

describe("the command", () => {
  it("runs under Node's type stripping, as npm run content:check does", () => {
    const dir = writeContent(tempDir(), inReview(contentFiles()));
    const script = join(ROOT, "scripts", "content-check.ts");
    // The stage is the default one whatever the caller's shell or npm set: Node leaves an undefined value out.
    const env = { ...process.env, SITE_STAGE: "", npm_config_stage: undefined };
    const output = execFileSync(process.execPath, [script, `--dir=${dir}`], { encoding: "utf8", env });
    expect(output).toContain("no problems");
    let failed: { status: number | null; stderr: string } | null = null;
    try {
      execFileSync(process.execPath, [script, `--dir=${join(dir, "missing")}`], { encoding: "utf8", stdio: "pipe" });
    } catch (error) {
      failed = error as { status: number | null; stderr: string };
    }
    expect(failed?.status).toBe(1);
    expect(failed?.stderr).toContain("no content folder at");
  });
});
