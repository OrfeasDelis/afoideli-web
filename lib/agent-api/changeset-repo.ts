// Where changesets live in the data folder: changesets/<id>/changeset.json, and the files they put under
// changesets/<id>/files/<path>, a content path ("collections/x.json") or a media path ("media/a/b/c.webp"), which never
// coincide (no content folder is named media). A changeset id is read only in its generated form, so no id can name
// another folder. A changeset.json that does not parse as one is reported as damaged, never repaired silently.
import { AgentApiError } from "./errors.ts";
import { parseChangeset } from "./changeset-model.ts";
import type { Changeset } from "./changeset-model.ts";
import { isChangesetId } from "./paths.ts";
import { readRecord, serializeRecord } from "./records.ts";
import type { FileArea } from "./store/types.ts";

export interface ChangesetRepo {
  get(id: string): Promise<Changeset | null>;
  /** Every changeset, oldest first. */
  list(): Promise<readonly Changeset[]>;
  save(changeset: Changeset): Promise<void>;
  writeFile(id: string, path: string, bytes: Uint8Array): Promise<void>;
  readFile(id: string, path: string): Promise<Uint8Array | null>;
  removeFile(id: string, path: string): Promise<void>;
  /** Removes the changeset's folder: a discarded draft. */
  remove(id: string): Promise<void>;
}

const FOLDER = "changesets";
const META = "changeset.json";

function folderOf(id: string): string {
  if (!isChangesetId(id)) throw new AgentApiError("invalid_id", "a changeset id is cs- followed by 24 hexadecimal digits, as POST /changesets gives it");
  return `${FOLDER}/${id}`;
}

export function changesetRepo(data: FileArea): ChangesetRepo {
  const get = async (id: string): Promise<Changeset | null> => {
    const bytes = await data.read(`${folderOf(id)}/${META}`);
    if (bytes === null) return null;
    const changeset = parseChangeset(readRecord(bytes));
    if (changeset === null || changeset.id !== id) throw new Error(`changeset-repo: ${id}/${META} is damaged`);
    return changeset;
  };
  return {
    get,
    async list() {
      const ids = (await data.list(FOLDER))
        .filter((path) => path.endsWith(`/${META}`) && path.split("/").length === 3)
        .map((path) => path.split("/")[1] ?? "")
        .filter(isChangesetId);
      const changesets = await Promise.all(ids.map(get));
      return changesets.filter((item): item is Changeset => item !== null).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    },
    save: async (changeset) => data.write(`${folderOf(changeset.id)}/${META}`, serializeRecord(changeset)),
    writeFile: async (id, path, bytes) => data.write(`${folderOf(id)}/files/${path}`, bytes),
    readFile: async (id, path) => data.read(`${folderOf(id)}/files/${path}`),
    removeFile: async (id, path) => data.remove(`${folderOf(id)}/files/${path}`),
    remove: async (id) => data.removeFolder(folderOf(id)),
  };
}
