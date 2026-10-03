# Logo

Place the supplied lockup unchanged: Greek on Greek pages, Latin on English pages, ink on paper or paper on ink.

**Status:** retained (artwork from `logo final slim size.pdf`, converted to SVG without redrawing). Rules for clear space and minimum size are proposed: no official guideline was supplied.

**Files (Logos asset group):** `afoideli-logo-gr-ink.svg`, `afoideli-logo-en-ink.svg` (ink `#231F20`), `afoideli-logo-gr-paper.svg`, `afoideli-logo-en-paper.svg` (white, transparent ground), `afoideli-logo-master.pdf` (original four artboards).

## Anatomy
- Top line: «αφοι Δελη» or «afoi Deli», light weight.
- The rule: the crossbar of the f in «floor», extended to the left. It is part of the letter. Never detach, shorten, recolour or animate it.
- Bottom line: «floor+bath».

## Placement and size
- Header: top-left, `size-logo-header` (168px wide, ≈41px tall) at 1024px and above; `size-logo-header-sm` (136px) below.
- Footer: paper version on `color-surface-inverse`.
- Minimum digital width: `size-logo-min` (128px). Below it the light top line breaks up on 1× screens. Print minimum: 30 mm wide.
- Clear space: X = height of the «o» in «floor» (0.35 × logo height) on every side. At header size X ≈ 14px.

## Backgrounds
- Ink logo on `color-surface-page`, `color-surface-subtle` or `color-surface-sunken`.
- Paper logo on `color-surface-inverse`, or on a calm dark area of a photograph (contrast at least 4.5:1 behind the top line).
- Never over a busy or mid-tone photograph; use a solid band instead.

## Don't
- Stretch, condense, rotate, add effects or tint the logo.
- Typeset the name in Manrope as a substitute logo.
- Create a compact mark or favicon from parts of the lockup. A favicon is a missing asset (see the decision register).

## Accessibility
The logo link carries `aria-label` «αφοι Δελη floor+bath, αρχική» and an empty `alt` on the image. SVG ink cannot follow `currentColor` when used as `<img>`: pick the file whose ink matches the ground.
