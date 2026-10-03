# SpecTable

Two formats for product facts: a definition list for key facts, and a scrollable technical table for multi-column performance data with norms.

**Status:** proposed.

## Key facts (`ad-specs`)
Label (`type-tech-label`, secondary) and value (tabular). Two columns from 600px, stacked below. Compact variant for side panels.

## Technical table (`ad-table--tech`)
- First column: property name with its norm underneath (`ISO 10545-3`).
- One column per product variant (here 6 mm, 9 mm, 9 mm Grip, 20 mm).
- Equal values across all columns merge into one cell; different values stay separate.
- Caption line «Πηγή: Κατάλογος Pierre Vive, σ.134–135».

## Rules
- Units with a non-breaking space; Greek decimal comma (0,08 %), English decimal point.
- Never round or convert supplier values.
- Facts the supplier does not give stay out of the table and go into the content register.
