// The catalogue is read on a host that allows a process few open files: a Vercel function has about 1,024 descriptors,
// shared by every request its instance serves. Reading content/ (1,252 files) all at once exhausted them (EMFILE) on the
// site's first deployment, and the failed load was kept, so the instance answered every page with an error until it was
// replaced. The content layer therefore reads at most READ_CONCURRENCY files at a time, concurrent first requests share
// one load, and a load that failed is tried again by the next request. The health check keeps the problems it finds, but
// not a read that failed.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import type { ContentSource } from "@/lib/content/source";
import { mapBounded, READ_CONCURRENCY } from "@/lib/content/sources/bounded";
import { readContentDir } from "@/lib/content/sources/files";
import { createJsonSource } from "@/lib/content/sources/json";
import { createMemorySource } from "@/lib/content/sources/memory";
import { parseEnv } from "@/lib/env";
import { createHealthCheck } from "@/lib/security/health";
import { contentFiles, writeContent, writeMediaManifest } from "./fixtures";

const made: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "content-open-files-"));
  made.push(dir);
  return dir;
}
afterEach(() => {
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

/** A read that counts how many are under way at once, each taking a turn of the event loop or two. */
function countingRead(): { readonly read: (file: string) => Promise<string>; readonly peak: () => number; readonly calls: () => number } {
  let open = 0;
  let peak = 0;
  let calls = 0;
  return {
    read: async (file) => {
      open += 1;
      calls += 1;
      peak = Math.max(peak, open);
      await new Promise((resolve) => setTimeout(resolve, 1));
      open -= 1;
      return JSON.stringify({ file });
    },
    peak: () => peak,
    calls: () => calls,
  };
}

describe("reading the content folder", () => {
  it("never has more than READ_CONCURRENCY files open at once, however many the folder holds", async () => {
    const dir = tempDir();
    mkdirSync(join(dir, "products"));
    for (let i = 0; i < 300; i += 1) writeFileSync(join(dir, "products", `p-${String(i).padStart(3, "0")}.json`), "{}");
    const counting = countingRead();
    const files = await readContentDir(dir, counting.read);
    expect(counting.calls()).toBe(300);
    expect(counting.peak()).toBeLessThanOrEqual(READ_CONCURRENCY);
    expect(Object.keys(files)).toHaveLength(300);
    expect(files["products/p-007.json"]).toEqual({ file: join(dir, "products", "p-007.json") });
  });

  it("keeps a small bound, well under a Vercel function's 1,024 descriptors", () => {
    expect(READ_CONCURRENCY).toBeGreaterThanOrEqual(1);
    expect(READ_CONCURRENCY).toBeLessThanOrEqual(64);
  });
});

describe("mapBounded", () => {
  it("answers in the items' order, running at most the limit at once", async () => {
    const counting = countingRead();
    const out = await mapBounded(["a", "b", "c", "d", "e"], 2, (item) => counting.read(item));
    expect(out).toEqual(["a", "b", "c", "d", "e"].map((file) => JSON.stringify({ file })));
    expect(counting.peak()).toBe(2);
  });

  it("answers an empty list at once, and refuses a limit below one", async () => {
    expect(await mapBounded([], 4, async () => 1)).toEqual([]);
    await expect(mapBounded([1], 0, async () => 1)).rejects.toThrow(RangeError);
  });

  it("rejects with the first failure and starts nothing after it", async () => {
    const started: number[] = [];
    const run = mapBounded([1, 2, 3, 4], 1, async (item) => {
      started.push(item);
      if (item === 2) throw new Error("EMFILE");
      return item;
    });
    await expect(run).rejects.toThrow("EMFILE");
    expect(started).toEqual([1, 2]);
  });
});

describe("the JSON source after a failed load", () => {
  it("tries again on the next question, rather than keep the failure for the life of the process", async () => {
    const root = tempDir();
    const contentDir = join(root, "content");
    const manifestFile = join(root, "generated", "media-manifest.json");
    const source = createJsonSource({ contentDir, manifestFile, stage: "review" });
    await expect(source.site()).rejects.toThrow();
    writeContent(root, contentFiles());
    writeMediaManifest(root, []);
    expect((await source.site()).company.email).toBe("info@example.test");
  });

  it("shares one load between questions asked together", async () => {
    const root = tempDir();
    const contentDir = join(root, "content");
    const manifestFile = join(root, "generated", "media-manifest.json");
    writeContent(root, contentFiles());
    writeMediaManifest(root, []);
    const source = createJsonSource({ contentDir, manifestFile, stage: "review" });
    const [a, b] = await Promise.all([source.all("product"), source.all("product")]);
    expect(a).toBe(b);
  });
});

describe("the content API after a failed load", () => {
  it("loads the catalogue again on the next question", async () => {
    const memory = createMemorySource(contentFiles());
    let fail = true;
    const flaky: ContentSource = {
      site: async () => {
        if (fail) throw new Error("EMFILE: too many open files");
        return memory.site();
      },
      page: (key) => memory.page(key),
      all: (type) => memory.all(type),
      bySlug: (type, slug) => memory.bySlug(type, slug),
    };
    const api = createContentApi(flaky, { stage: "review" });
    await expect(api.getSite("el")).rejects.toThrow("EMFILE");
    fail = false;
    expect((await api.getSite("el")).company.name).toBeTruthy();
  });
});

describe("the health check after a failed read", () => {
  it("checks again on the next request, but keeps the problems it found", async () => {
    let reads = 0;
    const check = createHealthCheck({
      env: () => parseEnv({}),
      built: () => ({ SITE_STAGE: "", DS_PREVIEW: "" }),
      contentProblems: async () => {
        reads += 1;
        if (reads === 1) throw new Error("EMFILE: too many open files");
        return [];
      },
      log: () => undefined,
    });
    expect(await check.verdict()).toEqual({ ok: false, reason: "content" });
    expect(await check.verdict()).toEqual({ ok: true });
    expect(await check.verdict()).toEqual({ ok: true });
    expect(reads).toBe(2);
  });
});
