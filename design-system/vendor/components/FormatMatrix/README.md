# FormatMatrix

One table that shows which sizes exist in which surface and thickness, instead of a card per format.

**Status:** proposed.

## Anatomy
Rows: sizes (cm). Columns: surfaces. Cells: thickness badges with «Grip» and «2.0» variants; «—» with screen-reader text «δεν διατίθεται». Legend below. Decors and trims follow as a compact list with code ranges.

## Narrow screens
The table keeps its structure and scrolls horizontally inside a focusable region (`tabindex="0"`, labelled); the size column stays pinned (`position: sticky`). Don't turn it into cards.

## Content integrity
Copy exactly what the supplier tables list. Where the source contradicts itself (Pierre Vive: Mosaico 3×3 printed as 9 mm and 3 mm; PV042 and PV057 printed under the wrong colour), show the majority value, mark the row with an «έλεγχος» badge in drafts and log it in the content register. Remove the badge once the supplier confirms.
