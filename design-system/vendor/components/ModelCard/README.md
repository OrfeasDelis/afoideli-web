# ModelCard

A single model, decor or piece in a listing: square frame, brand · programme, model name, a function line and distinguishing facts.

**Status:** proposed.

## When to use
Bathroom ceramics, furniture, faucets, decors inside a collection, accessories. Use `CollectionCard` for collections and programmes.

## Anatomy
- Media: `aspect-model-card` (1:1). Isolated products and drawings: `ad-media--contain` (object-fit contain, 8% padding, `mix-blend-mode: multiply` on `color-surface-sunken` so white backgrounds disappear). Context photography: cover.
- `type-brand-label` «Kronos · Kover Bathroom» · `type-product-name` model · function line in `color-text-secondary` («Νιπτήρας με έπιπλο σε ενιαίο όγκο») · facts.
- Optional status line for unknown availability: neutral, with the info icon: «Διαθεσιμότητα: επιβεβαίωση κατόπιν ερωτήματος». Never «εξαντλημένο» unless the source confirms it.

## Faucets
Lead with the model code and function («Αναμικτήρας νιπτήρα επιτοίχιος»), then finishes count. If the set needs a concealed body, say «+ εντοιχιζόμενο σώμα» on the card.

## Do / don't
- Do keep the frame square even when products are tall; `contain` preserves the shape.
- Don't crop isolated products or technical drawings.
