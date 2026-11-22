// The worker that runs the agent API's whole-site checks (lib/agent-api/check-runner.ts; CD-19), off the thread that
// answers visitors. It opens the store over the folders it is given, once, and answers each job with the checks of
// lib/agent-api/checks.ts, the ones the command line runs in place; a check's problems come back as the first
// MAX_PROBLEMS with the count of all, which is all any answer or stored validation keeps. It reads and never writes.
import { parentPort, workerData } from "node:worker_threads";
import type { CheckJob, CheckReply, CheckTarget } from "./check-runner.ts";
import { changesetRepo } from "./changeset-repo.ts";
import { inlineChecks } from "./checks.ts";
import type { Found } from "./checks.ts";
import { MAX_PROBLEMS } from "./limits.ts";
import { createFsStore } from "./store/fs-store.ts";

const port = parentPort;
if (port === null) throw new Error("check-worker: run it as a worker thread (lib/agent-api/check-runner.ts)");
const target = workerData as CheckTarget;
const store = await createFsStore(target);
const checks = inlineChecks(store, changesetRepo(store.data), target.stage);

const first = (all: Found): Found => ({ problems: all.problems.slice(0, MAX_PROBLEMS), count: all.count });

async function answer(job: CheckJob): Promise<unknown> {
  switch (job.kind) {
    case "changeset":
      return first(await checks.changeset(job.changeset));
    case "site":
      return first(await checks.site());
    case "planned":
      return first(await checks.planned(job.planned));
    case "listing":
      return checks.listing();
  }
}

port.on("message", ({ id, job }: { readonly id: number; readonly job: CheckJob }) => {
  answer(job).then(
    (value) => port.postMessage({ id, ok: true, value } satisfies CheckReply),
    (error: unknown) => port.postMessage({ id, ok: false, message: error instanceof Error ? error.message : String(error) } satisfies CheckReply),
  );
});
