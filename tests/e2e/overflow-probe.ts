// What the end-to-end test of the preview route's widths runs in the page (tests/e2e/ds-preview.spec.ts, step 1.10):
// every box that cuts off, or scrolls sideways, content wider than itself, wherever it sits. A frame (.ad-frame) clips
// what runs past it, so a panel that scrolls sideways inside a frame, or a frame that cuts off what it holds, never
// widens the document, and the document's own width cannot tell. A box that lets what runs past it show
// (overflow-x: visible) is not counted: what it lets through is either cut off by a box that clips it, which is
// counted, or widens the document, which the test measures too, or shows whole, as the system draws past a box's edge
// on purpose (the chosen swatch's check, styles/components/swatch.css; an open popover past its facet,
// styles/components/filter-bar.css). Playwright serialises the function into the page, so it holds everything it uses.
// No colour or font literal appears here: npm run verify scans this file too.

/**
 * The containers built to scroll sideways (each component's stylesheet gives it `overflow-x: auto`): a technical
 * table's wrap, the category tabs' list below 1024px, the gallery's thumbnails and the composition's drawing.
 */
export const SIDEWAYS_SCROLLERS = [".ad-tablewrap", ".ad-tabs__list", ".ad-gallery__thumbs", ".ad-modules-wrap"].join(", ");

/** A box that cuts off or scrolls content wider than itself. */
export interface WideBox {
  /** Its tag and classes, and the label of the frame it sits in, if any. */
  readonly box: string;
  readonly scrollWidth: number;
  readonly clientWidth: number;
}

/**
 * Every box in the page that clips or scrolls what it holds (overflow-x other than visible) and holds content wider
 * than itself (scrollWidth > clientWidth), except: the containers built to scroll sideways (`scrollers`); a media frame
 * (.ad-media) whose image is zoomed, as a card's hover state zooms it (styles/components/collection-card.css), since
 * the frame clips the zoom by design; and what the system hides visually (.ad-sr, and the skip link while it has no
 * focus), a 1px box by design. Inline boxes clip nothing.
 */
export function wideBoxes(scrollers: string): WideBox[] {
  function clipsWiderContent(element: Element): element is HTMLElement {
    if (!(element instanceof HTMLElement) || element.scrollWidth <= element.clientWidth) return false;
    const { display, overflowX } = getComputedStyle(element);
    return overflowX !== "visible" && !["inline", "contents"].includes(display);
  }
  function zoomedMedia(element: Element): boolean {
    const image = element.matches(".ad-media") ? element.querySelector(":scope > img") : null;
    return image !== null && getComputedStyle(image).transform !== "none";
  }
  function frameLabel(element: Element): string {
    const label = element.closest(".ad-frame")?.querySelector(":scope > .ad-frame__label")?.textContent ?? "";
    return label === "" ? "" : ` in the frame «${label}»`;
  }
  return [...document.body.querySelectorAll("*")]
    .filter(clipsWiderContent)
    .filter((element) => !element.matches(scrollers) && !zoomedMedia(element) && element.closest(".ad-sr, .ad-skip:not(:focus)") === null)
    .map((element) => ({
      box: `${element.localName}${[...element.classList].map((name) => `.${name}`).join("")}${frameLabel(element)}`,
      scrollWidth: element.scrollWidth,
      clientWidth: element.clientWidth,
    }));
}
