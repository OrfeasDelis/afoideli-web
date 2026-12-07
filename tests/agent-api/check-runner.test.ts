// lib/agent-api/check-runner.ts: the agent API's whole-site checks (a validation, a submit, a publish, a revert, the
// content list) run in a worker thread (lib/agent-api/check-worker.ts). On the thread that answers visitors, a check
// leaves every visitor unanswered for its length (about 0.7 s with the site's catalogue, 4 to 6 s at ten times its
// size, as measured); in the worker it gives the same answer as the check run in place (lib/agent-api/checks.ts), and
// the thread that answers visitors stays free.
import { existsSync, mkdtempSync, rmdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createRunner, workerChecks, type WorkerChecks } from "@/lib/agent-api/check-runner";
import { inlineChecks } from "@/lib/agent-api/checks";
import { changesetRepo } from "@/lib/agent-api/changeset-repo";
import { newChangeset, withOperation } from "@/lib/agent-api/changeset-model";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import { createLimiters, handleRequest } from "@/lib/agent-api/handler";
import { createServices } from "@/lib/agent-api/index";
import { randomSecret, sha256Hex } from "@/lib/security/secrets";
import { API, createHarness, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

const ROOT = process.cwd();
const AGENT_KEY = randomSecret();
const HERO = "media/brand-z/brand-z-collection-1/hero.png";

/**
 * How long this thread was busy running code while `task` ran (Node's event loop utilization), the time in which it could
 * answer no visitor. It counts only the thread's own work, never the time it waits, so another process busy on the same
 * machine does not count against it, as it would against a timer.
 */
async function busyFor(task: () => Promise<unknown>): Promise<number> {
  const start = performance.eventLoopUtilization();
  await task();
  return performance.eventLoopUtilization(start).active;
}

describe("the checks run in a worker", { timeout: 120_000 }, () => {
  let harness: Harness;
  let checks: WorkerChecks;

  beforeEach(async () => {
    harness = await createHarness();
    const { config } = harness.deps.services;
    checks = workerChecks({ contentDir: config.contentDir, publicDir: config.publicDir, dataDir: config.dataDir, stage: config.stage }, ROOT);
  });

  afterEach(async () => {
    await checks.close();
    harness.cleanup();
  });

  it("give the answer the check run in place gives: a changeset, the site, a revert's plan and the content list", async () => {
    const id = await newChangesetIn(harness, "Two problems and a photograph");
    await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
    await harness.call("PUT", `${API}/changesets/${id}/content/collections/brand-z-collection-1.json`, {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 65, height: 48 }),
    });
    const { store, changesets, config } = harness.deps.services;
    const inline = inlineChecks(store, changesets, config.stage);
    const changeset = await changesets.get(id);
    if (changeset === null) throw new Error("no changeset");
    const found = await checks.changeset(changeset);
    expect(found.count).toBeGreaterThan(0);
    expect(found).toEqual(await inline.changeset(changeset));
    expect(await checks.site()).toEqual(await inline.site());
    const planned = [{ area: "content" as const, path: "brands/brand-a.json", change: "deleted" as const, before: "a".repeat(64), after: null, bytes: null }];
    expect(await checks.planned(planned)).toEqual(await inline.planned(planned));
    expect(await checks.listing()).toEqual(await inline.listing());
  });

  it("answer a changeset the site would take with no problem, through the API as configured in the server", async () => {
    const worker = await createHarness({ checks: "worker" });
    try {
      const id = await newChangesetIn(worker);
      await worker.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
      const reply = await worker.call("POST", `${API}/changesets/${id}/validate`);
      expect(reply.body?.data).toMatchObject({ ok: true, problems: [], problemCount: 0 });
      expect((await worker.call("GET", `${API}/content`)).body?.data.files).toContainEqual(expect.objectContaining({ path: "brands/brand-a.json" }));
    } finally {
      await worker.closeChecks();
      worker.cleanup();
    }
  });

  it("keep at most the first problems of a check, with the count of all of them", async () => {
    const { store, changesets, config } = harness.deps.services;
    const id = "cs-0123456789abcdef01234567";
    let changeset = newChangeset(id, "many", { role: "agent", key: "0123abcd" }, "2026-11-19T15:00:00.000Z");
    for (let n = 0; n < 150; n += 1) {
      changeset = withOperation(changeset, { kind: "put-content", path: `brands/brand-q${n}.json`, sha256: "a".repeat(64), bytes: 2, base: null, at: changeset.createdAt });
    }
    const found = await checks.changeset(changeset);
    expect(found.count).toBe((await inlineChecks(store, changesets, config.stage).changeset(changeset)).count);
    expect(found.count).toBeGreaterThan(100);
    expect(found.problems).toHaveLength(100);
  });
});

describe("a check of the whole site", { timeout: 180_000 }, () => {
  /** The store makes public/media as it opens; in a checkout without the pictures (not in git) it makes an empty one. */
  const MEDIA = join(ROOT, "public", "media");
  let data = "";
  let checks: WorkerChecks | null = null;
  let mediaWasThere = true;

  beforeAll(() => {
    data = mkdtempSync(join(tmpdir(), "agent-checks-"));
    mediaWasThere = existsSync(MEDIA);
  });

  afterAll(async () => {
    await checks?.close();
    rmSync(data, { recursive: true, force: true });
    // Left there, an empty public/media would read as the pictures' folder, emptied; it goes again, and only if empty.
    if (!mediaWasThere && existsSync(MEDIA)) rmdirSync(MEDIA);
  });

  // The site's own content/ and public/, read only: a check large enough to measure.
  it("leaves the thread that answers visitors free while it runs in the worker, as it does not in place", async () => {
    const target = { contentDir: join(ROOT, "content"), publicDir: join(ROOT, "public"), dataDir: data, stage: "review" as const };
    const store = await createFsStore(target);
    const inline = inlineChecks(store, changesetRepo(store.data), "review");
    checks = workerChecks(target, ROOT);
    await checks.site();
    const inPlace = await busyFor(() => inline.site());
    const inWorker = await busyFor(() => (checks as WorkerChecks).site());
    expect(inPlace).toBeGreaterThan(150);
    expect(inWorker).toBeLessThan(inPlace / 4);
  });

  it("leaves it free while the API validates a changeset over HTTP, as the server process runs the API", async () => {
    const keys = { agent: sha256Hex(AGENT_KEY), owner: null };
    const config = { keys, stage: "review" as const, contentDir: join(ROOT, "content"), publicDir: join(ROOT, "public"), dataDir: data };
    const validateWith = async (options: { workerRoot?: string }) => {
      const deps = { services: await createServices(config, undefined, options), limiters: createLimiters() };
      const call = (method: string, path: string, json?: unknown) =>
        handleRequest(
          new Request(`http://localhost:3000/api/agent/v1${path}`, {
            method,
            headers: { authorization: `Bearer ${AGENT_KEY}`, ...(json === undefined ? {} : { "content-type": "application/json" }) },
            ...(json === undefined ? {} : { body: JSON.stringify(json) }),
          }),
          deps,
        );
      const made = (await (await call("POST", "/changesets", { note: "Timing a validation" })).json()) as { data: { changeset: { id: string } } };
      const id = made.data.changeset.id;
      await call("POST", `/changesets/${id}/validate`);
      let status = 0;
      const busy = await busyFor(async () => {
        status = (await call("POST", `/changesets/${id}/validate`)).status;
      });
      await deps.services.checks.close();
      return { busy, status };
    };
    const inPlace = await validateWith({});
    const inWorker = await validateWith({ workerRoot: ROOT });
    expect([inPlace.status, inWorker.status]).toEqual([200, 200]);
    expect(inPlace.busy).toBeGreaterThan(150);
    expect(inWorker.busy).toBeLessThan(inPlace.busy / 4);
  });
});

describe("the worker's runner", { timeout: 30_000 }, () => {
  let folder = "";
  const script = (name: string, onMessage: string): string => {
    const file = join(folder, name);
    writeFileSync(file, `import { parentPort } from "node:worker_threads";\nparentPort.on("message", ({ id, job }) => { ${onMessage} });\n`);
    return file;
  };

  beforeAll(() => {
    folder = mkdtempSync(join(tmpdir(), "agent-runner-"));
  });

  afterAll(() => rmSync(folder, { recursive: true, force: true }));

  it("answers each job in turn, one at a time, from one worker", async () => {
    const runner = createRunner({ script: script("echo.mjs", "parentPort.postMessage({ id, ok: true, value: job });"), workerData: null });
    try {
      expect(await Promise.all([runner.run({ n: 1 }), runner.run({ n: 2 }), runner.run({ n: 3 })])).toEqual([{ n: 1 }, { n: 2 }, { n: 3 }]);
      expect(runner.running()).toBe(true);
    } finally {
      await runner.close();
    }
    expect(runner.running()).toBe(false);
  });

  it("rejects a job the worker reports a failure for, with its message, and runs the next", async () => {
    const runner = createRunner({ script: script("fails.mjs", 'parentPort.postMessage(job === "bad" ? { id, ok: false, message: "the content folder is missing" } : { id, ok: true, value: job });'), workerData: null });
    try {
      await expect(runner.run("bad")).rejects.toThrow("the content folder is missing");
      expect(await runner.run("good")).toBe("good");
    } finally {
      await runner.close();
    }
  });

  it("rejects the job of a worker that ends, and starts another for the next", async () => {
    const runner = createRunner({ script: script("exits.mjs", 'if (job === "end") process.exit(3); parentPort.postMessage({ id, ok: true, value: job });'), workerData: null });
    try {
      await expect(runner.run("end")).rejects.toThrow(/ended/u);
      expect(runner.running()).toBe(false);
      expect(await runner.run("again")).toBe("again");
    } finally {
      await runner.close();
    }
  });

  it("stops a worker whose job takes too long, rejecting it, and starts another for the next", async () => {
    const runner = createRunner({ script: script("hangs.mjs", 'if (job !== "hang") parentPort.postMessage({ id, ok: true, value: job });'), workerData: null, timeoutMs: 300 });
    try {
      await expect(runner.run("hang")).rejects.toThrow(/took more than/u);
      expect(runner.running()).toBe(false);
      expect(await runner.run("quick")).toBe("quick");
    } finally {
      await runner.close();
    }
  });

  it("ends its worker once it has had no job for a while", async () => {
    const runner = createRunner({ script: script("idle.mjs", "parentPort.postMessage({ id, ok: true, value: job });"), workerData: null, idleMs: 100 });
    expect(await runner.run(1)).toBe(1);
    expect(runner.running()).toBe(true);
    await new Promise((done) => setTimeout(done, 400));
    expect(runner.running()).toBe(false);
    expect(await runner.run(2)).toBe(2);
    await runner.close();
  });

  it("rejects the job of a worker that throws, with its error, and starts another for the next", async () => {
    const runner = createRunner({ script: script("throws.mjs", 'if (job === "throw") throw new Error("the check broke"); parentPort.postMessage({ id, ok: true, value: job });'), workerData: null });
    try {
      await expect(runner.run("throw")).rejects.toThrow("the check broke");
      expect(runner.running()).toBe(false);
      expect(await runner.run("again")).toBe("again");
    } finally {
      await runner.close();
    }
  });

  it("takes only its own job's answer for the answer, passing over any other message of the worker", async () => {
    const runner = createRunner({ script: script("chatty.mjs", 'parentPort.postMessage({ id: id + 1000, ok: true, value: "an answer to no job" }); parentPort.postMessage({ id, ok: true, value: job });'), workerData: null });
    try {
      expect(await runner.run("mine")).toBe("mine");
      expect(await runner.run("mine too")).toBe("mine too");
    } finally {
      await runner.close();
    }
  });

  it("forgets a worker that fails while it has no job, never an error of the process, and starts another for the next", async () => {
    const runner = createRunner({
      script: script("fails-idle.mjs", 'parentPort.postMessage({ id, ok: true, value: job }); if (job === "then fail") setTimeout(() => { throw new Error("failed while idle"); }, 0);'),
      workerData: null,
    });
    try {
      expect(await runner.run("then fail")).toBe("then fail");
      await vi.waitFor(() => expect(runner.running()).toBe(false), { timeout: 10_000, interval: 10 });
      expect(await runner.run("again")).toBe("again");
    } finally {
      await runner.close();
    }
  });
});
