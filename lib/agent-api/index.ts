// The agent API (docs/agent-api.md), as app/api/[[...path]]/route.ts calls it for every /api request: one instance per
// server process, configured once from the validated environment (lib/env.ts). With no key digest set, every /api
// request answers a bare 404. A configuration that cannot work (an invalid variable, a data folder inside content/ or
// public/) answers 500, naming nothing; the server's log says why. In the server process the whole-site checks run in a
// worker thread (lib/agent-api/check-runner.ts), so that a validation never holds the thread that answers visitors.
// Whenever the site may not be indexed (lib/indexing.ts: the build's stage is review, or either site password is on),
// every answer carries X-Robots-Tag: noindex, nofollow, as proxy.ts gives every other path's; /api is outside the proxy.
import { getEnv } from "../env.ts";
import { closedNow, NO_INDEX, ROBOTS_TAG } from "../indexing.ts";
import type { ApiServices } from "./actions/context.ts";
import { workerChecks } from "./check-runner.ts";
import { inlineChecks } from "./checks.ts";
import { changesetRepo } from "./changeset-repo.ts";
import { configFromEnv } from "./config.ts";
import { failure } from "./envelope.ts";
import { AgentApiError } from "./errors.ts";
import { createLimiters, handleRequest } from "./handler.ts";
import type { ApiDeps } from "./handler.ts";
import { publishRepo } from "./publish-record.ts";
import { createFsStore } from "./store/fs-store.ts";
import { pictureListOf } from "./validation.ts";

export interface ServicesOptions {
  /** The project's root: the whole-site checks then run in a worker over its source; in place when it is absent. */
  readonly workerRoot?: string;
}

/** The services over the store of a configuration: what the API, the owner's command line and the supervisor share. */
export async function createServices(config: NonNullable<ReturnType<typeof configFromEnv>>, now: () => Date = () => new Date(), options: ServicesOptions = {}): Promise<ApiServices> {
  const store = await createFsStore(config);
  const changesets = changesetRepo(store.data);
  const { contentDir, publicDir, dataDir, stage } = config;
  const checks = options.workerRoot === undefined ? inlineChecks(store, changesets, stage, pictureListOf(contentDir)) : workerChecks({ contentDir, publicDir, dataDir, stage }, options.workerRoot);
  return { config, store, changesets, publishes: publishRepo(store.data), checks, now };
}

async function create(): Promise<ApiDeps | null> {
  const root = process.cwd();
  const config = configFromEnv(getEnv(), root);
  if (config === null) return null;
  return { services: await createServices(config, undefined, { workerRoot: root }), limiters: createLimiters() };
}

let deps: Promise<ApiDeps | null> | null = null;

async function answer(request: Request): Promise<Response> {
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

export async function handleAgentApi(request: Request): Promise<Response> {
  const response = await answer(request);
  if (closedNow()) response.headers.set(ROBOTS_TAG, NO_INDEX);
  return response;
}
