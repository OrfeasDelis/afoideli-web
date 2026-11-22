// lib/agent-api/actions/changesets.ts and operations.ts through the handler: a changeset is made, filled with records
// checked by the site's own schemas, validated by the site's own checkContent, submitted only when it passes, read-only
// for the agent afterwards, and discarded only as a draft. Bodies are refused by their limits while they are read.
import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { MAX_JSON_BODY_BYTES, MAX_OPEN_CHANGESETS } from "@/lib/agent-api/limits";
import { contentFiles } from "../content/fixtures";
import { API, createHarness, EXISTING_PHOTO, inReview, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

let harness: Harness;
let id = "";

beforeEach(async () => {
  harness = await createHarness();
  id = await newChangesetIn(harness);
});

afterEach(() => harness.cleanup());

const content = (path: string): string => `${API}/changesets/${id}/content/${path}`;
const PHOTO = { src: `/${EXISTING_PHOTO}`, width: 40, height: 30 };

describe("POST /changesets", () => {
  it("makes a draft with its note, trimmed, and who made it", async () => {
    const reply = await harness.call("POST", `${API}/changesets`, { json: { note: "  Upload the test collection  " } });
    expect(reply.status).toBe(201);
    expect(reply.body?.data.changeset).toMatchObject({ note: "Upload the test collection", state: "draft", operations: [], createdBy: { role: "agent" } });
    expect(reply.body?.data.changeset.id).toMatch(/^cs-[0-9a-f]{24}$/u);
  });

  it.each([
    ["no note", {}],
    ["an empty note", { note: "  " }],
    ["a note that is not text", { note: 3 }],
    ["a note too long", { note: "x".repeat(501) }],
    ["a note of two lines", { note: "one\ntwo" }],
    ["a note of nothing but a zero-width space", { note: "\u{200b}" }],
    ["a note with a line separator", { note: "one\u{2028}two" }],
    ["a note with an escape sequence", { note: "a\u001b[2Jb" }],
    ["a note with a C1 control", { note: "a\u009bb" }],
    ["a note with a right-to-left override", { note: "a\u{202e}b" }],
    ["an unknown field", { note: "ok", state: "submitted" }],
    ["a list", ["note"]],
  ])("refuses %s", async (_label, json) => {
    expect((await harness.call("POST", `${API}/changesets`, { json })).body?.error?.code).toBe("bad_request");
  });

  it("refuses a body that is not sent as JSON", async () => {
    const reply = await harness.call("POST", `${API}/changesets`, { body: JSON.stringify({ note: "x" }), type: "text/plain" });
    expect(reply.status).toBe(415);
    expect((await harness.call("POST", `${API}/changesets`, { body: JSON.stringify({ note: "x" }) })).status).toBe(415);
  });

  it("keeps at most the limit of open changesets", async () => {
    for (let i = 1; i < MAX_OPEN_CHANGESETS; i += 1) await newChangesetIn(harness);
    expect((await harness.call("POST", `${API}/changesets`, { json: { note: "one too many" } })).body?.error?.code).toBe("limit_exceeded");
  });
});

describe("reading changesets", () => {
  it("lists them and reads one", async () => {
    expect((await harness.call("GET", `${API}/changesets`)).body?.data.changesets).toEqual([expect.objectContaining({ id, state: "draft", operations: 0, validation: null })]);
    expect((await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset.id).toBe(id);
  });

  it("answers 404 for an id it does not hold and 400 for an id of another form", async () => {
    expect((await harness.call("GET", `${API}/changesets/cs-ffffffffffffffffffffffff`)).status).toBe(404);
    for (const other of ["cs-1", "CS-0123456789ABCDEF01234567", "..%2Fdata", "x"]) {
      expect((await harness.call("GET", `${API}/changesets/${other}`)).body?.error?.code).toBe("invalid_id");
    }
  });
});

describe("PUT content/<path>", () => {
  it("keeps a record that passes its schema, made against the published file (none for a new one)", async () => {
    const reply = await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    expect(reply.status).toBe(200);
    expect(reply.body?.data.operation).toMatchObject({ kind: "put-content", path: "brands/brand-z.json", base: null });
    const replaced = await harness.call("PUT", content("brands/brand-b.json"), { json: inReview(contentFiles("review")["brands/brand-b.json"]) });
    expect(replaced.body?.data.operation.base).toMatch(/^[0-9a-f]{64}$/u);
  });

  it("refuses a record that fails its schema, naming each field", async () => {
    const reply = await harness.call("PUT", content("brands/brand-z.json"), { json: { ...placeholderBrand("brand-z"), slogan: "x", status: "live" } });
    expect(reply.status).toBe(422);
    expect(reply.body?.error?.code).toBe("invalid_record");
    expect(reply.body?.error?.problems).toContainEqual({ file: "brands/brand-z.json", path: "slogan", rule: "schema", message: "unknown key" });
  });

  it.each(["//evil.example/", "/\\evil.example/", "https://evil.example/"])("refuses a redirect to %s through the redirects schema", async (to) => {
    const reply = await harness.call("PUT", content("site/redirects.json"), { json: [{ from: "/old", to }] });
    expect(reply.status).toBe(422);
    expect(reply.body?.error?.problems?.[0]).toMatchObject({ file: "site/redirects.json", path: "[0].to", rule: "schema" });
  });

  it("refuses text that is not JSON, or not UTF-8", async () => {
    expect((await harness.call("PUT", content("brands/brand-z.json"), { body: "{ id: 1 }", type: "application/json" })).body?.error?.code).toBe("invalid_json");
    expect((await harness.call("PUT", content("brands/brand-z.json"), { body: Uint8Array.from([0x7b, 0xff, 0x7d]), type: "application/json" })).body?.error?.code).toBe(
      "invalid_json",
    );
    expect((await harness.call("PUT", content("brands/brand-z.json"), { body: "{}", type: "application/json; charset=latin1" })).status).toBe(415);
  });

  it("refuses a body over 1 MB by its Content-Length, before reading it", async () => {
    const reply = await harness.call("PUT", content("brands/brand-z.json"), { body: "{}", type: "application/json", headers: { "content-length": String(MAX_JSON_BODY_BYTES + 1) } });
    expect(reply.status).toBe(413);
  });

  it("refuses a body over 1 MB without a Content-Length as soon as it runs past the limit", async () => {
    let pulled = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulled += 1;
        if (pulled > 64) controller.close();
        else controller.enqueue(new Uint8Array(64 * 1024).fill(0x20));
      },
    });
    const reply = await harness.call("PUT", content("brands/brand-z.json"), { body: stream, type: "application/json" });
    expect(reply.status).toBe(413);
    expect(pulled).toBeLessThan(64);
  });

  it("refuses a path outside the rules", async () => {
    for (const path of ["brands/Brand-Z.json", "brands%2Fbrand-z.json", "media/a.json", "pages/blog.json", "brands/con.json"]) {
      expect((await harness.call("PUT", content(path), { json: {} })).body?.error?.code).toBe("invalid_path");
    }
  });
});

describe("DELETE content/<path>", () => {
  it("drops a draft's put on the path", async () => {
    await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    const reply = await harness.call("DELETE", content("brands/brand-z.json"));
    expect(reply.body?.data).toMatchObject({ removed: "brands/brand-z.json" });
    expect(reply.body?.data.changeset.operations).toEqual([]);
  });

  it("records the deletion of a published file, made against its digest", async () => {
    const reply = await harness.call("DELETE", content("moodboard/story-2.json"));
    expect(reply.body?.data.operation).toMatchObject({ kind: "delete-content", path: "moodboard/story-2.json", base: expect.stringMatching(/^[0-9a-f]{64}$/u) });
  });

  it("refuses to delete a required file, and answers 404 for a file there is nothing of", async () => {
    expect((await harness.call("DELETE", content("pages/home.json"))).body?.error?.code).toBe("required_file");
    expect((await harness.call("DELETE", content("site/settings.json"))).body?.error?.code).toBe("required_file");
    expect((await harness.call("DELETE", content("brands/brand-z.json"))).body?.error?.code).toBe("not_found");
  });
});

describe("validating and submitting", () => {
  it("returns the problems the site's own checks find, and keeps them with the draft", async () => {
    await harness.call("PUT", content("collections/brand-z-collection-1.json"), { json: placeholderCollection("brand-z-collection-1", "brand-z", PHOTO) });
    const reply = await harness.call("POST", `${API}/changesets/${id}/validate`);
    expect(reply.status).toBe(200);
    expect(reply.body?.data.ok).toBe(false);
    expect(reply.body?.data.problems.some((problem: { file: string; message: string }) => problem.file === "collections/brand-z-collection-1.json" && problem.message.includes("brand-z"))).toBe(true);
    expect((await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset.validation.ok).toBe(false);
  });

  it("reports a record that names a photograph that is nowhere", async () => {
    await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    await harness.call("PUT", content("collections/brand-z-collection-1.json"), {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: "/media/brand-z/brand-z-collection-1/hero.png", width: 40, height: 30 }),
    });
    const problems = (await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data.problems;
    expect(problems).toContainEqual(expect.objectContaining({ file: "collections/brand-z-collection-1.json", path: "media.card.src", rule: "rule-4" }));
  });

  it("submits only a changeset that passes, which is read-only afterwards", async () => {
    await harness.call("PUT", content("collections/brand-z-collection-1.json"), { json: placeholderCollection("brand-z-collection-1", "brand-z", PHOTO) });
    const refused = await harness.call("POST", `${API}/changesets/${id}/submit`);
    expect(refused.status).toBe(422);
    expect(refused.body?.error?.code).toBe("invalid_changeset");
    expect(refused.body?.error?.problems?.length).toBeGreaterThan(0);
    await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    const submitted = await harness.call("POST", `${API}/changesets/${id}/submit`);
    expect(submitted.status).toBe(200);
    expect(submitted.body?.data.changeset).toMatchObject({ state: "submitted", validation: { ok: true, problems: [] } });
    expect((await harness.call("PUT", content("brands/brand-y.json"), { json: placeholderBrand("brand-y") })).body?.error?.code).toBe("not_draft");
    expect((await harness.call("DELETE", content("brands/brand-z.json"))).body?.error?.code).toBe("not_draft");
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).body?.error?.code).toBe("not_draft");
    expect((await harness.call("DELETE", `${API}/changesets/${id}`)).body?.error?.code).toBe("not_draft");
  });

  it("validates a submitted changeset against the site as it is now, leaving the stored changeset as it was submitted", async () => {
    await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    const submitted = (await harness.call("POST", `${API}/changesets/${id}/submit`)).body?.data.changeset;
    harness.clock.advance(60_000);
    // Meanwhile the site moved on: a brand of the same slug was published.
    writeFileSync(join(harness.root, "content", "brands", "brand-y.json"), JSON.stringify({ ...placeholderBrand("brand-y"), slug: "brand-z" }));
    const reply = await harness.call("POST", `${API}/changesets/${id}/validate`);
    expect(reply.body?.data).toMatchObject({ ok: false, changeset: { state: "submitted" } });
    expect(reply.body?.data.problems).toContainEqual(expect.objectContaining({ rule: "rule-1" }));
    expect((await harness.call("GET", `${API}/changesets/${id}`)).body?.data.changeset).toEqual(submitted);
  });

  it("names a photograph whose stored copy was damaged since it was uploaded", async () => {
    const hero = "media/brand-z/brand-z-collection-1/hero.png";
    await harness.call("PUT", `${API}/changesets/${id}/media/${hero}`, { body: pngFile(64, 48), type: "image/png" });
    writeFileSync(join(harness.root, "data", "changesets", id, "files", ...hero.split("/")), "not the photograph");
    const problems = (await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data.problems;
    expect(problems).toContainEqual(expect.objectContaining({ file: hero, rule: "file", message: expect.stringMatching(/missing or damaged: put it again/u) }));
  });

  it("refuses to submit an empty changeset", async () => {
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).body?.error?.code).toBe("invalid_changeset");
  });

  it("takes no body on validate and submit", async () => {
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`, { json: {} })).status).toBe(200);
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`, { json: { force: true } })).body?.error?.code).toBe("unexpected_body");
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`, { body: "go", type: "text/plain" })).body?.error?.code).toBe("unexpected_body");
  });
});

describe("DELETE /changesets/<id>", () => {
  it("discards a draft and its files", async () => {
    await harness.call("PUT", content("brands/brand-z.json"), { json: placeholderBrand("brand-z") });
    expect((await harness.call("DELETE", `${API}/changesets/${id}`)).body?.data).toEqual({ id, discarded: true });
    expect(existsSync(join(harness.root, "data", "changesets", id))).toBe(false);
    expect((await harness.call("GET", `${API}/changesets/${id}`)).status).toBe(404);
  });
});
