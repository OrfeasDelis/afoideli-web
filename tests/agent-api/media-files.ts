// Whole media files for the agent API's tests, built byte by byte: each is complete as the upload check reads it (a PNG
// ends with IEND, a JPEG with EOI, a WebP's RIFF size covers the file, an AVIF's boxes cover it, a PDF ends with %%EOF).
// The PNG is a real one, which an image decoder reads too. Nothing here is a supplier's file.
import { crc32, deflateSync } from "node:zlib";
import { ascii, box, bytes, u16be, u32be } from "../content/image-bytes";

const u32le = (n: number): number[] => [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
const u24le = (n: number): number[] => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff];

function pngChunk(type: string, data: Uint8Array): number[] {
  const body = Uint8Array.from([...ascii(type), ...data]);
  return [...u32be(data.length), ...body, ...u32be(crc32(body))];
}

/** A real PNG of the given size: a grid of two greys, which any decoder reads. */
export function pngFile(width: number, height: number): Uint8Array {
  const ihdr = Uint8Array.from([...u32be(width), ...u32be(height), 8, 2, 0, 0, 0]);
  const row = (y: number): number[] => [0, ...Array.from({ length: width }, (_, x) => ((x >> 3) + (y >> 3)) % 2 === 0 ? [200, 200, 200] : [90, 90, 90]).flat()];
  const pixels = deflateSync(Uint8Array.from(Array.from({ length: height }, (_, y) => row(y)).flat()));
  return bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], pngChunk("IHDR", ihdr), pngChunk("IDAT", pixels), pngChunk("IEND", new Uint8Array(0)));
}

/** A PNG whose header declares a size, with no pixels behind it: what a decompression bomb looks like to the check. */
export function pngHeaderOnly(width: number, height: number): Uint8Array {
  const ihdr = Uint8Array.from([...u32be(width), ...u32be(height), 8, 2, 0, 0, 0]);
  return bytes([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], pngChunk("IHDR", ihdr), pngChunk("IEND", new Uint8Array(0)));
}

/** A JPEG: start of image, an APP0 segment, a frame header with the size, a scan, end of image. */
export function jpegFile(width: number, height: number): Uint8Array {
  const app0 = [0xff, 0xe0, ...u16be(16), ...ascii("JFIF"), 0, 1, 1, 0, 0, 1, 0, 1, 0, 0];
  const sof0 = [0xff, 0xc0, ...u16be(11), 8, ...u16be(height), ...u16be(width), 1, 1, 0x11, 0];
  const sos = [0xff, 0xda, ...u16be(8), 1, 1, 0, 0, 0x3f, 0, 0x12, 0x34, 0x56];
  return bytes([0xff, 0xd8], app0, sof0, sos, [0xff, 0xd9]);
}

/** A WebP with a VP8X chunk, whose RIFF size covers the whole file. */
export function webpFile(width: number, height: number): Uint8Array {
  const vp8x = [...ascii("VP8X"), ...u32le(10), 0, 0, 0, 0, ...u24le(width - 1), ...u24le(height - 1)];
  const body = [...ascii("WEBP"), ...vp8x];
  return bytes(ascii("RIFF"), u32le(body.length), body);
}

/** An AVIF: ftyp, meta with the size in ispe, and an mdat, the boxes covering the file. */
export function avifFile(width: number, height: number): Uint8Array {
  const ispe = box("ispe", [0, 0, 0, 0, ...u32be(width), ...u32be(height)]);
  const meta = box("meta", [0, 0, 0, 0, ...box("hdlr", [0, 0, 0, 0, ...ascii("pict")]), ...box("iprp", box("ipco", ispe))]);
  return bytes(box("ftyp", [...ascii("avif"), 0, 0, 0, 0, ...ascii("mif1")]), meta, box("mdat", [1, 2, 3, 4]));
}

/** A one-page PDF in outline: the header, an object, the end-of-file marker. */
export function pdfFile(): Uint8Array {
  return Uint8Array.from(ascii("%PDF-1.4\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n"));
}

/** An SVG that runs a script: what must never pass for a photograph. */
export function svgFile(): Uint8Array {
  return Uint8Array.from(ascii('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(document.domain)</script></svg>'));
}

/** An HTML page that runs a script. */
export function htmlFile(): Uint8Array {
  return Uint8Array.from(ascii("<!doctype html><html><body><script>alert(document.domain)</script></body></html>"));
}

/** The first `length` bytes of a file, or all but the last `-length`. */
export function cut(file: Uint8Array, length: number): Uint8Array {
  return file.subarray(0, length < 0 ? file.length + length : length);
}

/** The file with bytes appended. */
export function withTail(file: Uint8Array, tail: readonly number[]): Uint8Array {
  return Uint8Array.from([...file, ...tail]);
}
