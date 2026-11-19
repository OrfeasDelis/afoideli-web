// What a media upload must be, checked on its bytes and never on its name or its declared type (docs/agent-api.md):
//   - its leading bytes are one of the accepted formats (JPEG, PNG, WebP, AVIF, PDF), and the one its extension names;
//     an SVG, an HTML page or any other file named .jpg is none of them, whatever it says it is;
//   - it is complete: a PNG ends with its IEND chunk, a JPEG with its end-of-image marker (zero padding allowed), a
//     WebP's RIFF size and an AVIF's top-level boxes cover the file exactly, a PDF ends with %%EOF; a truncated upload, or
//     one with a page appended after the image, is refused;
//   - a photograph's pixel size is readable by the site's own reader (lib/content/sources/image-size.ts, which integrity
//     rule 4 uses), its longest side and its pixel count within limits the image optimizer can decode;
//   - its size is within the format's limit (lib/agent-api/limits.ts).
import { imageSize } from "../content/sources/image-size.ts";
import { MAX_IMAGE_BYTES, MAX_IMAGE_PIXELS, MAX_IMAGE_SIDE, MAX_PDF_BYTES } from "./limits.ts";
import type { MediaFormat } from "./paths.ts";

export interface MediaFacts {
  readonly format: MediaFormat;
  readonly bytes: number;
  /** The pixel size of a photograph; null for a document. */
  readonly width: number | null;
  readonly height: number | null;
}

export type MediaCheck = { readonly ok: true; readonly facts: MediaFacts } | { readonly ok: false; readonly reason: string };

const LABEL: Readonly<Record<MediaFormat, string>> = { jpeg: "JPEG", png: "PNG", webp: "WebP", avif: "AVIF", pdf: "PDF" };
const ARTICLE: Readonly<Record<MediaFormat, string>> = { jpeg: "a", png: "a", webp: "a", avif: "an", pdf: "a" };

const MB = 1024 * 1024;
const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** The IEND chunk every PNG ends with: length 0, type, CRC. */
const PNG_END = [0, 0, 0, 0, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82];
const AVIF_BRANDS = new Set(["avif", "avis"]);
/** A PDF's end-of-file marker lies within its last kilobyte. */
const PDF_TAIL = 1024;
/** The RIFF header before the chunk size counts: "RIFF" and the size itself. */
const RIFF_HEADER = 8;

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function u32be(bytes: Uint8Array, at: number): number {
  return (((bytes[at] ?? 0) << 24) | ((bytes[at + 1] ?? 0) << 16) | ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0)) >>> 0;
}

function u32le(bytes: Uint8Array, at: number): number {
  return ((bytes[at] ?? 0) | ((bytes[at + 1] ?? 0) << 8) | ((bytes[at + 2] ?? 0) << 16) | ((bytes[at + 3] ?? 0) << 24)) >>> 0;
}

function startsWith(bytes: Uint8Array, prefix: readonly number[]): boolean {
  return bytes.length >= prefix.length && prefix.every((byte, i) => bytes[i] === byte);
}

/** The format a file's leading bytes declare, or null when they are none of the accepted ones. */
export function sniffFormat(bytes: Uint8Array): MediaFormat | null {
  if (startsWith(bytes, PNG_SIGNATURE)) return "png";
  if (startsWith(bytes, [0xff, 0xd8, 0xff])) return "jpeg";
  if (bytes.length >= 12 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 4) === "WEBP") return "webp";
  if (bytes.length >= 12 && ascii(bytes, 4, 4) === "ftyp" && AVIF_BRANDS.has(ascii(bytes, 8, 4))) return "avif";
  if (bytes.length >= 5 && ascii(bytes, 0, 5) === "%PDF-") return "pdf";
  return null;
}

function jpegComplete(bytes: Uint8Array): boolean {
  let end = bytes.length;
  while (end > 0 && bytes[end - 1] === 0) end -= 1;
  return end >= 4 && bytes[end - 2] === 0xff && bytes[end - 1] === 0xd9;
}

/** Whether the top-level boxes of an ISO base media file cover it exactly (a box of size 0 runs to the end). */
function boxesComplete(bytes: Uint8Array): boolean {
  let at = 0;
  while (at < bytes.length) {
    if (at + 8 > bytes.length) return false;
    const size = u32be(bytes, at);
    if (size === 0) return true;
    // A 64-bit size (size 1) follows the type; a file this check accepts is far below 4 GB, so its high half is 0.
    const length = size === 1 ? (u32be(bytes, at + 8) === 0 ? u32be(bytes, at + 12) : Number.POSITIVE_INFINITY) : size;
    if (length < 8) return false;
    at += length;
  }
  return at === bytes.length;
}

/** Whether the file ends where its format says it ends. */
export function isComplete(bytes: Uint8Array, format: MediaFormat): boolean {
  switch (format) {
    case "png":
      return bytes.length >= PNG_SIGNATURE.length + PNG_END.length && PNG_END.every((byte, i) => bytes[bytes.length - PNG_END.length + i] === byte);
    case "jpeg":
      return jpegComplete(bytes);
    case "webp":
      return u32le(bytes, 4) + RIFF_HEADER === bytes.length;
    case "avif":
      return boxesComplete(bytes);
    case "pdf":
      return ascii(bytes, Math.max(0, bytes.length - PDF_TAIL), PDF_TAIL).includes("%%EOF");
  }
}

function refused(reason: string): MediaCheck {
  return { ok: false, reason };
}

function maxBytes(format: MediaFormat): number {
  return format === "pdf" ? MAX_PDF_BYTES : MAX_IMAGE_BYTES;
}

/** The facts of an upload whose name says `expected`, or why it is refused. */
export function checkMedia(bytes: Uint8Array, expected: MediaFormat): MediaCheck {
  const limit = maxBytes(expected);
  if (bytes.length > limit) return refused(`the file is larger than ${limit / MB} MB, the limit for ${ARTICLE[expected]} ${LABEL[expected]}`);
  const found = sniffFormat(bytes);
  if (found === null) return refused("the file is not a JPEG, PNG, WebP, AVIF or PDF file: its leading bytes are none of them");
  if (found !== expected) return refused(`the file is ${ARTICLE[found]} ${LABEL[found]}, but its name says ${LABEL[expected]}`);
  if (!isComplete(bytes, found)) return refused(`the file is incomplete: ${ARTICLE[found]} ${LABEL[found]} that does not end where its format says it ends`);
  if (found === "pdf") return { ok: true, facts: { format: found, bytes: bytes.length, width: null, height: null } };
  const size = imageSize(bytes);
  if (size === null) return refused("the photograph's pixel size cannot be read from its header");
  if (size.width > MAX_IMAGE_SIDE || size.height > MAX_IMAGE_SIDE) {
    return refused(`the photograph is ${size.width}×${size.height} pixels: each side is at most ${MAX_IMAGE_SIDE} pixels`);
  }
  if (size.width * size.height > MAX_IMAGE_PIXELS) {
    return refused(`the photograph is ${size.width}×${size.height} pixels: at most ${MAX_IMAGE_PIXELS} pixels in all`);
  }
  return { ok: true, facts: { format: found, bytes: bytes.length, width: size.width, height: size.height } };
}
