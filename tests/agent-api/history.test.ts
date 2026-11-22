// The agent API's history (CD-09, the owner's answer: keep the history, page the lists, drop the extra copies of
// published uploads). Every changeset and every publish is kept; GET /changesets and GET /publishes answer a page of the
// newest, with the address of the next page; a published changeset keeps no copy of the photographs and documents it
// put, since public/media holds them, and keeps its records' copies, which the owner's review of it reads.
import { existsSync, mkdirSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { publishServices } from "@/lib/agent-api/actions/context";
import { newChangeset, published, submitted, withOperation, withValidation, type Actor } from "@/lib/agent-api/changeset-model";
import { dropPublishedUploads } from "@/lib/agent-api/history";
import { publishChangeset } from "@/lib/agent-api/publish";
import { HISTORY_PAGE } from "@/lib/agent-api/limits";
import type { PublishRecord } from "@/lib/agent-api/publish-record";
import { publishRepo } from "@/lib/agent-api/publish-record";
import { API, createHarness, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

const AGENT: Actor = { role: "agent", key: "0123abcd" };
const OWNER: Actor = { role: "owner", key: "cli" };
const HERO = "media/brand-z/brand-z-collection-1/hero.png";
const hex = (n: number): string => n.toString(16).padStart(24, "0");
const at = (n: number): string => new Date(Date.UTC(2026, 10, 1) + n * 60_000).toISOString();

let harness: Harness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(() => harness.cleanup());

const services = () => harness.deps.services;

/** `count` changesets, each published, made a minute apart: the oldest is cs-…1. */
async function history(count: number): Promise<string[]> {
  const ids: string[] = [];
  for (let n = 1; n <= count; n += 1) {
    const id = `cs-${hex(n)}`;
    const drafted = withOperation(newChangeset(id, `upload ${n}`, AGENT, at(n)), { kind: "delete-content", path: "brands/brand-x.json", base: "a".repeat(64), at: at(n) });
    const made = submitted(withValidation(drafted, [], at(n)), at(n));
    await services().changesets.save(published(made, `pub-${hex(n)}`, OWNER, at(n)));
    ids.push(id);
  }
  return ids;
}

function publishRecord(n: number): PublishRecord {
  return { id: `pub-${hex(n)}`, kind: "publish", changeset: `cs-${hex(n)}`, reverts: null, at: at(n), by: OWNER, state: "applied", sequence: n, files: [], revertedBy: null, note: null };
}

describe("GET /changesets", { timeout: 20_000 }, () => {
  it(`answers the ${HISTORY_PAGE} newest first, and the address of the next page, until there is none`, async () => {
    const ids = await history(HISTORY_PAGE * 2 + 20);
    const newest = [...ids].reverse();
    const first = await harness.call("GET", `${API}/changesets`);
    expect(first.status).toBe(200);
    expect(first.body?.data.changesets.map((one: { id: string }) => one.id)).toEqual(newest.slice(0, HISTORY_PAGE));
    expect(first.body?.data.changesets[0]).toEqual({
      id: newest[0],
      note: `upload ${ids.length}`,
      state: "published",
      createdAt: at(ids.length),
      updatedAt: at(ids.length),
      operations: 1,
      validation: { at: at(ids.length), ok: true, problems: 0 },
      decision: { kind: "published", at: at(ids.length), by: OWNER, reason: null, publish: `pub-${hex(ids.length)}` },
    });
    expect(first.body?.data.next).toBe(`${API}/changesets/before/${newest[HISTORY_PAGE - 1]}`);
    const second = await harness.call("GET", first.body?.data.next as string);
    expect(second.body?.data.changesets.map((one: { id: string }) => one.id)).toEqual(newest.slice(HISTORY_PAGE, HISTORY_PAGE * 2));
    const third = await harness.call("GET", second.body?.data.next as string);
    expect(third.body?.data.changesets.map((one: { id: string }) => one.id)).toEqual(newest.slice(HISTORY_PAGE * 2));
    expect(third.body?.data.next).toBeNull();
  });

  it("answers one page and no next one for a short history, and none for an empty one", async () => {
    expect((await harness.call("GET", `${API}/changesets`)).body?.data).toEqual({ changesets: [], next: null });
    const id = await newChangesetIn(harness);
    const reply = await harness.call("GET", `${API}/changesets`);
    expect(reply.body?.data.changesets.map((one: { id: string }) => one.id)).toEqual([id]);
    expect(reply.body?.data.next).toBeNull();
  });

  it("answers 404 for a page after a changeset there is none of, and 400 for what is no id", async () => {
    await history(3);
    expect((await harness.call("GET", `${API}/changesets/before/cs-${"f".repeat(24)}`)).body?.error?.code).toBe("not_found");
    expect((await harness.call("GET", `${API}/changesets/before/nothing`)).body?.error?.code).toBe("invalid_id");
    expect((await harness.call("GET", `${API}/changesets?before=cs-${hex(2)}`)).body?.error?.code).toBe("query_not_allowed");
  });
});

describe("GET /publishes", { timeout: 20_000 }, () => {
  it(`answers the owner the ${HISTORY_PAGE} newest publishes and reverts, whole, and the address of the next page`, async () => {
    for (let n = 1; n <= HISTORY_PAGE + 5; n += 1) await services().publishes.save(publishRecord(n));
    const first = await harness.call("GET", `${API}/publishes`, { key: harness.ownerKey });
    expect(first.body?.data.publishes).toHaveLength(HISTORY_PAGE);
    expect(first.body?.data.publishes[0]).toEqual(publishRecord(HISTORY_PAGE + 5));
    expect(first.body?.data.next).toBe(`${API}/publishes/before/pub-${hex(6)}`);
    const second = await harness.call("GET", first.body?.data.next as string, { key: harness.ownerKey });
    expect(second.body?.data.publishes.map((one: { id: string }) => one.id)).toEqual([5, 4, 3, 2, 1].map((n) => `pub-${hex(n)}`));
    expect(second.body?.data.next).toBeNull();
  });

  it("answers 404 for a page after a publish there is none of, saying where to start again", async () => {
    await services().publishes.save(publishRecord(1));
    const reply = await harness.call("GET", `${API}/publishes/before/pub-${"f".repeat(24)}`, { key: harness.ownerKey });
    expect(reply.status).toBe(404);
    expect(reply.body?.error).toMatchObject({ code: "not_found", message: `the list holds no publish pub-${"f".repeat(24)}: start again from GET /publishes` });
  });

  it("is the owner's: the agent key is refused on both addresses", async () => {
    await services().publishes.save(publishRecord(1));
    expect((await harness.call("GET", `${API}/publishes`)).status).toBe(403);
    expect((await harness.call("GET", `${API}/publishes/before/pub-${hex(1)}`)).status).toBe(403);
  });

  it("reads each publish record once, then only those that changed", async () => {
    const reads: string[] = [];
    const data = services().store.data;
    const repo = publishRepo({ ...data, read: async (path) => {
      reads.push(path);
      return data.read(path);
    } });
    for (let n = 1; n <= 3; n += 1) await repo.save(publishRecord(n));
    expect((await repo.summaries()).map((one) => one.id)).toEqual([1, 2, 3].map((n) => `pub-${hex(n)}`));
    expect(reads).toHaveLength(3);
    reads.length = 0;
    await repo.summaries();
    expect(reads).toEqual([]);
    await repo.save({ ...publishRecord(2), state: "reverted", revertedBy: `pub-${hex(3)}` });
    expect((await repo.summaries()).map((one) => one.state)).toEqual(["applied", "reverted", "applied"]);
    expect(reads).toEqual([`backups/pub-${hex(2)}/publish.json`]);
  });
});

describe("the copies of a published changeset's uploads", { timeout: 20_000 }, () => {
  const filesOf = (id: string): string => join(harness.root, "data", "changesets", id, "files");

  async function submittedUpload(): Promise<string> {
    const id = await newChangesetIn(harness, "A test collection");
    await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
    await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
    await harness.call("PUT", `${API}/changesets/${id}/content/collections/brand-z-collection-1.json`, {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
    });
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);
    return id;
  }

  it("go once the changeset is published: public/media holds the files; the records' copies stay", async () => {
    const id = await submittedUpload();
    expect(existsSync(join(filesOf(id), HERO))).toBe(true);
    expect((await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey })).status).toBe(200);
    expect(existsSync(join(harness.root, "public", HERO))).toBe(true);
    expect(existsSync(join(filesOf(id), "media"))).toBe(false);
    expect(readdirSync(join(filesOf(id), "collections"))).toEqual(["brand-z-collection-1.json"]);
    const seen = await harness.call("GET", `${API}/changesets/${id}`);
    expect(seen.body?.data.changeset.operations.map((one: { path: string }) => one.path)).toContain(HERO);
  });

  it("stay while the changeset waits, and after a publish that failed, so that it can be published again", async () => {
    const id = await submittedUpload();
    const broken = { ...services().store, content: { ...services().store.content, write: () => Promise.reject(new Error("disk full")) } };
    await expect(publishChangeset(publishServices({ ...services(), store: broken }), id, OWNER)).rejects.toThrow();
    expect(existsSync(join(filesOf(id), HERO))).toBe(true);
  });

  it("left by a publish made before this change go when npm run serve sweeps, and only a published changeset's", async () => {
    const waiting = await submittedUpload();
    const [old] = await history(1);
    await services().changesets.writeFile(old ?? "", HERO, pngFile(8, 8));
    await services().changesets.writeFile(old ?? "", "collections/brand-z-collection-1.json", Buffer.from("{}\n"));
    mkdirSync(join(filesOf(old ?? ""), "media", "empty"), { recursive: true });
    expect(await dropPublishedUploads(publishServices(services()))).toEqual([old]);
    expect(existsSync(join(filesOf(old ?? ""), "media"))).toBe(false);
    expect(existsSync(join(filesOf(old ?? ""), "collections"))).toBe(true);
    expect(existsSync(join(filesOf(waiting), HERO))).toBe(true);
    expect(await dropPublishedUploads(publishServices(services()))).toEqual([]);
  });
});
