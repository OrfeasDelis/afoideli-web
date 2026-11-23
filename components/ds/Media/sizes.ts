// The `sizes` values for the images the site places, so the browser picks the file that fits the slot and not the
// largest one (next/image writes a srcset from them). The page container is 1440px wide at most, with margins of 16,
// 32 and 40px at the system's two breakpoints (600px and 1024px) and a gutter of about 24px; the values are those
// slots' widths, rounded up. A prototype addition: the system's template sets none.
import { minWidth, sizes, SYSTEM_LG, SYSTEM_MD, SYSTEM_PAGE_MAX } from "@/components/site/widths";

/** Collection cards and entry tiles: three across from 1024px, two from 600px, one below. */
export const SIZES_CARD_THREE = sizes([[minWidth(SYSTEM_PAGE_MAX), "440px"], [minWidth(SYSTEM_LG), "calc((100vw - 128px) / 3)"], [minWidth(SYSTEM_MD), "calc((100vw - 88px) / 2)"]], "calc(100vw - 32px)");
/**
 * A site listing's collection cards (round 17, wave 8, BR-22): three across from 1024px, two from 600px, and two below 600px
 * too, where the site's pages stand them two across on a phone (styles/floor-bath/restyle.css): the page's column (margins
 * of 18px) less the gap of 18px, halved. The preview route keeps the system's one across and SIZES_CARD_THREE.
 */
export const SIZES_CARD_LISTING = sizes([[minWidth(SYSTEM_PAGE_MAX), "440px"], [minWidth(SYSTEM_LG), "calc((100vw - 128px) / 3)"], [minWidth(SYSTEM_MD), "calc((100vw - 88px) / 2)"]], "calc(50vw - 27px)");
/** Model cards: three across from 1024px, two below. */
export const SIZES_CARD_MODEL = sizes([[minWidth(SYSTEM_PAGE_MAX), "440px"], [minWidth(SYSTEM_LG), "calc((100vw - 128px) / 3)"]], "calc((100vw - 56px) / 2)");
/** A photograph in a column of about half the page (span 6 or 7) from 1024px, the page's width below. */
export const SIZES_HALF = sizes([[minWidth(SYSTEM_PAGE_MAX), "800px"], [minWidth(SYSTEM_LG), "58vw"]], "100vw");
/** A photograph in a column of about a third of the page (span 5) from 1024px. */
export const SIZES_THIRD = sizes([[minWidth(SYSTEM_PAGE_MAX), "560px"], [minWidth(SYSTEM_LG), "42vw"]], "100vw");
/** A photograph across the page's content, or to the window's edges. */
export const SIZES_FULL = "100vw";
/** A thumbnail of 64 or 72px. */
export const SIZES_THUMB = "72px";
