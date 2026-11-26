// The smallest headers of each image format the integrity pass reads (rule 4, lib/content/integrity/files.ts), built
// byte by byte for the image-size and source tests.

export const ascii = (text: string): number[] => [...text].map((char) => char.charCodeAt(0));
export const u16be = (n: number): number[] => [(n >> 8) & 0xff, n & 0xff];
export const u16le = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff];
export const u24le = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];
export const u32be = (n: number): number[] => [(n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff];
export const bytes = (...parts: number[][]): Uint8Array => Uint8Array.from(parts.flat());

export function png(width: number, height: number): Uint8Array {
  return bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], u32be(13), ascii("IHDR"), u32be(width), u32be(height), [8, 2, 0, 0, 0]);
}

/** A JPEG whose frame header (SOF0) follows an APP1 segment and a fill byte. */
export function jpeg(width: number, height: number): Uint8Array {
  const app1 = [0xff, 0xe1, ...u16be(8), ...ascii("Exif"), 0, 0];
  const fill = [0xff];
  const sof0 = [0xff, 0xc0, ...u16be(11), 8, ...u16be(height), ...u16be(width), 1, 1, 0x11, 0];
  return bytes([0xff, 0xd8], app1, fill, sof0, [0xff, 0xda, 0, 2]);
}

/** An ISO base media box: size, type, content. */
export function box(type: string, content: number[]): number[] {
  return [...u32be(8 + content.length), ...ascii(type), ...content];
}

/** An AVIF whose `ispe` property sits in meta > iprp > ipco. */
export function avif(width: number, height: number): Uint8Array {
  const ispe = box("ispe", [0, 0, 0, 0, ...u32be(width), ...u32be(height)]);
  const meta = box("meta", [0, 0, 0, 0, ...box("hdlr", [0, 0, 0, 0, ...ascii("pict")]), ...box("iprp", box("ipco", ispe))]);
  return bytes(box("ftyp", [...ascii("avif"), 0, 0, 0, 0, ...ascii("mif1")]), meta);
}

/** A WebP container holding one chunk. */
export function riff(chunk: string, payload: number[]): Uint8Array {
  return bytes(ascii("RIFF"), u32be(0), ascii("WEBP"), ascii(chunk), u32be(payload.length), payload);
}
