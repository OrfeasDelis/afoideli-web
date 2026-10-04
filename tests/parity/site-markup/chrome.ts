// The site differences of the page's chrome, step 1.9 (site-markup.ts lists them all): the header, the mobile
// navigation, the drawers' thumbnails and the toast. Each change first checks that it finds what it changes.
import { editMarkup } from "../markup.ts";

/**
 * The system's toast with its live region moved onto a wrapper. tpl.toast writes role="status" and aria-live="polite"
 * on .ad-toast itself, which bundle.css hides (display: none) until a message arrives, and a region that appears
 * together with its text is not reliably announced. The site's Toast keeps the polite region on a wrapper that is
 * always rendered and never hidden, with the system's .ad-toast inside it, otherwise unchanged (DECISIONS.md 1.8,
 * Toast). Throws unless the markup is one .ad-toast carrying exactly that role and aria-live.
 */
export function withToastRegion(html: string): string {
  return editMarkup(html, (fragment) => {
    const toast = fragment.firstElementChild;
    if (!toast || fragment.childNodes.length !== 1 || !toast.classList.contains("ad-toast")) {
      throw new Error(`Expected the system's one .ad-toast, not: ${html.slice(0, 120)}`);
    }
    if (toast.getAttribute("role") !== "status" || toast.getAttribute("aria-live") !== "polite") {
      throw new Error(`Expected .ad-toast to carry role="status" and aria-live="polite": ${html.slice(0, 120)}`);
    }
    const region = fragment.ownerDocument.createElement("div");
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    toast.removeAttribute("role");
    toast.removeAttribute("aria-live");
    toast.replaceWith(region);
    region.append(toast);
  });
}

/**
 * The header's saved count as the server writes it: 0, with data-count="0", which bundle.css hides. The saved list is
 * read only after the page loads (DECISIONS.md 1.8, Saved list). Throws unless the markup has exactly one count.
 */
export function withUnreadCount(html: string): string {
  return editMarkup(html, (fragment) => {
    const counts = [...fragment.querySelectorAll("[data-ad-count]")];
    if (counts.length !== 1 || counts[0] === undefined) throw new Error(`Expected one saved count in the header: ${html.slice(0, 120)}`);
    counts[0].setAttribute("data-count", "0");
    counts[0].textContent = "0";
  });
}

/**
 * The system's header without its products panel (SITE_PLAN.md 1.2): «Προϊόντα» a link to its page like the other
 * sections, keeping its current state, and no .ad-mega. Throws unless the header has one panel and one panel button.
 */
export function withPlainProductsLink(html: string): string {
  return editMarkup(html, (fragment) => {
    const buttons = [...fragment.querySelectorAll("button.ad-navlink[aria-controls]")];
    const panels = [...fragment.querySelectorAll(".ad-mega")];
    const [button] = buttons;
    if (buttons.length !== 1 || panels.length !== 1 || button === undefined) {
      throw new Error(`Expected one products button and one products panel: ${html.slice(0, 120)}`);
    }
    const link = fragment.ownerDocument.createElement("a");
    link.className = "ad-navlink";
    link.setAttribute("href", "#");
    const current = button.getAttribute("aria-current");
    if (current !== null) link.setAttribute("aria-current", current);
    link.textContent = button.textContent;
    button.replaceWith(link);
    panels.forEach((panel) => panel.remove());
  });
}

/** The inline style tpl.mobileNav writes on the drawer's logo, and the one the site writes. */
export const SYSTEM_LOGO_STYLE = "width:120px;height:auto";
export const SITE_LOGO_STYLE = "width:var(--size-logo-min);height:auto";

/**
 * The system's mobile navigation with its logo at size-logo-min, the Logo README's smallest digital width, below which
 * the lockup's light top line breaks up on 1× screens; tpl.mobileNav writes 120px (DECISIONS.md 1.7, open points).
 * Throws unless the drawer's head holds one logo with the 120px style.
 */
export function withLogoAtMinimumWidth(html: string): string {
  return editMarkup(html, (fragment) => {
    const logos = [...fragment.querySelectorAll(".ad-drawer__head > img")];
    if (logos.length !== 1 || logos[0]?.getAttribute("style") !== SYSTEM_LOGO_STYLE) {
      throw new Error(`Expected one drawer logo styled "${SYSTEM_LOGO_STYLE}": ${html.slice(0, 160)}`);
    }
    logos[0].setAttribute("style", SITE_LOGO_STYLE);
  });
}

/**
 * The system's mobile navigation without its products accordion, the first row: the site's navigation has none
 * (SITE_PLAN.md 1.2: no category pages), only the sections. Throws unless that row holds the accordion.
 */
export function withoutProductsAccordion(html: string): string {
  return editMarkup(html, (fragment) => {
    const row = fragment.querySelector(".ad-navlist > li");
    if (row === null || row.querySelector(":scope > button.ad-navlist__item[aria-controls]") === null) {
      throw new Error(`Expected the products accordion as the first row: ${html.slice(0, 160)}`);
    }
    row.remove();
  });
}

/**
 * The system's thumbnails as next/image writes them: at the size bundle.css draws them, as width and height, loading
 * lazily. The search index and the saved list keep an image's address, not its file's size, which next/image needs, so
 * the optimizer serves a file of the drawn size (the search results' 48px, the saved list's 64px); both sit in drawers
 * that stay closed until they are opened. Throws when a thumbnail the selector finds already sets its size or loading.
 */
export function withSizedThumbnails(html: string, selector: string, size: number): string {
  return editMarkup(html, (fragment) => {
    for (const image of fragment.querySelectorAll(selector)) {
      if (["width", "height", "loading"].some((name) => image.hasAttribute(name))) {
        throw new Error(`The system's thumbnail already sets its size or loading: ${image.outerHTML}`);
      }
      image.setAttribute("width", String(size));
      image.setAttribute("height", String(size));
      image.setAttribute("loading", "lazy");
    }
  });
}
