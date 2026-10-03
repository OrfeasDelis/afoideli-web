// The system's markup as the site writes it, where SITE_PLAN.md documents a difference (step 1.7). A parity test
// compares a port with the system's markup changed in exactly the documented way, and each change first checks that
// it finds what it changes, so that no other difference is ever set aside:
// - the proof pages' spacing that M-11 moves onto site classes (withoutPageSpacing);
// - the enquiry actions, which the site writes as links to the enquiry form where the system writes buttons for its
//   behaviour to wire (withEnquiryLinks; SITE_PLAN.md 1.3 and 3.9).
// A test writes a change of its own, named and explained where it is made, with editMarkup (markup.ts).
import { editMarkup } from "./markup.ts";

/**
 * Inline spacing that M-11 moves onto a site class. bundle.js spaces two of the helpers step 1.7 ports with inline
 * styles: the page recipes' private sectionHead() writes "--ad-stack:12px;margin-bottom:32px" on its stack, and
 * tpl.pageNav writes "margin-top:24px" on its row. M-11 carries the same values as tokens on site classes
 * (.site-sechead: gap space-3, margin-bottom space-8; .site-pagenav: margin-top space-6), which the page passes to the
 * port, so the port writes no inline style: an inline style would also outrank the site class. The tests check that
 * each value is its token's (tokens.ts).
 */
export interface PageSpacing {
  /** The inline style bundle.js writes, as it writes it. */
  readonly style: string;
  /** For each property of the style, the token whose value it has: the site class carries that token. */
  readonly tokens: Readonly<Record<string, string>>;
}

/** The section head's stack (sectionHead() in the page recipes): its gap and the space under it. */
export const SECTION_HEAD_SPACING: PageSpacing = {
  style: "--ad-stack:12px;margin-bottom:32px",
  tokens: { "--ad-stack": "space-3", "margin-bottom": "space-8" },
};

/** The page index's row (tpl.pageNav): the space above it. */
export const PAGE_NAV_SPACING: PageSpacing = {
  style: "margin-top:24px",
  tokens: { "margin-top": "space-6" },
};

/** One declaration of an inline style. */
export interface Declaration {
  readonly property: string;
  readonly value: string;
}

/** The declarations of an inline style, in order. */
export function declarations(style: string): readonly Declaration[] {
  return style
    .split(";")
    .filter((part) => part.trim() !== "")
    .map((part) => {
      const colon = part.indexOf(":");
      if (colon < 0) throw new Error(`"${part}" is not a declaration`);
      return { property: part.slice(0, colon).trim(), value: part.slice(colon + 1).trim() };
    });
}

/**
 * The system's markup of one element without the inline style M-11 moves to a site class. Throws unless the markup is
 * one element whose style is exactly that one.
 */
export function withoutPageSpacing(html: string, spacing: PageSpacing): string {
  return editMarkup(html, (fragment) => {
    const element = fragment.firstElementChild;
    if (!element || fragment.childNodes.length !== 1) throw new Error(`Expected one element, not: ${html.slice(0, 120)}`);
    const style = element.getAttribute("style");
    if (style !== spacing.style) {
      throw new Error(`Expected the inline style "${spacing.style}" that M-11 moves, found ${JSON.stringify(style)}`);
    }
    element.removeAttribute("style");
  });
}

/**
 * The system's markup with each <button> that `selector` finds written as a link to `href`: the same classes and
 * content, an href in place of type="button" and the behaviour's hooks, as EnquiryAction writes an enquiry action the
 * view gives the form's address. Throws unless the selector finds at least one element, and only buttons.
 */
export function withEnquiryLinks(html: string, selector: string, href: string): string {
  return editMarkup(html, (fragment) => {
    const buttons = [...fragment.querySelectorAll(selector)];
    if (buttons.length === 0) throw new Error(`Nothing matches ${selector} in the system's markup`);
    for (const button of buttons) {
      if (button.localName !== "button") throw new Error(`${selector} matches a <${button.localName}>, not a <button>`);
      const link = fragment.ownerDocument.createElement("a");
      link.className = button.className;
      link.setAttribute("href", href);
      link.append(...button.childNodes);
      button.replaceWith(link);
    }
  });
}
