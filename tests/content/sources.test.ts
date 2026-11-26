// The content layer's sources: lib/content/sources/json.ts reads content/** once, validates every file, runs the
// integrity pass and deep-freezes the result; sources/memory.ts serves fixtures to tests. Both answer the
// ContentSource interface: site(), page(key), all(type), bySlug(type, slug).
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { ContentError } from "@/lib/content/problems";
import { ContentFolderMissing, diskPublicFiles, readContentDir } from "@/lib/content/sources/files";
import { InvalidJson } from "@/lib/content/sources/load";
import { createJsonSource } from "@/lib/content/sources/json";
import { createMemorySource } from "@/lib/content/sources/memory";
import type { ContentSource } from "@/lib/content/source";
import { contentFiles, memoryPublicFiles, setIn, writeContent } from "./fixtures";
import { png } from "./image-bytes";

const made: string[] = [];
function tempDir(): string {
  const dir = mkdtempSync(join(tmpdir(), "content-source-"));
  made.push(dir);
  return dir;
}
afterEach(() => {
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

async function expectRecords(source: ContentSource): Promise<void> {
  const site = await source.site();
  expect(site.company.email).toBe("info@example.test");
  expect(site.navigation.header.map((item) => item.id)).toEqual(["brands", "collections", "products", "contact", "moodboard", "showrooms"]);
  expect((await source.page("contact"))?.enquiry.defaultType).toBe("info");
  expect((await source.page("home"))?.tiles.items).toHaveLength(5);
  expect((await source.all("product")).map((product) => product.id)).toEqual(["brand-a-product-1", "brand-a-product-2", "brand-b-product-1"]);
  expect((await source.bySlug("collection", "brand-b-collection-1"))?.brand).toBe("brand-b");
  expect(await source.bySlug("brand", "brand-z")).toBeNull();
  expect(await source.bySlug("story", "brand-a")).toBeNull();
}

describe("readContentDir", () => {
  it("reads every file under content/ by its POSIX path, keeping invalid JSON to report it", async () => {
    const root = tempDir();
    const dir = writeContent(root, { "brands/brand-a.json": { id: "brand-a" } });
    writeFileSync(join(dir, "brands", "brand-b.json"), "{ \"id\": ");
    writeFileSync(join(dir, "brands", "notes.txt"), "not content");
    writeFileSync(join(dir, "brands", "bom.json"), "﻿{ \"id\": \"bom\" }");
    mkdirSync(join(dir, ".drafts"));
    writeFileSync(join(dir, ".drafts", "x.json"), "{}");
    writeFileSync(join(dir, ".DS_Store"), "");
    const files = await readContentDir(dir);
    expect(Object.keys(files)).toEqual(["brands/bom.json", "brands/brand-a.json", "brands/brand-b.json", "brands/notes.txt"]);
    expect(files["brands/brand-a.json"]).toEqual({ id: "brand-a" });
    expect(files["brands/bom.json"]).toEqual({ id: "bom" });
    expect(files["brands/brand-b.json"]).toBeInstanceOf(InvalidJson);
  });

  it("says so when the content folder does not exist", async () => {
    const missing = join(tempDir(), "content");
    await expect(readContentDir(missing)).rejects.toBeInstanceOf(ContentFolderMissing);
    await expect(readContentDir(missing)).rejects.toThrow(`no content folder at ${missing}`);
  });
});

describe("diskPublicFiles", () => {
  it("reports the size and pixel size of files under public/, and nothing outside it", () => {
    const publicDir = join(tempDir(), "public");
    mkdirSync(join(publicDir, "media"), { recursive: true });
    writeFileSync(join(publicDir, "media", "card.png"), png(800, 1000));
    writeFileSync(join(publicDir, "media", "notes.pdf"), "%PDF-1.7");
    writeFileSync(join(publicDir, "..", "secret.png"), png(1, 1));
    const files = diskPublicFiles(publicDir);
    expect(files.size("/media/card.png")).toBe(png(800, 1000).length);
    expect(files.dimensions("/media/card.png")).toEqual({ width: 800, height: 1000 });
    expect(files.dimensions("/media/notes.pdf")).toBeNull();
    expect(files.size("/media/missing.png")).toBeNull();
    expect(files.dimensions("/media/missing.png")).toBeNull();
    expect(files.size("/media")).toBeNull();
    expect(files.size("/../secret.png")).toBeNull();
    expect(files.dimensions("/../secret.png")).toBeNull();
  });
});

describe("createJsonSource", () => {
  it("serves the validated records of content/", async () => {
    const root = tempDir();
    const source = createJsonSource({ contentDir: writeContent(root, contentFiles()), publicDir: join(root, "public"), stage: "review" });
    await expectRecords(source);
  });

  it("reads content/ once and deep-freezes what it serves", async () => {
    const root = tempDir();
    const contentDir = writeContent(root, contentFiles());
    const source = createJsonSource({ contentDir, publicDir: join(root, "public"), stage: "review" });
    const before = await source.bySlug("brand", "brand-a");
    writeContent(root, setIn(contentFiles(), "brands/brand-a.json", ["name"], "[PLACEHOLDER] Renamed"));
    expect(await source.bySlug("brand", "brand-a")).toBe(before);
    expect(Object.isFrozen(before)).toBe(true);
    expect(Object.isFrozen(before?.summary)).toBe(true);
    expect(Object.isFrozen(await source.all("collection"))).toBe(true);
    expect(Object.isFrozen((await source.site()).navigation.header[0])).toBe(true);
  });

  it("fails with the file name and the field path of a broken file", async () => {
    const root = tempDir();
    const files = setIn(contentFiles(), "collections/brand-a-collection-1.json", ["formats", "surface-1", 0, "thickness"], "6 mm");
    const source = createJsonSource({ contentDir: writeContent(root, files), publicDir: join(root, "public"), stage: "review" });
    const error = await source.site().then(
      () => null,
      (reason: unknown) => reason,
    );
    expect(error).toBeInstanceOf(ContentError);
    expect((error as ContentError).problems).toEqual([
      expect.objectContaining({ file: "collections/brand-a-collection-1.json", path: "formats.surface-1[0].thickness", rule: "schema" }),
    ]);
    expect((error as Error).message).toContain("collections/brand-a-collection-1.json\n  - formats.surface-1[0].thickness:");
    await expect(source.all("brand")).rejects.toBe(error);
  });

  it("runs the gates of its stage and checks files under public/", async () => {
    const root = tempDir();
    const contentDir = writeContent(root, contentFiles());
    await expect(createJsonSource({ contentDir, publicDir: join(root, "public"), stage: "production" }).site()).rejects.toThrow(
      /site\/settings\.json\n {2}- status: "review": the production stage serves the site only when its record is published/,
    );
    const withCard = setIn(
      setIn(setIn(contentFiles(), "brands/brand-a.json", ["media", "card", "src"], "/media/card.png"), "brands/brand-a.json", ["media", "card", "width"], 800),
      "brands/brand-a.json",
      ["media", "card", "height"],
      1000,
    );
    const imageRoot = tempDir();
    mkdirSync(join(imageRoot, "public", "media"), { recursive: true });
    writeFileSync(join(imageRoot, "public", "media", "card.png"), png(800, 1000));
    const source = createJsonSource({ contentDir: writeContent(imageRoot, withCard), publicDir: join(imageRoot, "public"), stage: "review" });
    expect((await source.bySlug("brand", "brand-a"))?.media?.card?.src).toBe("/media/card.png");
  });
});

describe("createMemorySource", () => {
  it("serves fixtures through the same pipeline", async () => {
    await expectRecords(createMemorySource(contentFiles()));
  });

  it("throws a ContentError for a broken fixture, naming the file and the field", () => {
    const files = setIn(contentFiles(), "brands/brand-b.json", ["summary", "en"], "");
    expect(() => createMemorySource(files)).toThrow(ContentError);
    expect(() => createMemorySource(files)).toThrow(/brands\/brand-b\.json\n {2}- summary\.en: the English text is empty \(rule-5\)/);
  });

  it("takes the stage and a public/ folder in memory", async () => {
    expect(() => createMemorySource(contentFiles())).not.toThrow();
    expect(() => createMemorySource(contentFiles(), { stage: "production" })).toThrow(ContentError);
    const files = setIn(
      setIn(setIn(contentFiles(), "brands/brand-a.json", ["media", "card", "src"], "/media/card.webp"), "brands/brand-a.json", ["media", "card", "width"], 8),
      "brands/brand-a.json",
      ["media", "card", "height"],
      10,
    );
    expect(() => createMemorySource(files)).toThrow(/media\.card\.src/);
    const source = createMemorySource(files, { publicFiles: memoryPublicFiles({ "/media/card.webp": { size: 1, width: 8, height: 10 } }) });
    expect((await source.page("home"))?.key).toBe("home");
  });
});
