# Accessibility and content integrity

Target: WCAG 2.2 AA for every component and layout. These rules are part of each component's definition, not a later pass.

## Contrast

- Body and interface text meets 4.5:1 on the grounds its token note names; the pairs are in the Colour table of the brand book. The lowest text pair in use is `color-text-secondary` on `color-surface-sunken` at 5.0:1.
- Control boundaries (`color-border-control`) meet 3:1 on page, subtle and sunken grounds (4.1 / 3.7 / 3.4).
- The focus ring is solid ink (`color-focus-ring`), at least 13.8:1 on every light surface; on ink and over photographs it switches to `color-focus-ring-inverse`.
- Text over photography sits on a solid band, never directly on the image.

## Keyboard and focus

| Component | Keys and focus behaviour |
| --- | --- |
| Skip link | First focusable element; visible on focus; jumps to `#main` |
| `SiteHeader` products panel | Disclosure button with `aria-expanded`; Escape or a click outside closes it and returns focus to «Προϊόντα» |
| `MobileNav`, filter sheet, shortlist drawer, search on phones | `role="dialog"` and `aria-modal`; focus moves in, stays inside, returns to the opener; Escape and the scrim close |
| `Search` | Combobox: ↑ ↓ move through results, Enter opens, Escape clears; result count announced politely |
| `FilterBar` popovers | Button with `aria-expanded`; checkboxes inside; Escape closes and returns focus; count and chips update a `role="status"` line |
| `Swatch` groups, surface selector | `role="radiogroup"` with roving tabindex: Tab enters, arrow keys move and select |
| `Gallery` | Thumbnails are buttons with `aria-current`; ← → step when the gallery has focus; changes announced |
| `FormatMatrix`, technical table | Scroll region with `tabindex="0"` and a label; the size column stays pinned |
| `EnquiryForm` | On a failed submit the error summary takes focus and links to each field; fields carry `aria-invalid` and `aria-describedby` |
| Cards | One link per card (the name), stretched over the card; the save toggle is a separate button with `aria-pressed` |

- Every interactive element shows the 2px ring; focus is never removed without a replacement.
- The header scrolls with the page, so nothing sticky covers a focused element. The model page's information panel is sticky only beside the gallery, never over it.

## Targets, motion, language

- Every interactive element is at least `size-touch` (44 × 44px), above the 24px WCAG 2.2 minimum. Swatches add their name below the chip, so the target includes the label.
- `prefers-reduced-motion: reduce` sets every duration to 0. No content moves on its own.
- Set `lang="el"` or `lang="en"` on the page; Latin brand names inside Greek text need no markup. Language links say «EL» / «EN» with an accessible name for each language.

## Non-colour cues

- Selected: outline plus check badge plus bold name (swatches); fill plus label (chips); 2px rule (navigation, tabs).
- Unavailable: diagonal stroke, dimmed image and a written note. Unknown: dashed outline, plus icon and «Κατόπιν ερωτήματος».
- Errors and confirmations: icon plus words, never colour alone. Links are underlined.

## Images and tables

- Alt text describes the scene and names the product: «Highline σε Morvan Noble: μακρύς νιπτήρας με έπιπλο, καθρέπτης και κόγχες». Decorative images and the logo image inside its named link take `alt=""`.
- Captions list what the photograph shows by role (τοίχος, δάπεδο, νιπτήρας).
- Technical tables keep their structure on narrow screens: they scroll inside their region with the first column pinned. They are never turned into cards that lose the row and column relationships.

## Forms

- Every field has a visible label; optional fields say «(προαιρετικό)»; required ones are the unmarked majority.
- Messages say how to fix the problem: «Συμπληρώστε email της μορφής name@example.com.»
- Name, email and phone carry `autocomplete` values.
- The demo form never sends. After a valid submit it states «Δοκιμαστική λειτουργία: το αίτημα ΔΕΝ στάλθηκε» and shows what would have been sent.

## Content integrity

- Publish only what a source document states. Don't invent product codes, dimensions, combinations, certifications, prices, stock, lead times, company claims, designer quotations or image credits.
- Separate colour and size lists do not establish that every combination exists; show combinations only from code or availability tables.
- When a source contradicts itself, show the majority value, mark the row for checking in drafts and log it in the content register (Decision register section).
- Keep unknown facts out of the visitor view; list them in the content register.
- Every control in a prototype works or states its limitation next to it.

## Not yet tested

Screen-reader passes (NVDA, VoiceOver), 200% and 400% zoom, Windows high-contrast mode and real phones have not been tested on this draft. Run them on the first production templates.
