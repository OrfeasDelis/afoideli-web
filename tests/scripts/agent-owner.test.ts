// scripts/agent-owner.ts on a temporary project: the owner reviews a submitted changeset (records added and changed with a
// readable difference, media with their size, the validation now), publishes it, rejects another, reverts a publish; each
// decision is in the audit log as the command line's. The changesets are made through the API, with keys of the run.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main, type Io } from "../../scripts/agent-owner";
import { contentFiles, setIn } from "../content/fixtures";
import { API, createHarness, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "../agent-api/harness";
import { pngFile } from "../agent-api/media-files";

const HERO = "media/brand-z/brand-z-collection-1/hero.png";
/** Each test makes and publishes changesets through the API on disk: room for a machine busy with the whole suite. */
const HEAVY = { timeout: 20_000 };

let harness: Harness;
let out: string[];
let err: string[];
const io: Io = { out: (text) => out.push(text), err: (text) => err.push(text) };

beforeEach(async () => {
  harness = await createHarness();
  out = [];
  err = [];
});

afterEach(() => harness.cleanup());

const run = (...argv: string[]): Promise<number> => main(argv, { AGENT_DATA_DIR: join(harness.root, "data") }, io, harness.root);

async function submitted(): Promise<string> {
  const id = await newChangesetIn(harness, "A test collection");
  await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
  await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
  await harness.call("PUT", `${API}/changesets/${id}/content/collections/brand-z-collection-1.json`, {
    json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
  });
  const story = setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] A new title")["moodboard/story-2.json"];
  await harness.call("PUT", `${API}/changesets/${id}/content/moodboard/story-2.json`, { json: story });
  await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
  return id;
}

describe("npm run agent:review", HEAVY, () => {
  it("lists the changesets not yet decided and the latest publishes", async () => {
    const id = await submitted();
    expect(await run("review")).toBe(0);
    expect(out.join("\n")).toContain(`${id}  draft`);
    expect(out.join("\n")).toContain("Nothing was published yet.");
  });

  it("shows one changeset file by file, with a readable difference and its validation now", async () => {
    const id = await submitted();
    expect(await run("review", id)).toBe(0);
    const text = out.join("\n");
    expect(text).toContain(`added    brands/brand-z.json  name "[PLACEHOLDER] Test brand brand-z", status placeholder`);
    expect(text).toContain("changed  moodboard/story-2.json");
    expect(text).toContain('~ title.en: "[PLACEHOLDER] Story title" -> "[PLACEHOLDER] A new title"');
    expect(text).toContain("deleted  brands/brand-b.json");
    expect(text).toMatch(/media {4}media\/brand-z\/brand-z-collection-1\/hero\.png {2}png, 64x48 px, 1 KB/u);
    // Deleting brand-b leaves its collection without a brand: the review says so before the owner publishes.
    expect(text).toMatch(/Validation against the site as it is now: \d+ problems?/u);
  });

  it("shows a record's control characters as escapes, never as what a terminal would act on", async () => {
    const id = await newChangesetIn(harness, "A test collection");
    const story = setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] \u001b[2J\u009b31m\u{202e}forged")["moodboard/story-2.json"];
    await harness.call("PUT", `${API}/changesets/${id}/content/moodboard/story-2.json`, { json: story });
    expect(await run("review", id)).toBe(0);
    const text = out.join("\n");
    // JSON already writes the escape character as \u001b; the C1 control and the override are escaped on the way out.
    expect(text).toContain("[PLACEHOLDER] \\u001b[2J\\u{9b}31m\\u{202e}forged");
    expect(text).not.toMatch(/[\u001b\u009b\u{202e}]/u);
  });

  it("refuses an id of another form", async () => {
    expect(await run("review", "cs-1")).toBe(1);
    expect(err.join("\n")).toMatch(/changeset's id/u);
  });
});

describe("npm run agent:publish, agent:reject and agent:revert", HEAVY, () => {
  it("publishes a submitted changeset and writes the decision to the audit log as the command line's", async () => {
    const id = await submitted();
    await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    expect(await run("publish", id)).toBe(0);
    expect(out.join("\n")).toMatch(new RegExp(`Published ${id} as pub-[0-9a-f]{24} \\(marker 1\\)`, "u"));
    expect(existsSync(join(harness.root, "public", HERO))).toBe(true);
    const lines = readFileSync(join(harness.root, "data", "audit.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines.at(-1)).toMatchObject({ role: "owner", key: "cli", address: "local", method: "CLI", path: `agent:publish ${id}`, outcome: "ok", changeset: id });
  });

  it("refuses to publish a draft, saying why", async () => {
    const id = await submitted();
    expect(await run("publish", id)).toBe(1);
    expect(err.join("\n")).toMatch(/only a submitted changeset can be published/u);
  });

  it("rejects a submitted changeset with the reason the agent then reads", async () => {
    const id = await submitted();
    await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
    await harness.call("POST", `${API}/changesets/${id}/submit`);
    expect(await run("reject", id, "The", "photographs", "are", "not", "cleared.")).toBe(0);
    expect((await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset.decision.reason).toBe("The photographs are not cleared.");
    expect(await run("reject", id)).toBe(1);
  });

  it("reverts a publish", async () => {
    const id = await submitted();
    await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
    await harness.call("POST", `${API}/changesets/${id}/submit`);
    await run("publish", id);
    const publish = /as (pub-[0-9a-f]{24})/u.exec(out.join("\n"))?.[1] ?? "";
    expect(await run("revert", publish)).toBe(0);
    expect(existsSync(join(harness.root, "public", HERO))).toBe(false);
    expect(existsSync(join(harness.root, "content", "brands", "brand-z.json"))).toBe(false);
  });

  it("answers an unknown command with the usage", async () => {
    expect(await run("approve")).toBe(1);
    expect(err.join("\n")).toContain("usage: npm run agent:review");
  });
});
