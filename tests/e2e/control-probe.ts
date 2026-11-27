// What the end-to-end test of the preview route's controls runs in the page (tests/e2e/ds-preview-controls.spec.ts).
// Playwright serialises each function into the page, so each holds everything it uses. A control is what a visitor
// clicks to act (CONTROLS): a button, a native checkbox or radio, a summary, or an element of a clickable ARIA role.
// Links are left out: where each leads is checked by tests/app/preview-links.ts. No colour or font literal appears
// here: npm run verify scans this file too.

/** The elements a visitor clicks to act, in document order: the test finds a control again by its place among them. */
export const CONTROLS = [
  "button",
  'input[type="checkbox"]',
  'input[type="radio"]',
  "summary",
  '[role="button"]',
  '[role="checkbox"]',
  '[role="menuitem"]',
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
].join(", ");

export interface ControlView {
  /** Its place among the page's CONTROLS, in document order. */
  readonly index: number;
  /**
   * Whether a visitor can click it to act now: it is not a link, is enabled (neither disabled nor aria-disabled), sits
   * outside any inert part of the page, is drawn, and is not an option already chosen (a checked radio, the current
   * thumbnail or tab), which a click would only choose again.
   */
  readonly clickable: boolean;
  /** A native checkbox or radio that takes no pointer events (.ad-choice) is clicked through its label, as a visitor does. */
  readonly throughLabel: boolean;
}

/** The page's controls, as `selector` (CONTROLS) finds them, and whether a visitor can click each one now. */
export function listControls(selector: string): ControlView[] {
  function drawn(element: Element): boolean {
    const box = element.getBoundingClientRect();
    return box.width > 0 && box.height > 0 && element.checkVisibility({ visibilityProperty: true });
  }
  function chosen(element: Element): boolean {
    const current = element.getAttribute("aria-current");
    const checked =
      element.getAttribute("role") === "radio" ? element.getAttribute("aria-checked") === "true" : element.matches('input[type="radio"]:checked');
    return checked || (current !== null && current !== "false") || element.getAttribute("aria-selected") === "true";
  }
  return [...document.querySelectorAll(selector)].map((element, index) => {
    const label = element.tagName === "INPUT" && getComputedStyle(element).pointerEvents === "none" ? element.closest("label") : null;
    const enabled = !element.matches('a[href], :disabled, [aria-disabled="true"]') && element.closest("[inert]") === null;
    return { index, clickable: enabled && drawn(label ?? element) && !chosen(element), throughLabel: label !== null };
  });
}

/**
 * Whether a click at the control's centre reaches it or its label, once it is scrolled to the middle of the window. A
 * control that something else covers, such as a phone's header under its open inline drawer in the MobileNav preview,
 * is out of the mouse's reach but not of the keyboard's: the gallery draws that drawer inline, and an inline drawer is
 * not modal. The control is scrolled there at once: the page's own scrolling is smooth (html's scroll-behavior in
 * styles/base.css), and a smooth scroll would still be on its way when the control's box is read, so that a control
 * out of the window would seem covered.
 */
export function receivesClick(control: Element): boolean {
  control.scrollIntoView({ block: "center", inline: "center", behavior: "instant" });
  const box = control.getBoundingClientRect();
  const hit = document.elementFromPoint(box.left + box.width / 2, box.top + box.height / 2);
  const label = control.closest("label");
  return hit !== null && (control.contains(hit) || (label?.contains(hit) ?? false));
}

/** Waits until nothing in the page has changed for `quiet` ms (an image's own attributes do not count), `limit` ms at most. */
export function settle([quiet, limit]: readonly [number, number]): Promise<void> {
  return new Promise((resolve) => {
    let timer = setTimeout(finish, quiet);
    const cap = setTimeout(finish, limit);
    const observer = new MutationObserver((records) => {
      if (records.every((record) => record.type === "attributes" && record.target.nodeName === "IMG")) return;
      clearTimeout(timer);
      timer = setTimeout(finish, quiet);
    });
    observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
    function finish(): void {
      observer.disconnect();
      clearTimeout(timer);
      clearTimeout(cap);
      resolve();
    }
  });
}

/** What startWatch leaves in the page for stopWatch. */
interface Watch {
  /** The control about to be acted on, kept by reference: acting on it may remove it (a saved item's remove button). */
  readonly control: Element;
  /** The value or check of every field when the watch started, as one string. */
  readonly fields: string;
  readonly fieldState: () => string;
  /** The changes to the page since the watch started, an image's own attributes left out. */
  readonly changes: () => number;
  readonly stop: () => void;
}

type WatchedWindow = Window & { adPreviewWatch?: Watch };

/** Starts counting what changes in the page before `control` is acted on, and notes every field's value or check. */
export function startWatch(control: Element): void {
  const fieldState = (): string =>
    [...document.querySelectorAll<HTMLInputElement>("input, select, textarea")]
      .map((field) => (field.type === "checkbox" || field.type === "radio" ? String(field.checked) : field.value))
      .join("\u0001");
  let count = 0;
  const observer = new MutationObserver((records) => {
    count += records.filter((record) => !(record.type === "attributes" && record.target.nodeName === "IMG")).length;
  });
  observer.observe(document.body, { subtree: true, childList: true, attributes: true, characterData: true });
  (window as WatchedWindow).adPreviewWatch = { control, fields: fieldState(), fieldState, changes: () => count, stop: () => observer.disconnect() };
}

/**
 * Ends the watch that startWatch began, once its control has been acted on: whether the page changed, a field's value
 * or check changed, or focus moved somewhere other than the control, its label or the page's body.
 */
export function stopWatch(): boolean {
  const watch = (window as WatchedWindow).adPreviewWatch;
  if (watch === undefined) throw new Error("startWatch has not run in this page");
  watch.stop();
  const { control } = watch;
  const focus = document.activeElement;
  const label = control.closest("label");
  const focusMoved = focus !== null && focus !== document.body && !control.contains(focus) && !(label?.contains(focus) ?? false);
  return watch.changes() > 0 || watch.fieldState() !== watch.fields || focusMoved;
}
