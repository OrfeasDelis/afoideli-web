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

  it("renames a file within its area, never over another, and lists the names directly in a folder", async () => {
    await store.data.write("audit.jsonl", bytes("one"));
    await store.data.write("changesets/x/changeset.json", bytes("{}"));
    writeFileSync(join(root, "data/.hidden"), "x");
    symlinkSync(outside, join(root, "data/linked"), "junction");
    expect(await store.data.children("")).toEqual(["audit.jsonl", "changesets"]);
    expect(await store.data.children("changesets")).toEqual(["x"]);
    expect(await store.data.children("missing")).toEqual([]);
    await store.data.rename("audit.jsonl", "audit-1.jsonl");
    expect(text(await store.data.read("audit-1.jsonl"))).toBe("one");
    expect(await store.data.read("audit.jsonl")).toBeNull();
    await store.data.write("audit.jsonl", bytes("two"));
    await expect(store.data.rename("audit.jsonl", "audit-1.jsonl")).rejects.toThrow(/exists/u);
    expect(text(await store.data.read("audit-1.jsonl"))).toBe("one");
    await expect(store.data.rename("missing.jsonl", "audit-2.jsonl")).rejects.toMatchObject({ code: "ENOENT" });
    await expect(store.data.rename("audit.jsonl", "linked/x.jsonl")).rejects.toThrow(/link/u);
  });

  it("stamps each folder's record file, the stamp changing with every write; links, hidden folders and folders without it are left out", async () => {
    await store.data.write("changesets/a/changeset.json", bytes("one"));
    await store.data.write("changesets/b/other.json", bytes("x"));
    await store.data.write("changesets/.c/changeset.json", bytes("hidden"));
    mkdirSync(join(outside, "d"), { recursive: true });
    writeFileSync(join(outside, "d/changeset.json"), "outside");
    symlinkSync(join(outside, "d"), join(root, "data/changesets/d"), "junction");
    const first = await store.data.stamps("changesets", "changeset.json");
    expect([...first.keys()]).toEqual(["a"]);
    await store.data.write("changesets/a/changeset.json", bytes("two"));
    const second = await store.data.stamps("changesets", "changeset.json");
    expect(second.get("a")).not.toBe(first.get("a"));
    expect(await store.data.stamps("missing", "changeset.json")).toEqual(new Map());
    await expect(store.data.stamps("changesets", "../x.json")).rejects.toThrow(UnsafePathError);
  });

  it("writes public/ under media/ only", async () => {
    await store.media.write("media/a/b/photo.png", pngFile(4, 3));
    expect(existsSync(join(root, "public/media/a/b/photo.png"))).toBe(true);
    await expect(store.media.write("brands/logo.png", pngFile(8, 8))).rejects.toThrow(UnsafePathError);
    await expect(store.media.remove("brands/logo.png")).rejects.toThrow(UnsafePathError);
    expect(readFileSync(join(root, "public/brands/logo.png"))).toEqual(Buffer.from(pngFile(4, 3)));
  });

  it("keeps to media/ in every other operation of public/ too: appending, renaming, naming a folder's entries and stamping them", async () => {
    await store.media.append("media/a/b/notes.bin", bytes("one"));
    await store.media.append("media/a/b/notes.bin", bytes("two"));
    expect(text(await store.media.read("media/a/b/notes.bin"))).toBe("onetwo");
    await store.media.rename("media/a/b/notes.bin", "media/a/b/moved.bin");
    expect(await store.media.list("media/a")).toEqual(["media/a/b/moved.bin"]);
    expect(await store.media.children("")).toEqual(["a"]);
    expect(await store.media.children("media")).toEqual(["a"]);
    expect(await store.media.children("media/a")).toEqual(["b"]);
    expect([...(await store.media.stamps("media/a", "moved.bin")).keys()]).toEqual(["b"]);
    expect([...(await store.media.stamps("", "moved.bin")).keys()]).toEqual([]);
    expect([...(await store.media.stamps("media", "moved.bin")).keys()]).toEqual([]);
    await expect(store.media.append("brands/logo.png", bytes("x"))).rejects.toThrow(UnsafePathError);
    await expect(store.media.rename("media/a/b/moved.bin", "brands/moved.bin")).rejects.toThrow(UnsafePathError);
    await expect(store.media.rename("brands/logo.png", "media/a/b/logo.png")).rejects.toThrow(UnsafePathError);
    await expect(store.media.list("brands")).rejects.toThrow(UnsafePathError);
    await expect(store.media.children("brands")).rejects.toThrow(UnsafePathError);
    await expect(store.media.stamps("brands", "logo.png")).rejects.toThrow(UnsafePathError);
    expect(readFileSync(join(root, "public/brands/logo.png"))).toEqual(Buffer.from(pngFile(4, 3)));
    expect(existsSync(join(root, "public/media/a/b/moved.bin"))).toBe(true);
  });

  it("fails a write it cannot rename into place, and leaves no temporary file beside it", async () => {
    // A folder stands where the record would go.
    mkdirSync(join(root, "content/brands/b.json/kept"), { recursive: true });
    await expect(store.content.write("brands/b.json", bytes('{"id":"b"}\n'))).rejects.toMatchObject({ code: "EISDIR" });
    expect(readdirSync(join(root, "content/brands")).sort()).toEqual(["a.json", "b.json"]);
    expect(readdirSync(join(root, "content/brands/b.json"))).toEqual(["kept"]);
  });

  it("tells a damaged data folder from an empty one: a folder where a file should be, or a file where a folder should be, is an error", async () => {
    mkdirSync(join(root, "data/changesets/x/changeset.json"), { recursive: true });
    writeFileSync(join(root, "data/backups"), "a file where the backups' folder should be");
    await expect(store.data.read("changesets/x/changeset.json")).rejects.toMatchObject({ code: "EISDIR" });
    await expect(store.data.list("backups")).rejects.toMatchObject({ code: "ENOTDIR" });
    await expect(store.data.children("backups")).rejects.toMatchObject({ code: "ENOTDIR" });
    await expect(store.data.stamps("backups", "publish.json")).rejects.toMatchObject({ code: "ENOTDIR" });
    await expect(store.data.read("backups/pub-0123456789abcdef01234567/publish.json")).rejects.toMatchObject({ code: "ENOTDIR" });
    expect(await store.data.read("changesets/y/changeset.json")).toBeNull();
    expect(await store.data.list("publishes")).toEqual([]);
  });

  it("finds nothing in a data folder removed while the server runs, and makes it again with the next change, as it does at the start", async () => {
    rmSync(join(root, "data"), { recursive: true, force: true });
    expect(await store.data.read("audit.jsonl")).toBeNull();
    expect(await store.data.size("audit.jsonl")).toBeNull();
    expect(await store.data.list("")).toEqual([]);
    await store.data.write("changesets/x/changeset.json", bytes("{}"));
    expect(readFileSync(join(root, "data/changesets/x/changeset.json"), "utf8")).toBe("{}");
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

// The deployment outline (docs/history/round-17/readiness.md, step 3): each release is a folder of its own, and content/,
// public/media/ and the agent's data folder lie in a shared folder outside every release, content/ and public/media
// linked into it. The one link the store follows is public/media itself, resolved once when the store is made; below it,
// and everywhere else, a link still carries no read or write.
describe("a public/media that is a link to a shared folder (the deployment layout)", () => {
  let release = "";
  let shared = "";
  let linked: AgentStore;

  beforeEach(async () => {
    release = join(root, "releases/r1");
    shared = join(root, "shared");
    for (const dir of ["public/brands"]) mkdirSync(join(release, dir), { recursive: true });
    for (const dir of ["content/brands", "media/kept/one"]) mkdirSync(join(shared, dir), { recursive: true });
    writeFileSync(join(shared, "content/brands/a.json"), '{"id":"a"}\n');
    writeFileSync(join(shared, "media/kept/one/photo.png"), pngFile(4, 3));
    writeFileSync(join(release, "public/brands/logo.png"), pngFile(4, 3));
    symlinkSync(join(shared, "content"), join(release, "content"), "junction");
    symlinkSync(join(shared, "media"), join(release, "public/media"), "junction");
    linked = await createFsStore({ contentDir: join(release, "content"), publicDir: join(release, "public"), dataDir: join(shared, "agent-data") });
  });

  it("sizes, writes, reads, lists and removes media in the shared folder, pruning empty folders but never the folder itself", async () => {
    expect(await linked.media.size("media/kept/one/photo.png")).toBe(pngFile(4, 3).length);
    expect(await linked.media.size("media/a/b/photo.png")).toBeNull();
    await linked.media.write("media/a/b/photo.png", pngFile(8, 8));
    expect(readFileSync(join(shared, "media/a/b/photo.png"))).toEqual(Buffer.from(pngFile(8, 8)));
    expect(await linked.media.read("media/a/b/photo.png")).toEqual(new Uint8Array(pngFile(8, 8)));
    expect(await linked.media.list("media")).toEqual(["media/a/b/photo.png", "media/kept/one/photo.png"]);
    expect(await linked.media.list("")).toEqual(["media/a/b/photo.png", "media/kept/one/photo.png"]);
    await linked.media.remove("media/a/b/photo.png");
    expect(existsSync(join(shared, "media/a"))).toBe(false);
    await linked.media.remove("media/kept/one/photo.png");
    expect(existsSync(join(shared, "media"))).toBe(true);
    expect(readdirSync(join(shared, "media"))).toEqual([]);
  });

  it("sees public/ whole through the link, as the site's reader and integrity rule 4 do", () => {
    const publicFiles = linked.media.publicFiles();
    expect(publicFiles.dimensions("/media/kept/one/photo.png")).toEqual({ width: 4, height: 3 });
    expect(publicFiles.size("/brands/logo.png")).toBe(pngFile(4, 3).length);
  });

  it("still refuses a link inside the linked folder, and writes nothing through it", async () => {
    symlinkSync(outside, join(shared, "media/evil"), "junction");
    await expect(linked.media.write("media/evil/b/photo.png", pngFile(4, 3))).rejects.toThrow(/link/u);
    await expect(linked.media.read("media/evil/b/photo.png")).rejects.toThrow(/link/u);
    await expect(linked.media.size("media/evil/b/photo.png")).rejects.toThrow(/link/u);
    expect(await linked.media.list("media")).toEqual(["media/kept/one/photo.png"]);
    expect(readdirSync(outside)).toEqual([]);
  });

  it("reads, writes and removes no file of public/ outside media/", async () => {
    await expect(linked.media.read("brands/logo.png")).rejects.toThrow(UnsafePathError);
    await expect(linked.media.size("brands/logo.png")).rejects.toThrow(UnsafePathError);
    await expect(linked.media.write("brands/new.png", pngFile(4, 3))).rejects.toThrow(UnsafePathError);
    await expect(linked.media.remove("brands/logo.png")).rejects.toThrow(UnsafePathError);
    await expect(linked.media.write("media", pngFile(4, 3))).rejects.toThrow(UnsafePathError);
    await expect(linked.media.removeFolder("media")).rejects.toThrow(UnsafePathError);
    expect(existsSync(join(release, "public/brands/logo.png"))).toBe(true);
  });

  it("follows no link put in place of the media folder after the store was made", async () => {
    rmSync(join(shared, "media"), { recursive: true, force: true });
    symlinkSync(outside, join(shared, "media"), "junction");
    await expect(linked.media.write("media/a/b/photo.png", pngFile(4, 3))).rejects.toThrow(/link/u);
    await expect(linked.media.size("media/a/b/photo.png")).rejects.toThrow(/link/u);
    expect(readdirSync(outside)).toEqual([]);
  });

  it("refuses a media folder that is, holds or lies inside content/, the data folder or public/ itself", async () => {
    const options = { contentDir: join(release, "content"), publicDir: join(release, "public"), dataDir: join(shared, "agent-data") };
    const relink = (target: string): void => {
      rmSync(join(release, "public/media"));
      symlinkSync(target, join(release, "public/media"), "junction");
    };
    relink(join(shared, "content"));
    await expect(createFsStore(options)).rejects.toThrow(/media folder/u);
    relink(join(shared, "agent-data"));
    await expect(createFsStore(options)).rejects.toThrow(/media folder/u);
    relink(shared);
    await expect(createFsStore(options)).rejects.toThrow(/media folder/u);
    relink(join(release, "public"));
    await expect(createFsStore(options)).rejects.toThrow(/media folder/u);
    relink(release);
    await expect(createFsStore(options)).rejects.toThrow(/media folder/u);
    relink(join(shared, "media"));
    await expect(createFsStore({ ...options, dataDir: join(shared, "media/agent-data") })).rejects.toThrow(/media folder/u);
  });
});

describe("a media folder replaced by a link after the store was made", () => {
  it("carries no write: the folder it named at the start is checked again on every operation", async () => {
    rmSync(join(root, "public/media"), { recursive: true, force: true });
    symlinkSync(outside, join(root, "public/media"), "junction");
    await expect(store.media.write("media/a/b/photo.png", pngFile(4, 3))).rejects.toThrow(/link/u);
    await expect(store.media.read("media/a/b/photo.png")).rejects.toThrow(/link/u);
    expect(readdirSync(outside)).toEqual([]);
  });
});

describe("createFsStore", () => {
  it("makes public/media when public/ has none, and writes there", async () => {
    rmSync(join(root, "public/media"), { recursive: true, force: true });
    const fresh = await createFsStore({ contentDir: join(root, "content"), publicDir: join(root, "public"), dataDir: join(root, "data") });
    await fresh.media.write("media/a/b/photo.png", pngFile(4, 3));
    expect(existsSync(join(root, "public/media/a/b/photo.png"))).toBe(true);
  });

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
