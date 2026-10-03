# MobileNav

Below 1024px the menu button opens a full-height panel with products first, then the other sections, language and showroom phones.

**Status:** proposed.

## Anatomy
Head (logo, close) · «Προϊόντα» accordion with the eleven categories and «Όλα τα προϊόντα» · Εταιρεία, Brands, Moodboard, Επικοινωνία · `EL / EN` · one-tap phone links for both showrooms.

## Behaviour
- `role="dialog"`, `aria-modal="true"`; focus moves to the first control, stays trapped inside, and returns to the menu button on close.
- Escape, the close button or the scrim (`color-scrim`) closes it. The panel slides in over `duration-slow` with `easing-standard`; no motion under reduced-motion.
- Rows are at least 56px tall; links inside the accordion at least `size-touch`.

## Route back to the catalogue
On collection and model pages the bar keeps the shortlist and search, and the page itself starts with the single back link to the listing (with filters kept). There is no breadcrumb trail.
