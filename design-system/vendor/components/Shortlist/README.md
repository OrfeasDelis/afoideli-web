# Shortlist

Enhancement: visitors save collections, exact selections and models, then send them together in one enquiry. It is not a cart.

**Status:** proposed (one of two enhancements; replaces the live «Add to wishlist» and «Compare» buttons).

## Anatomy
Save toggle on cards and panels (`aria-pressed`, bookmark icon) · count badge in the header · drawer listing items with thumbnail, brand, name and selections («Loire · Noble · 120×280 cm · 6 mm») and a remove button · one primary action «Αίτημα για τις επιλογές» · note «Η λίστα δεν είναι παραγγελία: χωρίς τιμές και πληρωμή».

## Behaviour
Saving confirms with a polite toast; the count updates everywhere. Items keep their selections. In production keep the list in `localStorage` (wrapped in try/catch) so it survives page loads; it must also work when storage is blocked.

## Don't
No quantities, prices, totals, «checkout» or «καλάθι» wording.
