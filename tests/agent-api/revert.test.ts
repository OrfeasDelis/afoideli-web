// lib/agent-api/publish.ts, reverting and rolling back: a revert undoes a publish from its backup only when every file is
// still as the publish left it and the site would pass its content check afterwards; it is a publish of its own, which
// can be reverted in turn. A roll-back (npm run serve's) undoes every publish after a sequence number, newest first.
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishServices } from "@/lib/agent-api/actions/context";
import type { Actor } from "@/lib/agent-api/changeset-model";
import { readMarker } from "@/lib/agent-api/marker";
import { publishChangeset, revertPublish, rollBackAfter } from "@/lib/agent-api/publish";
import type { AgentApiError } from "@/lib/agent-api/errors";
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
const svc = () => publishServices(harness.deps.services);

async function publishOf(note: string, files: Readonly<Record<string, unknown>>, media: Readonly<Record<string, Uint8Array>> = {}) {
  const id = await newChangesetIn(harness, note);
  for (const [path, bytes] of Object.entries(media)) await harness.call("PUT", `${API}/changesets/${id}/media/${path}`, { body: bytes, type: "image/png" });
  for (const [path, json] of Object.entries(files)) {
    if (json === null) await harness.call("DELETE", `${API}/changesets/${id}/content/${path}`);
    else await harness.call("PUT", `${API}/changesets/${id}/content/${path}`, { json });
  }
  const submitted = await harness.call("POST", `${API}/changesets/${id}/submit`);
  if (submitted.status !== 200) throw new Error(`submit failed: ${submitted.text}`);
  return (await publishChangeset(svc(), id, OWNER)).record;
}

const story = (title: string) => inReview(setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], `[PLACEHOLDER] ${title}`)["moodboard/story-2.json"]);
const collection = () => placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 });

/** Each test makes several publishes through the API on disk: room for a machine busy with the whole suite. */
const HEAVY = { timeout: 20_000 };

describe("revertPublish", HEAVY, () => {
  it("removes what a publish added and puts back what it replaced or deleted", async () => {
    const storyBefore = text("content", "moodboard", "story-2.json");
    const storyOne = text("content", "moodboard", "story-1.json");
    const published = await publishOf(
      "add, replace, delete",
      { "brands/brand-z.json": placeholderBrand("brand-z"), "collections/brand-z-collection-1.json": collection(), "moodboard/story-2.json": story("Changed") },
      { [HERO]: pngFile(64, 48) },
    );
    const deleted = await publishOf("delete a story", { "moodboard/story-1.json": null, "moodboard/story-2.json": null });
    expect(existsSync(fileOf("content", "moodboard", "story-1.json"))).toBe(false);
    await revertPublish(svc(), deleted.id, OWNER);
    expect(text("content", "moodboard", "story-1.json")).toBe(storyOne);
    const revert = await revertPublish(svc(), published.id, OWNER);
    expect(revert).toMatchObject({ kind: "revert", reverts: published.id, state: "applied", sequence: 4 });
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(false);
    expect(existsSync(fileOf("public", HERO))).toBe(false);
    expect(text("content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(await harness.deps.services.publishes.get(published.id)).toMatchObject({ state: "reverted", revertedBy: revert.id });
    expect((await readMarker(harness.deps.services.store.data))?.sequence).toBe(4);
  });

  it("refuses to revert a publish whose files a later publish changed, until the later one is reverted", async () => {
    const first = await publishOf("first", { "moodboard/story-2.json": story("First") });
    const second = await publishOf("second", { "moodboard/story-2.json": story("Second") });
    await expect(revertPublish(svc(), first.id, OWNER)).rejects.toMatchObject({ code: "changed_since" });
    expect(text("content", "moodboard", "story-2.json")).toContain("Second");
    await revertPublish(svc(), second.id, OWNER);
    await revertPublish(svc(), first.id, OWNER);
    expect(text("content", "moodboard", "story-2.json")).not.toContain("First");
  });

  it("refuses a revert that would leave the site with problems, and changes nothing", async () => {
    const brand = await publishOf("the brand", { "brands/brand-z.json": placeholderBrand("brand-z") });
    await publishOf("its collection", { "collections/brand-z-collection-1.json": collection() }, { [HERO]: pngFile(64, 48) });
    await expect(revertPublish(svc(), brand.id, OWNER)).rejects.toMatchObject({ code: "invalid_changeset" });
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(true);
  });

  it("reverts a revert, which applies the publish again", async () => {
    const published = await publishOf("the brand", { "brands/brand-z.json": placeholderBrand("brand-z") });
    const revert = await revertPublish(svc(), published.id, OWNER);
    await revertPublish(svc(), revert.id, OWNER);
    expect(JSON.parse(text("content", "brands", "brand-z.json"))).toEqual(placeholderBrand("brand-z"));
  });

  it("refuses to revert twice, and answers not found for a publish there is none of", async () => {
    const published = await publishOf("the brand", { "brands/brand-z.json": placeholderBrand("brand-z") });
    await revertPublish(svc(), published.id, OWNER);
    await expect(revertPublish(svc(), published.id, OWNER)).rejects.toMatchObject({ code: "conflict" });
    await expect(revertPublish(svc(), "pub-ffffffffffffffffffffffff", OWNER)).rejects.toMatchObject({ code: "not_found" });
  });

  it("refuses a revert that would take away a photograph a later record still names, and changes nothing", async () => {
    await publishOf("the brand", { "brands/brand-z.json": placeholderBrand("brand-z") });
    const photo = await publishOf("a collection and its photograph", { "collections/brand-z-collection-1.json": collection() }, { [HERO]: pngFile(64, 48) });
    const second = placeholderCollection("brand-z-collection-2", "brand-z", { src: `/${HERO}`, width: 64, height: 48 });
    await publishOf("a second collection with the same photograph", { "collections/brand-z-collection-2.json": second });
    const refusal = await revertPublish(svc(), photo.id, OWNER).catch((error: unknown) => error);
    expect(refusal).toMatchObject({ code: "invalid_changeset" });
    expect((refusal as AgentApiError).problems).toContainEqual(expect.objectContaining({ file: "collections/brand-z-collection-2.json", rule: "rule-4" }));
    expect([existsSync(fileOf("public", HERO)), existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))]).toEqual([true, true]);
    expect((await harness.deps.services.publishes.get(photo.id))?.state).toBe("applied");
  });

  it.each([
    ["lost", (file: string) => rmSync(file)],
    ["damaged", (file: string) => writeFileSync(file, "not the story")],
  ])("refuses a revert whose backup %s a file it holds a record of, and changes nothing", async (_label, spoil) => {
    const published = await publishOf("a story", { "moodboard/story-2.json": story("Changed") });
    spoil(fileOf("data", "backups", published.id, "files", "content", "moodboard", "story-2.json"));
    await expect(revertPublish(svc(), published.id, OWNER)).rejects.toMatchObject({ code: "internal_error", message: expect.stringMatching(/backup of publish .* is missing a file or holds a damaged one/u) });
    expect(text("content", "moodboard", "story-2.json")).toContain("Changed");
    expect((await harness.deps.services.publishes.get(published.id))?.state).toBe("applied");
  });
});

describe("rollBackAfter", HEAVY, () => {
  it("undoes every publish after a sequence number, newest first, and rejects their changesets with the reason", async () => {
    const storyBefore = text("content", "moodboard", "story-2.json");
    const first = await publishOf("first", { "brands/brand-z.json": placeholderBrand("brand-z") });
    const second = await publishOf("second", { "moodboard/story-2.json": story("Second") });
    const third = await publishOf("third", { "collections/brand-z-collection-1.json": collection() }, { [HERO]: pngFile(64, 48) });
    const rolled = await rollBackAfter(svc(), first.sequence ?? 0, "the new server answered 500 on /collections/brand-z-collection-1");
    expect(rolled.map((record) => record.id)).toEqual([third.id, second.id]);
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(false);
    expect(existsSync(fileOf("public", HERO))).toBe(false);
    expect(text("content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(true);
    expect(await harness.deps.services.publishes.get(third.id)).toMatchObject({ state: "rolled-back", note: expect.stringMatching(/answered 500/u) });
    const changeset = await harness.deps.services.changesets.get(third.changeset ?? "");
    expect(changeset).toMatchObject({ state: "rejected", decision: { kind: "rejected", by: { key: "supervisor" }, reason: expect.stringMatching(/answered 500/u) } });
  });

  it("brings back a publish whose revert it rolls back", async () => {
    const published = await publishOf("the brand", { "brands/brand-z.json": placeholderBrand("brand-z") });
    await revertPublish(svc(), published.id, OWNER);
    await rollBackAfter(svc(), published.sequence ?? 0, "the new server did not start");
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(true);
    expect(await harness.deps.services.publishes.get(published.id)).toMatchObject({ state: "applied", revertedBy: null });
  });

  it("does nothing when nothing was published after the sequence", async () => {
    const published = await publishOf("the brand", { "brands/brand-z.json": placeholderBrand("brand-z") });
    expect(await rollBackAfter(svc(), published.sequence ?? 0, "nothing")).toEqual([]);
  });

  it("records a publish it could not put back as rolled back, saying that the backup holds its files, and still rejects its changeset", async () => {
    const storyBefore = text("content", "moodboard", "story-2.json");
    const published = await publishOf("a story", { "moodboard/story-2.json": story("Changed") });
    const { store } = harness.deps.services;
    const full = { ...store, content: { ...store.content, write: async () => Promise.reject(Object.assign(new Error("ENOSPC: no space left on device"), { code: "ENOSPC" })) } };
    const [rolled] = await rollBackAfter(publishServices({ ...harness.deps.services, store: full }), 0, "the new server did not start");
    expect(rolled).toMatchObject({ id: published.id, state: "rolled-back", note: "the new server did not start; putting its files back failed: the backup holds them" });
    expect(text("content", "moodboard", "story-2.json")).toContain("Changed");
    expect(text("data", "backups", published.id, "files", "content", "moodboard", "story-2.json")).toBe(storyBefore);
    expect(await harness.deps.services.changesets.get(published.changeset ?? "")).toMatchObject({ state: "rejected", decision: { reason: "the new server did not start" } });
  });

  it("names the file a publish's backup lost when putting it back stops there, says what is left, and still rejects its changeset", async () => {
    const changed = (path: string) => inReview(setIn(contentFiles("review"), path, ["title", "en"], `[PLACEHOLDER] ${path} changed`)[path]);
    const one = "moodboard/story-1.json";
    const two = "moodboard/story-2.json";
    const published = await publishOf("two stories, then a brand", { [one]: changed(one), [two]: changed(two), "brands/brand-z.json": placeholderBrand("brand-z") });
    rmSync(fileOf("data", "backups", published.id, "files", "content", two));
    const [rolled] = await rollBackAfter(svc(), 0, "the new server did not start");
    expect(rolled).toMatchObject({ id: published.id, state: "rolled-back" });
    expect(rolled?.note).toMatch(
      /^the new server did not start; putting its files back failed: the backup in the data folder misses content\/moodboard\/story-2\.json, so putting back stopped there, leaving that file and those listed before it in this record as the publish wrote them/u,
    );
    expect(rolled?.note).not.toMatch(/holds them/u);
    // As the note says: the brand, after story-2, is gone; story-2 and story-1 before it are as the publish wrote them.
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
    expect([text("content", two), text("content", one)]).toEqual([expect.stringContaining(`${two} changed`), expect.stringContaining(`${one} changed`)]);
    expect(await harness.deps.services.changesets.get(published.changeset ?? "")).toMatchObject({ state: "rejected", decision: { reason: "the new server did not start" } });
  });
});
