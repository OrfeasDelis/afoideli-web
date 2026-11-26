// lib/content/sources/image-size.ts, the header reader with which integrity rule 4 (lib/content/integrity/files.ts)
// compares an ImageRef's width and height with the file. It uses Node built-ins only; the fixtures are the smallest
// headers of each format it reads.
import { describe, expect, it } from "vitest";
import { imageSize } from "@/lib/content/sources/image-size";
import { ascii, avif, box, bytes, jpeg, png, riff, u16le, u24le, u32be } from "./image-bytes";

describe("imageSize", () => {
  it("reads PNG and GIF headers", () => {
    expect(imageSize(png(800, 1000))).toEqual({ width: 800, height: 1000 });
    expect(imageSize(bytes(ascii("GIF89a"), u16le(320), u16le(200), [0]))).toEqual({ width: 320, height: 200 });
  });

  it("reads a JPEG's frame header after other segments and fill bytes", () => {
    expect(imageSize(jpeg(1600, 2000))).toEqual({ width: 1600, height: 2000 });
  });

  it("reads the three WebP encodings", () => {
    const lossy = riff("VP8 ", [0, 0, 0, 0x9d, 0x01, 0x2a, ...u16le(1200), ...u16le(900)]);
    // VP8L: 14 bits of width - 1, then 14 bits of height - 1, after the 0x2f signature.
    const w = 640 - 1;
    const h = 480 - 1;
    const lossless = riff("VP8L", [0x2f, w & 0xff, ((w >> 8) & 0x3f) | ((h & 0x3) << 6), (h >> 2) & 0xff, (h >> 10) & 0xf]);
    const extended = riff("VP8X", [0, 0, 0, 0, ...u24le(2048 - 1), ...u24le(1536 - 1)]);
    expect(imageSize(lossy)).toEqual({ width: 1200, height: 900 });
    expect(imageSize(lossless)).toEqual({ width: 640, height: 480 });
    expect(imageSize(extended)).toEqual({ width: 2048, height: 1536 });
  });

  it("reads an AVIF's image spatial extents", () => {
    expect(imageSize(avif(3000, 2000))).toEqual({ width: 3000, height: 2000 });
  });

  it("returns null for other files and for truncated headers", () => {
    expect(imageSize(bytes(ascii("%PDF-1.7")))).toBeNull();
    expect(imageSize(png(800, 1000).slice(0, 20))).toBeNull();
    expect(imageSize(jpeg(10, 10).slice(0, 12))).toBeNull();
    expect(imageSize(bytes([0xff, 0xd8, 0x00, 0x00]))).toBeNull();
    expect(imageSize(bytes([0xff, 0xd8, 0xff, 0xda, 0x00, 0x02]))).toBeNull();
    expect(imageSize(riff("VP8Z", [0, 0, 0, 0]))).toBeNull();
    expect(imageSize(riff("VP8 ", [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]))).toBeNull();
    expect(imageSize(avif(10, 10).slice(0, 40))).toBeNull();
    expect(imageSize(bytes(box("ftyp", [...ascii("isom"), 0, 0, 0, 0])))).toBeNull();
    expect(imageSize(bytes(box("ftyp", [...ascii("avif"), 0, 0, 0, 0]), u32be(0)))).toBeNull();
    expect(imageSize(new Uint8Array())).toBeNull();
  });
});
