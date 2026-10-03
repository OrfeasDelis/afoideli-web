# RangeExplorer

On a tile collection page: choose a colour and a surface, see the material large and the exact sizes, thicknesses and codes that exist for that pair.

**Status:** proposed. Built on Pierre Vive's supplier code tables (every size listed exists in all four colours).

## Anatomy
- Left (7 of 12 columns): material close-up, 4:5, with a tag «Loire · Noble».
- Right: colour swatches (lg) · surface segmented control with a one-line description · «Διαθέσιμα μεγέθη» list (size · thickness · Grip / 2.0 badges · code) · legend · «Ζητήστε δείγματα» (primary) and «Προσθήκη στη λίστα επιλογών» (saves the exact colour + surface).
- Below 1024px the image comes first, then the controls.

## Rules
- Show only combinations the source lists. If a colour lacks a surface, mark that surface unavailable for it instead of hiding the control.
- Codes in `color-text-secondary`, tabular numbers.
- Pair with `FormatMatrix` for the full size × surface picture.
