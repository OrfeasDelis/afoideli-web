// tests/vitest/content-snapshot.ts: the run's one checked load of content/. It must answer exactly what the JSON
// source answers when it reads content/ for itself, frozen as that is; it must serve only the run's own content folder,
// picture list and stage, leaving every other to the real reader; and a content/ that fails its checks, or the switch
// VITEST_CONTENT_SNAPSHOT=off, must leave every test to read content/ for itself.
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, inject, it, vi } from "vitest";
import { ENTITY_TYPES, PAGE_KEYS } from "@/lib/content/constants";
import type { ContentSource } from "@/lib/content/source";
import { createJsonSource } from "@/lib/content/sources/json";
import { contentFiles, setIn, writeContent, writeMediaManifest } from "../content/fixtures";
import { servesSnapshot, snapshotSource, withContentSnapshot, writeContentSnapshot } from "./content-snapshot";
import type { ContentSnapshot } from "./content-snapshot";
import { setupContentSnapshot } from "./content-snapshot-global";
import type { SnapshotProject } from "./content-snapshot-global";

const ROOT = process.cwd();
const OWN = { contentDir: join(ROOT, "content"), manifestFile: join(ROOT, "generated", "media-manifest.json"), stage: "review" } as const;
/** This one test reads all of content/ for itself, on purpose, to compare: the cost the snapshot spares the other files. */
const READS_CONTENT_FOR_ITSELF_MS = 60_000;

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

function snapshot(): ContentSnapshot {
  const provided = inject("contentSnapshot");
  if (provided === null) throw new Error("no content snapshot in this run");
  return provided;
}

describe("the run's content snapshot", () => {
  it("is in place for this run, for the run's own content/, picture list and the review stage", () => {
    expect(snapshot()).toMatchObject(OWN);
  });

  it("is what each test file's JSON source of content/ serves, and the real reader serves any other folder", async () => {
    const actual = await vi.importActual<typeof import("@/lib/content/sources/json")>("@/lib/content/sources/json");
    expect(createJsonSource).not.toBe(actual.createJsonSource);
    const other = { ...OWN, contentDir: join(mkdtempSync(join(tmpdir(), "snapshot-other-")), "content") };
    made.push(other.contentDir);
    await expect(createJsonSource(other).site()).rejects.toThrow(/no content folder/u);
  });

  it(
    "answers what the JSON source reads for itself: the site, every page, every record of every type and each by its slug",
    async () => {
      const actual = await vi.importActual<typeof import("@/lib/content/sources/json")>("@/lib/content/sources/json");
      const real: ContentSource = actual.createJsonSource(OWN);
      const served = snapshotSource(snapshot());
      expect(await served.site()).toStrictEqual(await real.site());
      for (const key of PAGE_KEYS) expect(await served.page(key), key).toStrictEqual(await real.page(key));
      for (const type of ENTITY_TYPES) {
        const records = await real.all(type);
        expect(await served.all(type), type).toStrictEqual(records);
        for (const record of records) expect(await served.bySlug(type, record.slug), `${type} ${record.slug}`).toStrictEqual(record);
        expect(await served.bySlug(type, "no-such-slug")).toBeNull();
      }
    },
    READS_CONTENT_FOR_ITSELF_MS,
  );

  it("is frozen throughout, as the JSON source's records are", async () => {
    const [collection] = await snapshotSource(snapshot()).all("collection");
    expect(collection).toBeDefined();
    expect(Object.isFrozen(collection)).toBe(true);
    expect(Object.isFrozen(collection?.name)).toBe(true);
    expect(Object.isFrozen(await snapshotSource(snapshot()).site())).toBe(true);
  });

  it("serves only its own content folder, picture list and stage", () => {
    const own = snapshot();
    expect(servesSnapshot(own, OWN)).toBe(true);
    expect(servesSnapshot(own, { ...OWN, stage: "production" })).toBe(false);
    expect(servesSnapshot(own, { ...OWN, contentDir: "/elsewhere/content" })).toBe(false);
    expect(servesSnapshot(own, { ...OWN, manifestFile: "/elsewhere/generated/media-manifest.json" })).toBe(false);
    expect(servesSnapshot(null, OWN)).toBe(false);
    const real = vi.fn((): ContentSource => ({ site: vi.fn(), page: vi.fn(), all: vi.fn(), bySlug: vi.fn() }) as unknown as ContentSource);
    const source = withContentSnapshot(real, own);
    source(OWN);
    expect(real).not.toHaveBeenCalled();
    source({ ...OWN, stage: "production" });
    expect(real).toHaveBeenCalledWith({ ...OWN, stage: "production" });
    withContentSnapshot(real, null)(OWN);
    expect(real).toHaveBeenLastCalledWith(OWN);
  });

  // In watch mode the global setup runs once for the session: content/ is read again before each re-run, so that a record
  // edited between runs is served as edited, and the earlier snapshot's file is removed.
  it("is read again before each re-run in watch mode, and serves an edited record as edited", async () => {
    const root = mkdtempSync(join(tmpdir(), "snapshot-rerun-"));
    made.push(root);
    writeContent(root, contentFiles());
    writeMediaManifest(root);
    const provided: (ContentSnapshot | null)[] = [];
    let rerun: (() => Promise<void> | void) | undefined;
    const project = { provide: (_key: string, value: ContentSnapshot | null) => provided.push(value), onTestsRerun: (handler: () => Promise<void> | void) => (rerun = handler) };
    const teardown = await setupContentSnapshot(project as unknown as SnapshotProject, root);
    const [first] = provided;
    if (first === null || first === undefined) throw new Error("no snapshot of the fixture's content");
    expect((await snapshotSource(first).bySlug("brand", "brand-a"))?.name).toBe("[PLACEHOLDER] Brand A");
    writeContent(root, setIn(contentFiles(), "brands/brand-a.json", ["name"], "[PLACEHOLDER] Brand A, edited"));
    await rerun?.();
    const second = provided[1];
    if (second === null || second === undefined) throw new Error("no snapshot after the re-run");
    expect((await snapshotSource(second).bySlug("brand", "brand-a"))?.name).toBe("[PLACEHOLDER] Brand A, edited");
    expect(existsSync(first.file)).toBe(false);
    teardown();
    expect(existsSync(second.file)).toBe(false);
  });

  it("is not made when content/ fails its checks, nor without a picture list, nor when VITEST_CONTENT_SNAPSHOT is off", async () => {
    const root = mkdtempSync(join(tmpdir(), "snapshot-broken-"));
    made.push(root);
    writeContent(root, { "brands/brand-a.json": { id: "brand-a" } });
    writeMediaManifest(root);
    expect(await writeContentSnapshot(root)).toBeNull();
    const unlisted = mkdtempSync(join(tmpdir(), "snapshot-unlisted-"));
    made.push(unlisted);
    writeContent(unlisted, contentFiles());
    expect(await writeContentSnapshot(unlisted)).toBeNull();
    expect(await writeContentSnapshot(ROOT, { VITEST_CONTENT_SNAPSHOT: "off" })).toBeNull();
  });
});
