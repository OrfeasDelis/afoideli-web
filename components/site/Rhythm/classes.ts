// The site- classes that a page or a site piece puts on the component library's helpers, named once, so that no page
// spells them out: the section head's and page index's spacing, and the size-touch raise of the two helpers whose
// links the original stylesheet draws below size-touch, the smallest target the accessibility rules allow (the page
// index's and contact list's links).

/** On the section head's stack (SectionHead's className): gap space-3, margin-bottom space-8. */
export const SECTION_HEAD_CLASS = "site-sechead";
/** On the page index (PageNav's className): margin-top space-6, its links at least size-touch. */
export const PAGE_NAV_CLASS = "site-pagenav";
/** On .ad-contactlist (Contact's lists of addresses and phones): its links at least size-touch. */
export const CONTACT_LIST_CLASS = "site-contactlist";
