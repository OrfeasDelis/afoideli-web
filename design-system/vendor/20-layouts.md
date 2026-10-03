# Layouts

Four proof layouts show the system on real content from the supplied catalogues; a fifth shows the same markup at 390 and 768px. They are compositions of the components, built by `AfoiDeli.pages.*`.

## Page anatomy

**Category browsing (ProofCategory, Πλακάκια).** Header · H1 and one sentence · `CategoryTabs` (Greek sub-categories) · `FilterBar` with result count and chips · collection grid · list footer with the count · assist block (showrooms, enquiry) · footer. The first card starts in the first viewport at every width.

**Tile collection (ProofCollection, Kronos Pierre Vive).** Back link · brand, H1, two-sentence introduction, four facts, «Ζητήστε δείγματα» and save (5 columns) beside one context image (6 columns) · page index on phones · `RangeExplorer` (begins inside the first 900px at 1440) · `FormatMatrix` · decors as `ModelCard` · one `EditorialSplit` · technical table · `Downloads` and «Δείτε το από κοντά» · samples enquiry that receives the colour and surface chosen in the range.

**Bathroom model (ProofModel, Kronos Dave Cabinet Highline).** Back link · `Gallery` (7 columns) beside the sticky `InfoPanel` (5 columns): identity, summary, the differentiating feature, documented options, one primary enquiry, save, showroom link, availability note · `SetScope` · key facts · `Downloads` · enquiry with the model attached · related models and the surface it wears.

**Kitchen composition (ProofKitchen, Kronos Kover Kitchen Outdoor).** Back link · `CompositionModule`: wide photograph with «Στη φωτογραφία», programme, summary, facts, integrations, the schematic front view from the manufacturer's dimensions, the manufacturer's drawing · project enquiry. No product grid.

**Responsive (ProofResponsive).** Category, collection and model at 390px and the category at 768px, with the first phone viewport (844px) marked.

## Grid by width

| Container width | Page margin | Collection cards | Model cards | Filters | Header |
| --- | --- | --- | --- | --- | --- |
| below 600px (390 tested) | 16px | 1 column | 2 columns | «Φίλτρα» opens a bottom sheet | Logo 136px, search, list, menu |
| 600–1023px (768 tested) | 32px | 2 columns | 2 columns | «Φίλτρα» sheet | Logo 136px, search, list, menu |
| 1024px and above (1440 tested) | 40px | 3 columns | 3 columns | One popover per facet | Logo 168px, five sections, search, EL / EN, list |

- Detail pages use the 12-column grid from 1024px (`.ad-cols` with `.ad-span-*` and `.ad-start-*`) and stack in reading order below it: gallery before panel, image after the introduction on collections.
- Editorial modules may change composition (`EditorialSplit` reverses); catalogue grids never change card size or shape inside a grid.
- Technical tables, the format matrix and the composition drawing scroll inside a labelled region on phones instead of shrinking or turning into cards.

## Checks performed

Run on 2026-10-03 by script in headless Chromium, on these files, at the stated CSS widths. 79 of 79 checks passed after the fixes listed below.

- Every one of the 30 previews renders at its card width with no script errors and no horizontal overflow.
- The four proof pages at 390, 768 and 1440: no page-level horizontal scroll; category grid has 1, 2 and 3 columns; the first card starts inside the first viewport; at 1440 the collection's range starts at 595px of a 900px viewport; on phones the collection's page index sits inside the first viewport (547px of 844); on the model page the gallery comes before the panel on phones; every `.ad-span-N` measures N columns at 1440.
- Filters: a facet popover opens; one option narrows 5 collections to 1 and adds a chip; options that would return nothing are disabled; Escape closes the popover and returns focus to its button; «Καθαρισμός φίλτρων» restores the set; A–Z sorting orders the cards.
- Keyboard and focus: the first Tab shows the skip link; the phone menu opens as a dialog, holds focus over 40 Tab presses, and Escape returns focus to the menu button; in the header search, focus lands in the field, «πετρα» finds «πέτρα», arrow keys set the active option, the first Escape clears the query and the second closes the search and returns focus.
- Selection: in the range explorer, choosing a colour changes the image and codes (PV001 → PV002) and choosing a surface changes the size list (7 → 10 rows); arrow keys move and select inside a swatch group.
- Gallery: «Επόμενη εικόνα» advances the image, the counter (1 / 5 → 2 / 5) and the current thumbnail.
- Enquiry: the range's «Ζητήστε δείγματα» attaches «Pierre Vive Morvan Ancienne» with type Δείγματα; the model's primary action moves focus to its form with Highline attached; an empty submit focuses an error summary and marks three fields; a corrected field clears its error while typing; a valid submit says «το αίτημα ΔΕΝ στάλθηκε».
- Save: a card's save toggle sets `aria-pressed` and the header count.

Stress cases live in the component previews: long Greek names and descriptions (`CollectionCard`), eight swatches with «Εμφάνιση όλων» and ten name-only finishes (`Swatch`), a missing image (`CollectionCard`, `ModelCard`), isolated and contextual images in one grid (`ModelCard`), dense multi-column specifications (`SpecTable`), unknown and unavailable options (`Swatch`, `InfoPanel`).

**Fixed during these checks:** visually hidden text inside the format table widened phone pages to 650px (scroll regions now contain it); `.ad-span-N` combined with `.ad-start-N` collapsed to one column; opening a drawer put focus on its invisible scrim; Escape in search closed the dialog before clearing the query; a field's error message disappearing on blur moved the next control from under the pointer; the composition drawing's labels shrank to about 6px on phones (it now scrolls); the default body margin added 8px to page margins.

**Not checked:** real devices and browsers other than Chromium, screen readers, zoom and reflow at 320px, performance with production images.
