// What a draft changeset holds, one path at a time (docs/agent-api.md):
//   PUT    content/<path>  a record, checked with the site's own schema for its place before it is kept;
//   DELETE content/<path>  drops the draft's put on the path, or records the deletion of a published file (never a
//                          required one);
//   PUT    media/<path>    a photograph or a document, checked on its bytes, a photograph read again by the image
//                          optimizer's own library (lib/agent-api/decode.ts); a file public/ already holds is refused;
//   DELETE media/<path>    drops the draft's upload.
// Each operation records the digest of the published file it was made against. The body is read before the lock is
// taken; the changeset is read, changed and saved under it.
import { readJson, readMedia } from "../body.ts";
import { withOperation, withoutOperation } from "../changeset-model.ts";
import type { Operation } from "../changeset-model.ts";
import { digestIn, digestOf } from "../digests.ts";
import { AgentApiError } from "../errors.ts";
import { checkDecodable } from "../decode.ts";
import { MAX_IMAGE_PIXELS } from "../limits.ts";
import { checkMedia } from "../media.ts";
import { countPdfActions } from "../pdf-actions.ts";
import { checkRecord } from "../records.ts";
import { REQUIRED_FILES } from "../../content/sources/load.ts";
import { changesetIdOf, contentPathOf, loadChangeset, mediaPathOf, nowIso } from "./context.ts";
import type { Action, ActionContext, ActionResult } from "./context.ts";

/** Saves the draft with one operation more, after its file. */
async function recorded(context: ActionContext, id: string, operation: Operation, bytes: Uint8Array): Promise<ActionResult> {
  const { changesets } = context.services;
  const next = withOperation(await loadChangeset(context.services, id), operation);
  await changesets.writeFile(id, operation.path, bytes);
  await changesets.save(next);
  return { status: 200, data: { operation, changeset: next }, changeset: id };
}

export const putContent: Action = async (context) => {
  const id = changesetIdOf(context);
  const path = contentPathOf(context);
  const checked = checkRecord(path, await readJson(context.request));
  if (!checked.ok) throw new AgentApiError("invalid_record", `${path.path} does not pass its schema: fix each field and put it again`, { problems: checked.problems });
  return context.services.store.withLock(async () => {
    const base = await digestIn(context.services.store.content, path.path);
    const operation: Operation = { kind: "put-content", path: path.path, sha256: digestOf(checked.bytes), bytes: checked.bytes.length, base, at: nowIso(context.services) };
    return recorded(context, id, operation, checked.bytes);
  });
};

export const deleteContent: Action = async (context) => {
  const id = changesetIdOf(context);
  const path = contentPathOf(context);
  const { store, changesets } = context.services;
  return store.withLock(async () => {
    const changeset = await loadChangeset(context.services, id);
    if (changeset.operations.some((operation) => operation.path === path.path)) {
      const next = withoutOperation(changeset, path.path, nowIso(context.services));
      await changesets.removeFile(id, path.path);
      await changesets.save(next);
      return { status: 200, data: { removed: path.path, changeset: next }, changeset: id };
    }
    const base = await digestIn(store.content, path.path);
    if (base === null) throw new AgentApiError("not_found", `content/ holds no file ${path.path}, and the changeset holds no put on it`);
    if (REQUIRED_FILES.includes(path.path)) throw new AgentApiError("required_file", `${path.path} is a required file: no page renders without it, so it cannot be deleted`);
    const operation: Operation = { kind: "delete-content", path: path.path, base, at: nowIso(context.services) };
    const next = withOperation(changeset, operation);
    await changesets.save(next);
    return { status: 200, data: { operation, changeset: next }, changeset: id };
  });
};

export const putMedia: Action = async (context) => {
  const id = changesetIdOf(context);
  const media = mediaPathOf(context);
  const bytes = await readMedia(context.request, media.format);
  const checked = checkMedia(bytes, media.format);
  if (!checked.ok) throw new AgentApiError("invalid_media", `${media.path} is refused: ${checked.reason}`);
  const decodable = await checkDecodable(bytes, checked.facts, MAX_IMAGE_PIXELS);
  if (!decodable.ok) throw new AgentApiError("invalid_media", `${media.path} is refused: ${decodable.reason}`);
  // A PDF's action tokens, for the owner's review and for the acknowledgement a publish may need.
  const actions = checked.facts.format === "pdf" ? countPdfActions(bytes) : null;
  return context.services.store.withLock(async () => {
    if ((await context.services.store.media.size(media.path)) !== null) {
      throw new AgentApiError("media_exists", `public/ already holds ${media.path}, and a published file is never replaced: upload it under a new name`);
    }
    const { facts } = checked;
    const operation: Operation = {
      kind: "put-media",
      path: media.path,
      sha256: digestOf(bytes),
      bytes: facts.bytes,
      format: facts.format,
      width: facts.width,
      height: facts.height,
      base: null,
      at: nowIso(context.services),
      ...(actions === null ? {} : { actions }),
    };
    return recorded(context, id, operation, bytes);
  });
};

export const deleteMedia: Action = async (context) => {
  const id = changesetIdOf(context);
  const media = mediaPathOf(context);
  return context.services.store.withLock(async () => {
    const next = withoutOperation(await loadChangeset(context.services, id), media.path, nowIso(context.services));
    await context.services.changesets.removeFile(id, media.path);
    await context.services.changesets.save(next);
    return { status: 200, data: { removed: media.path, changeset: next }, changeset: id };
  });
};
