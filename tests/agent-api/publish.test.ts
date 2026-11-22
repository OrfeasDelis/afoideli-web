// lib/agent-api/publish.ts: a submitted changeset is validated again against the site as it is, backed up, applied and
// checked; a failure at any step puts every file back. A replayed publish is refused, and a second changeset that touches
// a file a first one changed is refused rather than applied over it. Failures are made by wrapping the store.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { ApiServices } from "@/lib/agent-api/actions/context";
import { publishServices } from "@/lib/agent-api/actions/context";
import type { Actor } from "@/lib/agent-api/changeset-model";
import { AgentApiError } from "@/lib/agent-api/errors";
import { readMarker } from "@/lib/agent-api/marker";
import { publishChangeset } from "@/lib/agent-api/publish";
import type { AgentStore, FileArea } from "@/lib/agent-api/store/types";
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
    const { writeFileSync } = await import("node:fs");
    writeFileSync(fileOf("data", "changesets", id, "files", "brands", "brand-z.json"), JSON.stringify({ ...placeholderBrand("brand-z"), name: "[PLACEHOLDER] Swapped" }));
    await expect(publishChangeset(publishServices(services()), id, OWNER)).rejects.toMatchObject({ code: "invalid_changeset" });
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
  });
});
