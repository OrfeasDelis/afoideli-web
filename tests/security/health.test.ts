// lib/security/health.ts: what the health address says, which an uptime check reads. By the owner's decision, content
// that fails its check stops every page (the site never serves bad content), and the server says so where an uptime
// check can read it. So the address answers 200 only when this server process can serve its
// pages: its environment is valid (lib/env.ts), it runs the stage and the preview switch it was built with
// (lib/stage-guard.ts), and its content passes the check the pages' loader runs (lib/content/sources). Otherwise 503,
// and the reason in one line, once, in the server's log. Computed once per server process, as the pages read their
// content once; nothing in an answer names a file, a value or a setting.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { parseEnv, type Env } from "@/lib/env";
import { problem, type Problem } from "@/lib/content/problems";
import type { Stage } from "@/lib/content/constants";
import { createHealthCheck, healthAnswer, healthDepsAt, healthRefusal, type HealthDeps } from "@/lib/security/health";
import { contentFiles, writeContent, writeMediaManifest } from "../content/fixtures";

const REVIEW = { SITE_STAGE: "", DS_PREVIEW: "" } as const;

function deps(overrides: Partial<HealthDeps> & { readonly problems?: readonly Problem[] } = {}): { readonly deps: HealthDeps; readonly logged: string[]; readonly stages: Stage[] } {
  const logged: string[] = [];
  const stages: Stage[] = [];
  return {
    logged,
    stages,
    deps: {
      env: () => parseEnv({}),
      built: () => REVIEW,
      contentProblems: async (stage) => {
        stages.push(stage);
        return overrides.problems ?? [];
      },
      log: (line) => logged.push(line),
      ...overrides,
    },
  };
}

describe("the health check", () => {
  it("is ok when the environment, the stage and the content all let the pages be served", async () => {
    const run = deps();
    expect(await createHealthCheck(run.deps).verdict()).toEqual({ ok: true });
    expect(run.stages).toEqual(["review"]);
    expect(run.logged).toEqual([]);
  });

  it("is unavailable, for its content, when the content fails its check, and says so once in the log, never in the answer", async () => {
    const run = deps({ problems: [problem("collections/kronos-broken.json", [], "file", "invalid JSON: Expected double-quoted property name")] });
    const check = createHealthCheck(run.deps);
    expect(await check.verdict()).toEqual({ ok: false, reason: "content" });
    expect(await check.verdict()).toEqual({ ok: false, reason: "content" });
    expect(run.logged).toHaveLength(1);
    expect(run.logged[0]).toContain("1 problem in 1 file");
    expect(run.logged[0]).toContain("npm run content:check");
    const answer = healthAnswer("GET", { ok: false, reason: "content" });
    expect(answer.status).toBe(503);
    expect(answer.body).not.toContain("kronos-broken");
  });

  it("checks the content of the stage the server runs", async () => {
    const run = deps({ env: () => parseEnv({ SITE_STAGE: "production", SITE_URL: "https://www.example.test" }), built: () => ({ SITE_STAGE: "production", DS_PREVIEW: "" }) });
    expect(await createHealthCheck(run.deps).verdict()).toEqual({ ok: true });
    expect(run.stages).toEqual(["production"]);
  });

  it("is unavailable, for its environment, when the environment is invalid, as every page then is", async () => {
    const run = deps({ env: (): Env => parseEnv({ SITE_STAGE: "staging" }) });
    expect(await createHealthCheck(run.deps).verdict()).toEqual({ ok: false, reason: "environment" });
    expect(run.stages).toEqual([]);
    expect(run.logged[0]).toContain("SITE_STAGE");
  });

  it("is unavailable, for its stage, when the server runs another stage than its build, as the stage guard refuses", async () => {
    const run = deps({ env: () => parseEnv({ SITE_STAGE: "production", SITE_URL: "https://www.example.test" }) });
    expect(await createHealthCheck(run.deps).verdict()).toEqual({ ok: false, reason: "stage" });
    expect(run.stages).toEqual([]);
  });

  it("is unavailable, for its content, when the content cannot be read at all", async () => {
    const run = deps({
      contentProblems: async () => {
        throw new Error("content/ is missing");
      },
    });
    expect(await createHealthCheck(run.deps).verdict()).toEqual({ ok: false, reason: "content" });
    expect(run.logged[0]).toContain("content/ is missing");
  });

  it("checks once per server process, however many ask at once", async () => {
    const run = deps();
    const check = createHealthCheck(run.deps);
    await Promise.all(Array.from({ length: 20 }, () => check.verdict()));
    await check.verdict();
    expect(run.stages).toHaveLength(1);
  });
});

describe("the health address's answer", () => {
  it.each([
    [{ ok: true } as const, 200, "ok"],
    [{ ok: false, reason: "content" } as const, 503, "unavailable: the content fails its check"],
    [{ ok: false, reason: "environment" } as const, 503, "unavailable: the server's environment is invalid"],
    [{ ok: false, reason: "stage" } as const, 503, "unavailable: the server runs another stage than its build"],
  ])("answers %o with %i and one line", (verdict, status, body) => {
    expect(healthAnswer("GET", verdict)).toEqual({ status, body });
    expect(healthAnswer("HEAD", verdict)).toEqual({ status, body: "" });
  });

  it.each(["POST", "PUT", "DELETE", "OPTIONS", "PATCH"])("answers %s 405, naming GET and HEAD", (method) => {
    expect(healthRefusal(method)).toEqual({ status: 405, body: "Method Not Allowed", allow: "GET, HEAD" });
  });

  it("refuses no GET or HEAD, which read the verdict", () => {
    expect(healthRefusal("GET")).toBeNull();
    expect(healthRefusal("HEAD")).toBeNull();
  });
});

describe("the health check of a project folder", () => {
  const made: string[] = [];
  afterEach(() => {
    for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true });
  });

  it("passes this checkout's own content, as content:check does", async () => {
    const logged: string[] = [];
    const check = createHealthCheck({ ...healthDepsAt(process.cwd(), (line) => logged.push(line)), env: () => parseEnv({}), built: () => REVIEW });
    expect(await check.verdict()).toEqual({ ok: true });
    expect(logged).toEqual([]);
  }, 30_000);

  it("reports a content folder that fails its check, as one truncated record makes every page fail", async () => {
    const root = mkdtempSync(join(tmpdir(), "health-"));
    made.push(root);
    mkdirSync(join(root, "content", "collections"), { recursive: true });
    writeMediaManifest(root);
    writeFileSync(join(root, "content", "collections", "kronos-broken.json"), '{"id": "kronos-broken", slug');
    const logged: string[] = [];
    const check = createHealthCheck({ ...healthDepsAt(root, (line) => logged.push(line)), env: () => parseEnv({}), built: () => REVIEW });
    expect(await check.verdict()).toEqual({ ok: false, reason: "content" });
    expect(logged[0]).toMatch(/health: the server answers no page: the content fails its check \(\d+ problems? in \d+ files?\)/u);
  });

  it("reports a project without its picture list as content that cannot be checked, saying how to make the list, and reads no public/", async () => {
    const root = mkdtempSync(join(tmpdir(), "health-"));
    made.push(root);
    writeContent(root, contentFiles());
    const logged: string[] = [];
    const check = createHealthCheck({ ...healthDepsAt(root, (line) => logged.push(line)), env: () => parseEnv({}), built: () => REVIEW });
    expect(await check.verdict()).toEqual({ ok: false, reason: "content" });
    expect(logged[0]).toContain(`(no picture list at ${join(root, "generated", "media-manifest.json")}: make it with npm run media:manifest)`);
    writeMediaManifest(root);
    const listed = createHealthCheck({ ...healthDepsAt(root), env: () => parseEnv({}), built: () => REVIEW });
    expect(await listed.verdict()).toEqual({ ok: true });
  });
});
