// The system's markup as the site writes it, where SITE_PLAN.md or DECISIONS.md documents a difference (steps 1.7 and
// 1.9). A parity test compares a port with the system's markup changed in exactly the documented way, and each change
// first checks that it finds what it changes, so that no other difference is ever set aside. This module is the one
// place the documented differences live, grouped in site-markup/:
// - page.ts: the proof pages' spacing that M-11 moves onto site classes (withoutPageSpacing); the enquiry actions, which
//   the site writes as links to the enquiry form where the system writes buttons for its behaviour (withEnquiryLinks;
//   SITE_PLAN.md 1.3 and 3.9);
// - chrome.ts: the toast's live region on a wrapper (withToastRegion; DECISIONS.md 1.8, Toast); the header's count as
//   the server writes it (withUnreadCount) and «Προϊόντα» without a products panel (withPlainProductsLink); the mobile
//   navigation's logo at size-logo-min (withLogoAtMinimumWidth) and without its products accordion
//   (withoutProductsAccordion); thumbnails at their drawn size through next/image (withSizedThumbnails);
// - search.ts: the search field without the unconfirmed placeholder and hint, its thumbnails sized and one result
//   announced in the singular (withSingularCount), all made by siteSearchMarkup;
// - controls.ts: the swatch group's rest shown by `hidden` alone (withRestAsContents) and its tab stop on an available
//   option (withTabStopOnFirstAvailable); the filters' empty state without the unconfirmed paragraph
//   (withoutUnconfirmedEmptyBody), the count as focus target (withCountFocusTarget) and preset boxes ticked
//   (withTickedBoxes); the enquiry form's waiting submit marked aria-disabled (withWaitMarkedAria).
// A change that one test makes for one case of its own is written there, named and explained where it is made, with
// editMarkup (markup.ts).
export {
  SITE_LOGO_STYLE,
  SYSTEM_LOGO_STYLE,
  withLogoAtMinimumWidth,
  withoutProductsAccordion,
  withPlainProductsLink,
  withSizedThumbnails,
  withToastRegion,
  withUnreadCount,
} from "./site-markup/chrome.ts";
export {
  withCountFocusTarget,
  withoutUnconfirmedEmptyBody,
  withRestAsContents,
  withTabStopOnFirstAvailable,
  withTickedBoxes,
  withWaitMarkedAria,
} from "./site-markup/controls.ts";
export {
  declarations,
  PAGE_NAV_SPACING,
  SECTION_HEAD_SPACING,
  withEnquiryLinks,
  withoutPageSpacing,
  type Declaration,
  type PageSpacing,
} from "./site-markup/page.ts";
export { siteSearchMarkup, withoutHint, withoutPlaceholder, withSingularCount } from "./site-markup/search.ts";
