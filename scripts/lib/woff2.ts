// Reads the tables of a WOFF2 font with Node built-ins only, no font library, to tell whether the font has a glyph for
// every monotonic Greek letter and figure, and tabular figures: tests/scripts/woff2.test.ts holds the five Manrope files
// that app/fonts.ts loads (design-system/vendor/fonts) to that.
// Spec: https://www.w3.org/TR/WOFF2/ (table directory, UIntBase128, one brotli stream).
import { brotliDecompressSync } from "node:zlib";

const WOFF2_SIGNATURE = 0x774f4632; // "wOF2"
const COLLECTION_FLAVOR = 0x74746366; // "ttcf"
const HEADER_BYTES = 48;
const ARBITRARY_TAG_INDEX = 63;

// The 63 known table tags, in the order of the WOFF2 specification (index = flags & 0x3f).
const KNOWN_TAGS = [
  "cmap", "head", "hhea", "hmtx", "maxp", "name", "OS/2", "post", "cvt ", "fpgm",
  "glyf", "loca", "prep", "CFF ", "VORG", "EBDT", "EBLC", "gasp", "hdmx", "kern",
  "LTSH", "PCLT", "VDMX", "vhea", "vmtx", "BASE", "GDEF", "GPOS", "GSUB", "EBSC",
  "JSTF", "MATH", "CBDT", "CBLC", "COLR", "CPAL", "SVG ", "sbix", "acnt", "avar",
  "bdat", "bloc", "bsln", "cvar", "fdsc", "feat", "fmtx", "fvar", "gvar", "hsty",
  "just", "lcar", "mort", "morx", "opbd", "prop", "trak", "Zapf", "Silf", "Glat",
  "Gloc", "Feat", "Sill",
] as const;

/** Monotonic Greek: the tonos capitals, Α–Ρ, Σ–Ω with dialytika, and every lower-case letter. */
export const MONOTONIC_GREEK: readonly number[] = Object.freeze([
  0x0386, 0x0388, 0x0389, 0x038a, 0x038c, 0x038e, 0x038f, 0x0390,
  ...range(0x0391, 0x03a1),
  ...range(0x03a3, 0x03ce),
]);

/** The ten figures, which must have a tabular form. */
export const DIGITS: readonly number[] = Object.freeze(range(0x0030, 0x0039));

export interface FontReport {
  readonly tables: readonly string[];
  readonly missingGreek: readonly number[];
  readonly missingDigits: readonly number[];
  readonly hasTabularFigures: boolean;
}

function range(from: number, to: number): number[] {
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}

function readUIntBase128(buf: Buffer, start: number): { value: number; next: number } {
  let value = 0;
  for (let i = 0; i < 5; i++) {
    const byte = buf[start + i];
    if (byte === undefined) throw new Error("WOFF2: truncated UIntBase128");
    if (i === 0 && byte === 0x80) throw new Error("WOFF2: UIntBase128 with a leading zero");
    value = value * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) {
      if (value > 0xffffffff) throw new Error("WOFF2: UIntBase128 overflow");
      return { value, next: start + i + 1 };
    }
  }
  throw new Error("WOFF2: UIntBase128 longer than five bytes");
}

interface DirectoryEntry {
  readonly tag: string;
  readonly length: number;
}

function readDirectory(file: Buffer, numTables: number): { entries: DirectoryEntry[]; end: number } {
  const entries: DirectoryEntry[] = [];
  let pos = HEADER_BYTES;
  for (let i = 0; i < numTables; i++) {
    const flags = file[pos];
    if (flags === undefined) throw new Error("WOFF2: truncated table directory");
    pos += 1;
    const tagIndex = flags & 0x3f;
    const transformVersion = (flags >> 6) & 0x03;
    let tag: string;
    if (tagIndex === ARBITRARY_TAG_INDEX) {
      tag = file.toString("latin1", pos, pos + 4);
      pos += 4;
    } else {
      tag = KNOWN_TAGS[tagIndex] ?? "";
    }
    const orig = readUIntBase128(file, pos);
    pos = orig.next;
    // glyf and loca are transformed when the version is 0; every other table when it is not 0.
    const isGlyfOrLoca = tag === "glyf" || tag === "loca";
    const transformed = isGlyfOrLoca ? transformVersion === 0 : transformVersion !== 0;
    let length = orig.value;
    if (transformed) {
      const transformLength = readUIntBase128(file, pos);
      pos = transformLength.next;
      length = transformLength.value;
    }
    entries.push({ tag, length });
  }
  return { entries, end: pos };
}

/** Decompresses a WOFF2 file and returns each table's bytes (transformed tables stay transformed). */
export function decodeWoff2Tables(file: Buffer): ReadonlyMap<string, Buffer> {
  if (file.length < HEADER_BYTES || file.readUInt32BE(0) !== WOFF2_SIGNATURE) {
    throw new Error("Not a WOFF2 file");
  }
  if (file.readUInt32BE(4) === COLLECTION_FLAVOR) throw new Error("WOFF2 collections are not supported");
  const numTables = file.readUInt16BE(12);
  const totalCompressedSize = file.readUInt32BE(20);
  const { entries, end } = readDirectory(file, numTables);
  const data = brotliDecompressSync(file.subarray(end, end + totalCompressedSize));
  const tables = new Map<string, Buffer>();
  let offset = 0;
  for (const entry of entries) {
    tables.set(entry.tag, data.subarray(offset, offset + entry.length));
    offset += entry.length;
  }
  if (offset > data.length) throw new Error("WOFF2: table lengths exceed the decompressed stream");
  return tables;
}

function lookupFormat4(table: Buffer, codePoint: number): number {
  if (codePoint > 0xffff) return 0;
  const segCount = table.readUInt16BE(6) / 2;
  const endOffset = 14;
  const startOffset = endOffset + segCount * 2 + 2;
  const deltaOffset = startOffset + segCount * 2;
  const rangeOffset = deltaOffset + segCount * 2;
  for (let i = 0; i < segCount; i++) {
    if (codePoint > table.readUInt16BE(endOffset + i * 2)) continue;
    const start = table.readUInt16BE(startOffset + i * 2);
    if (codePoint < start) return 0;
    const delta = table.readInt16BE(deltaOffset + i * 2);
    const idRangeOffset = table.readUInt16BE(rangeOffset + i * 2);
    if (idRangeOffset === 0) return (codePoint + delta) & 0xffff;
    const glyph = table.readUInt16BE(rangeOffset + i * 2 + idRangeOffset + (codePoint - start) * 2);
    return glyph === 0 ? 0 : (glyph + delta) & 0xffff;
  }
  return 0;
}

function lookupFormat12(table: Buffer, codePoint: number): number {
  const groups = table.readUInt32BE(12);
  for (let i = 0; i < groups; i++) {
    const base = 16 + i * 12;
    const start = table.readUInt32BE(base);
    const end = table.readUInt32BE(base + 4);
    if (codePoint >= start && codePoint <= end) return table.readUInt32BE(base + 8) + (codePoint - start);
  }
  return 0;
}

/** Returns a glyph lookup from the font's Unicode cmap subtable (format 12 preferred, else 4). */
export function makeCmapLookup(cmap: Buffer): (codePoint: number) => number {
  const count = cmap.readUInt16BE(2);
  let chosen: { format: number; table: Buffer } | null = null;
  for (let i = 0; i < count; i++) {
    const platform = cmap.readUInt16BE(4 + i * 8);
    const encoding = cmap.readUInt16BE(6 + i * 8);
    const offset = cmap.readUInt32BE(8 + i * 8);
    const isUnicode = platform === 0 || (platform === 3 && (encoding === 1 || encoding === 10));
    if (!isUnicode) continue;
    const format = cmap.readUInt16BE(offset);
    if (format === 12) chosen = { format, table: cmap.subarray(offset) };
    else if (format === 4 && chosen === null) chosen = { format, table: cmap.subarray(offset) };
  }
  if (chosen === null) throw new Error("cmap: no Unicode subtable of format 4 or 12");
  const { format, table } = chosen;
  return (codePoint) => (format === 12 ? lookupFormat12(table, codePoint) : lookupFormat4(table, codePoint));
}

/** The feature tags listed in a GSUB table's FeatureList. */
export function gsubFeatureTags(gsub: Buffer): ReadonlySet<string> {
  const featureListOffset = gsub.readUInt16BE(6);
  const count = gsub.readUInt16BE(featureListOffset);
  const tags = new Set<string>();
  for (let i = 0; i < count; i++) {
    const at = featureListOffset + 2 + i * 6;
    tags.add(gsub.toString("latin1", at, at + 4));
  }
  return tags;
}

/** Inspects a WOFF2 file: which monotonic Greek letters and figures lack a glyph, and whether `tnum` exists. */
export function inspectWoff2(file: Buffer): FontReport {
  const tables = decodeWoff2Tables(file);
  const cmap = tables.get("cmap");
  if (!cmap) throw new Error("Font has no cmap table");
  const glyphFor = makeCmapLookup(cmap);
  const gsub = tables.get("GSUB");
  return {
    tables: [...tables.keys()].sort(),
    missingGreek: MONOTONIC_GREEK.filter((cp) => glyphFor(cp) === 0),
    missingDigits: DIGITS.filter((cp) => glyphFor(cp) === 0),
    hasTabularFigures: gsub ? gsubFeatureTags(gsub).has("tnum") : false,
  };
}
