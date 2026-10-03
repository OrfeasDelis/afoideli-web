// How an <img> compares (step 1.7). A ported component renders images with next/image, as SITE_PLAN.md 4.1 requires,
// and next/image writes more than the system's templates do: its optimizer's address with a srcset, async decoding,
// a data-nimg marker, the intrinsic width and height, and a first style declaration that hides alt text while the file
// loads. None of it changes what the visitor sees or what the frame's CSS does (bundle.css sizes the image to its
// frame). So an <img> is read in one canonical form on both sides; everything else about it still counts: the alt
// text, the file, the loading mode, the object-position and any other style, and a display size.
import { assetForUrl, assetSize, imageTarget } from "./assets.ts";
import type { AttributeEntry } from "./markup.ts";

/** Attributes next/image writes on every <img> and the system never does. */
const NEXT_IMAGE_ATTRIBUTES: ReadonlySet<string> = new Set(["srcset", "sizes", "decoding", "data-nimg"]);
/** The declaration next/image puts first in an <img>'s style: transparent text, so that alt text never flashes. */
const NEXT_IMAGE_DECLARATION = /^\s*color\s*:\s*transparent\s*$/i;

function withoutNextImageStyle(style: string): string {
  return style
    .split(";")
    .filter((declaration) => declaration.trim() !== "" && !NEXT_IMAGE_DECLARATION.test(declaration))
    .join(";");
}

/**
 * An <img>'s attributes in canonical form:
 * - src names the file: a vendored file by its name (vendored:pv-orval-living.webp), whether written as the demo's
 *   /_blob/<id>, a static import's address or next/image's optimizer address; any other address with the optimizer
 *   unwrapped;
 * - srcset, sizes, decoding and data-nimg are left out;
 * - loading="eager" is left out, since eager is the default the system writes by omitting the attribute;
 * - next/image's transparent-text declaration is left out of style, and the rest of style is kept;
 * - width and height are left out when together they state the file's own size, which is what next/image writes for a
 *   view's image; a display size, such as the header logo's 168 × 41, is kept and compared.
 */
export function canonicalImage(attributes: readonly AttributeEntry[]): AttributeEntry[] {
  const valueOf = (name: string): string | undefined => attributes.find((attribute) => attribute.name === name)?.value;
  const asset = assetForUrl(valueOf("src") ?? "");
  const size = asset ? assetSize(asset) : undefined;
  const statesOwnSize = size !== undefined && valueOf("width") === String(size.width) && valueOf("height") === String(size.height);
  return attributes.flatMap(({ name, value }): AttributeEntry[] => {
    if (NEXT_IMAGE_ATTRIBUTES.has(name)) return [];
    if (name === "src") return [{ name, value: asset ? `vendored:${asset.name}` : imageTarget(value) }];
    if (name === "loading" && value === "eager") return [];
    if ((name === "width" || name === "height") && statesOwnSize) return [];
    if (name !== "style") return [{ name, value }];
    const style = withoutNextImageStyle(value);
    return style === "" ? [] : [{ name, value: style }];
  });
}
