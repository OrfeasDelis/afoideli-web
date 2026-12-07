// What the agent API runs with, read once per server process from the validated environment (lib/env.ts): the digests of
// its two keys (with neither, the API answers 404 to everything, as if it did not exist), the stage its validation checks
// with (SITE_STAGE, the site's own), and its three folders: the project's content/ and public/, and the data folder
// (AGENT_DATA_DIR, by default <project>/.agent-data), which holds the changesets, the backups, the audit log and the
// publish marker, and must lie outside content/ and public/ (store/fs-store.ts refuses it otherwise).
import { join, resolve } from "node:path";
import type { Stage } from "../content/constants.ts";
import type { Env } from "../env.ts";
import type { KeyDigests } from "./auth.ts";

export interface AgentApiConfig {
  readonly keys: KeyDigests;
  readonly stage: Stage;
  readonly contentDir: string;
  readonly publicDir: string;
  readonly dataDir: string;
}

/** The data folder's name in the project when AGENT_DATA_DIR names no other (git-ignored). */
export const DEFAULT_DATA_FOLDER = ".agent-data";

/** The data folder: AGENT_DATA_DIR, relative to the project when it is not absolute, or <project>/.agent-data. */
export function dataDirOf(env: Env, root: string): string {
  return env.AGENT_DATA_DIR === null ? join(root, DEFAULT_DATA_FOLDER) : resolve(root, env.AGENT_DATA_DIR);
}

/** The API's configuration for the project at `root`, or null when neither key digest is set: the API is off. */
export function configFromEnv(env: Env, root: string): AgentApiConfig | null {
  if (env.AGENT_API_KEY_SHA256 === null && env.OWNER_API_KEY_SHA256 === null) return null;
  return {
    keys: { agent: env.AGENT_API_KEY_SHA256, owner: env.OWNER_API_KEY_SHA256 },
    stage: env.SITE_STAGE,
    contentDir: join(root, "content"),
    publicDir: join(/*turbopackIgnore: true*/ root, "public"),
    dataDir: dataDirOf(env, root),
  };
}
