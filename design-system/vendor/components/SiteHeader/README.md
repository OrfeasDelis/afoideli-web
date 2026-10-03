# SiteHeader

The global bar: logo, the five approved sections, search, language and the enquiry shortlist.

**Status:** structure retained from afoideli.gr (Εταιρεία, Προϊόντα, Brands, Moodboard, Επικοινωνία; Αρχική is the logo). Visual treatment proposed.

## Anatomy
1. Logo link (home).
2. Primary navigation: `ad-navlink` items, `type-nav`. «Προϊόντα» is a disclosure button that opens the products panel (`ad-mega`).
3. Tools: search (icon button), language `EL / EN`, shortlist with count badge, menu button below 1024px.
4. Products panel: every category with its live sub-categories, plus «Όλα τα προϊόντα» and «Όλα τα brands». No images, no counts.

## Behaviour
- The current section carries the 2px rule (`border-rule`, `color-border-strong`) under its label: the logo's device, used as the only active marker.
- Below 1024px container width the navigation collapses into `MobileNav`; search and shortlist stay visible.
- Escape or a click outside closes the products panel and returns focus to «Προϊόντα».
- A skip link («Μετάβαση στο περιεχόμενο») is the first focusable element.

## Data the consumer provides
`lang` (`el` | `en`), the active section id, the categories tree (id, Greek and English label, sub-categories) and the shortlist count.

## Do / don't
- Do keep the bar at 72px (`layout-header-height`) and 56px below 1024px.
- Don't add a breadcrumb trail under the header (retained preference). Use `CategoryTabs` on listings and the single back link on detail pages.
- Don't add a second call to action to the header. The enquiry routes live where the product is.
