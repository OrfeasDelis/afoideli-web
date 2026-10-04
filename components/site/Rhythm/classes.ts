// The site- classes that a page or a site piece puts on the system's own helpers (styles/site.css), named once, so that
// no page spells them out: the section head's and page index's spacing (SITE_PLAN.md M-11), the size-touch raise of the
// helpers bundle.css draws below the system's own size-touch rule (3.9: the page index's and contact list's links;
// DECISIONS.md 1.9: the segmented control's buttons), and the column that narrows below its content (M-8).

/** On the section head's stack (SectionHead's className): gap space-3, margin-bottom space-8. */
export const SECTION_HEAD_CLASS = "site-sechead";
/** On the page index (PageNav's className): margin-top space-6, its links at least size-touch. */
export const PAGE_NAV_CLASS = "site-pagenav";
/** On .ad-contactlist (ShowroomCard's and MobileNav's contactListClassName): its links at least size-touch. */
export const CONTACT_LIST_CLASS = "site-contactlist";
/** On .ad-segmented (SwatchGroup's segmentedClassName): its buttons at least size-touch. */
export const SEGMENTED_CLASS = "site-segmented";
/** On a column of .ad-cols that holds a wide table: it narrows below its content, so the table scrolls in its region. */
export const COLUMN_CLASS = "site-col";
