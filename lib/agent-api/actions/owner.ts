// What only the owner key may do (docs/agent-api.md): publish a submitted changeset, reject one with a reason the agent
// can read, list the publishes and reverts, and revert a publish. The same four are on the command line
// (npm run agent:publish, agent:reject, agent:review, agent:revert), which calls the same functions.
import { readJson, readNothing } from "../body.ts";
import { rejected } from "../changeset-model.ts";
import { MAX_REASON_LENGTH } from "../limits.ts";
import { publishChangeset, revertPublish } from "../publish.ts";
import { changesetIdOf, fieldsOf, loadChangeset, nowIso, publishIdOf, publishServices, textField } from "./context.ts";
import type { Action } from "./context.ts";

export const publish: Action = async (context) => {
  const id = changesetIdOf(context);
  await readNothing(context.request);
  const { record, changeset } = await publishChangeset(publishServices(context.services), id, context.caller.actor);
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

export const listPublishes: Action = async ({ services }) => ({
  status: 200,
  data: { publishes: [...(await services.publishes.list())].reverse() },
});

export const revert: Action = async (context) => {
  const id = publishIdOf(context);
  await readNothing(context.request);
  const record = await revertPublish(publishServices(context.services), id, context.caller.actor);
  return { status: 200, data: { publish: record }, publish: record.id };
};
