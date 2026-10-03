# Swatch

Material and colour options with readable names, as a radio group; selected, confirmed unavailable and unknown availability look different without relying on colour.

**Status:** proposed.

## Anatomy
Square chip (`aspect-swatch`; sizes 32 / `size-swatch` 48 / `size-swatch-lg` 64) with the manufacturer's material image, the name below (`type-label` 13px), optional note.

## States
- Default: 1px inner hairline so light materials (Loire) stay visible on paper.
- Hover: 1px ink outline. Focus: 2px focus ring at 5px offset.
- Selected: 2px ink outline, check badge, bold name; the legend repeats the selected name.
- Confirmed unavailable (source says it does not exist, e.g. Trace in 120×120): diagonal stroke, dimmed image, note «Όχι σε 120×120», `aria-disabled`.
- Unknown (source is silent): dashed outline, plus icon, note «Κατόπιν ερωτήματος». It can be chosen: it becomes a question in the enquiry, not a promise.

## Behaviour
`role="radiogroup"` with roving tabindex: Tab enters the group, arrow keys move and select. More than eight options: show six to eight and a «Εμφάνιση όλων (n)» toggle.

## Content rules
- Use the supplier's material images; if none exist, list names only (as for Fantini Nostromo's ten finishes). Never draw a tinted square: it would be an invented colour.
- Names exactly as the supplier writes them (Morvan, Mattone, Matt British Gold PVD).
