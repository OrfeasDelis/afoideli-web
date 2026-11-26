// The agent API on the layout the deployment outline gives the owner's server (docs/history/round-17/readiness.md, step 3): a
// release whose content/ and public/media are links into a shared folder beside it, which also holds the data folder.
// An upload, its validation, its publish and its revert all work there, writing into the shared folder; a link inside
// the shared media folder still carries nothing anywhere (lib/agent-api/store/fs-store.ts).
import { existsSync, readFileSync, symlinkSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API, createHarness, EXISTING_PHOTO, newChangesetIn, placeholderBrand, placeholderCollection, type Harness } from "./harness";
import { pngFile } from "./media-files";

const HERO = "media/brand-z/brand-z-collection-1/hero.png";
const COLLECTION = "collections/brand-z-collection-1.json";

let harness: Harness;
let outside = "";

beforeEach(async () => {
  harness = await createHarness({ layout: "linked" });
  outside = mkdtempSync(join(tmpdir(), "agent-outside-"));
});

afterEach(() => {
  harness.cleanup();
  rmSync(outside, { recursive: true, force: true });
});

const shared = (...parts: string[]): string => join(harness.shared ?? "", ...parts);

describe("the agent API with content/ and public/media linked into a shared folder", { timeout: 20_000 }, () => {
  it("uploads, validates, publishes and reverts a photograph and its records, in the shared folder", async () => {
    const id = await newChangesetIn(harness, "Upload Z on the server's layout");
    const upload = await harness.call("PUT", `${API}/changesets/${id}/media/${HERO}`, { body: pngFile(64, 48), type: "image/png" });
    expect(upload.status, upload.text).toBe(200);
    expect(upload.body?.data.operation).toMatchObject({ path: HERO, width: 64, height: 48 });
    await harness.call("PUT", `${API}/changesets/${id}/content/brands/brand-z.json`, { json: placeholderBrand("brand-z") });
    await harness.call("PUT", `${API}/changesets/${id}/content/${COLLECTION}`, {
      json: placeholderCollection("brand-z-collection-1", "brand-z", { src: `/${HERO}`, width: 64, height: 48 }),
    });
    expect((await harness.call("POST", `${API}/changesets/${id}/validate`)).body?.data).toMatchObject({ ok: true, problems: [] });
    expect((await harness.call("POST", `${API}/changesets/${id}/submit`)).status).toBe(200);

    const published = await harness.call("POST", `${API}/changesets/${id}/publish`, { key: harness.ownerKey });
    expect(published.status, published.text).toBe(200);
    expect(readFileSync(shared("media/brand-z/brand-z-collection-1/hero.png"))).toEqual(Buffer.from(pngFile(64, 48)));
    expect(existsSync(shared("content", COLLECTION))).toBe(true);
    expect(existsSync(shared("data/publish-marker.json"))).toBe(true);

    const publishId = published.body?.data.publish.id as string;
    const reverted = await harness.call("POST", `${API}/publishes/${publishId}/revert`, { key: harness.ownerKey });
    expect(reverted.status, reverted.text).toBe(200);
    expect(existsSync(shared("media/brand-z"))).toBe(false);
    expect(existsSync(shared("content", COLLECTION))).toBe(false);
    expect(existsSync(shared("media", EXISTING_PHOTO.slice("media/".length)))).toBe(true);
  });

  it("refuses an upload whose path passes through a link inside the shared media folder", async () => {
    symlinkSync(outside, shared("media/brand-evil"), "junction");
    const id = await newChangesetIn(harness);
    const reply = await harness.call("PUT", `${API}/changesets/${id}/media/media/brand-evil/x/hero.png`, { body: pngFile(8, 8), type: "image/png" });
    expect(reply.status).toBe(400);
    expect(reply.body?.error?.code).toBe("invalid_path");
    expect(readdirSync(outside)).toEqual([]);
  });
});
