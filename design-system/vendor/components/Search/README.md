# Search

Type-ahead search across collections, models, decors, categories and brands, grouped by type and accent-insensitive.

**Status:** proposed (afoideli.gr has product search; result treatment and grouping are new).

## Behaviour
- Combobox pattern: `role="combobox"` input, `role="listbox"` results, `aria-activedescendant` for the highlighted option; ↑ ↓ move, Enter opens, Escape clears.
- Greek matching ignores tonos and final sigma: «πετρα» finds «πέτρας».
- The matched part of each name is underlined (2px), not coloured.
- Result count is announced politely («12 αποτελέσματα»).

## States
- Empty query: a one-line hint with examples. No «popular» list: we have no ranking data.
- Loading: only when search goes to a server; skeleton rows (`ad-skeleton`), «Αναζήτηση…» text.
- No results: repeat the query, suggest brand or category, offer «ρωτήστε έναν σύμβουλο».

## Data the consumer provides
An index of `{group, name, meta, image, extra}` (see `AfoiDeli.searchIndex`). In WordPress, build it from the catalogue post types; keep synonyms (e.g. washbasin / νιπτήρας) in `extra`.
