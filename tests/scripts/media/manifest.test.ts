// npm run media:manifest (scripts/media-manifest.ts, scripts/lib/media/manifest.ts): the picture list made from the files
// under public/media and the rights the records give them; written once, unchanged on a rerun; --check names every
// difference and fails, and compares the rights alone where public/media is not on the disk. A file whose name the
// site cannot serve stops it; hidden files and files of other kinds are left out and named.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { formatMediaManifest, parseMediaManifest } from "@/lib/content/sources/media-manifest";
import { checkManifest, main, PROJECT, writeManifest, type Folders } from "../../../scripts/media-manifest.ts";
import {
  buildMediaManifest,
  compareMediaManifests,
  currentMediaManifest,
  manifestTotals,
  MediaScanError,
  recordRights,
  scanMediaFolder,
} from "../../../scripts/lib/media/manifest.ts";
import { contentFiles, manifestEntry, setIn, writeContent } from "../../content/fixtures";
import { png } from "../../content/image-bytes";

const made: string[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

const STATEMENT = "Test statement";

/** A project: content/ whose brand A shows /media/brand-a/card.png, cleared, and public/media holding `pictures`. */
function project(pictures: Readonly<Record<string, Uint8Array | string>> = { "brand-a/card.png": png(8, 10) }): Folders {
  const root = mkdtempSync(join(tmpdir(), "media-manifest-"));
  made.push(root);
  let files = contentFiles();
  for (const [key, value] of [["src", "/media/brand-a/card.png"], ["width", 8], ["height", 10], ["rights", "cleared"], ["rightsSource", STATEMENT]] as const) {
    files = setIn(files, "brands/brand-a.json", ["media", "card", key], value);
  }
  writeContent(root, files);
  for (const [path, bytes] of Object.entries(pictures)) {
    const file = join(root, "public", "media", ...path.split("/"));
    mkdirSync(join(file, ".."), { recursive: true });
    writeFileSync(file, bytes);
  }
  return { contentDir: join(root, "content"), publicDir: join(root, "public"), manifestFile: join(root, "generated", "media-manifest.json") };
}

const listOf = (folders: Folders) => parseMediaManifest(readFileSync(folders.manifestFile, "utf8"));

describe("writeManifest", () => {
  it("lists every file of public/media with its bytes, pixel size, SHA-256 and the records' rights, and leaves an unchanged list as it is", async () => {
    const folders = project({ "brand-a/card.png": png(8, 10), "brand-a/sheet.pdf": "%PDF-1.7" });
    const first = await writeManifest(folders);
    expect(first).toEqual({ code: 0, lines: [expect.stringContaining("media:manifest: 2 files, ") as unknown as string] });
    expect(first.lines[0]).toContain("generated/media-manifest.json written; commit it with the records");
    const list = listOf(folders);
    expect(list.files).toEqual([
      manifestEntry("/media/brand-a/card.png", png(8, 10), [{ status: "cleared", source: STATEMENT }]),
      { ...manifestEntry("/media/brand-a/sheet.pdf", new TextEncoder().encode("%PDF-1.7")), width: null, height: null },
    ]);
    const before = readFileSync(folders.manifestFile, "utf8");
    const second = await writeManifest(folders);
    expect(second.lines[0]).toContain("generated/media-manifest.json unchanged");
    expect(readFileSync(folders.manifestFile, "utf8")).toBe(before);
  });

  it("leaves out hidden files and files of other kinds, naming them", async () => {
    const folders = project({ "brand-a/card.png": png(8, 10), "brand-a/Thumbs.db": "x", "brand-a/.card.png.1a2b.tmp": "x", ".hidden/a.png": png(1, 1) });
    const result = await writeManifest(folders);
    expect(listOf(folders).files.map((file) => file.path)).toEqual(["/media/brand-a/card.png"]);
    expect(result.lines[1]).toBe("  left out, not a picture or a document of the site: /media/.hidden/a.png, /media/brand-a/.card.png.1a2b.tmp, /media/brand-a/Thumbs.db");
  });

  it("stops at a file whose name the site cannot serve, naming it, and writes nothing", async () => {
    const folders = project({ "brand-a/card one.png": png(8, 10) });
    expect(() => scanMediaFolder(folders.publicDir)).toThrow(MediaScanError);
    expect(() => scanMediaFolder(folders.publicDir)).toThrow("/media/brand-a/card one.png");
    const lines: string[] = [];
    vi.spyOn(console, "error").mockImplementation((line: string) => void lines.push(line));
    expect(await main([], folders)).toBe(1);
    expect(lines.join("\n")).toContain("a name the site cannot serve");
  });

  it("refuses to write a list without public/media on the disk", async () => {
    const folders = { ...project({}), publicDir: join(tmpdir(), "no-such-public-folder") };
    expect(await writeManifest(folders)).toEqual({ code: 1, lines: [`media:manifest: no public/media folder at ${folders.publicDir}: the list is made from the pictures on this disk`] });
  });
});

describe("checkManifest", () => {
  it("passes a list that is the disk's and the records', and names each difference otherwise", async () => {
    const folders = project({ "brand-a/card.png": png(8, 10), "brand-a/old.png": png(2, 2) });
    await writeManifest(folders);
    expect(await checkManifest(folders)).toEqual({ code: 0, lines: [expect.stringMatching(/^media:manifest --check: the list \(2 files, \d+ bytes\) matches public\/media and the records' rights$/u) as unknown as string] });
    writeFileSync(join(folders.publicDir, "media", "brand-a", "card.png"), png(8, 12));
    rmSync(join(folders.publicDir, "media", "brand-a", "old.png"));
    writeFileSync(join(folders.publicDir, "media", "brand-a", "new.png"), png(3, 3));
    const result = await checkManifest(folders);
    expect(result.code).toBe(1);
    expect(result.lines).toEqual([
      "media:manifest --check: the list and the disk or the records disagree (4); run npm run media:manifest and commit the list",
      "  /media/brand-a/card.png: the list says 8×10 px, the file is 8×12 px",
      "  /media/brand-a/card.png: the file's SHA-256 is not the list's",
      "  /media/brand-a/new.png: on disk, not in the list",
      "  /media/brand-a/old.png: in the list, not on disk",
    ]);
  });

  it("compares the rights alone where public/media is not on the disk, and says so", async () => {
    const folders = project();
    await writeManifest(folders);
    rmSync(join(folders.publicDir, "media"), { recursive: true });
    const result = await checkManifest(folders);
    expect(result.code).toBe(0);
    expect(result.lines[0]).toMatch(/matches the records' rights; public\/media is not on this disk, so the files were not compared$/u);
    writeFileSync(folders.manifestFile, formatMediaManifest({ files: [manifestEntry("/media/brand-a/card.png", png(8, 10))] }));
    expect(await checkManifest(folders)).toEqual({
      code: 1,
      lines: [
        "media:manifest --check: the list and the records disagree (1); run npm run media:manifest and commit the list",
        `  /media/brand-a/card.png: the list gives the rights none, the records cleared (${STATEMENT})`,
      ],
    });
  });
});

describe("the list's parts", () => {
  it("reads the rights of every picture of the records under /media/, each pair once, and none for a swatch", () => {
    const image = (src: string, rights: string, rightsSource?: string) => ({ src, width: 1, height: 1, alt: { el: "α", en: "a" }, rights, ...(rightsSource === undefined ? {} : { rightsSource }) });
    const files = {
      "brands/brand-a.json": { media: { card: image("/media/a.webp", "cleared", "S"), hero: image("/media/a.webp", "cleared", "S") }, logo: image("/brands/a.svg", "review") },
      "brands/brand-b.json": { media: { card: image("/media/a.webp", "review") }, options: [{ id: "x", name: "X", swatch: "/media/swatch.webp", status: "documented" }] },
      "brands/brand-c.json": { media: { card: image(null as unknown as string, "none") } },
      "notes.txt": null,
    };
    const rights = recordRights(files);
    expect(rights.get("/media/a.webp")).toEqual([{ status: "cleared", source: "S" }, { status: "review", source: null }]);
    expect(rights.has("/brands/a.svg")).toBe(false);
    expect(rights.has("/media/swatch.webp")).toBe(false);
  });

  it("compares two lists entry by entry, and only the rights when the files are not on the disk", () => {
    const a = buildMediaManifest([{ path: "/media/a.webp", bytes: 1, width: 1, height: 1, sha256: "0".repeat(64) }], new Map());
    const b = { files: [{ ...a.files[0], bytes: 2, rights: [{ status: "review" as const, source: null }] }] } as typeof a;
    expect(compareMediaManifests(a, b, true)).toEqual(["/media/a.webp: the list says 1 bytes, the file has 2", "/media/a.webp: the list gives the rights none, the records review"]);
    expect(compareMediaManifests(a, b, false)).toEqual(["/media/a.webp: the list gives the rights none, the records review"]);
    expect(compareMediaManifests(a, { files: [] }, false)).toEqual([]);
    expect(manifestTotals(b)).toEqual({ files: 1, bytes: 2 });
  });

  it("makes the current list from the disk where public/media is there, else from the kept list with the records' rights", () => {
    const folders = project();
    const kept = { files: [{ ...manifestEntry("/media/brand-a/card.png", png(8, 10)), bytes: 1 }] };
    expect(currentMediaManifest(folders.publicDir, contentFiles(), kept).filesOnDisk).toBe(true);
    const away = currentMediaManifest(join(tmpdir(), "no-such-public-folder"), contentFiles(), kept);
    expect(away).toEqual({ manifest: { files: [{ ...kept.files[0], rights: [] }] }, filesOnDisk: false, leftOut: [] });
  });
});

describe("main", () => {
  it("writes by default, checks with --check, refuses anything else, and reports a broken list", async () => {
    const folders = project();
    const out: string[] = [];
    vi.spyOn(console, "log").mockImplementation((line: string) => void out.push(line));
    vi.spyOn(console, "error").mockImplementation((line: string) => void out.push(line));
    expect(await main([], folders)).toBe(0);
    expect(await main(["--check"], folders)).toBe(0);
    expect(await main(["--fix"], folders)).toBe(1);
    expect(out.join("\n")).toContain("unknown argument --fix");
    writeFileSync(folders.manifestFile, "{");
    expect(await main(["--check"], folders)).toBe(1);
    expect(out.at(-1)).toContain("is not valid JSON");
  });

  it("works on the project's own folders by default", () => {
    expect(PROJECT.manifestFile.endsWith(join("generated", "media-manifest.json"))).toBe(true);
    expect(PROJECT.publicDir.endsWith("public")).toBe(true);
  });
});
