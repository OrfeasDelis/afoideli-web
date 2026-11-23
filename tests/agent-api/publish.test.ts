// lib/agent-api/publish.ts: a submitted changeset is validated again against the site as it is, backed up, applied and
// checked; a failure at any step puts every file back. A replayed publish is refused, and a second changeset that touches
// a file a first one changed is refused rather than applied over it. Failures are made by wrapping the store, or the
// services the publish is given (its records, its checks, its changesets).
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ApiServices } from "@/lib/agent-api/actions/context";
import { publishServices } from "@/lib/agent-api/actions/context";
import type { Actor } from "@/lib/agent-api/changeset-model";
import { AgentApiError } from "@/lib/agent-api/errors";
import { readMarker } from "@/lib/agent-api/marker";
import { publishChangeset } from "@/lib/agent-api/publish";
import type { PublishRecord } from "@/lib/agent-api/publish-record";
import type { AgentStore, FileArea } from "@/lib/agent-api/store/types";
import { problem } from "@/lib/content/problems";
import { contentFiles, setIn } from "../content/fixtures";
import { API, createHarness, inReview, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

const OWNER: Actor = { role: "owner", key: "cli" };
const HERO = "media/brand-z/brand-z-collection-1/hero.png";

let harness: Harness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(() => harness.cleanup());

const fileOf = (...parts: string[]): string => join(harness.root, ...parts);
const text = (...parts: string[]): string => readFileSync(fileOf(...parts), "utf8");

/** A submitted changeset adding a brand, a collection and its photograph, and replacing story-2 and deleting nothing. */
async function submittedChangeset(): Promise<string> {
  const id = await newChangesetIn(harness, "A test collection");
  const put = (path: string, json: unknown) => harness.call("PUT", `${API}/changesets/${id}/content/${path}`, { json });
  await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
  await put("brands/brand-z.json", placeholderBrand("brand-z"));
  await put("collections/brand-z-collection-1.json", placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }));
  const story = inReview(setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] A changed story title")["moodboard/story-2.json"]);
  await put("moodboard/story-2.json", story);
  const submitted = await harness.call("POST", `${API}/changesets/${id}/submit`);
  if (submitted.status !== 200) throw new Error(`submit failed: ${submitted.text}`);
  return id;
}

function withArea(store: AgentStore, area: "content" | "media", change: Partial<FileArea>): AgentStore {
  return { ...store, [area]: { ...store[area], ...change } };
}

function services(store?: AgentStore): ApiServices {
  return store === undefined ? harness.deps.services : { ...harness.deps.services, store };
}

/** Each test makes changesets and publishes through the API on disk: room for a machine busy with the whole suite. */
describe("publishChangeset", { timeout: 20_000 }, () => {
  it("applies every file, backs up what it replaces, records the publish and moves the marker on", async () => {
    const id = await submittedChangeset();
    const storyBefore = text("content", "moodboard", "story-2.json");
    const { record, changeset } = await publishChangeset(publishServices(services()), id, OWNER);
    expect(record).toMatchObject({ kind: "publish", changeset: id, state: "applied", sequence: 1, by: OWNER });
    expect(record.files.map((file) => [file.area, file.path, file.change])).toEqual([
      ["media", HERO, "added"],
      ["content", "brands/brand-z.json", "added"],
      ["content", "collections/brand-z-collection-1.json", "added"],
      ["content", "moodboard/story-2.json", "replaced"],
    ]);
    expect(changeset.state).toBe("published");
    expect(existsSync(fileOf("public", HERO))).toBe(true);
    expect(JSON.parse(text("content", "brands", "brand-z.json"))).toEqual(placeholderBrand("brand-z"));
    expect(text("content", "moodboard", "story-2.json")).toContain("A changed story title");
    expect(text("data", "backups", record.id, "files", "content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(await readMarker(harness.deps.services.store.data)).toEqual({ sequence: 1, publish: record.id, at: record.at });
  });

  it("refuses a replayed publish: a changeset is published once", async () => {
    const id = await submittedChangeset();
    await publishChangeset(publishServices(services()), id, OWNER);
    await expect(publishChangeset(publishServices(services()), id, OWNER)).rejects.toMatchObject({ code: "not_submitted" });
    expect((await readMarker(harness.deps.services.store.data))?.sequence).toBe(1);
  });

  it("puts every file back when a write fails half way, and records the publish as failed", async () => {
    const id = await submittedChangeset();
    const before = { story: text("content", "moodboard", "story-2.json") };
    const store = harness.deps.services.store;
    const failing = withArea(store, "content", {
      write: async (path, bytes) => {
        if (path === "moodboard/story-2.json") throw new Error("disk full");
        return store.content.write(path, bytes);
      },
    });
    await expect(publishChangeset(publishServices(services(failing)), id, OWNER)).rejects.toBeInstanceOf(AgentApiError);
    expect(existsSync(fileOf("public", HERO))).toBe(false);
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(false);
    expect(text("content", "moodboard", "story-2.json")).toBe(before.story);
    const [summary] = await harness.deps.services.publishes.summaries();
    const record = await harness.deps.services.publishes.get(summary?.id ?? "");
    expect(record).toMatchObject({ state: "failed", note: expect.stringMatching(/every file it had changed was put back/u) });
    expect((await harness.deps.services.changesets.get(id))?.state).toBe("submitted");
    expect(await readMarker(store.data)).toBeNull();
  });

  it("puts every file back when the site's content check fails with the files applied", async () => {
    const id = await submittedChangeset();
    const store = harness.deps.services.store;
    // A disk that writes the brand record as something else: what was validated is not what landed.
    const corrupting = withArea(store, "content", {
      write: async (path, bytes) => store.content.write(path, path === "brands/brand-z.json" ? Buffer.from("{ not json") : bytes),
    });
    await expect(publishChangeset(publishServices(services(corrupting)), id, OWNER)).rejects.toMatchObject({ code: "publish_failed" });
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
    expect(existsSync(fileOf("public", HERO))).toBe(false);
  });

  it("refuses a changeset that no longer passes against the site as it is now", async () => {
    const id = await submittedChangeset();
    // Meanwhile another publish deletes nothing but makes brand-z's slug taken: a brand of the same slug appears.
    const other = await newChangesetIn(harness, "A second changeset");
    await harness.call("PUT", `${API}/changesets/${other}/content/brands/brand-y.json`, { json: { ...placeholderBrand("brand-y"), slug: "brand-z" } });
    await harness.call("POST", `${API}/changesets/${other}/submit`);
    await publishChangeset(publishServices(services()), other, OWNER);
    const refusal = await publishChangeset(publishServices(services()), id, OWNER).catch((error: unknown) => error);
    expect(refusal).toMatchObject({ code: "invalid_changeset" });
    expect((refusal as AgentApiError).problems?.some((problem) => problem.rule === "rule-1")).toBe(true);
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
  });

  it("refuses the second of two changesets that change the same file, rather than overwrite the first", async () => {
    const files = contentFiles("review");
    const first = await newChangesetIn(harness, "first");
    const second = await newChangesetIn(harness, "second");
    const story = (title: string) => inReview(setIn(files, "moodboard/story-2.json", ["title", "en"], `[PLACEHOLDER] ${title}`)["moodboard/story-2.json"]);
    await harness.call("PUT", `${API}/changesets/${first}/content/moodboard/story-2.json`, { json: story("First title") });
    await harness.call("PUT", `${API}/changesets/${second}/content/moodboard/story-2.json`, { json: story("Second title") });
    await harness.call("POST", `${API}/changesets/${first}/submit`);
    await harness.call("POST", `${API}/changesets/${second}/submit`);
    await publishChangeset(publishServices(services()), first, OWNER);
    const refusal = await publishChangeset(publishServices(services()), second, OWNER).catch((error: unknown) => error);
    expect(refusal).toMatchObject({ code: "invalid_changeset" });
    expect((refusal as AgentApiError).problems).toContainEqual(expect.objectContaining({ file: "moodboard/story-2.json", message: expect.stringMatching(/changed after the operation/u) }));
    expect(text("content", "moodboard", "story-2.json")).toContain("First title");
  });

  it("applies two changesets that touch different files, one after the other", async () => {
    const first = await submittedChangeset();
    const second = await newChangesetIn(harness, "second");
    await harness.call("PUT", `${API}/changesets/${second}/content/brands/brand-y.json`, { json: placeholderBrand("brand-y") });
    await harness.call("POST", `${API}/changesets/${second}/submit`);
    await publishChangeset(publishServices(services()), first, OWNER);
    const { record } = await publishChangeset(publishServices(services()), second, OWNER);
    expect(record.sequence).toBe(2);
    expect(existsSync(fileOf("content", "brands", "brand-y.json"))).toBe(true);
  });

  it("refuses a changeset whose stored copy was changed on disk", async () => {
    const id = await submittedChangeset();
    writeFileSync(fileOf("data", "changesets", id, "files", "brands", "brand-z.json"), JSON.stringify({ ...placeholderBrand("brand-z"), name: "[PLACEHOLDER] Swapped" }));
    await expect(publishChangeset(publishServices(services()), id, OWNER)).rejects.toMatchObject({ code: "invalid_changeset" });
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
  });

  it("answers not_found for a changeset there is none of, and records nothing", async () => {
    await expect(publishChangeset(publishServices(services()), "cs-0123456789abcdef01234567", OWNER)).rejects.toMatchObject({ code: "not_found" });
    expect(await harness.deps.services.publishes.summaries()).toEqual([]);
    expect(await readMarker(harness.deps.services.store.data)).toBeNull();
  });

  it("stands when the changeset's copies of its uploads cannot be dropped: they stay, for npm run serve to sweep", async () => {
    const id = await submittedChangeset();
    const { changesets } = harness.deps.services;
    const holding = { ...changesets, dropUploads: async () => Promise.reject(new Error("EBUSY: a copy is held open")) };
    const { record, changeset } = await publishChangeset(publishServices({ ...services(), changesets: holding }), id, OWNER);
    expect([record.state, changeset.state]).toEqual(["applied", "published"]);
    expect(existsSync(fileOf("public", HERO))).toBe(true);
    expect(await changesets.holdsUploads(id)).toBe(true);
  });
});

/** A failure of the disk itself, as the operating system reports it. */
const full = (): Error => Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" });

describe("publishChangeset, when a file moves or the disk fails under it", { timeout: 20_000 }, () => {
  it("refuses, changing nothing, a publish whose file someone else wrote between its plan and its backup", async () => {
    const id = await submittedChangeset();
    const { publishes } = harness.deps.services;
    // The owner, say, saves story-2 by hand just as the publish begins: after it was planned, before it is backed up.
    const meddled = {
      ...publishes,
      save: async (record: PublishRecord) => {
        if (record.state === "applying") writeFileSync(fileOf("content", "moodboard", "story-2.json"), "saved by hand\n");
        return publishes.save(record);
      },
    };
    await expect(publishChangeset(publishServices({ ...services(), publishes: meddled }), id, OWNER)).rejects.toMatchObject({ code: "changed_since" });
    expect(text("content", "moodboard", "story-2.json")).toBe("saved by hand\n");
    expect([existsSync(fileOf("public", HERO)), existsSync(fileOf("content", "brands", "brand-z.json"))]).toEqual([false, false]);
    const [summary] = await publishes.summaries();
    expect(await publishes.get(summary?.id ?? "")).toMatchObject({ state: "failed", note: expect.stringMatching(/every file it had changed was put back/u) });
    expect((await harness.deps.services.changesets.get(id))?.state).toBe("submitted");
    expect(await readMarker(harness.deps.services.store.data)).toBeNull();
  });

  it("says, when a write fails and putting a file back fails too, that the backup holds the files, which it does", async () => {
    // Story-2 first, so that the publish replaces it before the write that fails.
    const id = await newChangesetIn(harness, "Replace a story, add a brand");
    const storyBefore = text("content", "moodboard", "story-2.json");
    const changed = inReview(setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] A changed story title")["moodboard/story-2.json"]);
    await harness.call("PUT", `${API}/changesets/${id}/content/moodboard/story-2.json`, { json: changed });
    await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    const store = harness.deps.services.store;
    let writes = 0;
    // The disk fills after the first record is written: the next write fails, and so does putting the first one back.
    const filling = withArea(store, "content", {
      write: async (path, bytes) => {
        writes += 1;
        return writes > 1 ? Promise.reject(full()) : store.content.write(path, bytes);
      },
    });
    await expect(publishChangeset(publishServices(services(filling)), id, OWNER)).rejects.toMatchObject({ code: "publish_failed" });
    expect(writes).toBe(3);
    expect(text("content", "moodboard", "story-2.json")).toContain("A changed story title");
    const [summary] = await harness.deps.services.publishes.summaries();
    const record = await harness.deps.services.publishes.get(summary?.id ?? "");
    expect(record).toMatchObject({ state: "failed", note: expect.stringMatching(/putting its files back failed too: the backup in the data folder holds them/u) });
    expect(text("data", "backups", record?.id ?? "", "files", "content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect((await harness.deps.services.changesets.get(id))?.state).toBe("submitted");
  });

  it("says, when the site's check fails and putting a file back fails too, that the backup holds the files, with the check's problems", async () => {
    const id = await submittedChangeset();
    const storyBefore = text("content", "moodboard", "story-2.json");
    const store = harness.deps.services.store;
    let filled = false;
    // The check fails with everything applied, and by then the disk is full.
    const checks = {
      ...harness.deps.services.checks,
      site: async () => {
        filled = true;
        return { problems: [problem("brands/brand-z.json", [], "schema", "a problem the check found")], count: 1 };
      },
    };
    const filling = withArea(store, "content", { write: async (path, bytes) => (filled ? Promise.reject(full()) : store.content.write(path, bytes)) });
    const refusal = await publishChangeset(publishServices({ ...services(filling), checks }), id, OWNER).catch((error: unknown) => error);
    expect(refusal).toMatchObject({ code: "publish_failed", problemCount: 1, message: expect.stringMatching(/content check failed with it applied, and putting its files back failed too/u) });
    expect(text("content", "moodboard", "story-2.json")).toContain("A changed story title");
    const [summary] = await harness.deps.services.publishes.summaries();
    const record = await harness.deps.services.publishes.get(summary?.id ?? "");
    expect(record).toMatchObject({ state: "failed", note: expect.stringMatching(/the backup in the data folder holds them/u) });
    expect(text("data", "backups", record?.id ?? "", "files", "content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(await readMarker(store.data)).toBeNull();
  });
});

/**
 * The backup itself loses a file (round 17, wave 9: "name the missing file"): putting back stops at that file, as it
 * always did, and the note names it, says what is left as the publish wrote it, and where each file can still come from.
 * Each test also checks that what the note says is so.
 */
describe("publishChangeset, when its backup has lost a file it must put back", { timeout: 20_000 }, () => {
  const ONE = "moodboard/story-1.json";
  const TWO = "moodboard/story-2.json";

  /** A submitted changeset that replaces two stories, then adds brand-z and brand-y: the order of its writes. */
  async function storiesThenBrands(): Promise<string> {
    const id = await newChangesetIn(harness, "Replace two stories, add two brands");
    const changed = (path: string) => inReview(setIn(contentFiles("review"), path, ["title", "en"], `[PLACEHOLDER] ${path} changed`)[path]);
    const puts: readonly [string, unknown][] = [[ONE, changed(ONE)], [TWO, changed(TWO)], ["brands/brand-z.json", placeholderBrand("brand-z")], ["brands/brand-y.json", placeholderBrand("brand-y")]];
    for (const [path, json] of puts) {
      const put = await harness.call("PUT", `${API}/changesets/${id}/content/${path}`, { json });
      if (put.status !== 200) throw new Error(`put ${path} failed: ${put.text}`);
    }
    const submitted = await harness.call("POST", `${API}/changesets/${id}/submit`);
    if (submitted.status !== 200) throw new Error(`submit failed: ${submitted.text}`);
    return id;
  }

  /** The backup of the one publish there is loses story-2's copy. */
  async function loseStoryTwo(): Promise<void> {
    const [summary] = await harness.deps.services.publishes.summaries();
    rmSync(fileOf("data", "backups", summary?.id ?? "", "files", "content", TWO));
  }

  async function theRecord(): Promise<PublishRecord | null> {
    const [summary] = await harness.deps.services.publishes.summaries();
    return harness.deps.services.publishes.get(summary?.id ?? "");
  }

  /** What the note says, checked on disk: the brands, after story-2, are gone again; story-2 and story-1 before it are as the publish wrote them. */
  function expectLeftAsTheNoteSays(record: PublishRecord | null, storyOne: string): void {
    expect([existsSync(fileOf("content", "brands", "brand-z.json")), existsSync(fileOf("content", "brands", "brand-y.json"))]).toEqual([false, false]);
    expect(text("content", TWO)).toContain(`${TWO} changed`);
    expect(text("content", ONE)).toContain(`${ONE} changed`);
    expect(text("data", "backups", record?.id ?? "", "files", "content", ONE)).toBe(storyOne);
  }

  it("names the file when a write fails and putting back stops at it, says what is left, and where each file can come from", async () => {
    const id = await storiesThenBrands();
    const storyOne = text("content", ONE);
    const store = harness.deps.services.store;
    let writes = 0;
    // The fourth write fails, the disk full, and by then the backup has lost story-2's copy.
    const losing = withArea(store, "content", {
      write: async (path, bytes) => {
        writes += 1;
        if (writes < 4) return store.content.write(path, bytes);
        await loseStoryTwo();
        return Promise.reject(full());
      },
    });
    const refusal = await publishChangeset(publishServices(services(losing)), id, OWNER).catch((error: unknown) => error);
    expect(refusal).toMatchObject({ code: "publish_failed" });
    expect(writes).toBe(4);
    const record = await theRecord();
    const note = record?.note ?? "";
    expect(record?.state).toBe("failed");
    expect(note).toMatch(/^writing its files failed, and putting its files back failed too: the backup in the data folder misses content\/moodboard\/story-2\.json, so putting back stopped there/u);
    expect(note).toMatch(/that file and those listed before it in this record as the publish wrote them/u);
    expect(note).toMatch(/content\/moodboard\/story-2\.json can be put back from the site's last backup, the others from the backup in the data folder/u);
    expect(note).not.toMatch(/holds them/u);
    expect((refusal as AgentApiError).message).toContain(note);
    expectLeftAsTheNoteSays(record, storyOne);
    expect((await harness.deps.services.changesets.get(id))?.state).toBe("submitted");
  });

  it("names the file when the site's check fails and putting back stops at it, with the check's problems", async () => {
    const id = await storiesThenBrands();
    const storyOne = text("content", ONE);
    const checks = {
      ...harness.deps.services.checks,
      site: async () => {
        await loseStoryTwo();
        return { problems: [problem("brands/brand-z.json", [], "schema", "a problem the check found")], count: 1 };
      },
    };
    const refusal = await publishChangeset(publishServices({ ...services(), checks }), id, OWNER).catch((error: unknown) => error);
    expect(refusal).toMatchObject({
      code: "publish_failed",
      problemCount: 1,
      message: expect.stringMatching(/content check failed with it applied, and putting its files back failed too: the backup in the data folder misses content\/moodboard\/story-2\.json/u),
    });
    const record = await theRecord();
    expect(record).toMatchObject({ state: "failed", note: expect.not.stringMatching(/holds them/u) });
    expectLeftAsTheNoteSays(record, storyOne);
    expect(await readMarker(harness.deps.services.store.data)).toBeNull();
  });
});
