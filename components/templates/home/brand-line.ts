// The brand line's keyboard path (BrandLine.tsx): the line slides by moving its track left, from 0 to one line's width, and its
// box clips what lies outside (overflow: clip, so focus never scrolls it). A brand that takes focus is brought whole into view by
// setting the track's offset, at the nearest edge as scrolling would; the loop then resumes from there without a jump. And the
// address a logo is fetched from (round 17, wave 8, BR-17).
import { getImageProps } from "next/image";

export interface LineItem {
  /** The brand's left edge within the track, in px. */
  readonly start: number;
  readonly width: number;
}

/**
 * The track offset (px, between 0 and one line's width) that shows `item` whole in a box `viewportWidth` wide, given the
 * current `offset`: unchanged when the item already shows whole; else its left edge at the box's left when it lies to the left,
 * its right edge at the box's right when it lies to the right.
 */
export function offsetToShow(item: LineItem, viewportWidth: number, offset: number, lineWidth: number): number {
  const left = item.start - offset;
  if (left >= 0 && left + item.width <= viewportWidth) return offset;
  const wanted = left < 0 ? item.start : item.start + item.width - viewportWidth;
  return Math.min(Math.max(wanted, 0), lineWidth);
}

/** A logo's slot is at most 140px wide and 40px tall (home.css, .fb-home-brand__logo). */
const LOGO_SLOT = { width: 140, height: 40 } as const;

/**
 * Where a logo is fetched from (BR-17): a raster file through the image optimizer at the slot's width and twice it, as the
 * Brands page fetches the same files (A-28), never its raw file (4Design's is 2,560px wide); an SVG as it is, since the
 * optimizer serves none.
 */
export function logoSource(src: string): { readonly src: string; readonly srcSet?: string } {
  if (src.toLowerCase().endsWith(".svg")) return { src };
  const { props } = getImageProps({ src, alt: "", ...LOGO_SLOT });
  return props.srcSet === undefined ? { src: props.src } : { src: props.src, srcSet: props.srcSet };
}
