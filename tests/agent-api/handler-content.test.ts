// lib/agent-api/actions/read.ts through the handler: the schema document, the published content files listed and read.
// A path is checked before anything is read: an escape, a "..", a backslash or a name outside the rules never reaches a
// file (the address parser resolves plain and encoded dot segments before the API sees them, which leaves the address
// outside every route).
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { contentFiles } from "../content/fixtures";
import { API, createHarness, type Harness } from "./harness";

let harness: Harness;

beforeEach(async () => {
  harness = await createHarness();
});

afterEach(() => harness.cleanup());

describe("GET /schema", () => {
  it("gives the content paths, the JSON Schema of every record type, the media rules and the limits", async () => {
    const reply = await harness.call("GET", `${API}/schema`);
    expect(reply.status).toBe(200);
    const data = reply.body?.data;
    expect(data.contentPaths.required).toEqual(["site/settings.json", "site/navigation.json"]);
    expect(data.contentPaths.neverDeleted).toEqual(expect.arrayContaining(["site/settings.json", "site/navigation.json", "pages/home.json", "pages/privacy.json"]));
    expect(data.contentPaths.pageRecords).toMatch(/optional/u);
    expect(data.contentPaths.status).toMatch(/placeholder/u);
    expect(data.contentPaths.recordOf["collections/<id>.json"]).toBe("collection");
    expect(data.contentPaths.recordOf["pages/home.json"]).toBe("page:home");
    expect(Object.keys(data.records)).toEqual(expect.arrayContaining(["brand", "collection", "product", "showroom", "story", "settings", "navigation", "redirects", "categories"]));
    expect(data.records.collection.type).toBe("object");
    expect(data.records.collection.required).toEqual(expect.arrayContaining(["id", "slug", "brand", "media"]));
    expect(data.records.collection.additionalProperties).toBe(false);
    expect(data.media.types).toEqual({ jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", avif: "image/avif", pdf: "application/pdf" });
    expect(data.media.maxImageBytes).toBe(15 * 1024 * 1024);
    expect(data.fieldGuide).toMatch(/scraping\/README\.md/u);
  });
});

describe("GET /content", () => {
  it("lists every published file with its kind, type, id, slug and status", async () => {
    const reply = await harness.call("GET", `${API}/content`);
    const files = reply.body?.data.files as Record<string, unknown>[];
    expect(files).toHaveLength(Object.keys(contentFiles("review")).length);
    expect(files).toContainEqual({ path: "brands/brand-a.json", kind: "entity", type: "brand", id: "brand-a", slug: "brand-a", status: "placeholder" });
    expect(files).toContainEqual({ path: "pages/home.json", kind: "page", key: "home", status: "placeholder" });
    expect(files).toContainEqual({ path: "site/redirects.json", kind: "redirects", status: null });
  });

  it("lists a file of content/ that is no record of the site with no kind, and a record without a slug or a status with neither", async () => {
    mkdirSync(join(harness.root, "content", "notes"));
    writeFileSync(join(harness.root, "content", "notes", "todo.json"), '{"status": 3}\n');
    writeFileSync(join(harness.root, "content", "brands", "brand-q.json"), '{"id": "brand-q"}\n');
    const files = (await harness.call("GET", `${API}/content`)).body?.data.files as Record<string, unknown>[];
    expect(files).toContainEqual({ path: "notes/todo.json", kind: null, status: null });
    expect(files).toContainEqual({ path: "brands/brand-q.json", kind: "entity", type: "brand", id: "brand-q", slug: null, status: null });
  });
});

describe("GET /content/<path>", () => {
  it("gives the record and the digest of the file, which a changeset's operation records", async () => {
    const reply = await harness.call("GET", `${API}/content/collections/brand-b-collection-1.json`);
    expect(reply.status).toBe(200);
    const bytes = readFileSync(join(harness.root, "content", "collections", "brand-b-collection-1.json"));
    expect(reply.body?.data).toEqual({
      path: "collections/brand-b-collection-1.json",
      kind: { kind: "entity", type: "collection", id: "brand-b-collection-1" },
      sha256: createHash("sha256").update(bytes).digest("hex"),
      record: contentFiles("review")["collections/brand-b-collection-1.json"],
    });
  });

  it("answers 404 for a file content/ does not hold", async () => {
    expect((await harness.call("GET", `${API}/content/brands/brand-z.json`)).body?.error?.code).toBe("not_found");
  });

  it.each([
    ["an encoded slash", "brands%2Fbrand-a.json"],
    ["an encoded parent segment inside a name", "brands/%2e%2e%2fsite%2fsettings.json"],
    ["an upper-case name", "brands/Brand-A.json"],
    ["a Windows device name", "brands/con.json"],
    ["a folder that holds no content", "media/brand-a/existing/photo.png"],
    ["a nested folder", "brands/a/b.json"],
    ["an encoded backslash", "brands%5Cbrand-a.json"],
  ])("refuses %s as an invalid path", async (_label, path) => {
    const reply = await harness.call("GET", `${API}/content/${path}`);
    expect(reply.status).toBe(400);
    expect(reply.body?.error?.code).toBe("invalid_path");
  });

  it.each([
    ["a parent segment", "../../../package.json"],
    ["an encoded parent segment", "%2e%2e/%2e%2e/%2e%2e/package.json"],
    ["a backslash", "..\\..\\..\\package.json"],
  ])("never reads outside content/ through %s", async (_label, path) => {
    const reply = await harness.call("GET", `${API}/content/${path}`);
    expect([400, 404]).toContain(reply.status);
    expect(reply.text).not.toContain("afoideli-web");
    expect(reply.text).not.toContain("devDependencies");
  });
});
