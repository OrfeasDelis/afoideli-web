// lib/agent-api/recover.ts: a publish left "applying" by a process that ended in the middle of it is put back, file by
// file and judged by digest, by the next change under the lock. An ended process is made by publishing for real and then
// leaving the data folder as the process would have left it: the publish record written back as "applying", the
// changeset as it was before the publish (submitted, with its copies of the files) and no publish marker; then some of
// its files are put back or changed by hand.
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishServices } from "@/lib/agent-api/actions/context";
import type { Actor } from "@/lib/agent-api/changeset-model";
import { readMarker } from "@/lib/agent-api/marker";
import { publishChangeset, revertPublish } from "@/lib/agent-api/publish";
import type { PublishRecord } from "@/lib/agent-api/publish-record";
import { recoverInterrupted } from "@/lib/agent-api/recover";
import { contentFiles, setIn } from "../content/fixtures";
import { API, createHarness, inReview, newChangesetIn, placeholderBrand, placeholderCollection, type Harness, type Reply } from "./harness";
import { pngFile } from "./media-files";

const OWNER: Actor = { role: "owner", key: "cli" };
const HERO = "media/brand-z/brand-z-collection-1/hero.png";
const STORY = ["content", "moodboard", "story-2.json"] as const;
const BRAND = ["content", "brands", "brand-z.json"] as const;
const COLLECTION = ["content", "collections", "brand-z-collection-1.json"] as const;

let harness: Harness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(() => harness.cleanup());

const fileOf = (...parts: string[]): string => join(harness.root, ...parts);
const text = (...parts: string[]): string => readFileSync(fileOf(...parts), "utf8");
const services = () => publishServices(harness.deps.services);

/** Each step of the test's changeset must be taken: a refusal would leave the scenario short of a file, and the test vacuous. */
async function accepted(reply: Promise<Reply>): Promise<void> {
  const { status, text: body } = await reply;
  if (status !== 200) throw new Error(`the API refused a step of the test's changeset: ${status} ${body}`);
}

/**
 * Publishes a changeset that adds a photograph, a brand and a collection and replaces story-2, in that order, then
 * "ends" mid-way: the data folder is left as a process that ended before the publish finished leaves it.
 */
async function interrupted(): Promise<{ record: PublishRecord; id: string; storyBefore: string }> {
  const id = await newChangesetIn(harness, "A test collection");
  const put = (path: string, json: unknown) => accepted(harness.call("PUT", `${API}/changesets/${id}/content/${path}`, { json }));
  await accepted(harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" }));
  await put("brands/brand-z.json", placeholderBrand("brand-z"));
  await put("collections/brand-z-collection-1.json", placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }));
  // In review, as an agent puts a record of the fixture: the API refuses a record with status placeholder (CN-09).
  await put("moodboard/story-2.json", inReview(setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] A changed story title")["moodboard/story-2.json"]));
  await accepted(harness.call("POST", `${API}/changesets/${id}/submit`));
  const storyBefore = text(...STORY);
  const folder = fileOf("data", "changesets", id);
  const kept = mkdtempSync(join(tmpdir(), "agent-recover-"));
  try {
    cpSync(folder, kept, { recursive: true });
    const { record } = await publishChangeset(services(), id, OWNER);
    expect(record.files.map((file) => [file.path, file.change])).toEqual([
      [HERO, "added"],
      ["brands/brand-z.json", "added"],
      ["collections/brand-z-collection-1.json", "added"],
      ["moodboard/story-2.json", "replaced"],
    ]);
    rmSync(folder, { recursive: true, force: true });
    cpSync(kept, folder, { recursive: true });
    rmSync(fileOf("data", "publish-marker.json"));
    const applying: PublishRecord = { ...record, state: "applying", sequence: null };
    await harness.deps.services.publishes.save(applying);
    return { record: applying, id, storyBefore };
  } finally {
    rmSync(kept, { recursive: true, force: true });
  }
}

describe("recoverInterrupted", { timeout: 20_000 }, () => {
  it("puts back every file of a publish left applying, from its backup, and records it as failed", async () => {
    const { record, storyBefore } = await interrupted();
    expect(text(...STORY)).toContain("A changed story title");
    const recovered = await recoverInterrupted(services());
    expect(recovered.map((one) => one.id)).toEqual([record.id]);
    expect(text(...STORY)).toBe(storyBefore);
    expect(existsSync(fileOf(...BRAND))).toBe(false);
    expect(existsSync(fileOf(...COLLECTION))).toBe(false);
    expect(existsSync(fileOf("public", ...HERO.split("/")))).toBe(false);
    expect(await harness.deps.services.publishes.get(record.id)).toMatchObject({ state: "failed", note: expect.stringContaining("every file it had changed was put back") });
  });

  it("leaves a file the publish had not reached yet, and one changed since by someone else, naming the latter", async () => {
    const { record, storyBefore } = await interrupted();
    writeFileSync(fileOf(...STORY), storyBefore);
    writeFileSync(fileOf(...BRAND), "{}\n");
    await recoverInterrupted(services());
    expect(text(...STORY)).toBe(storyBefore);
    expect(text(...BRAND)).toBe("{}\n");
    expect(existsSync(fileOf(...COLLECTION))).toBe(false);
    const after = await harness.deps.services.publishes.get(record.id);
    expect(after?.state).toBe("failed");
    expect(after?.note).toContain("content/brands/brand-z.json");
    expect(after?.note).not.toContain("story-2");
  });

  it("puts back a publish that ended between two files: the photograph it wrote goes, the records it had not reached stay as they were", async () => {
    const { record, storyBefore } = await interrupted();
    rmSync(fileOf(...BRAND));
    rmSync(fileOf(...COLLECTION));
    writeFileSync(fileOf(...STORY), storyBefore);
    const [recovered] = await recoverInterrupted(services());
    expect(recovered).toMatchObject({ id: record.id, state: "failed", note: expect.stringContaining("every file it had changed was put back") });
    expect(existsSync(fileOf("public", ...HERO.split("/")))).toBe(false);
    expect([existsSync(fileOf(...BRAND)), existsSync(fileOf(...COLLECTION))]).toEqual([false, false]);
    expect(text(...STORY)).toBe(storyBefore);
  });

  it.each([
    ["damaged", (file: string) => writeFileSync(file, "not the story")],
    ["missing", (file: string) => rmSync(file)],
  ])("leaves a replaced file whose backup is %s as the publish left it, naming it, and puts the other files back", async (_label, spoil) => {
    const { record } = await interrupted();
    spoil(fileOf("data", "backups", record.id, "files", ...STORY));
    await recoverInterrupted(services());
    expect(text(...STORY)).toContain("A changed story title");
    expect([existsSync(fileOf(...BRAND)), existsSync(fileOf(...COLLECTION)), existsSync(fileOf("public", ...HERO.split("/")))]).toEqual([false, false, false]);
    const after = await harness.deps.services.publishes.get(record.id);
    expect(after).toMatchObject({ state: "failed", note: expect.stringContaining("content/moodboard/story-2.json") });
    expect(after?.note).toMatch(/neither the state before it nor the one after/u);
  });

  it("leaves a file it cannot read, naming it, and still puts back the publish's other files", async () => {
    const { record, storyBefore } = await interrupted();
    // A folder where the brand record was: it cannot be read as a file.
    rmSync(fileOf(...BRAND));
    mkdirSync(fileOf(...BRAND));
    await recoverInterrupted(services());
    expect(text(...STORY)).toBe(storyBefore);
    expect([existsSync(fileOf(...COLLECTION)), existsSync(fileOf("public", ...HERO.split("/")))]).toEqual([false, false]);
    const after = await harness.deps.services.publishes.get(record.id);
    expect(after?.note).toContain("content/brands/brand-z.json");
    expect(after?.note).not.toContain("collections/");
  });

  it("keeps the interrupted publish's changeset submitted, and a publish of it afterwards lands every file", async () => {
    const { record, id } = await interrupted();
    await recoverInterrupted(services());
    expect((await harness.deps.services.changesets.get(id))?.state).toBe("submitted");
    const again = await publishChangeset(services(), id, OWNER);
    expect(again.record).toMatchObject({ state: "applied", sequence: 1 });
    expect(again.record.id).not.toBe(record.id);
    expect(text(...STORY)).toContain("A changed story title");
    expect([existsSync(fileOf(...BRAND)), existsSync(fileOf(...COLLECTION)), existsSync(fileOf("public", ...HERO.split("/")))]).toEqual([true, true, true]);
    expect((await harness.deps.services.publishes.get(record.id))?.state).toBe("failed");
    expect((await readMarker(harness.deps.services.store.data))?.publish).toBe(again.record.id);
  });

  it("does nothing when no publish was left applying", async () => {
    expect(await recoverInterrupted(services())).toEqual([]);
  });

  it("runs first in every change under the lock: a revert of nothing still puts back the interrupted publish", async () => {
    const { record, storyBefore } = await interrupted();
    await expect(revertPublish(services(), "pub-0123456789abcdef01234567", OWNER)).rejects.toMatchObject({ code: "not_found" });
    expect(text(...STORY)).toBe(storyBefore);
    expect((await harness.deps.services.publishes.get(record.id))?.state).toBe("failed");
  });
});
