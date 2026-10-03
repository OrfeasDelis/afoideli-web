# FilterBar

Facet filters for catalogue listings: popover per facet on desktop, one bottom sheet on phones, active chips, a live result count, reset and an honest empty state.

**Status:** proposed (no facets were observed on afoideli.gr listings; «Όψη πέτρας» shows 116 collections on one page).

## Anatomy
1. Facet buttons (`ad-filterbtn`) with the number of active options.
2. Popover: checkbox list (`ad-check`) with per-option counts, «Επαναφορά» and «Εμφάνιση (n)».
3. Sort select: «Προτεινόμενα» and «Αλφαβητικά (Α–Ω)». No price sorting: the site has no prices.
4. Result line: «5 συλλογές» (`role="status"`), active chips (one per option, each removes itself) and «Καθαρισμός φίλτρων».
5. Phone: one «Φίλτρα» button opens `ad-drawer--bottom` with an accordion per facet and a sticky «Εμφάνιση (n)».

## Behaviour
- OR within a facet, AND across facets. Counts for an option reflect the other active facets; options that would return nothing are disabled but stay visible.
- Desktop and sheet inputs are the same filter state.
- Long lists show «Εμφανίζονται 24 από 116» and a «Εμφάνιση 24 ακόμη» button. No infinite scroll: the count stays visible and the footer reachable.

## Which facets
Only facets the catalogue data supports for that category. For tiles: Brand, Όψη, Χρήση, Μορφή, Πάχος. For washbasins: installation (already the live sub-categories), brand, finish. A field existing in the data does not make it a facet. Items with no value for a facet simply don't match it; never invent a value to fill a facet.

## Empty result
Say that nothing matches, offer «Καθαρισμός φίλτρων» and a human route (showroom visit). Never show a blank grid.
