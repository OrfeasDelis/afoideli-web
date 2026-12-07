// npm run content:check (scripts/content-check.ts): the schemas and the integrity pass without a build, problems
// printed by file, exit 1 when there are any; --stage=production adds the publish gates; --dir checks another content
// folder. A missing content folder is reported and fails. By the owner's decision a content folder holds no placeholder
// record, since placeholder records are test fixtures: the check refuses one at both stages, by the rule the agent API
// refuses one with (lib/content/integrity/placeholder-records.ts); a valid folder here is the fixtures' records in
// review. Rule 4 reads the picture list beside the content folder (generated/media-manifest.json), never public/; the
// check then holds the list to public/media where the folder is on disk, and to the records' rights.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ROOT, main, parseArgs } from "../../scripts/content-check.ts";
import { contentFiles, manifestEntry, setIn, writeContent, writeMediaManifest } from "../content/fixtures";
import type { Files } from "../content/fixtures";
import { png } from "../content/image-bytes";

/** A project folder for the check: content/ with `files`, and the picture list beside it, empty unless given. */
function project(files: Files, entries: Parameters<typeof writeMediaManifest>[1] = []): string {
  const root = tempDir();
  const dir = writeContent(root, files);
  writeMediaManifest(root, entries);
  return dir;
}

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
  it("checks content/, the picture list and public/ of the project in the review stage by default", () => {
    expect(parseArgs([], {})).toEqual({
      stage: "review",
      dir: join(ROOT, "content"),
      publicDir: join(ROOT, "public"),
      manifestFile: join(ROOT, "generated", "media-manifest.json"),
    });
  });

  it("takes the stage from SITE_STAGE or --stage, and the folders from --dir, --public and --manifest", () => {
    const dir = tempDir();
    expect(parseArgs([], { SITE_STAGE: "production" }).stage).toBe("production");
    expect(parseArgs(["--stage=review"], { SITE_STAGE: "production" }).stage).toBe("review");
    expect(parseArgs([`--dir=${join(dir, "content")}`], {})).toMatchObject({
      dir: join(dir, "content"),
      publicDir: join(dir, "public"),
      manifestFile: join(dir, "generated", "media-manifest.json"),
    });
    expect(parseArgs([`--dir=${dir}`, `--public=${join(dir, "assets")}`], {}).publicDir).toBe(join(dir, "assets"));
    expect(parseArgs([`--manifest=${join(dir, "list.json")}`], {}).manifestFile).toBe(join(dir, "list.json"));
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
    const dir = project(inReview(contentFiles()));
    const { code, output } = await run([`--dir=${dir}`]);
    expect(code).toBe(0);
    expect(output).toContain("no problems");
    expect(output).toContain("stage: review");
    expect(output).toContain("the picture list (0 files) matches the records' rights; no picture of public/media is on this disk, so its files were not compared");
  });

  it("prints every problem under its file with the field path, and fails", async () => {
    let files = setIn(inReview(contentFiles()), "brands/brand-a.json", ["slug"], "Brand A");
    files = setIn(files, "collections/brand-a-collection-1.json", ["formats", "surface-1", 0, "codes", "colour-9"], null);
    const dir = project(files);
    const { code, output } = await run([`--dir=${dir}`]);
    expect(code).toBe(1);
    expect(output).toContain("2 problems in 2 files");
    expect(output).toMatch(/brands\/brand-a\.json\n {2}- slug: "Brand A" must be lowercase/);
    expect(output).toMatch(/collections\/brand-a-collection-1\.json\n {2}- formats\.surface-1\[0\]\.codes\.colour-9: "colour-9" is not a colour/);
  });

  it("refuses a placeholder record, naming its file and status, in the review stage and at the production stage", async () => {
    const review = project(setIn(inReview(contentFiles()), "brands/brand-a.json", ["status"], "placeholder"));
    const line = /brands\/brand-a\.json\n {2}- status: content\/ holds no placeholder record: write it with status "review", .* \(gate-placeholder\)/u;

    const inReviewStage = await run([`--dir=${review}`]);
    expect(inReviewStage.code).toBe(1);
    expect(inReviewStage.output).toContain("1 problem in 1 file (stage: review)");
    expect(inReviewStage.output).toMatch(line);

    const published = project(setIn(contentFiles("production"), "brands/brand-a.json", ["status"], "placeholder"));
    const atProduction = await run([`--dir=${published}`, "--stage=production"]);
    expect(atProduction.code).toBe(1);
    expect(atProduction.output).toContain("(stage: production)");
    expect(atProduction.output).toMatch(line);
  });

  it("adds the publish gates with --stage=production", async () => {
    const dir = project(contentFiles());
    const { code, output } = await run([`--dir=${dir}`, "--stage=production"]);
    expect(code).toBe(1);
    expect(output).toContain("stage: production");
    expect(output).toContain("site/settings.json\n  - status:");
    expect(await run([`--dir=${project(contentFiles("production"))}`, "--stage=production"])).toMatchObject({ code: 0 });
  });

  it("reads each picture from the picture list, never from public/", async () => {
    const withCard = setIn(
      setIn(setIn(inReview(contentFiles()), "brands/brand-a.json", ["media", "card", "src"], "/media/brand-a/card.png"), "brands/brand-a.json", ["media", "card", "width"], 8),
      "brands/brand-a.json",
      ["media", "card", "height"],
      10,
    );
    const listed = await run([`--dir=${project(withCard, [manifestEntry("/media/brand-a/card.png", png(8, 10))])}`]);
    expect(listed.code).toBe(0);
    const unlisted = await run([`--dir=${project(withCard)}`]);
    expect(unlisted.code).toBe(1);
    expect(unlisted.output).toContain("media.card.src: /media/brand-a/card.png is not a file in the picture list (generated/media-manifest.json) (rule-4)");
  });

  it("holds the picture list to public/media where the folder is on disk, naming each difference, and fails on any", async () => {
    const card = png(8, 10);
    const dir = project(inReview(contentFiles()), [manifestEntry("/media/brand-a/card.png", card), manifestEntry("/media/brand-a/gone.png", png(4, 4))]);
    const media = join(dirname(dir), "public", "media", "brand-a");
    mkdirSync(media, { recursive: true });
    writeFileSync(join(media, "card.png"), png(8, 12));
    writeFileSync(join(media, "new.png"), card);
    const { code, output } = await run([`--dir=${dir}`]);
    expect(code).toBe(1);
    expect(output).toContain("the picture list (2 files) and public/media or the records disagree (4): run npm run media:manifest and commit the list");
    expect(output).toContain("/media/brand-a/card.png: the list says 8×10 px, the file is 8×12 px");
    expect(output).toContain("/media/brand-a/card.png: the file's SHA-256 is not the list's");
    expect(output).toContain("/media/brand-a/gone.png: in the list, not on disk");
    expect(output).toContain("/media/brand-a/new.png: on disk, not in the list");
  });

  it("passes when the list is public/media's, and holds its rights to the records'", async () => {
    const card = png(8, 10);
    const rights = { status: "cleared" as const, source: "Test statement" };
    const withCard = setIn(
      setIn(
        setIn(setIn(setIn(inReview(contentFiles()), "brands/brand-a.json", ["media", "card", "src"], "/media/brand-a/card.png"), "brands/brand-a.json", ["media", "card", "width"], 8),
          "brands/brand-a.json", ["media", "card", "height"], 10),
        "brands/brand-a.json", ["media", "card", "rights"], "cleared"),
      "brands/brand-a.json", ["media", "card", "rightsSource"], "Test statement",
    );
    const dir = project(withCard, [manifestEntry("/media/brand-a/card.png", card, [rights])]);
    mkdirSync(join(dirname(dir), "public", "media", "brand-a"), { recursive: true });
    writeFileSync(join(dirname(dir), "public", "media", "brand-a", "card.png"), card);
    const agreed = await run([`--dir=${dir}`]);
    expect(agreed.code).toBe(0);
    expect(agreed.output).toContain("the picture list (1 files) matches public/media and the records' rights");
    const stale = project(withCard, [manifestEntry("/media/brand-a/card.png", card)]);
    const { code, output } = await run([`--dir=${stale}`]);
    expect(code).toBe(1);
    expect(output).toContain("/media/brand-a/card.png: the list gives the rights none, the records cleared (Test statement)");
  });

  it("says so when there is no picture list, and fails", async () => {
    const root = tempDir();
    const dir = writeContent(root, inReview(contentFiles()));
    const { code, output } = await run([`--dir=${dir}`]);
    expect(code).toBe(1);
    expect(output).toContain(`no picture list at ${join(root, "generated", "media-manifest.json")}: make it with npm run media:manifest`);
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
    const dir = project(inReview(contentFiles()));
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
