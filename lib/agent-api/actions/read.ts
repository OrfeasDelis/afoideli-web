// What either key may read (docs/agent-api.md): the API's status and what the key may do, the schema document, and the
// published content files, listed with their kind, type, id, slug and status, or one at a time with its digest.
import { classifyFile } from "../../content/schemas/index.ts";
import { digestOf } from "../digests.ts";
import { AgentApiError } from "../errors.ts";
import { readRecord } from "../records.ts";
import { apiSchema } from "../schema-doc.ts";
import { contentPathOf } from "./context.ts";
import type { Action } from "./context.ts";

const AGENT_CAN = ["read content", "make, change, validate, submit and discard changesets"] as const;
const OWNER_CAN = [...AGENT_CAN, "publish and reject changesets", "list and revert publishes"] as const;

export const status: Action = async ({ caller, services }) => ({
  status: 200,
  data: { api: "agent/v1", role: caller.role, key: caller.actor.key, can: caller.role === "owner" ? OWNER_CAN : AGENT_CAN, stage: services.config.stage },
});

export const schema: Action = async () => ({ status: 200, data: apiSchema() });

function field(record: unknown, key: string): unknown {
  return typeof record === "object" && record !== null && !Array.isArray(record) ? (record as Record<string, unknown>)[key] : undefined;
}

export const listContent: Action = async ({ services }) => {
  const files = await services.store.content.snapshot();
  const listed = Object.entries(files).map(([path, record]) => {
    const kind = classifyFile(path);
    const entity = kind?.kind === "entity" ? { type: kind.type, id: kind.id, slug: field(record, "slug") ?? null } : {};
    const page = kind?.kind === "page" ? { key: kind.key } : {};
    const status = field(record, "status");
    return { path, kind: kind?.kind ?? null, ...entity, ...page, status: typeof status === "string" ? status : null };
  });
  return { status: 200, data: { files: listed } };
};

export const readContent: Action = async (context) => {
  const path = contentPathOf(context);
  const bytes = await context.services.store.content.read(path.path);
  if (bytes === null) throw new AgentApiError("not_found", `content/ holds no file ${path.path}`);
  return { status: 200, data: { path: path.path, kind: path.kind, sha256: digestOf(bytes), record: readRecord(bytes) } };
};
