// A publish, as the data folder keeps it (docs/agent-api.md): backups/<publish id>/publish.json names every file the
// publish touched (added, replaced or deleted, with the digest before and after), and backups/<publish id>/files/<area>/
// <path> holds a copy of each file as it was before, so that a revert, or a failed publish, can put it back. A revert is
// itself a publish (kind "revert"), with backups of its own, so that it can be reverted in turn. `sequence` is the
// publish marker's number this publish set (lib/agent-api/marker.ts); records are read through a strict schema.
import { z } from "zod";
import { ActorSchema } from "./changeset-model.ts";
import type { Actor } from "./changeset-model.ts";
import { checkContentPath, checkMediaPath, isChangesetId, isPublishId } from "./paths.ts";
import { readRecord, serializeRecord } from "./records.ts";
import type { FileArea } from "./store/types.ts";

export const PUBLISH_STATES = ["applying", "applied", "failed", "reverted", "rolled-back"] as const;
export type PublishState = (typeof PUBLISH_STATES)[number];

export type Area = "content" | "media";

export interface PublishedFile {
  readonly area: Area;
  readonly path: string;
  readonly change: "added" | "replaced" | "deleted";
  /** The file's digest before the publish; null when it added the file. */
  readonly before: string | null;
  /** The file's digest after the publish; null when it deleted the file. */
  readonly after: string | null;
}

export interface PublishRecord {
  readonly id: string;
  readonly kind: "publish" | "revert";
  readonly changeset: string | null;
  readonly reverts: string | null;
  readonly at: string;
  readonly by: Actor;
  readonly state: PublishState;
  readonly sequence: number | null;
  readonly files: readonly PublishedFile[];
  readonly revertedBy: string | null;
  readonly note: string | null;
}

const Digest = z.string().regex(/^[0-9a-f]{64}$/u).nullable();

const FileSchema = z
  .strictObject({ area: z.enum(["content", "media"]), path: z.string(), change: z.enum(["added", "replaced", "deleted"]), before: Digest, after: Digest })
  .refine((file) => (file.area === "content" ? checkContentPath(file.path).ok : checkMediaPath(file.path).ok));

const RecordSchema = z.strictObject({
  id: z.string().refine(isPublishId),
  kind: z.enum(["publish", "revert"]),
  changeset: z.string().refine(isChangesetId).nullable(),
  reverts: z.string().refine(isPublishId).nullable(),
  at: z.iso.datetime({ offset: false }),
  by: ActorSchema,
  state: z.enum(PUBLISH_STATES),
  sequence: z.number().int().positive().nullable(),
  files: z.array(FileSchema),
  revertedBy: z.string().refine(isPublishId).nullable(),
  note: z.string().nullable(),
});

export interface PublishRepo {
  get(id: string): Promise<PublishRecord | null>;
  /** Every publish and revert, oldest first. */
  list(): Promise<readonly PublishRecord[]>;
  save(record: PublishRecord): Promise<void>;
  writeBackup(id: string, area: Area, path: string, bytes: Uint8Array): Promise<void>;
  readBackup(id: string, area: Area, path: string): Promise<Uint8Array | null>;
}

const FOLDER = "backups";
const META = "publish.json";

function folderOf(id: string): string {
  if (!isPublishId(id)) throw new Error("publish-record: not a publish id");
  return `${FOLDER}/${id}`;
}

export function publishRepo(data: FileArea): PublishRepo {
  const get = async (id: string): Promise<PublishRecord | null> => {
    if (!isPublishId(id)) return null;
    const bytes = await data.read(`${folderOf(id)}/${META}`);
    if (bytes === null) return null;
    const result = RecordSchema.safeParse(readRecord(bytes));
    if (!result.success || result.data.id !== id) throw new Error(`publish-record: ${id}/${META} is damaged`);
    return result.data as PublishRecord;
  };
  return {
    get,
    async list() {
      const ids = (await data.list(FOLDER))
        .filter((path) => path.endsWith(`/${META}`) && path.split("/").length === 3)
        .map((path) => path.split("/")[1] ?? "")
        .filter(isPublishId);
      const records = await Promise.all(ids.map(get));
      return records.filter((record): record is PublishRecord => record !== null).sort((a, b) => a.at.localeCompare(b.at) || (a.sequence ?? 0) - (b.sequence ?? 0));
    },
    save: async (record) => data.write(`${folderOf(record.id)}/${META}`, serializeRecord(record)),
    writeBackup: async (id, area, path, bytes) => data.write(`${folderOf(id)}/files/${area}/${path}`, bytes),
    readBackup: async (id, area, path) => data.read(`${folderOf(id)}/files/${area}/${path}`),
  };
}
