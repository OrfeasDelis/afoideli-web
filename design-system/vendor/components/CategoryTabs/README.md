# CategoryTabs

Sub-category links under a category title, in the live catalogue's order, with Greek labels.

**Status:** relationships retained from afoideli.gr; Greek labels proposed (the live Greek site shows English labels such as «Stone Look»).

## Anatomy and states
- A `nav` with a horizontal list of links; the current one has `aria-current="page"` and the 2px rule.
- Hover: text moves from `color-text-secondary` to `color-text-primary`.
- At 1024px and above the list wraps; below, it scrolls on one line with an edge fade and the current item scrolled into view.

## Content rules
- Labels in sentence case, Greek first: «Όψη πέτρας», «Όψη ξύλου». Keep established trade words (terracotta, terrazzo, Bricklane) as the catalogue uses them.
- Counts are not shown in tabs; the listing shows one result count for the current set.
- These are links to real sub-category URLs, not client-side filters. Facets belong in `FilterBar`.
