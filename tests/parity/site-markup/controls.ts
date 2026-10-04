// The site differences of the interactive controls, step 1.9 (site-markup.ts lists them all): the swatch group's rest
// and tab stop, the filters' empty state, focus target and ticked boxes, and the enquiry form's waiting submit. Each
// change first checks that it finds what it changes.
import type { Lang } from "../harness.ts";
import { editMarkup } from "../markup.ts";
import { systemWord } from "../register.ts";

const NO_DISPLAY_RULE = /^\s*(?:display\s*:\s*contents\s*;?)?\s*$/i;

/**
 * The system's swatch group with the rest of its options as the site writes it. bundle.js shows tpl.swatchGroup's
 * .ad-swatches__rest by removing `hidden` and setting display: contents, so that the options flow in the group's row,
 * and hides it by restoring `hidden` and clearing the declaration. The site writes display: contents from the start and
 * lets `hidden` alone carry the state (SITE_PLAN.md 4.4, step 1.9): bundle.css hides every [hidden] element inside
 * .ad-page with display: none !important, which outranks the inline declaration. Throws unless the markup holds exactly
 * one rest whose style is none, empty, or the declaration bundle.js writes.
 */
export function withRestAsContents(html: string): string {
  return editMarkup(html, (fragment) => {
    const rests = [...fragment.querySelectorAll(".ad-swatches__rest")];
    if (rests.length !== 1) throw new Error(`Expected one .ad-swatches__rest, found ${rests.length}`);
    const style = rests[0].getAttribute("style") ?? "";
    if (!NO_DISPLAY_RULE.test(style)) throw new Error(`Expected the rest's style to be the one bundle.js writes, not "${style}"`);
    rests[0].setAttribute("style", "display: contents");
  });
}

/**
 * The system's swatch group with its one tab stop on the first available option, where the site's radio group puts it
 * when the chosen option cannot take focus (DECISIONS.md 1.8, Radio group: the tab stop): nothing is chosen, so
 * tpl.swatch writes no tabindex="0" and Tab passes the whole group; or the chosen option is unavailable, where
 * tpl.swatch keeps the stop. Throws when the system's stop is already on an available option, or no option is available.
 */
export function withTabStopOnFirstAvailable(html: string): string {
  return editMarkup(html, (fragment) => {
    const radios = [...fragment.querySelectorAll('[role="radio"]')];
    const available = radios.filter((radio) => radio.getAttribute("aria-disabled") !== "true");
    const stops = radios.filter((radio) => radio.getAttribute("tabindex") === "0");
    if (stops.some((stop) => available.includes(stop))) throw new Error("The system's tab stop is already on an available option");
    if (available.length === 0) throw new Error("No option of the group is available");
    stops.forEach((stop) => stop.setAttribute("tabindex", "-1"));
    available[0].setAttribute("tabindex", "0");
  });
}

/**
 * The system's listing without the empty state's paragraph. The system's emptyBody («…οι σύμβουλοί μας μπορούν να
 * προτείνουν εναλλακτικές από όλη τη γκάμα») claims a service and the breadth of the range: it stays out of messages
 * until the client confirms it (messages/register.json, emptyBody; DECISIONS.md 1.6), and the empty state keeps its
 * title, its clear button and the visit link. Throws unless the empty state holds exactly that paragraph.
 */
export function withoutUnconfirmedEmptyBody(html: string, lang: Lang): string {
  return editMarkup(html, (fragment) => {
    const paragraphs = [...fragment.querySelectorAll(".ad-empty > p")];
    const [paragraph] = paragraphs;
    if (paragraphs.length !== 1 || paragraph.textContent !== systemWord(lang, "emptyBody")) {
      throw new Error(`Expected the empty state to hold the system's emptyBody alone, found ${paragraphs.length} paragraphs`);
    }
    paragraph.remove();
  });
}

/**
 * The system's listing with its result count ready to take focus (tabindex="-1"), as the site leaves it once a clear
 * button that hides itself (in the list head or the empty state) has sent focus there. bindFilters makes the count
 * focusable after a chip's removal only, and after clear all leaves focus on the page's body, which the system's own
 * rule forbids (30-accessibility.md: focus is never removed without a replacement). Throws unless the list head holds
 * one count that cannot take focus yet.
 */
export function withCountFocusTarget(html: string): string {
  return editMarkup(html, (fragment) => {
    const counts = [...fragment.querySelectorAll(".ad-listhead > .ad-resultcount")];
    const [count] = counts;
    if (counts.length !== 1 || count.hasAttribute("tabindex")) {
      throw new Error(`Expected one result count in the list head without a tabindex, found ${counts.length}`);
    }
    count.setAttribute("tabindex", "-1");
  });
}

/**
 * The system's listing with the checked attribute on both boxes (the popover's and the sheet's) of each option given.
 * FilterBar renders a preset selection's boxes ticked (a preview's defaultSelection), and React writes the checked
 * attribute on a box it renders ticked and keeps it there (ReactDOMInput syncs that attribute when it creates the box,
 * then only the checked property), where the preview's script ticks by the property alone. The visitor sees the
 * property, :checked, either way. Throws unless each option has its two boxes, neither carrying the attribute yet.
 */
export function withTickedBoxes(html: string, ticks: readonly (readonly [facet: string, option: string])[]): string {
  return editMarkup(html, (fragment) => {
    for (const [facet, option] of ticks) {
      const boxes = [...fragment.querySelectorAll(`input[data-facet="${facet}"][value="${option}"]`)];
      if (boxes.length !== 2 || boxes.some((box) => box.hasAttribute("checked"))) {
        throw new Error(`Expected two boxes of ${facet}:${option} without the checked attribute, found ${boxes.length}`);
      }
      boxes.forEach((box) => box.setAttribute("checked", ""));
    }
  });
}

/**
 * The system's enquiry form while its demonstration waits, as the site marks it. bundle.js disables the submit button;
 * the port marks it aria-disabled, which bundle.css styles the same way (.ad-btn[disabled], .ad-btn[aria-disabled=
 * "true"]), so that state stays in aria-* (SITE_PLAN.md 4.4, step 1.9) and focus stays on the button. Throws unless the
 * form's submit button is disabled and busy.
 */
export function withWaitMarkedAria(html: string): string {
  return editMarkup(html, (fragment) => {
    const button = fragment.querySelector('button[type="submit"]');
    if (button === null || !button.hasAttribute("disabled") || button.getAttribute("aria-busy") !== "true") {
      throw new Error("Expected the system's submit button disabled and busy while the demonstration waits");
    }
    button.removeAttribute("disabled");
    button.setAttribute("aria-disabled", "true");
  });
}
