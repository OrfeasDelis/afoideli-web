# Button

Actions in four weights: primary (one per view), secondary, ghost and links; plus 44px icon buttons.

**Status:** proposed.

## Variants
- Primary `ad-btn--primary`: `button-primary-bg` (ink) with `color-on-action-primary`. The single thing the view is for: «Ζητήστε δείγματα», «Αποστολή αιτήματος».
- Secondary `ad-btn--secondary`: 1px ink border. Save, alternatives.
- Ghost `ad-btn--ghost`: no border; downloads, quiet actions.
- Arrow link `ad-arrowlink` and inline `ad-link`: navigation, always underlined.
- Icon button `ad-iconbtn`: 44×44, always with `aria-label`.

## Sizes and states
Default 44px (`size-control`), large 52px (`size-control-lg`). Hover darkens the fill (`color-action-primary-hover`) or tints with `color-surface-sunken`; focus shows the 2px ring at 2px offset; disabled uses `color-surface-sunken` and `color-text-disabled` and explains itself nearby; loading shows a spinner, keeps the width and sets `aria-busy`.

## Copy
Verb first, sentence case, Greek first: «Ζητήστε πληροφορίες για Highline». Put the product in the label when the button sits away from its name.
