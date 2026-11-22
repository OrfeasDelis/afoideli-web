// A photograph's second reading, by the image library the site's image optimizer uses (sharp, a dependency of the site
// at the version Next.js asks for): it must read the format and the pixel size that lib/agent-api/media.ts read from the file's own
// headers. A file the two read differently (an AVIF whose first size box is not its primary image's, for one) is refused,
// and so is a file sharp cannot open, since the optimizer could not show it either. Sharp reads the headers only and
// decodes no pixels, so this costs little; its own pixel limit is set to the API's. Without sharp, no photograph is
// accepted: the check fails closed. A photograph that carries an EXIF orientation other than 1 is refused too: it is
// stored one way and shown another (a phone's portrait is a landscape raster with orientation 6), so the size the site
// reads from its headers, which the records must state, is not the one the image optimizer serves, and its frame would
// take the wrong shape (CD-10). An AVIF turned by its own header reads two sizes, and is refused as a disagreement.
// A document (PDF) is not read here.
import type { MediaFacts } from "./media.ts";

export type DecodeCheck = { readonly ok: true } | { readonly ok: false; readonly reason: string };

interface ImageMetadata {
  readonly format?: string;
  readonly compression?: string;
  readonly width?: number;
  readonly height?: number;
  /** The EXIF orientation, 1 to 8: 1 is shown as stored; absent when the file carries none. */
  readonly orientation?: number;
}

/** Reads an image's headers; throws when it cannot. */
export type ReadMetadata = (bytes: Uint8Array, maxPixels: number) => Promise<ImageMetadata>;

/** sharp's name for each format the API takes; an AVIF is HEIF with AV1 inside. */
const SHARP_FORMAT: Readonly<Record<string, string>> = { jpeg: "jpeg", png: "png", webp: "webp", avif: "heif" };

const MISSING = "the image library of the site's image optimizer (sharp) is not installed here: run npm install, then upload it again";

async function sharpMetadata(bytes: Uint8Array, maxPixels: number): Promise<ImageMetadata> {
  const { default: sharp } = await import("sharp");
  return sharp(bytes, { limitInputPixels: maxPixels }).metadata();
}

function disagreement(facts: MediaFacts, read: ImageMetadata): string | null {
  const format = SHARP_FORMAT[facts.format];
  if (read.format !== format || (facts.format === "avif" && read.compression !== "av1")) {
    return `the image library of the site's optimizer reads it as ${read.format ?? "no format it knows"}, not as ${facts.format}`;
  }
  if (read.orientation !== undefined && read.orientation !== 1) {
    return `it carries an EXIF orientation of ${read.orientation}, so it is shown turned or mirrored from how it is stored: save it with the turn applied (orientation 1, or none) and upload it again`;
  }
  if (read.width !== facts.width || read.height !== facts.height) {
    return `its headers disagree on its size: ${facts.width ?? "?"}x${facts.height ?? "?"} in one place, ${read.width ?? "?"}x${read.height ?? "?"} for the image itself`;
  }
  return null;
}

/** Whether the optimizer's image library reads `bytes` as the photograph `facts` describes. */
export async function checkDecodable(bytes: Uint8Array, facts: MediaFacts, maxPixels: number, read: ReadMetadata = sharpMetadata): Promise<DecodeCheck> {
  if (facts.format === "pdf") return { ok: true };
  let metadata: ImageMetadata;
  try {
    metadata = await read(bytes, maxPixels);
  } catch (error) {
    const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
    const missing = code === "ERR_MODULE_NOT_FOUND" || code === "MODULE_NOT_FOUND";
    return { ok: false, reason: missing ? MISSING : "the image library of the site's optimizer cannot open it" };
  }
  const reason = disagreement(facts, metadata);
  return reason === null ? { ok: true } : { ok: false, reason };
}
