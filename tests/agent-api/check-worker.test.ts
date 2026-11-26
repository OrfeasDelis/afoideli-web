// lib/agent-api/check-worker.ts, the worker thread that runs the agent API's whole-site checks off the thread that
// answers visitors, run here on the test's own thread so that the coverage tool sees it (it sees no worker thread): the
// module is loaded as the worker loads it, with its port to the server process a stand-in that hands it jobs and takes
// its answers, and the call that lowers its priority watched. Its answers must be those of the checks run in place
// (lib/agent-api/checks.ts), which tests/agent-api/check-runner.test.ts also holds against the real worker thread.
import { EventEmitter } from "node:events";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CheckJob, CheckReply, CheckTarget } from "@/lib/agent-api/check-runner";
import { newChangeset, withOperation, type Changeset } from "@/lib/agent-api/changeset-model";
import { inlineChecks } from "@/lib/agent-api/checks";
import { LOWEST_PRIORITY, MAX_PROBLEMS } from "@/lib/agent-api/limits";
import type { PlannedFile } from "@/lib/agent-api/plan";
import { API, createHarness, newChangesetIn, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

/** The worker's port to the server process: it hands the worker a job and takes the answer it posts. */
class Port extends EventEmitter {
  postMessage(reply: CheckReply): void {
    this.emit("reply", reply);
  }

  ask(id: number, job: unknown): Promise<CheckReply> {
    return new Promise((resolve) => {
      const onReply = (reply: CheckReply): void => {
        if (reply.id !== id) return;
        this.off("reply", onReply);
        resolve(reply);
      };
      this.on("reply", onReply);
      this.emit("message", { id, job });
    });
  }
}

const setPriority = vi.fn();

/** Loads the worker as a worker thread starts it: with this port (none outside a worker thread) and these folders. */
async function startWorker(port: Port | null, target: CheckTarget): Promise<void> {
  vi.resetModules();
  vi.doMock("node:worker_threads", () => ({ parentPort: port, workerData: target }));
  vi.doMock("node:os", async (importOriginal) => ({ ...(await importOriginal<typeof import("node:os")>()), setPriority }));
  await import("@/lib/agent-api/check-worker");
}

/** Runs `task` as on another platform: process.platform is a configurable value, put back afterwards. */
async function onPlatform(platform: NodeJS.Platform, task: () => Promise<void>): Promise<void> {
  const original = Object.getOwnPropertyDescriptor(process, "platform");
  Object.defineProperty(process, "platform", { ...original, value: platform });
  try {
    await task();
  } finally {
    if (original !== undefined) Object.defineProperty(process, "platform", original);
  }
}

const HERO = "media/brand-z/brand-z-collection-1/hero.png";

let harness: Harness;
let target: CheckTarget;

beforeEach(async () => {
  harness = await createHarness();
  const { contentDir, publicDir, dataDir, stage } = harness.deps.services.config;
  target = { contentDir, publicDir, dataDir, stage };
  setPriority.mockReset();
});

afterEach(() => harness.cleanup());

/** A changeset with a photograph and a collection that states its size wrong: a check finds problems in it. */
async function changesetWithProblems(): Promise<Changeset> {
  const id = await newChangesetIn(harness, "Problems for the worker");
  await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
  await harness.call("PUT", `${API}/changesets/${id}/content/collections/brand-z-collection-1.json`, {
    json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 65, height: 48 }),
  });
  const changeset = await harness.deps.services.changesets.get(id);
  if (changeset === null) throw new Error("no changeset");
  return changeset;
}

describe("the checks' worker", { timeout: 20_000 }, () => {
  it("answers each kind of job as the checks run in place answer it: a changeset, the site, a revert's plan and the content list", async () => {
    const port = new Port();
    await startWorker(port, target);
    const { store, changesets } = harness.deps.services;
    const inline = inlineChecks(store, changesets, target.stage);
    const changeset = await changesetWithProblems();
    const planned: PlannedFile[] = [{ area: "content", path: "brands/brand-a.json", change: "deleted", before: "a".repeat(64), after: null, bytes: null }];
    const jobs: [CheckJob, unknown][] = [
      [{ kind: "changeset", changeset }, await inline.changeset(changeset)],
      [{ kind: "site" }, await inline.site()],
      [{ kind: "planned", planned }, await inline.planned(planned)],
      [{ kind: "listing" }, await inline.listing()],
    ];
    for (const [index, [job, inPlace]] of jobs.entries()) expect(await port.ask(index + 1, job)).toEqual({ id: index + 1, ok: true, value: inPlace });
    expect((await inline.changeset(changeset)).count).toBeGreaterThan(0);
  });

  it("hands back the first problems of a check, with the count of all of them", async () => {
    const port = new Port();
    await startWorker(port, target);
    let changeset = newChangeset("cs-0123456789abcdef01234567", "many", { role: "agent", key: "0123abcd" }, "2026-11-19T15:00:00.000Z");
    for (let n = 0; n < MAX_PROBLEMS + 50; n += 1) {
      changeset = withOperation(changeset, { kind: "put-content", path: `brands/brand-q${n}.json`, sha256: "a".repeat(64), bytes: 2, base: null, at: changeset.createdAt });
    }
    const reply = await port.ask(1, { kind: "changeset", changeset });
    if (!reply.ok) throw new Error(reply.message);
    const found = reply.value as { problems: unknown[]; count: number };
    expect(found.problems).toHaveLength(MAX_PROBLEMS);
    expect(found.count).toBe((await inlineChecks(harness.deps.services.store, harness.deps.services.changesets, target.stage).changeset(changeset)).count);
  });

  it("answers a job whose check fails with the failure's message, and goes on to the next job", async () => {
    const port = new Port();
    await startWorker(port, target);
    const broken = { ...(await changesetWithProblems()), operations: null };
    const failed = await port.ask(1, { kind: "changeset", changeset: broken });
    expect(failed).toMatchObject({ id: 1, ok: false, message: expect.stringContaining("null") });
    expect(await port.ask(2, { kind: "site" })).toMatchObject({ id: 2, ok: true });
  });

  it("lowers its own priority on Linux, so that pages go first, and checks at the priority it was given when that is refused", async () => {
    await onPlatform("linux", async () => {
      await startWorker(new Port(), target);
      expect(setPriority).toHaveBeenCalledWith(LOWEST_PRIORITY);
      setPriority.mockImplementation(() => {
        throw Object.assign(new Error("EACCES: permission denied"), { code: "EACCES" });
      });
      const refused = new Port();
      await startWorker(refused, target);
      expect(await refused.ask(1, { kind: "site" })).toMatchObject({ ok: true });
    });
  });

  it("leaves its priority alone elsewhere, where the call would lower the whole server process", async () => {
    await onPlatform("win32", async () => {
      const port = new Port();
      await startWorker(port, target);
      expect(setPriority).not.toHaveBeenCalled();
      expect(await port.ask(1, { kind: "listing" })).toMatchObject({ ok: true });
    });
  });

  it("refuses to run outside a worker thread", async () => {
    await expect(startWorker(null, target)).rejects.toThrow(/run it as a worker thread/u);
  });
});
