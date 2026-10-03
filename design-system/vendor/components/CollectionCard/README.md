# CollectionCard

A collection in a listing: one 4:5 image, the manufacturer, the collection name, one specific line, two or three facts, an optional colour strip and a save toggle.

**Status:** proposed. Replaces the live «Read more / Compare / Quick view / Add to wishlist» cluster and the placeholder «1 €» prices.

## Anatomy
- Media: `aspect-collection-card` (4:5), `object-fit: cover`, deliberate focal point (`object-position`). Context or material photography.
- Save toggle (`ad-savebtn`, 44×44, top-right, always visible, `aria-pressed`).
- `type-brand-label` manufacturer · `type-collection-name` name (the whole card is one link via the name) · one line, at most two sentences (`ad-card__desc`) · facts (`ad-facts`) · up to six swatches (`size-swatch-sm`) then «+n».

## States
Default · hover (name underlined, image zoom 1.5% over `duration-slow`) · keyboard focus (2px ring around the card) · saved · missing image (sketch-block dot grid, «Εικόνα σε αναμονή») · long Greek names wrap at word boundaries.

## Content rules
- Write the name exactly as the manufacturer does (Pierre Vive, SensiTerre, Kore).
- The line says what distinguishes the collection, not «premium» adjectives: «Όψη φυσικής πέτρας σε τρεις επιφάνειες.»
- Facts are counts and ranges from the source: «4 χρώματα · 3 επιφάνειες · 6 / 9 / 20 mm». Don't repeat the category the page already states.
- Group colours and formats inside the card; never one card per colour or size.

## Data the consumer provides
`{id, name, brand, summary{el,en}, facts{el[],en[]}, colours[{name, swatch}], media.card{src, alt{el,en}}}` plus optional facets for filtering.
