// npm run content:check: runs the schemas and the integrity pass on content/ without a build, prints the problems
// grouped by file and exits 1 when there are any. The stage is --stage, else SITE_STAGE, else review: production adds
// the publish gates. Through npm the flag goes after `--`: `npm run content:check -- --stage=production`. Written before
// `--`, npm keeps it as its own config and hands it over only as npm_config_stage, which is read as the flag, so the
// gates are never skipped silently. --dir checks another content folder; public/ and the picture list
// (generated/media-manifest.json) are its siblings unless --public and --manifest name others. Without the content
// folder or the list the check says so and fails. By the owner's decision a content folder holds no
// placeholder record, at either stage: the check adds that rule (lib/content/integrity/placeholder-records.ts), the one
// the agent API refuses a placeholder record by, to the pipeline every adapter shares, whose fixtures may be
// placeholders.
//
// Integrity rule 4 reads the picture list, as the site does, never public/. So that the list stays true, the check then
// holds it to public/media wherever the folder is on this disk (every file listed, none listed that is not there, each
// with the list's bytes, pixel size and SHA-256) and to the rights the records give each file
// (scripts/lib/media/manifest.ts): a difference fails the check, and npm run media:manifest writes the list again. Where
// no picture of public/media is on this disk (a fresh clone; Vercel), only the rights are compared, and the check says so.
//
// Usage: node scripts/content-check.ts [--stage=review|production] [--dir=<content folder>] [--public=<public folder>]
//                                      [--manifest=<picture list>]
//        npm run content:check -- [the same arguments]
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { STAGES } from "../lib/content/constants.ts";
import type { Stage } from "../lib/content/constants.ts";
import { placeholderRecordProblems } from "../lib/content/integrity/placeholder-records.ts";
import { formatProblems, sortProblems, summarize } from "../lib/content/problems.ts";
import { ContentFolderMissing, readContentDir } from "../lib/content/sources/files.ts";
import { checkContent } from "../lib/content/sources/load.ts";
import type { ContentFiles } from "../lib/content/sources/load.ts";
import { mediaManifestFiles, MediaManifestError, readMediaManifest } from "../lib/content/sources/media-manifest.ts";
import type { MediaManifest } from "../lib/content/sources/media-manifest.ts";
import { compareMediaManifests, currentMediaManifest, MediaScanError } from "./lib/media/manifest.ts";

export const ROOT = join(import.meta.dirname, "..");

const USAGE =
  "usage: node scripts/content-check.ts [--stage=review|production] [--dir=<content folder>] [--public=<public folder>] [--manifest=<picture list>]\n" +
  "       npm run content:check -- [the same arguments]";

/** The differences of the picture list printed at most; the count says how many there were. */
const SHOWN_DIFFERENCES = 30;

export interface Options {
  readonly stage: Stage;
  readonly dir: string;
  readonly publicDir: string;
  readonly manifestFile: string;
}

class UsageError extends Error {}

function toStage(value: string, name: string): Stage {
  if (!(STAGES as readonly string[]).includes(value)) throw new UsageError(`${name} must be one of ${STAGES.join(", ")} (got "${value}")`);
  return value as Stage;
}

export function parseArgs(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): Options {
  const values = new Map<string, string>();
  for (const arg of argv) {
    const match = /^--(stage|dir|public|manifest)=(.+)$/.exec(arg);
    if (!match) throw new UsageError(`unknown argument ${arg}`);
    values.set(match[1] ?? "", match[2] ?? "");
  }
  const fromEnv = env.SITE_STAGE?.trim();
  // `npm run content:check --stage=…`, without `--`, leaves the flag to npm, which passes it as npm_config_stage.
  const stageArg = values.get("stage") ?? env.npm_config_stage;
  const stage = stageArg !== undefined ? toStage(stageArg, "--stage") : fromEnv ? toStage(fromEnv, "SITE_STAGE") : "review";
  const dir = resolve(values.get("dir") ?? join(ROOT, "content"));
  const publicArg = values.get("public");
  const manifestArg = values.get("manifest");
  return {
    stage,
    dir,
    publicDir: publicArg !== undefined ? resolve(publicArg) : join(dirname(dir), "public"),
    manifestFile: manifestArg !== undefined ? resolve(manifestArg) : join(dirname(dir), "generated", "media-manifest.json"),
  };
}

/** The picture list against public/media (when it is on this disk) and the records' rights: 0 when they agree. */
function checkList(options: Options, files: ContentFiles, manifest: MediaManifest): number {
  const { manifest: current, filesOnDisk } = currentMediaManifest(options.publicDir, files, manifest);
  const differences = compareMediaManifests(manifest, current, filesOnDisk);
  const listed = `the picture list (${manifest.files.length} files)`;
  if (differences.length === 0) {
    console.log(`content:check: ${listed} matches ${filesOnDisk ? "public/media and the records' rights" : "the records' rights; no picture of public/media is on this disk, so its files were not compared"}`);
    return 0;
  }
  const more = differences.length > SHOWN_DIFFERENCES ? [`  … and ${differences.length - SHOWN_DIFFERENCES} more`] : [];
  console.log(`content:check: ${listed} and ${filesOnDisk ? "public/media or the records" : "the records"} disagree (${differences.length}): run npm run media:manifest and commit the list\n`);
  console.log([...differences.slice(0, SHOWN_DIFFERENCES).map((line) => `  - ${line}`), ...more].join("\n"));
  return 1;
}

async function check(options: Options): Promise<number> {
  const [files, manifest] = await Promise.all([readContentDir(options.dir), readMediaManifest(options.manifestFile)]);
  const checked = checkContent(files, { stage: options.stage, publicFiles: mediaManifestFiles(manifest) });
  const problems = sortProblems([...checked.problems, ...placeholderRecordProblems(files)]);
  const { fileCount } = checked;
  let code = 0;
  if (problems.length === 0) {
    console.log(`content:check: ${fileCount} files, no problems (stage: ${options.stage})`);
  } else {
    console.log(`content:check: ${summarize(problems)} (stage: ${options.stage})\n`);
    console.log(formatProblems(problems));
    code = 1;
  }
  return checkList(options, files, manifest) === 0 ? code : 1;
}

export async function main(argv: readonly string[] = process.argv.slice(2), env: Readonly<Record<string, string | undefined>> = process.env): Promise<number> {
  try {
    return await check(parseArgs(argv, env));
  } catch (error) {
    if (error instanceof UsageError) {
      console.error(`content:check: ${error.message}\n${USAGE}`);
      return 1;
    }
    if (error instanceof ContentFolderMissing) {
      console.error(`content:check: ${error.message}; the seed content arrives with checklist step 4.`);
      return 1;
    }
    if (error instanceof MediaManifestError || error instanceof MediaScanError) {
      console.error(`content:check: ${error.message}`);
      return 1;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
