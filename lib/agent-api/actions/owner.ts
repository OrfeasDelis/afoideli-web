// What only the owner key may do (docs/agent-api.md): publish a submitted changeset, reject one with a reason the agent
// can read, list the publishes and reverts a page at a time, newest first, and revert a publish. The same four are on
// the command line (npm run agent:publish, agent:reject, agent:review, agent:revert), which calls the same functions.
import { readJson, readNothing } from "../body.ts";
import { rejected } from "../changeset-model.ts";
import { AgentApiError } from "../errors.ts";
import { MAX_REASON_LENGTH } from "../limits.ts";
import { pageOf } from "../paging.ts";
import type { PublishRecord } from "../publish-record.ts";
import { publishChangeset, revertPublish } from "../publish.ts";
import type { PublishOptions } from "../publish.ts";
import { changesetIdOf, fieldsOf, loadChangeset, nowIso, publishIdOf, publishServices, textField } from "./context.ts";
import type { Action } from "./context.ts";

/**
 * A publish takes no body, or the JSON object {"acceptPdfActions": true}: the owner opened the changeset's PDFs that carry
 * blocking action tokens (lib/agent-api/pdf-actions.ts) and publishes them knowingly.
 */
async function publishOptions(request: Request): Promise<PublishOptions> {
  if (request.headers.get("content-type") === null) {
    await readNothing(request);
    return {};
  }
  const accept = fieldsOf(await readJson(request), ["acceptPdfActions"]).acceptPdfActions;
  if (accept !== undefined && typeof accept !== "boolean") throw new AgentApiError("bad_request", "acceptPdfActions is true or false");
  return { acceptPdfActions: accept === true };
}

export const publish: Action = async (context) => {
  const id = changesetIdOf(context);
  const options = await publishOptions(context.request);
  const { record, changeset } = await publishChangeset(publishServices(context.services), id, context.caller.actor, options);
  return { status: 200, data: { publish: record, changeset }, changeset: id, publish: record.id };
};

export const reject: Action = async (context) => {
  const id = changesetIdOf(context);
  const reason = textField(fieldsOf(await readJson(context.request), ["reason"]), "reason", MAX_REASON_LENGTH);
  return context.services.store.withLock(async () => {
    const changeset = rejected(await loadChangeset(context.services, id), reason, context.caller.actor, nowIso(context.services));
    await context.services.changesets.save(changeset);
    return { status: 200, data: { changeset }, changeset: id };
  });
};

/** GET /publishes, and GET /publishes/before/<id> for the page after that publish: each record whole. */
export const listPublishes: Action = async (context) => {
  const { publishes } = context.services;
  const before = context.id === null ? null : publishIdOf(context);
  const page = pageOf([...(await publishes.summaries())].reverse(), before, "publishes");
  const records = await Promise.all(page.items.map((summary) => publishes.get(summary.id)));
  return { status: 200, data: { publishes: records.filter((record): record is PublishRecord => record !== null), next: page.next } };
};

export const revert: Action = async (context) => {
  const id = publishIdOf(context);
  await readNothing(context.request);
  const record = await revertPublish(publishServices(context.services), id, context.caller.actor);
  return { status: 200, data: { publish: record }, publish: record.id };
};
