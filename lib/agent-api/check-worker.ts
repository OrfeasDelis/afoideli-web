// The worker that runs the agent API's whole-site checks (lib/agent-api/check-runner.ts), off the thread that
// answers visitors. It opens the store over the folders it is given, once, and answers each job with the checks of
// lib/agent-api/checks.ts, the ones the command line runs in place; a check's problems come back as the first
// MAX_PROBLEMS with the count of all, which is all any answer or stored validation keeps. It reads and never writes.
// On Linux, where a thread's priority is its own, it runs at the lowest priority, so that on a busy machine the pages go
// first: measured on the production build, /contact asked every 100 ms during three validations answered in a median of
// 124 and 144 ms at the normal priority, against 57 and 64 ms before them, and in 58 and 68 ms at the lowest. Elsewhere
// the call would lower the whole server process, so it is not made; a refusal of it changes nothing.
import { setPriority } from "node:os";
import { parentPort, workerData } from "node:worker_threads";
import type { CheckJob, CheckReply, CheckTarget } from "./check-runner.ts";
import { changesetRepo } from "./changeset-repo.ts";
import { inlineChecks } from "./checks.ts";
import type { Found } from "./checks.ts";
import { LOWEST_PRIORITY, MAX_PROBLEMS } from "./limits.ts";
import { createFsStore } from "./store/fs-store.ts";
import { pictureListOf } from "./validation.ts";

const port = parentPort;
if (port === null) throw new Error("check-worker: run it as a worker thread (lib/agent-api/check-runner.ts)");
if (process.platform === "linux") {
  try {
    setPriority(LOWEST_PRIORITY);
  } catch {
    // The checks run at the priority they were given.
  }
}
const target = workerData as CheckTarget;
const store = await createFsStore(target);
const checks = inlineChecks(store, changesetRepo(store.data), target.stage, pictureListOf(target.contentDir));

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
