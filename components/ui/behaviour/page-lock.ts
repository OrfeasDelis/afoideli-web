// What a modal drawer does to the page behind it: the page becomes inert and does not scroll until the drawer closes.
// The original design package leaves both undefined and the stylesheet has no rule for them, so both are set on the
// elements themselves: the `inert` attribute on what lies outside the drawer, `overflow: hidden` on the root element.

/** Live regions stay out of the inert page, so the toast and the filter count are still announced under a drawer. */
const LIVE_REGION = '[aria-live]:not([aria-live="off"]), [role="status"], [role="alert"], [role="log"]';

/**
 * Makes everything in the page inert except the layer, its ancestors and live regions, and returns the function that
 * undoes it. It walks from the layer up to the child of <body> (.ad-page), marking the siblings at each level; a
 * sibling that holds a live region is entered rather than marked. Nothing outside .ad-page is touched, and an element
 * that was inert before stays inert after.
 */
export function inertOutside(layer: Element): () => void {
  const marked: Element[] = [];
  const markAllBut = (parent: Element, keep: Element | null): void => {
    for (const child of Array.from(parent.children)) {
      if (child === keep || child.matches(LIVE_REGION)) continue;
      if (child.querySelector(LIVE_REGION) !== null) markAllBut(child, null);
      else if (!child.hasAttribute("inert")) {
        child.setAttribute("inert", "");
        marked.push(child);
      }
    }
  };
  const body = layer.ownerDocument.body;
  for (let node = layer; node.parentElement !== null && node.parentElement !== body; node = node.parentElement) {
    markAllBut(node.parentElement, node);
  }
  let restored = false;
  return () => {
    if (restored) return;
    restored = true;
    for (const element of marked) element.removeAttribute("inert");
  };
}

/** Locks held now, and the root's own overflow from before the first of them. */
let locks = 0;
let pageOverflow = "";

/**
 * Stops the page scrolling and returns the function that releases this lock. The root element keeps its scroll
 * position; its own overflow setting comes back when the last lock is released.
 */
export function lockScroll(): () => void {
  const root = document.documentElement;
  if (locks === 0) {
    pageOverflow = root.style.overflow;
    root.style.overflow = "hidden";
  }
  locks += 1;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    locks -= 1;
    if (locks === 0) root.style.overflow = pageOverflow;
  };
}
