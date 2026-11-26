// tests/agent-api/media-files.ts: the whole media files the agent API's tests upload. The PNG builder writes its grid
// with buffers: built pixel by pixel in JavaScript arrays, the 12-megapixel photograph of media.test.ts takes 4 to 13
// seconds and about 440 MB, and outlasts its test's limit on a busy machine. It must write the very bytes the plain
// definition gives, and a decoder must read the result as the grid it describes.
import { crc32, deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { ascii, bytes, u32be } from "../content/image-bytes";
import { pngFile } from "./media-files";

/** The PNG as the plain definition writes it, pixel by pixel: the reference for small sizes. */
function plainPng(width: number, height: number): Uint8Array {
  const chunk = (type: string, data: Uint8Array): number[] => {
    const body = Uint8Array.from([...ascii(type), ...data]);
    return [...u32be(data.length), ...body, ...u32be(crc32(body))];
  };
  const ihdr = Uint8Array.from([...u32be(width), ...u32be(height), 8, 2, 0, 0, 0]);
  const grey = (x: number, y: number): number => (((x >> 3) + (y >> 3)) % 2 === 0 ? 200 : 90);
  const scanlines: number[] = [];
  for (let y = 0; y < height; y += 1) {
    scanlines.push(0);
    for (let x = 0; x < width; x += 1) scanlines.push(grey(x, y), grey(x, y), grey(x, y));
  }
  const pixels = deflateSync(Uint8Array.from(scanlines));
  return bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], chunk("IHDR", ihdr), chunk("IDAT", pixels), chunk("IEND", new Uint8Array(0)));
}

describe("pngFile", () => {
  it.each([
    [1, 1],
    [4, 3],
    [13, 9],
    [16, 16],
    [40, 30],
    [17, 33],
  ])("writes the bytes of the plain definition at %i×%i", (width, height) => {
    expect(Buffer.from(pngFile(width, height)).equals(Buffer.from(plainPng(width, height)))).toBe(true);
  });

  it("gives a plain Uint8Array of its own, as the earlier builder did", () => {
    const png = pngFile(4, 3);
    expect(Object.getPrototypeOf(png)).toBe(Uint8Array.prototype);
    expect(png.byteOffset).toBe(0);
    expect(png.buffer.byteLength).toBe(png.length);
  });

  it("is read by the optimizer's decoder as the grid of two greys, in 8-pixel squares", async () => {
    const { default: sharp } = await import("sharp");
    const { data, info } = await sharp(pngFile(17, 9)).raw().toBuffer({ resolveWithObject: true });
    expect({ width: info.width, height: info.height, channels: info.channels }).toEqual({ width: 17, height: 9, channels: 3 });
    const at = (x: number, y: number): number[] => [...data.subarray((y * 17 + x) * 3, (y * 17 + x) * 3 + 3)];
    expect(at(0, 0)).toEqual([200, 200, 200]);
    expect(at(7, 7)).toEqual([200, 200, 200]);
    expect(at(8, 0)).toEqual([90, 90, 90]);
    expect(at(0, 8)).toEqual([90, 90, 90]);
    expect(at(8, 8)).toEqual([200, 200, 200]);
    expect(at(16, 0)).toEqual([200, 200, 200]);
    expect(at(16, 8)).toEqual([90, 90, 90]);
  });

  it("builds the 12-megapixel photograph media.test.ts needs, which the decoder reads at its size", async () => {
    const { default: sharp } = await import("sharp");
    const png = pngFile(4000, 3000);
    const meta = await sharp(png).metadata();
    expect({ format: meta.format, width: meta.width, height: meta.height }).toEqual({ format: "png", width: 4000, height: 3000 });
  });
});
