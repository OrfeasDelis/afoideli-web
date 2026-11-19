// What npm run agent:review shows the owner (docs/agent-api.md): the changesets waiting for a decision and the latest
// publishes; or one changeset in full, file by file (a record added, a record changed with a readable difference of its
// JSON, a record deleted, a photograph or document with its format, size and pixel size), with its validation against the
// site as it is now: the same check a publish runs first.
import type { ApiServices } from "../../../lib/agent-api/actions/context.ts";
import type { Changeset, Operation } from "../../../lib/agent-api/changeset-model.ts";
import { AgentApiError } from "../../../lib/agent-api/errors.ts";
import { readRecord } from "../../../lib/agent-api/records.ts";
import { validateChangeset } from "../../../lib/agent-api/validation.ts";
import { formatProblems, summarize } from "../../../lib/content/problems.ts";
import { diffJson, formatChanges } from "./diff.ts";

const LATEST_PUBLISHES = 10;
const KB = 1024;

function decisionOf(changeset: Changeset): string {
  const decision = changeset.decision;
  if (decision === null) return "";
  return decision.kind === "published"
    ? `published as ${decision.publish ?? "?"} by ${decision.by.role} ${decision.by.key}, ${decision.at}`
    : `rejected by ${decision.by.role} ${decision.by.key}, ${decision.at}: ${decision.reason ?? ""}`;
}

export async function reviewList(services: ApiServices): Promise<string[]> {
  const changesets = await services.changesets.list();
  const open = changesets.filter((changeset) => changeset.state === "draft" || changeset.state === "submitted");
  const publishes = [...(await services.publishes.list())].reverse().slice(0, LATEST_PUBLISHES);
  return [
    open.length === 0 ? "No changeset is waiting." : "Changesets not yet decided:",
    ...open.map((changeset) => `  ${changeset.id}  ${changeset.state.padEnd(9)}  ${changeset.createdAt}  ${changeset.operations.length} operations  "${changeset.note}"`),
    "",
    publishes.length === 0 ? "Nothing was published yet." : "Latest publishes:",
    ...publishes.map(
      (record) => `  ${record.id}  ${`${record.kind} ${record.state}`.padEnd(20)}  ${record.at}  ${record.changeset ?? `reverts ${record.reverts ?? "?"}`}  ${record.files.length} files`,
    ),
    "",
    "npm run agent:review -- <changeset id> shows one changeset in full.",
  ];
}

function summaryOf(record: unknown): string {
  if (typeof record !== "object" || record === null) return "";
  const fields = record as Record<string, unknown>;
  const name = typeof fields.name === "string" ? fields.name : typeof fields.title === "object" ? JSON.stringify(fields.title) : null;
  return [name === null ? null : `name ${JSON.stringify(name)}`, typeof fields.status === "string" ? `status ${fields.status}` : null].filter(Boolean).join(", ");
}

async function operationLines(services: ApiServices, changeset: Changeset, operation: Operation): Promise<string[]> {
  if (operation.kind === "delete-content") return [`  deleted  ${operation.path}`];
  if (operation.kind === "put-media") {
    const size = operation.width === null ? "" : ` ${operation.width}x${operation.height ?? 0} px,`;
    return [`  media    ${operation.path}  ${operation.format},${size} ${Math.ceil(operation.bytes / KB)} KB`];
  }
  const stored = await services.changesets.readFile(changeset.id, operation.path);
  const after = stored === null ? null : readRecord(stored);
  const published = await services.store.content.read(operation.path);
  if (published === null) return [`  added    ${operation.path}  ${summaryOf(after)}`];
  const changes = formatChanges(diffJson(readRecord(published), after));
  return changes.length === 0 ? [`  same     ${operation.path}  (no change)`] : [`  changed  ${operation.path}`, ...changes.map((line) => `             ${line}`)];
}

export async function reviewChangeset(services: ApiServices, id: string): Promise<string[]> {
  const changeset = await services.changesets.get(id);
  if (changeset === null) throw new AgentApiError("not_found", `there is no changeset ${id}`);
  const lines = [
    `${changeset.id}  ${changeset.state}  "${changeset.note}"`,
    `  made by ${changeset.createdBy.role} ${changeset.createdBy.key}, ${changeset.createdAt}${changeset.submittedAt === null ? "" : `; submitted ${changeset.submittedAt}`}`,
    ...(changeset.decision === null ? [] : [`  ${decisionOf(changeset)}`]),
    "",
  ];
  for (const operation of changeset.operations) lines.push(...(await operationLines(services, changeset, operation)));
  const problems = await validateChangeset({ store: services.store, changesets: services.changesets, stage: services.config.stage }, changeset);
  lines.push("", problems.length === 0 ? "Validation against the site as it is now: no problems." : `Validation against the site as it is now: ${summarize(problems)}`);
  if (problems.length > 0) lines.push(formatProblems(problems));
  return lines;
}
