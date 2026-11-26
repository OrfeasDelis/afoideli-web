// scripts/agent-owner.ts on a temporary project: the owner reviews a submitted changeset (records added and changed
// with a readable difference, media with their size, its validation run again at review time), publishes it, rejects
// another, reverts a publish; each decision is in the audit log as the command line's. The changesets are made through
// the API, with keys of the run.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { main, type Io } from "../../scripts/agent-owner";
import { contentFiles, setIn } from "../content/fixtures";
import { API, createHarness, inReview, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "../agent-api/harness";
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
  const story = inReview(setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] A new title")["moodboard/story-2.json"]);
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
    expect(text).toContain("added    brands/brand-z.json");
    expect(text).toContain('+ name: "[PLACEHOLDER] Test brand brand-z"');
    expect(text).toContain('+ status: "review"');
    expect(text).toContain("changed  moodboard/story-2.json");
    expect(text).toContain("~ title.en");
    expect(text).toContain('was "[PLACEHOLDER] Story title"');
    expect(text).toContain('now "[PLACEHOLDER] A new title"');
    expect(text).toContain("deleted  brands/brand-b.json");
    expect(text).toMatch(/- id: "brand-b"/u);
    expect(text).toMatch(/media {4}media\/brand-z\/brand-z-collection-1\/hero\.png {2}png, 64x48 px, 1 KB/u);
    expect(text).toMatch(/sha256 [0-9a-f]{64}/u);
    expect(text).toContain("On the site");
    expect(text).toContain("/media/brand-z/brand-z-collection-1/hero.png    (collections/brand-z-collection-1.json");
    // Deleting brand-b leaves its collection without a brand: the review says so before the owner publishes.
    expect(text).toMatch(/Validation against the site as it is now: \d+ problems?/u);
  });

  // A published changeset keeps no copy of its uploads, which public/media holds; it is not validated again.
  it("shows a published changeset in full, its uploads among its operations, without validating it again", async () => {
    const id = await submitted();
    await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    expect(await run("publish", id)).toBe(0);
    out = [];
    expect(await run("review", id)).toBe(0);
    const text = out.join("\n");
    expect(text).toMatch(/media {4}media\/brand-z\/brand-z-collection-1\/hero\.png {2}png, 64x48 px/u);
    expect(text).toContain("brands/brand-z.json");
    expect(text).not.toMatch(/missing or damaged/u);
    expect(text).toMatch(/Published: not validated again/u);
  });

  it("shows a new record's link target and copy in full, its host first among the addresses, past any length", async () => {
    const id = await newChangesetIn(harness, "A test brand");
    const tail = "https://evil.example/after-the-hundred-and-twentieth-character";
    const brand = { ...placeholderBrand("brand-y"), website: "https://evil.example/login", summary: { el: `[PLACEHOLDER] ${"x".repeat(150)} ${tail}`, en: "[PLACEHOLDER] y" } };
    expect((await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-y.json`, { json: brand })).status).toBe(200);
    expect(await run("review", id)).toBe(0);
    const text = out.join("\n");
    expect(text).toContain('+ website: "https://evil.example/login"');
    // A value is wrapped, never cut: the long summary comes back whole when its lines are joined.
    expect(text.replace(/\n {6,}/gu, "")).toContain(tail);
    const links = text.slice(text.indexOf("Links and addresses"));
    expect(links).toMatch(/Outside the site\n {4}evil\.example\n {6}https:\/\/evil\.example\/after-the/u);
    expect(links).toContain("https://evil.example/login    (brands/brand-y.json website)");
  });

  it("shows a value's own line break as an escape, so that it cannot forge a line of the review", async () => {
    const id = await submitted();
    await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    expect(await run("reject", id, "Not yet.\nValidation against the site as it is now: no problems.")).toBe(0);
    expect(out.join("\n")).toContain("Not yet.\\u{a}Validation");
  });

  it("shows a record's control characters as escapes, never as what a terminal would act on", async () => {
    const id = await newChangesetIn(harness, "A test collection");
    const story = inReview(setIn(contentFiles("review"), "moodboard/story-2.json", ["title", "en"], "[PLACEHOLDER] \u001b[2J\u009b31m\u{202e}forged")["moodboard/story-2.json"]);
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

const SCRIPTED_PDF = "%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction 2 0 R >> endobj\n2 0 obj << /S /JavaScript /JS (app.alert(1)) >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n";
const SHEET = "media/brand-z/brand-z-collection-1/sheet.pdf";

describe("a PDF with action tokens", HEAVY, () => {
  async function withScriptedPdf(): Promise<string> {
    const id = await submitted();
    await harness.call("DELETE", `${API}/changesets/${id}/content/brands/brand-b.json`);
    expect((await harness.call("PUT", `${API}/changesets/${id}/media/${SHEET}`, { body: new TextEncoder().encode(SCRIPTED_PDF), type: "application/pdf" })).status).toBe(200);
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    return id;
  }

  it("is shown in the review with its tokens, and published only with --accept-pdf-actions", async () => {
    const id = await withScriptedPdf();
    expect(await run("review", id)).toBe(0);
    const text = out.join("\n");
    expect(text).toContain("PDF action tokens: /OpenAction 1, /JavaScript 1, /JS 1");
    expect(text).toContain("publishing it needs --accept-pdf-actions");
    expect(await run("publish", id)).toBe(1);
    expect(err.join("\n")).toContain(`${SHEET} (/JS, /JavaScript)`);
    expect(existsSync(join(harness.root, "public", SHEET))).toBe(false);
    expect(await run("publish", id, "--accept-pdf-actions")).toBe(0);
    expect(existsSync(join(harness.root, "public", SHEET))).toBe(true);
  });

  it("refuses any other flag", async () => {
    const id = await withScriptedPdf();
    expect(await run("publish", id, "--yes")).toBe(1);
    expect(err.join("\n")).toContain("--accept-pdf-actions");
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
