// Focus inside a modal layer (step 1.8), after bundle.js's focus helpers (FOCUSABLE, visible, openDrawer and its Tab
// handler): focus moves to a layer's first control when it opens, and Tab and Shift+Tab wrap inside it.

/** Elements that can take focus; isTabbable decides which of them Tab reaches. */
const CANDIDATES = "a[href], area[href], button, input, select, textarea, summary, iframe, [tabindex], [contenteditable]";

/**
 * Whether the element is drawn, so that the visitor can see focus on it. CSS keeps a control in the page undrawn in two
 * ways. visibility: hidden or collapse, set on it or inherited (a descendant may set visible again): bundle.css hides
 * the search field's clear button this way while the field shows its placeholder. The computed value is read in every
 * engine, because Element.checkVisibility() ignores visibility unless an option asks, and that option was first named
 * checkVisibilityCSS, then visibilityProperty: Chrome before 121 and Firefox before 122, inside this site's browser
 * targets, know only the first name. display: none, on it or an ancestor: Element.checkVisibility() reports it; where
 * that is missing (Safari before 17.4, jsdom) only the hidden attribute catches it, which is how the system's drawer
 * templates show and hide their parts.
 */
export function isRendered(element: Element): boolean {
  const view = element.ownerDocument.defaultView;
  if (view !== null && view.getComputedStyle(element).visibility !== "visible") return false;
  return typeof element.checkVisibility === "function" ? element.checkVisibility() : true;
}

/** Whether focus can be moved to the element at all: not disabled, not hidden, not inert, and rendered. */
function canFocus(element: HTMLElement): boolean {
  if (element.matches(":disabled")) return false;
  if (element instanceof HTMLInputElement && element.type === "hidden") return false;
  if (element.closest("[hidden], [inert]") !== null) return false;
  return isRendered(element);
}

/** Whether Tab reaches the element: it can take focus and its tabindex is not negative (the scrim's is -1). */
function isTabbable(element: HTMLElement): boolean {
  return element.tabIndex >= 0 && canFocus(element);
}

/** The controls Tab reaches inside the container, in document order. */
export function tabbables(container: Element): readonly HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(CANDIDATES)).filter(isTabbable);
}

/** Moves focus into the container: to `preferred` when it is inside and can take focus, else to its first control. */
export function focusInside(container: HTMLElement, preferred?: HTMLElement | null): void {
  const target = preferred && container.contains(preferred) && canFocus(preferred) ? preferred : tabbables(container)[0];
  target?.focus();
}

/** Keeps Tab and Shift+Tab inside the container: past its last control focus wraps to the first, and back. */
export function trapTab(event: KeyboardEvent, container: HTMLElement): void {
  const controls = tabbables(container);
  if (controls.length === 0) {
    event.preventDefault();
    return;
  }
  const first = controls[0];
  const last = controls[controls.length - 1];
  const active = document.activeElement;
  const position = active instanceof HTMLElement ? controls.indexOf(active) : -1;
  if (event.shiftKey && position <= 0) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && (position === -1 || position === controls.length - 1)) {
    event.preventDefault();
    first.focus();
  }
}
