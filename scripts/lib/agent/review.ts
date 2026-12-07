// What npm run agent:review shows the owner (docs/agent-api.md): the changesets waiting for a decision and the latest
// publishes; or one changeset in full, which is what a publish puts on the site:
//   - every record it adds, with every field; every record it changes, with each value as it was and as it will be;
//     every record it deletes, with every field that goes. Nothing is cut: a long value is wrapped (diff.ts);
//   - every file it uploads, with its format, size, pixel size and SHA-256, and a PDF's action tokens
//     (lib/agent-api/pdf-actions.ts), saying when publishing it needs --accept-pdf-actions;
//   - every address its records hold or make, the hosts outside the site first (addresses.ts);
//   - its validation against the site as it is now: the same check a publish runs first.
// Every value from the changeset reaches the line through terminalValue, its line breaks and controls escaped.
import type { ApiServices } from "../../../lib/agent-api/actions/context.ts";
import type { Changeset, Operation, PutMedia } from "../../../lib/agent-api/changeset-model.ts";
import { AgentApiError } from "../../../lib/agent-api/errors.ts";
import { blockingActions } from "../../../lib/agent-api/pdf-actions.ts";
import { readRecord } from "../../../lib/agent-api/records.ts";
import { pictureListOf, validateChangeset } from "../../../lib/agent-api/validation.ts";
import { formatProblems, summarize } from "../../../lib/content/problems.ts";
import type { Problem } from "../../../lib/content/problems.ts";
import { addressesIn, addressLines } from "./addresses.ts";
import type { FoundAddress } from "./addresses.ts";
import { diffJson, formatChanges } from "./diff.ts";
import { terminalValue } from "./terminal.ts";

const LATEST_PUBLISHES = 10;
const KB = 1024;
const INDENT = "             ";

/** The site's problem list, every field of each problem escaped. */
export function problemLines(problems: readonly Problem[]): string {
  return formatProblems(problems.map((one) => ({ ...one, file: terminalValue(one.file), path: terminalValue(one.path), message: terminalValue(one.message) })));
}

function decisionOf(changeset: Changeset): string {
  const decision = changeset.decision;
  if (decision === null) return "";
  return decision.kind === "published"
    ? `published as ${decision.publish ?? "?"} by ${decision.by.role} ${decision.by.key}, ${decision.at}`
    : `rejected by ${decision.by.role} ${decision.by.key}, ${decision.at}: ${terminalValue(decision.reason ?? "")}`;
}

export async function reviewList(services: ApiServices): Promise<string[]> {
  const changesets = await services.changesets.summaries();
  const open = changesets.filter((changeset) => changeset.state === "draft" || changeset.state === "submitted");
  const publishes = [...(await services.publishes.summaries())].reverse().slice(0, LATEST_PUBLISHES);
  return [
    open.length === 0 ? "No changeset is waiting." : "Changesets not yet decided:",
    ...open.map((changeset) => `  ${changeset.id}  ${changeset.state.padEnd(9)}  ${changeset.createdAt}  ${changeset.operations} operations  "${terminalValue(changeset.note)}"`),
    "",
    publishes.length === 0 ? "Nothing was published yet." : "Latest publishes:",
    ...publishes.map(
      (record) => `  ${record.id}  ${`${record.kind} ${record.state}`.padEnd(20)}  ${record.at}  ${record.changeset ?? `reverts ${record.reverts ?? "?"}`}  ${record.files} files`,
    ),
    "",
    "npm run agent:review -- <changeset id> shows one changeset in full.",
  ];
}

function mediaLines(operation: PutMedia): string[] {
  const size = operation.width === null ? "" : ` ${operation.width}x${operation.height ?? 0} px,`;
  const lines = [`  media    ${operation.path}  ${operation.format},${size} ${Math.ceil(operation.bytes / KB)} KB`, `${INDENT}sha256 ${operation.sha256}`];
  if (operation.format !== "pdf") return lines;
  const found = Object.entries(operation.actions ?? {});
  const tokens = found.length === 0 ? "none written uncompressed (which proves nothing about compressed streams)" : found.map(([token, count]) => `/${token} ${count}`).join(", ");
  const blocking = blockingActions(operation.actions);
  return [
    ...lines,
    `${INDENT}PDF action tokens: ${tokens}`,
    ...(blocking.length === 0 ? [] : [`${INDENT}publishing it needs --accept-pdf-actions: open this PDF in a reader that runs nothing first`]),
  ];
}

const indented = (lines: readonly string[]): string[] => lines.map((line) => `${INDENT}${line}`);

/** The record a put holds, as JSON; undefined when it cannot be read. */
async function putRecord(services: ApiServices, changeset: Changeset, path: string): Promise<unknown> {
  const stored = await services.changesets.readFile(changeset.id, path);
  return stored === null ? undefined : (readRecord(stored) ?? undefined);
}

async function operationLines(services: ApiServices, changeset: Changeset, operation: Operation): Promise<string[]> {
  if (operation.kind === "put-media") return mediaLines(operation);
  const published = await services.store.content.read(operation.path);
  const before = published === null ? undefined : (readRecord(published) ?? undefined);
  if (operation.kind === "delete-content") return [`  deleted  ${operation.path}`, ...indented(formatChanges(diffJson(before, undefined)))];
  const after = await putRecord(services, changeset, operation.path);
  if (before === undefined) return [`  added    ${operation.path}`, ...indented(formatChanges(diffJson(undefined, after)))];
  const changes = formatChanges(diffJson(before, after));
  return changes.length === 0 ? [`  same     ${operation.path}  (no change)`] : [`  changed  ${operation.path}`, ...indented(changes)];
}

async function addressesOf(services: ApiServices, changeset: Changeset): Promise<FoundAddress[]> {
  const puts = changeset.operations.filter((operation) => operation.kind === "put-content");
  const found = await Promise.all(puts.map(async (operation) => addressesIn(operation.path, await putRecord(services, changeset, operation.path))));
  return found.flat();
}

export async function reviewChangeset(services: ApiServices, id: string): Promise<string[]> {
  const changeset = await services.changesets.get(id);
  if (changeset === null) throw new AgentApiError("not_found", `there is no changeset ${id}`);
  const lines = [
    `${changeset.id}  ${changeset.state}  "${terminalValue(changeset.note)}"`,
    `  made by ${changeset.createdBy.role} ${changeset.createdBy.key}, ${changeset.createdAt}${changeset.submittedAt === null ? "" : `; submitted ${changeset.submittedAt}`}`,
    ...(changeset.decision === null ? [] : [`  ${decisionOf(changeset)}`]),
    "",
  ];
  for (const operation of changeset.operations) lines.push(...(await operationLines(services, changeset, operation)));
  lines.push("", ...addressLines(await addressesOf(services, changeset), terminalValue));
  // A decided changeset is not checked again: a published one's uploads are on the site and its copies of them are gone.
  if (changeset.state === "published") return [...lines, "", "Published: not validated again (what it put is on the site, and its copies of the photographs and documents are gone)."];
  if (changeset.state === "rejected") return [...lines, "", "Rejected: not validated again."];
  const problems = await validateChangeset(
    { store: services.store, changesets: services.changesets, stage: services.config.stage, pictureList: pictureListOf(services.config.contentDir) },
    changeset,
  );
  lines.push("", problems.length === 0 ? "Validation against the site as it is now: no problems." : `Validation against the site as it is now: ${summarize(problems)}`);
  if (problems.length > 0) lines.push(problemLines(problems));
  return lines;
}
