// A hero's own shape for the stylesheet (round 15, review): the tile layout's wide opener and the fittings opener on
// narrow screens frame the photograph in its own ratio, so that nothing its caption names is cut. The ratio is the
// file's, as the record states its pixels; the stylesheet reads it as --fb-hero-ratio.
import type { CSSProperties } from "react";
import type { ImageView } from "@/lib/content";

export function heroRatio(image: Pick<ImageView, "width" | "height">): CSSProperties {
  return { "--fb-hero-ratio": `${image.width} / ${image.height}` } as CSSProperties;
}

/**
 * The hero's own width for the stylesheet (A-15): a window-wide opener is drawn no wider than its file, centred on the page's
 * ground, so a small file is never enlarged past its pixels. The stylesheet reads it as --fb-hero-max.
 */
export function heroWidth(image: Pick<ImageView, "width">): CSSProperties {
  return { "--fb-hero-max": `${image.width}px` } as CSSProperties;
}
