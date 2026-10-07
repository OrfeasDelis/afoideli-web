// The `sizes` values for the images the site places, so the browser picks the file that fits the slot and not the
// largest one (next/image writes a srcset from them). The page container is 1440px wide at most, with margins of 16,
// 32 and 40px at the system's two breakpoints (600px and 1024px) and a gutter of about 24px; the values are those
// slots' widths, rounded up. A prototype addition: the system's template sets none.

/** Collection cards and entry tiles: three across from 1024px, two from 600px, one below. */
export const SIZES_CARD_THREE = "(min-width: 1440px) 440px, (min-width: 1024px) calc((100vw - 128px) / 3), (min-width: 600px) calc((100vw - 88px) / 2), calc(100vw - 32px)";
/** Model cards: three across from 1024px, two below. */
export const SIZES_CARD_MODEL = "(min-width: 1440px) 440px, (min-width: 1024px) calc((100vw - 128px) / 3), calc((100vw - 56px) / 2)";
/** A photograph in a column of about half the page (span 6 or 7) from 1024px, the page's width below. */
export const SIZES_HALF = "(min-width: 1440px) 800px, (min-width: 1024px) 58vw, 100vw";
/** A photograph in a column of about a third of the page (span 5) from 1024px. */
export const SIZES_THIRD = "(min-width: 1440px) 560px, (min-width: 1024px) 42vw, 100vw";
/** A photograph across the page's content, or to the window's edges. */
export const SIZES_FULL = "100vw";
/** A thumbnail of 64 or 72px. */
export const SIZES_THUMB = "72px";
