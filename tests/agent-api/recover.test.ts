// lib/agent-api/recover.ts: a publish left "applying" by a process that ended in the middle of it is put back, file by
// file and judged by digest, by the next change under the lock. An ended process is made by publishing for real and then
// writing the record back as "applying", with some of its files already put back or changed by hand.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishServices } from "@/lib/agent-api/actions/context";
import type { Actor } from "@/lib/agent-api/changeset-model";
import { publishChangeset, revertPublish } from "@/lib/agent-api/publish";
import type { PublishRecord } from "@/lib/agent-api/publish-record";
import { recoverInterrupted } from "@/lib/agent-api/recover";
import { contentFiles, setIn } from "../content/fixtures";
import { API, createHarness, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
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
const services = () => publishServices(harness.deps.services);

/** Publishes a changeset that adds a brand, a collection and its photograph and replaces story-2, then "ends" mid-way. */
async function interrupted(): Promise<{ record: PublishRecord; storyBefore: string }> {
  const id = await newChangesetIn(harness, "A test collection");
  const put = (path: string, json: unknown) => harness.call("PUT", `${API}/changesets/${id}/content/${path}`, { json });
  await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
  await put("brands/brand-z.json", placeholderBrand("brand-z"));
  await put("collections/brand-z-collection-1.json", placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }));
  const story = setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] A changed story title")["moodboard/story-2.json"];
  await put("moodboard/story-2.json", story);
  await harness.call("POST", `${API}/changesets/${id}/submit`);
  const storyBefore = text("content", "moodboard", "story-2.json");
  const { record } = await publishChangeset(services(), id, OWNER);
  const applying: PublishRecord = { ...record, state: "applying", sequence: null };
  await harness.deps.services.publishes.save(applying);
  return { record: applying, storyBefore };
}

describe("recoverInterrupted", { timeout: 20_000 }, () => {
  it("puts back every file of a publish left applying, from its backup, and records it as failed", async () => {
    const { record, storyBefore } = await interrupted();
    const recovered = await recoverInterrupted(services());
    expect(recovered.map((one) => one.id)).toEqual([record.id]);
    expect(text("content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(false);
    expect(existsSync(fileOf("public", ...HERO.split("/")))).toBe(false);
    expect(await harness.deps.services.publishes.get(record.id)).toMatchObject({ state: "failed", note: expect.stringContaining("every file it had changed was put back") });
  });

  it("leaves a file the publish had not reached yet, and one changed since by someone else, naming the latter", async () => {
    const { record, storyBefore } = await interrupted();
    writeFileSync(fileOf("content", "moodboard", "story-2.json"), storyBefore);
    writeFileSync(fileOf("content", "brands", "brand-z.json"), "{}\n");
    await recoverInterrupted(services());
    expect(text("content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(text("content", "brands", "brand-z.json")).toBe("{}\n");
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(false);
    const after = await harness.deps.services.publishes.get(record.id);
    expect(after?.state).toBe("failed");
    expect(after?.note).toContain("content/brands/brand-z.json");
    expect(after?.note).not.toContain("story-2");
  });

  it("does nothing when no publish was left applying", async () => {
    expect(await recoverInterrupted(services())).toEqual([]);
  });

  it("runs first in every change under the lock: a revert of nothing still puts back the interrupted publish", async () => {
    const { record, storyBefore } = await interrupted();
    await expect(revertPublish(services(), "pub-0123456789abcdef01234567", OWNER)).rejects.toMatchObject({ code: "not_found" });
    expect(text("content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect((await harness.deps.services.publishes.get(record.id))?.state).toBe("failed");
  });
});
