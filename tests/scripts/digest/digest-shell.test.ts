// The digest's shell (scripts/digest-collected.ts): the folder it is given, and a refusal before anything is written.
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { collectionFolder, digestFolder, pictureDigest, pixelSizeOf, sidecarNames } from "../../../scripts/digest-collected.ts";

describe("collectionFolder", () => {
  it("takes a collection folder in either slash and with a trailing one, written as the records name it", () => {
    expect(collectionFolder("scraping/KRONOS/KORE")).toBe("scraping/KRONOS/KORE");
    expect(collectionFolder("scraping\\KRONOS\\KORE\\")).toBe("scraping/KRONOS/KORE");
    expect(collectionFolder("./scraping/KRONOS/KORE/")).toBe("scraping/KRONOS/KORE");
  });

  it("refuses anything else, saying what it wants", () => {
    expect(() => collectionFolder("scraping/KRONOS")).toThrow("give a collection folder, scraping/<BRAND>/<COLLECTION>");
    expect(() => collectionFolder("content/collections")).toThrow(/scraping\/<BRAND>\/<COLLECTION>/);
  });
});

describe("digestFolder", () => {
  it("names the missing file and writes nothing", async () => {
    await expect(digestFolder("scraping/NO-SUCH-BRAND/NO-SUCH")).rejects.toThrow("scraping/NO-SUCH-BRAND/NO-SUCH/data/collected.json: the file does not exist");
  });
});

describe("sidecarNames", () => {
  it("digests data/site.json, else one record per data/site.<name>.json, in name order", () => {
    expect(sidecarNames(["collected.json", "site.json"])).toEqual(["site.json"]);
    expect(sidecarNames(["site.stone.json", "collected.json", "site.brownie.json", "notes.txt"])).toEqual(["site.brownie.json", "site.stone.json"]);
    expect(sidecarNames(["collected.json"])).toEqual([]);
  });

  it("refuses a folder with both kinds, since one of them would be forgotten", () => {
    expect(() => sidecarNames(["site.json", "site.stone.json"])).toThrow(/both data\/site\.json and data\/site\.<name>\.json/);
  });
});

// The digest writes each picture turned as it is shown (sharp's rotate) and resized to the size the record states; that
// size is the shown one, so a picture stored one way and shown another is never stretched.
describe("pixelSizeOf", () => {
  it("measures a picture as it is shown: a JPEG stored 40×20 with an EXIF orientation of 6 is 20×40", async () => {
    const folder = mkdtempSync(join(tmpdir(), "digest-measure-"));
    try {
      const file = join(folder, "portrait.jpg");
      const make = (orientation: number) =>
        sharp({ create: { width: 40, height: 20, channels: 3, background: { r: 255, g: 0, b: 0 } } }).withMetadata({ orientation }).jpeg().toBuffer();
      writeFileSync(file, await make(6));
      expect(await pixelSizeOf(file)).toEqual({ width: 20, height: 40 });
      writeFileSync(file, await make(1));
      expect(await pixelSizeOf(file)).toEqual({ width: 40, height: 20 });
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});

// One file for one picture (scripts/lib/digest/share.ts): the shell tells two collected files alike by the picture each
// holds as it is shown, not by its bytes, so that one photograph the maker saved twice under other metadata is written
// once (WOW Design's Stripes Transition Ice white, Gloss and Matt: 108930.jpg and 108931.jpg).
describe("pictureDigest", () => {
  it("is one for two files that hold the same pixels under other bytes, and another for another picture or another turn", async () => {
    const folder = mkdtempSync(join(tmpdir(), "digest-picture-"));
    try {
      const flat = (r: number) => sharp({ create: { width: 40, height: 20, channels: 3, background: { r, g: 120, b: 40 } } }).jpeg().toBuffer();
      const jpeg = await flat(200);
      // The same JPEG with a comment segment after its start marker: other bytes, the same compressed picture.
      const comment = Buffer.from("saved again");
      const file = (name: string, bytes: Buffer): string => {
        writeFileSync(join(folder, name), bytes);
        return join(folder, name);
      };
      const plain = file("plain.jpg", jpeg);
      const commented = file("commented.jpg", Buffer.concat([jpeg.subarray(0, 2), Buffer.from([0xff, 0xfe, 0, comment.length + 2]), comment, jpeg.subarray(2)]));
      const other = file("other.jpg", await flat(0));
      const turned = file("turned.jpg", await sharp(jpeg).withMetadata({ orientation: 6 }).jpeg().toBuffer());
      expect(readFileSync(commented).equals(readFileSync(plain))).toBe(false);
      expect(await pictureDigest(commented)).toBe(await pictureDigest(plain));
      expect(await pictureDigest(other)).not.toBe(await pictureDigest(plain));
      expect(await pictureDigest(turned)).not.toBe(await pictureDigest(plain));
      // A file saved under another colour profile is another picture; two saved alike under it are one.
      const profiled = file("profiled.jpg", await sharp(jpeg).withIccProfile("p3").jpeg().toBuffer());
      const repeated = file("repeated.jpg", await sharp(jpeg).withIccProfile("p3").jpeg().toBuffer());
      expect(await pictureDigest(profiled)).toBe(await pictureDigest(repeated));
      expect(await pictureDigest(profiled)).not.toBe(await pictureDigest(await sharp(jpeg).jpeg().toBuffer().then((bytes) => file("again.jpg", bytes))));
    } finally {
      rmSync(folder, { recursive: true, force: true });
    }
  });
});
