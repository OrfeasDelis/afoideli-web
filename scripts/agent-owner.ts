// npm run agent:review, agent:publish, agent:reject and agent:revert: the owner's four decisions from the command line,
// on this machine's content/, public/ and agent data folder, with no HTTP call (docs/agent-api.md). They call the same
// functions as the API's owner endpoints. Running one here is the owner's act: whoever can run it can already change
// every file. Each change is written to the audit log as the owner's, with key "cli" and address "local".
//
// Usage: npm run agent:review [-- <changeset id>]
//        npm run agent:publish -- <changeset id> [--accept-pdf-actions]
//        npm run agent:reject -- <changeset id> <reason>
//        npm run agent:revert -- <publish id>
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import nextEnv from "@next/env";
import type { ApiServices } from "../lib/agent-api/actions/context.ts";
import { publishServices } from "../lib/agent-api/actions/context.ts";
import { appendAudit } from "../lib/agent-api/audit.ts";
import { rejected } from "../lib/agent-api/changeset-model.ts";
import type { Actor } from "../lib/agent-api/changeset-model.ts";
import { dataDirOf } from "../lib/agent-api/config.ts";
import { AgentApiError, isAgentApiError } from "../lib/agent-api/errors.ts";
import { createServices } from "../lib/agent-api/index.ts";
import { MAX_REASON_LENGTH } from "../lib/agent-api/limits.ts";
import { isChangesetId, isPublishId } from "../lib/agent-api/paths.ts";
import type { PublishRecord } from "../lib/agent-api/publish-record.ts";
import { publishChangeset, revertPublish } from "../lib/agent-api/publish.ts";
import { parseEnv } from "../lib/env.ts";
import { problemLines, reviewChangeset, reviewList } from "./lib/agent/review.ts";
import { terminalSafe, terminalValue } from "./lib/agent/terminal.ts";

export const ROOT = join(import.meta.dirname, "..");

/** The owner opened the changeset's PDFs that carry blocking action tokens, and publishes them knowingly. */
const ACCEPT_PDF_ACTIONS = "--accept-pdf-actions";

const USAGE = [
  "usage: npm run agent:review [-- <changeset id>]",
  `       npm run agent:publish -- <changeset id> [${ACCEPT_PDF_ACTIONS}]`,
  "       npm run agent:reject -- <changeset id> <reason>",
  "       npm run agent:revert -- <publish id>",
].join("\n");

const CLI: Actor = { role: "owner", key: "cli" };

export interface Io {
  readonly out: (text: string) => void;
  readonly err: (text: string) => void;
}

const STDIO: Io = { out: (text) => process.stdout.write(`${text}\n`), err: (text) => process.stderr.write(`${text}\n`) };

class UsageError extends Error {}

async function servicesFor(env: Readonly<Record<string, string | undefined>>, root: string): Promise<ApiServices> {
  const parsed = parseEnv(env);
  return createServices({
    keys: { agent: null, owner: null },
    stage: parsed.SITE_STAGE,
    contentDir: join(root, "content"),
    publicDir: join(root, "public"),
    dataDir: dataDirOf(parsed, root),
  });
}

function changesetArg(value: string | undefined): string {
  if (value === undefined || !isChangesetId(value)) throw new UsageError("give the changeset's id: cs- followed by 24 hexadecimal digits");
  return value;
}

function publishArg(value: string | undefined): string {
  if (value === undefined || !isPublishId(value)) throw new UsageError("give the publish's id: pub- followed by 24 hexadecimal digits");
  return value;
}

function fileLines(record: PublishRecord): string[] {
  return record.files.map((file) => `  ${file.change.padEnd(8)} ${file.area === "media" ? "public/" : "content/"}${file.path}`);
}

const AFTER = "npm run serve swaps in a server process that reads them; without it, restart the server (and delete .next/cache/images when a photograph was taken away).";

async function audit(services: ApiServices, command: string, target: string, outcome: string, status: number, ids: { changeset?: string | null; publish?: string | null }): Promise<void> {
  await appendAudit(services.store.data, {
    at: services.now().toISOString(),
    role: "owner",
    key: CLI.key,
    address: "local",
    method: "CLI",
    path: `agent:${command} ${target}`,
    changeset: ids.changeset ?? null,
    publish: ids.publish ?? null,
    outcome,
    status,
  });
}

async function run(command: string, args: readonly string[], services: ApiServices, io: Io): Promise<void> {
  if (command === "review") {
    const lines = args[0] === undefined ? await reviewList(services) : await reviewChangeset(services, changesetArg(args[0]));
    io.out(lines.join("\n"));
    return;
  }
  if (command === "publish") {
    const id = changesetArg(args[0]);
    const flags = args.slice(1);
    if (flags.some((flag) => flag !== ACCEPT_PDF_ACTIONS)) throw new UsageError(`agent:publish takes the changeset's id and, at most, ${ACCEPT_PDF_ACTIONS}`);
    const { record } = await publishChangeset(publishServices(services), id, CLI, { acceptPdfActions: flags.includes(ACCEPT_PDF_ACTIONS) });
    await audit(services, command, id, "ok", 200, { changeset: id, publish: record.id });
    io.out([`Published ${id} as ${record.id} (marker ${record.sequence ?? "?"}):`, ...fileLines(record), AFTER].join("\n"));
    return;
  }
  if (command === "reject") {
    const id = changesetArg(args[0]);
    const reason = args.slice(1).join(" ").trim();
    if (reason === "" || reason.length > MAX_REASON_LENGTH) throw new UsageError(`give a reason the agent can read, at most ${MAX_REASON_LENGTH} characters`);
    await services.store.withLock(async () => {
      const changeset = await services.changesets.get(id);
      if (changeset === null) throw new AgentApiError("not_found", `there is no changeset ${id}`);
      await services.changesets.save(rejected(changeset, reason, CLI, services.now().toISOString()));
    });
    await audit(services, command, id, "ok", 200, { changeset: id });
    io.out(`Rejected ${id}: ${terminalValue(reason)}`);
    return;
  }
  if (command === "revert") {
    const id = publishArg(args[0]);
    const record = await revertPublish(publishServices(services), id, CLI);
    await audit(services, command, id, "ok", 200, { publish: record.id });
    io.out([`Reverted ${id} as ${record.id} (marker ${record.sequence ?? "?"}):`, ...fileLines(record), AFTER].join("\n"));
    return;
  }
  throw new UsageError(command === "" ? "give a command" : `unknown command ${command}`);
}

export async function main(argv: readonly string[] = process.argv.slice(2), env: Readonly<Record<string, string | undefined>> = process.env, io: Io = STDIO, root: string = ROOT): Promise<number> {
  const [command = "", ...args] = argv;
  // Whatever the commands print can hold text from a changeset: it reaches the terminal with its controls escaped.
  const shown: Io = { out: (text) => io.out(terminalSafe(text)), err: (text) => io.err(terminalSafe(text)) };
  let services: ApiServices | null = null;
  try {
    services = await servicesFor(env, root);
    await run(command, args, services, shown);
    return 0;
  } catch (error) {
    if (error instanceof UsageError) {
      shown.err(`agent:${command || "review"}: ${error.message}\n${USAGE}`);
      return 1;
    }
    if (isAgentApiError(error)) {
      shown.err(`agent:${command}: ${terminalValue(error.message)}${error.problems === null ? "" : `\n${problemLines(error.problems)}`}`);
      if (services !== null && command !== "review") await audit(services, command, args[0] ?? "", error.code, error.status, {});
      return 1;
    }
    throw error;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // The settings in .env.local and its siblings, read as next start reads them, so that the command line finds the data
  // folder the server uses (AGENT_DATA_DIR) and checks with the same stage.
  nextEnv.loadEnvConfig(ROOT, false, { info: () => undefined, error: (...args: unknown[]) => process.stderr.write(`agent: ${args.join(" ")}\n`) });
  process.exitCode = await main();
}
