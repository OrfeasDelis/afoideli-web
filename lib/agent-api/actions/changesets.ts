// Changesets as a whole (docs/agent-api.md): make one with a short note (at most MAX_OPEN_CHANGESETS drafts and submitted
// ones at a time), list them, read one, validate it (the problems are returned and kept with it), submit it (only when
// it passes; it is read-only for the agent from then on), and discard a draft (its folder goes).
import { newChangeset, submitted, withValidation } from "../changeset-model.ts";
import type { Changeset } from "../changeset-model.ts";
import { readJson, readNothing } from "../body.ts";
import { AgentApiError } from "../errors.ts";
import { MAX_NOTE_LENGTH, MAX_OPEN_CHANGESETS } from "../limits.ts";
import { newChangesetId } from "../paths.ts";
import { validateChangeset } from "../validation.ts";
import { changesetIdOf, fieldsOf, loadChangeset, nowIso, textField } from "./context.ts";
import type { Action, ApiServices } from "./context.ts";

/** A changeset as the list shows it. */
function summaryOf(changeset: Changeset) {
  return {
    id: changeset.id,
    note: changeset.note,
    state: changeset.state,
    createdAt: changeset.createdAt,
    updatedAt: changeset.updatedAt,
    operations: changeset.operations.length,
    validation: changeset.validation === null ? null : { at: changeset.validation.at, ok: changeset.validation.ok, problems: changeset.validation.problems.length },
    decision: changeset.decision,
  };
}

export const createChangeset: Action = async ({ services, caller, request }) => {
  const note = textField(fieldsOf(await readJson(request), ["note"]), "note", MAX_NOTE_LENGTH);
  return services.store.withLock(async () => {
    const open = (await services.changesets.list()).filter((changeset) => changeset.state === "draft" || changeset.state === "submitted");
    if (open.length >= MAX_OPEN_CHANGESETS) {
      throw new AgentApiError("limit_exceeded", `${MAX_OPEN_CHANGESETS} changesets are open (drafts and submitted): discard a draft or wait for the owner's decision`);
    }
    const changeset = newChangeset(newChangesetId(), note, caller.actor, nowIso(services));
    await services.changesets.save(changeset);
    return { status: 201, data: { changeset }, changeset: changeset.id };
  });
};

export const listChangesets: Action = async ({ services }) => ({
  status: 200,
  data: { changesets: (await services.changesets.list()).map(summaryOf) },
});

export const getChangeset: Action = async (context) => {
  const id = changesetIdOf(context);
  return { status: 200, data: { changeset: await loadChangeset(context.services, id) }, changeset: id };
};

export const discardChangeset: Action = async (context) => {
  const id = changesetIdOf(context);
  return context.services.store.withLock(async () => {
    const changeset = await loadChangeset(context.services, id);
    if (changeset.state !== "draft") throw new AgentApiError("not_draft", `changeset ${id} is ${changeset.state}: only a draft can be discarded`);
    await context.services.changesets.remove(id);
    return { status: 200, data: { id, discarded: true }, changeset: id };
  });
};

async function validated(services: ApiServices, changeset: Changeset): Promise<Changeset> {
  const problems = await validateChangeset({ store: services.store, changesets: services.changesets, stage: services.config.stage }, changeset);
  return withValidation(changeset, problems, nowIso(services));
}

export const validate: Action = async (context) => {
  const id = changesetIdOf(context);
  await readNothing(context.request);
  return context.services.store.withLock(async () => {
    const changeset = await validated(context.services, await loadChangeset(context.services, id));
    if (changeset.state === "draft") await context.services.changesets.save(changeset);
    const validation = changeset.validation;
    return {
      status: 200,
      data: { ok: validation?.ok ?? false, problems: validation?.problems ?? [], problemCount: validation?.problemCount ?? validation?.problems.length ?? 0, changeset },
      changeset: id,
    };
  });
};

export const submit: Action = async (context) => {
  const id = changesetIdOf(context);
  await readNothing(context.request);
  return context.services.store.withLock(async () => {
    const before = await loadChangeset(context.services, id);
    if (before.state !== "draft") throw new AgentApiError("not_draft", `changeset ${id} is ${before.state}: only a draft can be submitted`);
    const checked = await validated(context.services, before);
    await context.services.changesets.save(checked);
    const done = submitted(checked, nowIso(context.services));
    await context.services.changesets.save(done);
    return { status: 200, data: { changeset: done }, changeset: id };
  });
};
