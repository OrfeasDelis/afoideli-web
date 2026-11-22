// Where changesets live in the data folder: changesets/<id>/changeset.json, and the files they put under
// changesets/<id>/files/<path>, a content path ("collections/x.json") or a media path ("media/a/b/c.webp"), which never
// coincide (no content folder is named media). A changeset id is read only in its generated form, so no id can name
// another folder. A changeset.json that does not parse as one is reported as damaged, never repaired silently. Every
// changeset is kept (the owner's answer to CD-09: keep the history); they are listed as summaries, each record read once
// and again only when it changes (record-index.ts); once a changeset is published, its copies of the photographs and
// documents it put are dropped, since public/media holds them, and its records' copies stay for the owner's review.
import { AgentApiError } from "./errors.ts";
import { parseChangeset } from "./changeset-model.ts";
import type { Changeset, Decision } from "./changeset-model.ts";
import { isChangesetId } from "./paths.ts";
import { recordIndex } from "./record-index.ts";
import { readRecord, serializeRecord } from "./records.ts";
import type { FileArea } from "./store/types.ts";

/** A changeset as its list shows it (GET /changesets): its operations and its validation's problems counted. */
export interface ChangesetSummary {
  readonly id: string;
  readonly note: string;
  readonly state: Changeset["state"];
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly operations: number;
  readonly validation: { readonly at: string; readonly ok: boolean; readonly problems: number } | null;
  readonly decision: Decision | null;
}

export function summaryOf(changeset: Changeset): ChangesetSummary {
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

export interface ChangesetRepo {
  get(id: string): Promise<Changeset | null>;
  /** Every changeset's summary, oldest first. */
  summaries(): Promise<readonly ChangesetSummary[]>;
  save(changeset: Changeset): Promise<void>;
  writeFile(id: string, path: string, bytes: Uint8Array): Promise<void>;
  readFile(id: string, path: string): Promise<Uint8Array | null>;
  removeFile(id: string, path: string): Promise<void>;
  /** Removes the changeset's folder: a discarded draft. */
  remove(id: string): Promise<void>;
  /** Removes the changeset's copies of the photographs and documents it put; its records' copies stay. */
  dropUploads(id: string): Promise<void>;
  /** Whether the changeset still holds a copy of a photograph or document it put. */
  holdsUploads(id: string): Promise<boolean>;
}

const FOLDER = "changesets";
const META = "changeset.json";
/** The folder of a changeset's files that holds its uploads: media paths begin media/, and no content folder is so named. */
const UPLOADS = "files/media";

function folderOf(id: string): string {
  if (!isChangesetId(id)) throw new AgentApiError("invalid_id", "a changeset id is cs- followed by 24 hexadecimal digits, as POST /changesets gives it");
  return `${FOLDER}/${id}`;
}

function parsed(id: string, bytes: Uint8Array): Changeset {
  const changeset = parseChangeset(readRecord(bytes));
  if (changeset === null || changeset.id !== id) throw new Error(`changeset-repo: ${id}/${META} is damaged`);
  return changeset;
}

export function changesetRepo(data: FileArea): ChangesetRepo {
  const get = async (id: string): Promise<Changeset | null> => {
    const bytes = await data.read(`${folderOf(id)}/${META}`);
    return bytes === null ? null : parsed(id, bytes);
  };
  const index = recordIndex(data, { folder: FOLDER, file: META, isId: isChangesetId, summarize: (id, bytes) => summaryOf(parsed(id, bytes)) });
  return {
    get,
    async summaries() {
      return [...(await index.all())].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    },
    save: async (changeset) => data.write(`${folderOf(changeset.id)}/${META}`, serializeRecord(changeset)),
    writeFile: async (id, path, bytes) => data.write(`${folderOf(id)}/files/${path}`, bytes),
    readFile: async (id, path) => data.read(`${folderOf(id)}/files/${path}`),
    removeFile: async (id, path) => data.remove(`${folderOf(id)}/files/${path}`),
    remove: async (id) => data.removeFolder(folderOf(id)),
    dropUploads: async (id) => data.removeFolder(`${folderOf(id)}/${UPLOADS}`),
    holdsUploads: async (id) => (await data.children(`${folderOf(id)}/${UPLOADS}`)).length > 0,
  };
}
