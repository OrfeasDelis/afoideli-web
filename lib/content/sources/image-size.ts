// The pixel size in an image file's header, for integrity rule 4 (integrity/files.ts): an ImageRef's width and height
// match the file. Node built-ins only, like scripts/lib/woff2.ts: PNG, GIF, JPEG, WebP (VP8, VP8L, VP8X) and AVIF.
// A JPEG's EXIF orientation is not applied: the size is the stored pixel grid. Anything unreadable is null.

export interface PixelSize {
  readonly width: number;
  readonly height: number;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
/** JPEG markers that begin a frame header and carry its size: SOF0-3, 5-7, 9-11, 13-15. */
const SOF_MARKERS = new Set([0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf]);
const AVIF_BRANDS = new Set(["avif", "avis"]);

function ascii(bytes: Uint8Array, start: number, length: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + length));
}

function u16be(bytes: Uint8Array, at: number): number {
  return ((bytes[at] ?? 0) << 8) | (bytes[at + 1] ?? 0);
}

function u16le(bytes: Uint8Array, at: number): number {
  return (bytes[at] ?? 0) | ((bytes[at + 1] ?? 0) << 8);
}

function u24le(bytes: Uint8Array, at: number): number {
  return (bytes[at] ?? 0) | ((bytes[at + 1] ?? 0) << 8) | ((bytes[at + 2] ?? 0) << 16);
}

function u32be(bytes: Uint8Array, at: number): number {
  return (((bytes[at] ?? 0) << 24) | ((bytes[at + 1] ?? 0) << 16) | ((bytes[at + 2] ?? 0) << 8) | (bytes[at + 3] ?? 0)) >>> 0;
}

function sized(width: number, height: number): PixelSize | null {
  return width > 0 && height > 0 ? { width, height } : null;
}

function png(bytes: Uint8Array): PixelSize | null {
  if (bytes.length < 24 || !PNG_SIGNATURE.every((byte, i) => bytes[i] === byte) || ascii(bytes, 12, 4) !== "IHDR") return null;
  return sized(u32be(bytes, 16), u32be(bytes, 20));
}

function gif(bytes: Uint8Array): PixelSize | null {
  const signature = ascii(bytes, 0, 6);
  if (bytes.length < 10 || (signature !== "GIF87a" && signature !== "GIF89a")) return null;
  return sized(u16le(bytes, 6), u16le(bytes, 8));
}

function jpeg(bytes: Uint8Array): PixelSize | null {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
  let at = 2;
  while (at + 4 <= bytes.length) {
    if (bytes[at] !== 0xff) return null;
    const marker = bytes[at + 1] ?? 0;
    if (marker === 0xff) {
      at += 1; // a fill byte before the marker
    } else if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd8)) {
      at += 2; // a marker without a segment
    } else if (marker === 0xd9 || marker === 0xda) {
      return null; // end of image, or the scan began before any frame header
    } else if (SOF_MARKERS.has(marker)) {
      return at + 9 <= bytes.length ? sized(u16be(bytes, at + 7), u16be(bytes, at + 5)) : null;
    } else {
      at += 2 + u16be(bytes, at + 2);
    }
  }
  return null;
}

/** Bytes each WebP chunk needs before its size can be read. */
const WEBP_HEADER = { "VP8 ": 30, VP8L: 25, VP8X: 30 } as const;

function webp(bytes: Uint8Array): PixelSize | null {
  if (bytes.length < 16 || ascii(bytes, 0, 4) !== "RIFF" || ascii(bytes, 8, 4) !== "WEBP") return null;
  const chunk = ascii(bytes, 12, 4);
  if (!(chunk in WEBP_HEADER) || bytes.length < WEBP_HEADER[chunk as keyof typeof WEBP_HEADER]) return null;
  if (chunk === "VP8 ") {
    if (bytes[23] !== 0x9d || bytes[24] !== 0x01 || bytes[25] !== 0x2a) return null;
    return sized(u16le(bytes, 26) & 0x3fff, u16le(bytes, 28) & 0x3fff);
  }
  if (chunk === "VP8L") {
    if (bytes[20] !== 0x2f) return null;
    const [b0 = 0, b1 = 0, b2 = 0, b3 = 0] = bytes.subarray(21, 25);
    return sized(1 + (((b1 & 0x3f) << 8) | b0), 1 + (((b3 & 0x0f) << 10) | (b2 << 2) | ((b1 & 0xc0) >> 6)));
  }
  return sized(1 + u24le(bytes, 24), 1 + u24le(bytes, 27));
}

interface Box {
  readonly type: string;
  readonly start: number;
  readonly end: number;
}

/** The boxes between `start` and `end`, each with the range of its content. */
function boxes(bytes: Uint8Array, start: number, end: number): Box[] {
  const found: Box[] = [];
  let at = start;
  while (at + 8 <= end) {
    const size = u32be(bytes, at);
    const boxEnd = size === 0 ? end : at + size;
    if (size !== 0 && size < 8) break;
    found.push({ type: ascii(bytes, at + 4, 4), start: at + 8, end: Math.min(boxEnd, end) });
    at = boxEnd;
  }
  return found;
}

function child(bytes: Uint8Array, parent: Box | undefined, type: string, skip = 0): Box | undefined {
  return parent ? boxes(bytes, parent.start + skip, parent.end).find((item) => item.type === type) : undefined;
}

function avif(bytes: Uint8Array): PixelSize | null {
  const top = boxes(bytes, 0, bytes.length);
  const ftyp = top[0];
  if (ftyp?.type !== "ftyp" || !AVIF_BRANDS.has(ascii(bytes, ftyp.start, 4))) return null;
  // meta and ispe are full boxes: four bytes of version and flags precede their content.
  const meta = top.find((item) => item.type === "meta");
  const ispe = child(bytes, child(bytes, child(bytes, meta, "iprp", 4), "ipco"), "ispe");
  if (!ispe || ispe.start + 12 > ispe.end) return null;
  return sized(u32be(bytes, ispe.start + 4), u32be(bytes, ispe.start + 8));
}

/** The pixel size an image file declares in its header, or null when the header is not one of these formats. */
export function imageSize(bytes: Uint8Array): PixelSize | null {
  return png(bytes) ?? gif(bytes) ?? jpeg(bytes) ?? webp(bytes) ?? avif(bytes);
}
