// The owner's endpoints through the handler: publish, reject, the list of publishes, revert. The agent key is refused on
// each (403), and the refusal is in the audit log. A publish lands its files and moves the marker on; a replay is
// refused; a rejection's reason is the agent's to read; a revert takes the files away again.
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API, createHarness, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

let harness: Harness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(() => harness.cleanup());

const HERO = "media/brand-z/brand-z-collection-1/hero.png";
const fileOf = (...parts: string[]): string => join(harness.root, ...parts);
/** Each test makes and publishes changesets through the API on disk: room for a machine busy with the whole suite. */
const HEAVY = { timeout: 20_000 };

async function submitted(): Promise<string> {
  const id = await newChangesetIn(harness, "A test collection");
  await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
  await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
  await harness.call("PUT", `${API}/changesets/${id}/content/collections/brand-z-collection-1.json`, {
    json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
  });
  expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
  return id;
}

describe("the agent key on the owner's endpoints", HEAVY, () => {
  it("is refused with 403 on publish, reject, the list of publishes and revert, and each refusal of a change is logged", async () => {
    const id = await submitted();
    const replies = [
      await harness.call("POST", `${API}/changesets/${id}/publish`),
      await harness.call("POST", `${API}/changesets/${id}/reject`, { json: { reason: "no" } }),
      await harness.call("GET", `${API}/publishes`),
      await harness.call("POST", `${API}/publishes/pub-0123456789abcdef01234567/revert`),
    ];
    expect(replies.map((reply) => [reply.status, reply.body?.error?.code])).toEqual(Array.from({ length: 4 }, () => [403, "forbidden"]));
    expect(existsSync(fileOf("content", "brands", "brand-z.json"))).toBe(false);
    const lines = readFileSync(fileOf("data", "audit.jsonl"), "utf8").trim().split("\n").map((line) => JSON.parse(line) as Record<string, unknown>);
    expect(lines.filter((line) => line.outcome === "forbidden").map((line) => line.path)).toEqual([
      `${API}/changesets/${id}/publish`,
      `${API}/changesets/${id}/reject`,
      `${API}/publishes/pub-0123456789abcdef01234567/revert`,
    ]);
  });
});

describe("publishing a changeset with a PDF that carries action tokens", HEAVY, () => {
  it("is refused with pdf_actions naming the file, unless the owner sends acceptPdfActions", async () => {
    const id = await newChangesetIn(harness, "A document");
    const sheet = "media/brand-z/brand-z-collection-1/sheet.pdf";
    const bytes = new TextEncoder().encode("%PDF-1.4\n1 0 obj << /Type /Catalog /OpenAction << /S /Launch /F (x.exe) >> >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n");
    const put = await harness.call("PUT", `${API}/changesets/${id}/media/${sheet}`, { body: bytes, type: "application/pdf" });
    expect(put.body?.data.operation.actions).toEqual({ OpenAction: 1, Launch: 1 });
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    const refused = await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey });
    expect([refused.status, refused.body?.error?.code]).toEqual([422, "pdf_actions"]);
    expect(refused.body?.error?.message).toContain(`${sheet} (/Launch)`);
    expect(existsSync(fileOf("public", ...sheet.split("/")))).toBe(false);
    const accepted = await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey, json: { acceptPdfActions: true } });
    expect(accepted.status).toBe(200);
    expect(existsSync(fileOf("public", ...sheet.split("/")))).toBe(true);
  });
});

describe("publishing", HEAVY, () => {
  it("lands the files, moves the marker on and lists the publish; a replay is refused", async () => {
    const id = await submitted();
    const reply = await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey });
    expect(reply.status).toBe(200);
    const publish = reply.body?.data.publish;
    expect(publish).toMatchObject({ kind: "publish", changeset: id, state: "applied", sequence: 1, by: { role: "owner" } });
    expect(reply.body?.data.changeset.state).toBe("published");
    expect(existsSync(fileOf("public", HERO))).toBe(true);
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(true);
    expect(JSON.parse(readFileSync(fileOf("data", "publish-marker.json"), "utf8"))).toMatchObject({ sequence: 1, publish: publish.id });
    const listed = await harness.call("GET", `${API}/publishes`, { key: harness.ownerKey });
    expect(listed.body?.data.publishes.map((record: { id: string }) => record.id)).toEqual([publish.id]);
    const replay = await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey });
    expect(replay.status).toBe(409);
    expect(replay.body?.error?.code).toBe("not_submitted");
    const audit = readFileSync(fileOf("data", "audit.jsonl"), "utf8");
    expect(audit).toContain(`"publish":"${publish.id}"`);
  });

  it("refuses to publish a draft", async () => {
    const id = await newChangesetIn(harness);
    expect((await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey })).body?.error?.code).toBe("not_submitted");
  });
});

describe("rejecting", HEAVY, () => {
  it("gives the agent the owner's reason", async () => {
    const id = await submitted();
    const reply = await harness.call("POST", `${API}/changesets/${id}/reject`, { key: harness.ownerKey, json: { reason: "The photographs are not cleared yet." } });
    expect(reply.status).toBe(200);
    const seen = await harness.call("GET", `${API}/changesets/${id}`);
    expect(seen.body?.data.changeset).toMatchObject({ state: "rejected", decision: { kind: "rejected", reason: "The photographs are not cleared yet.", by: { role: "owner" } } });
    expect((await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey })).body?.error?.code).toBe("not_submitted");
  });

  it("needs a reason", async () => {
    const id = await submitted();
    expect((await harness.call("POST", `${API}/changesets/${id}/reject`, { key: harness.ownerKey, json: {} })).body?.error?.code).toBe("bad_request");
    expect((await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey, json: { acceptPdfActions: "yes" } })).body?.error?.code).toBe("bad_request");
    expect((await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey, json: { other: true } })).body?.error?.code).toBe("bad_request");
    expect((await harness.call("POST", `${API}/changesets/${id}/reject`, { key: harness.ownerKey, json: { reason: "x".repeat(2001) } })).body?.error?.code).toBe("bad_request");
    for (const reason of ["two\nlines", "a\u001b[2Jb", "a\u009bb", "a\u{202e}b", "a\tb"]) {
      expect((await harness.call("POST", `${API}/changesets/${id}/reject`, { key: harness.ownerKey, json: { reason } })).body?.error?.code).toBe("bad_request");
    }
  });
});

describe("reverting", HEAVY, () => {
  it("takes a publish's files away again and records the revert", async () => {
    const id = await submitted();
    const publish = (await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey })).body?.data.publish;
    const reply = await harness.call("POST", `${API}/publishes/${publish.id}/revert`, { key: harness.ownerKey });
    expect(reply.status).toBe(200);
    expect(reply.body?.data.publish).toMatchObject({ kind: "revert", reverts: publish.id, sequence: 2 });
    expect(existsSync(fileOf("content", "collections", "brand-z-collection-1.json"))).toBe(false);
    expect(existsSync(fileOf("public", HERO))).toBe(false);
    expect((await harness.call("GET", `${API}/content/collections/brand-z-collection-1.json`)).status).toBe(404);
    expect((await harness.call("POST", `${API}/publishes/${publish.id}/revert`, { key: harness.ownerKey })).body?.error?.code).toBe("conflict");
  });

  it("refuses a publish id of another form", async () => {
    expect((await harness.call("POST", `${API}/publishes/cs-0123456789abcdef01234567/revert`, { key: harness.ownerKey })).body?.error?.code).toBe("invalid_id");
  });
});
