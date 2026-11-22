// lib/agent-api/decode.ts: a photograph is read a second time by sharp, the image optimizer's own library, which must
// agree with the API's reading of its headers on the format and the pixel size. Real images are made with sharp here.
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { checkDecodable } from "@/lib/agent-api/decode";
import { checkMedia } from "@/lib/agent-api/media";
import type { MediaFacts } from "@/lib/agent-api/media";
import { avifFile, webpFile } from "./media-files";

const PIXELS = 12_000_000;

async function made(format: "png" | "jpeg" | "webp" | "avif", width: number, height: number, orientation?: number): Promise<Uint8Array> {
  const image = sharp({ create: { width, height, channels: 3, background: { r: 200, g: 190, b: 180 } } });
  return new Uint8Array(await (orientation === undefined ? image : image.withMetadata({ orientation })).toFormat(format).toBuffer());
}

function factsOf(bytes: Uint8Array, format: MediaFacts["format"]): MediaFacts {
  const checked = checkMedia(bytes, format);
  if (!checked.ok) throw new Error(`the API refused a real ${format}: ${checked.reason}`);
  return checked.facts;
}

describe("checkDecodable", { timeout: 20_000 }, () => {
  it.each(["png", "jpeg", "webp", "avif"] as const)("takes a real %s the two readings agree on", async (format) => {
    const bytes = await made(format, 64, 48);
    expect(await checkDecodable(bytes, factsOf(bytes, format), PIXELS)).toEqual({ ok: true });
  });

  // CD-10: a photograph stored one way and shown another (a phone's portrait is a landscape raster with orientation 6)
  // would have its stored size stated in the records, while the optimizer serves it turned: the frame takes the wrong shape.
  it.each([
    ["jpeg", 6],
    ["jpeg", 3],
    ["png", 8],
    ["webp", 2],
  ] as const)("refuses a %s that carries an EXIF orientation of %i, asking for it saved as shown", async (format, orientation) => {
    const bytes = await made(format, 40, 20, orientation);
    const checked = await checkDecodable(bytes, factsOf(bytes, format), PIXELS);
    expect(checked).toMatchObject({ ok: false, reason: expect.stringContaining(`EXIF orientation of ${orientation}`) });
  });

  it.each(["jpeg", "png", "webp"] as const)("takes a %s whose orientation says it is shown as stored", async (format) => {
    const bytes = await made(format, 40, 20, 1);
    expect(await checkDecodable(bytes, factsOf(bytes, format), PIXELS)).toEqual({ ok: true });
  });

  it("refuses an AVIF turned by its own header, whose stored and shown sizes differ", async () => {
    const bytes = await made("avif", 40, 20, 6);
    expect(await checkDecodable(bytes, factsOf(bytes, "avif"), PIXELS)).toMatchObject({ ok: false, reason: expect.stringContaining("disagree on its size") });
  });

  it("refuses a photograph whose headers say one size and whose image is another", async () => {
    const bytes = await made("avif", 64, 48);
    const facts = { ...factsOf(bytes, "avif"), width: 6400, height: 4800 };
    const checked = await checkDecodable(bytes, facts, PIXELS);
    expect(checked).toMatchObject({ ok: false, reason: expect.stringContaining("disagree on its size") });
  });

  it("refuses a photograph the optimizer's library reads as another format", async () => {
    const bytes = await made("png", 8, 6);
    const checked = await checkDecodable(bytes, { format: "webp", bytes: bytes.length, width: 8, height: 6 }, PIXELS);
    expect(checked).toMatchObject({ ok: false, reason: expect.stringContaining("reads it as png") });
  });

  it("refuses a file that has the right headers but no image the library can open", async () => {
    for (const [bytes, format] of [[avifFile(8, 6), "avif"], [webpFile(12, 8), "webp"]] as const) {
      const checked = await checkDecodable(bytes, factsOf(bytes, format), PIXELS);
      expect(checked).toMatchObject({ ok: false, reason: expect.stringContaining("cannot open it") });
    }
  });

  it("refuses every photograph, saying why, when the library is not installed", async () => {
    const bytes = await made("png", 8, 6);
    for (const code of ["ERR_MODULE_NOT_FOUND", "MODULE_NOT_FOUND"]) {
      const missing = Object.assign(new Error("Cannot find package 'sharp'"), { code });
      const checked = await checkDecodable(bytes, factsOf(bytes, "png"), PIXELS, () => Promise.reject(missing));
      expect(checked).toMatchObject({ ok: false, reason: expect.stringContaining("not installed") });
    }
  });

  it("leaves a document alone", async () => {
    expect(await checkDecodable(new Uint8Array([37, 80, 68, 70]), { format: "pdf", bytes: 4, width: null, height: null }, PIXELS, () => Promise.reject(new Error("not read")))).toEqual({ ok: true });
  });
});
