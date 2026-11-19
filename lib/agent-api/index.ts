// The agent API (docs/agent-api.md), as app/api/[[...path]]/route.ts calls it for every /api request: one instance per
// server process, configured once from the validated environment (lib/env.ts). With no key digest set, every /api
// request answers a bare 404. A configuration that cannot work (an invalid variable, a data folder inside content/ or
// public/) answers 500, naming nothing; the server's log says why.
import { getEnv } from "../env.ts";
import type { ApiServices } from "./actions/context.ts";
import { changesetRepo } from "./changeset-repo.ts";
import { configFromEnv } from "./config.ts";
import { failure } from "./envelope.ts";
import { AgentApiError } from "./errors.ts";
import { createLimiters, handleRequest } from "./handler.ts";
import type { ApiDeps } from "./handler.ts";
import { publishRepo } from "./publish-record.ts";
import { createFsStore } from "./store/fs-store.ts";

/** The services over the store of a configuration: what the API, the owner's command line and the supervisor share. */
export async function createServices(config: NonNullable<ReturnType<typeof configFromEnv>>, now: () => Date = () => new Date()): Promise<ApiServices> {
  const store = await createFsStore(config);
  return { config, store, changesets: changesetRepo(store.data), publishes: publishRepo(store.data), now };
}

async function create(): Promise<ApiDeps | null> {
  const config = configFromEnv(getEnv(), process.cwd());
  if (config === null) return null;
  return { services: await createServices(config), limiters: createLimiters() };
}

let deps: Promise<ApiDeps | null> | null = null;

export async function handleAgentApi(request: Request): Promise<Response> {
  deps ??= create();
  let ready: ApiDeps | null;
  try {
    ready = await deps;
  } catch (error) {
    console.error("agent API: the API could not start", error);
    return failure(new AgentApiError("internal_error", "the API could not start: its configuration is invalid; the server's log says why"));
  }
  return handleRequest(request, ready);
}
