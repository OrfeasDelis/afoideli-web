// The picture list (lib/content/sources/media-manifest.ts): the format npm run media:manifest writes and the site reads,
// one entry per line in address order, so that writing an unchanged list changes no byte; what it refuses, each time
// saying how to make it again; and public/ as integrity rule 4 reads it through the list, whatever the disk holds.
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { checkContent } from "@/lib/content/sources/load";
import {
  formatMediaManifest,
  isMediaPath,
  MEDIA_MANIFEST_ABOUT,
  MEDIA_MANIFEST_PATH,
  MediaManifestError,
  mediaManifestFiles,
  parseMediaManifest,
  readMediaManifest,
  sortedRights,
  type ManifestEntry,
} from "@/lib/content/sources/media-manifest";
import { contentFiles, manifestEntry, setIn } from "./fixtures";
import { png } from "./image-bytes";

const made: string[] = [];
afterEach(() => {
  while (made.length) rmSync(made.pop() as string, { recursive: true, force: true });
});

const SHA = "a".repeat(64);
const entry = (path: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({ path, bytes: 10, width: 8, height: 6, sha256: SHA, rights: [], ...extra });
const text = (files: readonly unknown[], about: unknown = MEDIA_MANIFEST_ABOUT): string => JSON.stringify({ about, files });

describe("the picture list's format", () => {
  it("is one entry per line, in address order, its keys in a fixed order, and reads back as written", () => {
    const pdf: ManifestEntry = entry("/media/b/sheet.pdf", { width: null, height: null, bytes: 40 });
    const rights = [
      { status: "review" as const, source: null },
      { status: "cleared" as const, source: "Statement B" },
      { status: "cleared" as const, source: "Statement A" },
      { status: "cleared" as const, source: "Statement A" },
    ];
    const written = formatMediaManifest({ files: [entry("/media/b/z.webp"), pdf, entry("/media/a/one.webp", { rights })] });
    expect(written).toBe(
      [
        "{",
        `  "about": ${JSON.stringify(MEDIA_MANIFEST_ABOUT)},`,
        '  "files": [',
        `    {"path":"/media/a/one.webp","bytes":10,"width":8,"height":6,"sha256":"${SHA}","rights":[{"status":"cleared","source":"Statement A"},{"status":"cleared","source":"Statement B"},{"status":"review","source":null}]},`,
        `    {"path":"/media/b/sheet.pdf","bytes":40,"width":null,"height":null,"sha256":"${SHA}","rights":[]},`,
        `    {"path":"/media/b/z.webp","bytes":10,"width":8,"height":6,"sha256":"${SHA}","rights":[]}`,
        "  ]",
        "}",
        "",
      ].join("\n"),
    );
    const read = parseMediaManifest(written);
    expect(read.files.map((file) => file.path)).toEqual(["/media/a/one.webp", "/media/b/sheet.pdf", "/media/b/z.webp"]);
    expect(formatMediaManifest(read)).toBe(written);
  });

  it("writes an empty list as one", () => {
    const written = formatMediaManifest({ files: [] });
    expect(written).toBe(`{\n  "about": ${JSON.stringify(MEDIA_MANIFEST_ABOUT)},\n  "files": []\n}\n`);
    expect(parseMediaManifest(written).files).toEqual([]);
  });

  it("sorts addresses by code unit, the same in every locale", () => {
    const written = formatMediaManifest({ files: [entry("/media/a/b.webp"), entry("/media/a/B.webp"), entry("/media/a/a-b.webp"), entry("/media/a/a.webp")] });
    expect(parseMediaManifest(written).files.map((file) => file.path)).toEqual(["/media/a/B.webp", "/media/a/a-b.webp", "/media/a/a.webp", "/media/a/b.webp"]);
  });

  it("reads past a byte-order mark", () => {
    expect(parseMediaManifest(`﻿${formatMediaManifest({ files: [entry("/media/a.webp")] })}`).files).toHaveLength(1);
  });

  it("keeps each pair of rights once, in order", () => {
    expect(sortedRights([{ status: "review", source: null }, { status: "cleared", source: "B" }, { status: "cleared", source: "B" }])).toEqual([
      { status: "cleared", source: "B" },
      { status: "review", source: null },
    ]);
  });
});

describe("a picture list that is not one", () => {
  it.each([
    ["not JSON", "{ files: ", /is not valid JSON/u],
    ["without its files", JSON.stringify({ about: "" }), /files: /u],
    ["with a key of its own", JSON.stringify({ about: "", files: [], extra: 1 }), /is not a picture list/u],
    ["with an address outside /media/", text([entry("/brands/a.svg")]), /must be an address under \/media\//u],
    ["with a climbing address", text([entry("/media/../secret.webp")]), /must be an address under \/media\//u],
    ["with a name the site cannot serve", text([entry("/media/a b.webp")]), /must be an address under \/media\//u],
    ["with a SHA-256 in capitals", text([entry("/media/a.webp", { sha256: "A".repeat(64) })]), /64 lowercase hexadecimal digits/u],
    ["with one pixel side", text([entry("/media/a.webp", { height: null })]), /both numbers, or both null/u],
    ["with negative bytes", text([entry("/media/a.webp", { bytes: -1 })]), /bytes/u],
    ["with an unknown status", text([entry("/media/a.webp", { rights: [{ status: "public", source: null } as never] })]), /status/u],
  ])("is refused when it is %s, saying how to write it again", (_label, input, message) => {
    expect(() => parseMediaManifest(input, "list.json")).toThrow(MediaManifestError);
    expect(() => parseMediaManifest(input, "list.json")).toThrow(message);
    expect(() => parseMediaManifest(input, "list.json")).toThrow(/npm run media:manifest/u);
  });

  it("is refused out of order or with an address twice, and with its rights out of order or twice", () => {
    expect(() => parseMediaManifest(text([entry("/media/b.webp"), entry("/media/a.webp")]))).toThrow(/\/media\/a\.webp is out of order or listed twice/u);
    expect(() => parseMediaManifest(text([entry("/media/a.webp"), entry("/media/a.webp")]))).toThrow(/listed twice/u);
    const twice = [{ status: "cleared", source: "A" }, { status: "cleared", source: "A" }];
    expect(() => parseMediaManifest(text([entry("/media/a.webp", { rights: twice as never })]))).toThrow(/the rights of \/media\/a\.webp are out of order or listed twice/u);
    const backwards = [{ status: "review", source: null }, { status: "cleared", source: "A" }];
    expect(() => parseMediaManifest(text([entry("/media/a.webp", { rights: backwards as never })]))).toThrow(/out of order/u);
  });

  it("names the list it read, by its project path unless given another", () => {
    expect(() => parseMediaManifest("[")).toThrow(`${MEDIA_MANIFEST_PATH} is not valid JSON`);
  });
});

describe("readMediaManifest", () => {
  it("reads the list from disk, and says how to make one that is missing", async () => {
    const dir = mkdtempSync(join(tmpdir(), "media-manifest-"));
    made.push(dir);
    const file = join(dir, "media-manifest.json");
    await expect(readMediaManifest(file)).rejects.toThrow(`no picture list at ${file}: make it with npm run media:manifest`);
    writeFileSync(file, formatMediaManifest({ files: [entry("/media/a.webp")] }));
    expect((await readMediaManifest(file)).files).toHaveLength(1);
    await expect(readMediaManifest(dir)).rejects.toThrow(`the picture list at ${dir} cannot be read`);
  });
});

describe("isMediaPath", () => {
  it("takes an address under /media/ whose every segment is a plain name", () => {
    expect(isMediaPath("/media/kronos/kronos-kore/kore-p4-1.webp")).toBe(true);
    for (const path of ["/brands/a.svg", "media/a.webp", "/media/", "/media//a.webp", "/media/./a.webp", "/media/a%20b.webp", "/media/a?b.webp"]) {
      expect(isMediaPath(path), path).toBe(false);
    }
  });
});

describe("public/ through the picture list", () => {
  const files = mediaManifestFiles({ files: [entry("/media/a.webp"), entry("/media/sheet.pdf", { width: null, height: null, bytes: 99 })] });

  it("gives a listed file's size and pixel size, and nothing for any other address", () => {
    expect(files.place).toBe("in the picture list (generated/media-manifest.json)");
    expect(files.size("/media/a.webp")).toBe(10);
    expect(files.dimensions("/media/a.webp")).toEqual({ width: 8, height: 6 });
    expect(files.size("/media/sheet.pdf")).toBe(99);
    expect(files.dimensions("/media/sheet.pdf")).toBeNull();
    expect(files.size("/media/missing.webp")).toBeNull();
    expect(files.dimensions("/media/missing.webp")).toBeNull();
    expect(files.size("/brands/kronos.svg")).toBeNull();
  });

  it("is what integrity rule 4 reads: a picture the list holds passes, another or one of another size fails as before", () => {
    const withCard = setIn(
      setIn(setIn(contentFiles(), "brands/brand-a.json", ["media", "card", "src"], "/media/card.png"), "brands/brand-a.json", ["media", "card", "width"], 800),
      "brands/brand-a.json",
      ["media", "card", "height"],
      1000,
    );
    const found = (entries: readonly ManifestEntry[]) =>
      checkContent(withCard, { publicFiles: mediaManifestFiles({ files: entries }) }).problems.map(({ path, rule, message }) => ({ path, rule, message }));
    expect(found([manifestEntry("/media/card.png", png(800, 1000))])).toEqual([]);
    expect(found([])).toEqual([{ path: "media.card.src", rule: "rule-4", message: "/media/card.png is not a file in the picture list (generated/media-manifest.json)" }]);
    expect(found([manifestEntry("/media/card.png", png(800, 750))])).toEqual([{ path: "media.card.height", rule: "rule-4", message: "1000 recorded, but the file is 750 pixels high" }]);
  });
});
