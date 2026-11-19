// lib/agent-api/store/fs-store.ts on a temporary folder: content/, public/ and a data folder. Every path is checked before
// it reaches the disk, and no read or write passes through a link: links are made as directory junctions, which Windows
// lets any user make (lstat reports them as links, as it does symbolic links).
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createFsStore } from "@/lib/agent-api/store/fs-store";
import { segmentsOf, UnsafePathError } from "@/lib/agent-api/store/safe-path";
import type { AgentStore } from "@/lib/agent-api/store/types";
import { readContentDir } from "@/lib/content/sources/files";
import { pngFile } from "./media-files";

let root = "";
let outside = "";
let store: AgentStore;

beforeEach(async () => {
  root = mkdtempSync(join(tmpdir(), "agent-store-"));
  outside = mkdtempSync(join(tmpdir(), "agent-outside-"));
  for (const dir of ["content/brands", "public/media", "public/brands", "data"]) mkdirSync(join(root, dir), { recursive: true });
  writeFileSync(join(root, "content/brands/a.json"), '{"id":"a"}\n');
  writeFileSync(join(root, "public/brands/logo.png"), pngFile(4, 3));
  store = await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") });
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
  rmSync(outside, { recursive: true, force: true });
});

const bytes = (text: string): Uint8Array => Buffer.from(text, "utf8");
const text = (value: Uint8Array | null): string | null => (value === null ? null : Buffer.from(value).toString("utf8"));

describe("a file area", () => {
  it("writes, reads, sizes, lists and removes files, creating their folders", async () => {
    await store.data.write("changesets/x/files/a.json", bytes("one"));
    expect(text(await store.data.read("changesets/x/files/a.json"))).toBe("one");
    expect(await store.data.size("changesets/x/files/a.json")).toBe(3);
    expect(await store.data.list("changesets")).toEqual(["changesets/x/files/a.json"]);
    await store.data.remove("changesets/x/files/a.json");
    expect(await store.data.read("changesets/x/files/a.json")).toBeNull();
    expect(await store.data.size("changesets/x/files/a.json")).toBeNull();
    expect(existsSync(join(root, "data/changesets"))).toBe(false);
  });

  it("replaces a file whole and leaves no temporary file behind", async () => {
    await store.content.write("brands/a.json", bytes('{"id":"a","v":2}\n'));
    expect(readFileSync(join(root, "content/brands/a.json"), "utf8")).toBe('{"id":"a","v":2}\n');
    expect(readdirSync(join(root, "content/brands"))).toEqual(["a.json"]);
  });

  it("lists nothing for a folder that does not exist, and leaves hidden files out", async () => {
    expect(await store.data.list("changesets")).toEqual([]);
    writeFileSync(join(root, "content/brands/.a.json.123.tmp"), "half");
    expect(await store.content.list("")).toEqual(["brands/a.json"]);
  });

  it("removes a folder and everything in it, but never the area itself", async () => {
    await store.data.write("changesets/x/changeset.json", bytes("{}"));
    await store.data.write("changesets/x/files/media/a/b/c.png", pngFile(4, 3));
    await store.data.removeFolder("changesets/x");
    expect(existsSync(join(root, "data/changesets/x"))).toBe(false);
    await expect(store.data.removeFolder("")).rejects.toThrow(UnsafePathError);
  });

  it("reads content/ as the site reads it, and public/ as integrity rule 4 reads it", async () => {
    expect(await store.content.snapshot()).toEqual(await readContentDir(join(root, "content")));
    const publicFiles = store.media.publicFiles();
    expect(publicFiles.size("/brands/logo.png")).toBe(pngFile(4, 3).length);
    expect(publicFiles.dimensions("/brands/logo.png")).toEqual({ width: 4, height: 3 });
  });

  it("writes public/ under media/ only", async () => {
    await store.media.write("media/a/b/photo.png", pngFile(4, 3));
    expect(existsSync(join(root, "public/media/a/b/photo.png"))).toBe(true);
    await expect(store.media.write("brands/logo.png", pngFile(8, 8))).rejects.toThrow(UnsafePathError);
    await expect(store.media.remove("brands/logo.png")).rejects.toThrow(UnsafePathError);
    expect(readFileSync(join(root, "public/brands/logo.png"))).toEqual(Buffer.from(pngFile(4, 3)));
  });
});

describe("paths", () => {
  it.each([
    ["an empty path", ""],
    ["a parent segment", "../outside.json"],
    ["a parent segment inside", "brands/../../outside.json"],
    ["a current-folder segment", "./brands/a.json"],
    ["an empty segment", "brands//a.json"],
    ["an absolute path", "/brands/a.json"],
    ["a drive letter", "C:/Windows/win.ini"],
    ["a backslash", "brands\\a.json"],
    ["an NTFS stream", "brands/a.json:stream"],
    ["a NUL", "brands/a\u0000.json"],
    ["an encoded segment", "brands/%2e%2e/a.json"],
    ["a space", "brands/a b.json"],
    ["a device name", "brands/con.json"],
    ["a device name in capitals", "brands/NUL"],
    ["a numbered device name", "brands/com3.txt"],
  ])("refuses %s, in every operation", async (_label, path) => {
    expect(() => segmentsOf(path)).toThrow(UnsafePathError);
    await expect(store.content.read(path)).rejects.toThrow(UnsafePathError);
    await expect(store.content.write(path, bytes("x"))).rejects.toThrow(UnsafePathError);
    await expect(store.content.remove(path)).rejects.toThrow(UnsafePathError);
    await expect(store.content.size(path)).rejects.toThrow(UnsafePathError);
  });

  it("refuses to read, write or remove through a link that leads outside", async () => {
    writeFileSync(join(outside, "secret.json"), "outside");
    symlinkSync(outside, join(root, "content/linked"), "junction");
    await expect(store.content.read("linked/secret.json")).rejects.toThrow(/link/u);
    await expect(store.content.write("linked/new.json", bytes("x"))).rejects.toThrow(/link/u);
    await expect(store.content.remove("linked/secret.json")).rejects.toThrow(/link/u);
    expect(readdirSync(outside)).toEqual(["secret.json"]);
  });

  it("refuses a link deeper in the path, and one placed where media is written", async () => {
    symlinkSync(outside, join(root, "public/media/evil"), "junction");
    await expect(store.media.write("media/evil/b/photo.png", pngFile(4, 3))).rejects.toThrow(/link/u);
    expect(readdirSync(outside)).toEqual([]);
  });

  it("lists no file behind a link", async () => {
    writeFileSync(join(outside, "secret.json"), "outside");
    symlinkSync(outside, join(root, "content/linked"), "junction");
    expect(await store.content.list("")).toEqual(["brands/a.json"]);
  });
});

describe("createFsStore", () => {
  it("refuses a data folder inside content/ or public/, or one that holds them", async () => {
    const options = { contentDir: join(root, "content"), publicDir: join(root, "public") };
    await expect(createFsStore({ ...options, dataDir: join(root, "content/.agent-data") })).rejects.toThrow(/outside content/u);
    await expect(createFsStore({ ...options, dataDir: join(root, "public/data") })).rejects.toThrow(/outside content/u);
    await expect(createFsStore({ ...options, dataDir: join(root, "public") })).rejects.toThrow(/outside content/u);
    await expect(createFsStore({ ...options, dataDir: root })).rejects.toThrow(/outside content/u);
  });

  it("creates the data folder when it is missing", async () => {
    await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "fresh/data") });
    expect(existsSync(join(root, "fresh/data"))).toBe(true);
  });
});
