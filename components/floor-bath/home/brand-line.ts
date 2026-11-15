// The brand line's keyboard path (BrandLine.tsx): the line slides by moving its track left, from 0 to one line's width, and its
// box clips what lies outside (overflow: clip, so focus never scrolls it). A brand that takes focus is brought whole into view by
// setting the track's offset, at the nearest edge as scrolling would; the loop then resumes from there without a jump.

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
