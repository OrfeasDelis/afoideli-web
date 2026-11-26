// The site's widths, in one place, and the helpers that write them into a media condition and a `sizes` attribute, so
// that moving a width is one edit here. They are the tokens of styles/tokens.css: the window's widths at which the page
// templates and the chrome change (--bp-mobile, --bp-nav-collapse), the page's width (--max), and the page container's
// widths at which the components of components/ui change (--layout-bp-md, --layout-bp-lg). A stylesheet cannot read a
// custom property in a media query, so the sheets of styles/ write the same numbers, and tests/site/widths.test.ts holds
// them, and the tokens, to this module; it also holds every other file of the site's code to these helpers. Pure: client
// components use it too.

/** The phone layout: to 760px (--bp-mobile). */
export const PHONE_MAX = 760;
/** The first width above it, where its tablet layout starts. */
export const PHONE_UP = 761;
/** The collapsed navigation (the menu panel's accordions, the header's short row): to 1050px (--bp-nav-collapse). */
export const COLLAPSE_MAX = 1050;
/** The first width above it, where the wide layouts start. */
export const WIDE_UP = 1051;
/** The page width (--max): the widest the page's column is drawn, and so the width a slot stops growing at. */
export const PAGE_MAX = 1560;
/** Where the page's margins stop being their 18px floor and become 3vw (--g: clamp(18px, 3vw, 50px)). */
export const GUTTER_UP = 600;
/** Home's category tiles stand one across to 900px (home.css), the one width of their own. */
export const HOME_TILES_MAX = 900;
/** The product sheet's photographs stay in view as its column scrolls in a window at least 800px tall (product.css). */
export const TALL_WINDOW_MIN = 800;

/**
 * The page container's widths (--layout-bp-md, --layout-bp-lg): the components of components/ui change their layout at
 * 600px and 1024px of div.ad-page's width.
 */
export const SYSTEM_MD = 600;
export const SYSTEM_LG = 1024;
/**
 * The width at which the `sizes` attributes of components/ui (components/ui/Media/sizes.ts) stop growing: 1440px, the
 * original design package's page width. The page itself is drawn to PAGE_MAX, 1560px, so above 1440px those attributes
 * understate a slot; the value decides which image file a browser takes, and changing it changes the images served.
 */
export const SYSTEM_PAGE_MAX = 1440;

/** A media condition from a width up: `(min-width: 761px)`. */
export const minWidth = (px: number): string => `(min-width: ${px}px)`;

/** A media condition up to a width: `(max-width: 760px)`. */
export const maxWidth = (px: number): string => `(max-width: ${px}px)`;

/** A `sizes` attribute: each slot's size after its media condition, the first that holds applying, then the size where none does. */
export function sizes(steps: readonly (readonly [condition: string, size: string])[], otherwise: string): string {
  return [...steps.map(([condition, size]) => `${condition} ${size}`), otherwise].join(", ");
}
