// npm run content:check (SITE_PLAN.md 2.8): runs the schemas and the integrity pass on content/ without a build, prints
// the problems grouped by file and exits 1 when there are any. The stage is --stage, else SITE_STAGE, else review:
// production adds the publish gates. Through npm the flag goes after `--`: `npm run content:check -- --stage=production`.
// Written before `--`, npm keeps it as its own config and hands it over only as npm_config_stage, which is read as the
// flag, so the gates are never skipped silently. --dir checks another content folder; public/ is its sibling unless
// --public names one. content/ arrives with checklist step 4: until then the check says so and fails. A content folder
// holds no placeholder record, at either stage (round 17, wave 9, the owner's «Yes»): the check adds that rule
// (lib/content/integrity/placeholder-records.ts), the one the agent API refuses a placeholder record by, to the pipeline
// every adapter shares, whose fixtures may be placeholders.
//
// Usage: node scripts/content-check.ts [--stage=review|production] [--dir=<content folder>] [--public=<public folder>]
//        npm run content:check -- [the same arguments]
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { STAGES } from "../lib/content/constants.ts";
import type { Stage } from "../lib/content/constants.ts";
import { placeholderRecordProblems } from "../lib/content/integrity/placeholder-records.ts";
import { formatProblems, sortProblems, summarize } from "../lib/content/problems.ts";
import { ContentFolderMissing, diskPublicFiles, readContentDir } from "../lib/content/sources/files.ts";
import { checkContent } from "../lib/content/sources/load.ts";

export const ROOT = join(import.meta.dirname, "..");

const USAGE =
  "usage: node scripts/content-check.ts [--stage=review|production] [--dir=<content folder>] [--public=<public folder>]\n" +
  "       npm run content:check -- [the same arguments]";

export interface Options {
  readonly stage: Stage;
  readonly dir: string;
  readonly publicDir: string;
}

class UsageError extends Error {}

function toStage(value: string, name: string): Stage {
  if (!(STAGES as readonly string[]).includes(value)) throw new UsageError(`${name} must be one of ${STAGES.join(", ")} (got "${value}")`);
  return value as Stage;
}

export function parseArgs(argv: readonly string[], env: Readonly<Record<string, string | undefined>>): Options {
  const values = new Map<string, string>();
  for (const arg of argv) {
    const match = /^--(stage|dir|public)=(.+)$/.exec(arg);
    if (!match) throw new UsageError(`unknown argument ${arg}`);
    values.set(match[1] ?? "", match[2] ?? "");
  }
  const fromEnv = env.SITE_STAGE?.trim();
  // `npm run content:check --stage=…`, without `--`, leaves the flag to npm, which passes it as npm_config_stage.
  const stageArg = values.get("stage") ?? env.npm_config_stage;
  const stage = stageArg !== undefined ? toStage(stageArg, "--stage") : fromEnv ? toStage(fromEnv, "SITE_STAGE") : "review";
  const dir = resolve(values.get("dir") ?? join(ROOT, "content"));
  const publicArg = values.get("public");
  return { stage, dir, publicDir: publicArg !== undefined ? resolve(publicArg) : join(dirname(dir), "public") };
}

async function check(options: Options): Promise<number> {
  const files = await readContentDir(options.dir);
  const checked = checkContent(files, { stage: options.stage, publicFiles: diskPublicFiles(options.publicDir) });
  const problems = sortProblems([...checked.problems, ...placeholderRecordProblems(files)]);
  const { fileCount } = checked;
  if (problems.length === 0) {
    console.log(`content:check: ${fileCount} files, no problems (stage: ${options.stage})`);
    return 0;
  }
  console.log(`content:check: ${summarize(problems)} (stage: ${options.stage})\n`);
  console.log(formatProblems(problems));
  return 1;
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
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await main();
}
