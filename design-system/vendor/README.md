AFOI DELI Floor + Bath supplies tiles, bathroom ceramics, faucets, bathroom furniture, wooden floors and kitchens from two Athens showrooms, Peristeri and Kolonaki. This system builds its catalogue-and-enquiry website: visitors find a range, understand it, save what they like and ask for information, samples, a project discussion or a showroom visit. Greek is the first language; English carries the same content.

## Principles

1. **Product within two moves.** From the header a visitor reaches any collection in two clicks (Προϊόντα → category → card). On a collection page the range starts in the first desktop viewport; on phones a page index jumps straight to it.
2. **Material at full size.** Images carry browsing: 4:5 collection cards three across on desktop, material close-ups large, never thumbnails or masonry.
3. **Say the useful thing once.** A card is a name, one specific line and two or three facts. Group colours and sizes inside one card; never repeat what the page already states.
4. **Stories end in products.** An editorial module explains a material, a detail or a use, then names the exact products in the photograph. On catalogue pages it comes after the range.
5. **One quiet system, many product shapes.** Ink, paper, warm stone, one typeface, square geometry. Tiles, bathroom models, faucets and kitchens share every token and change only their content modules.

## Voice and content

- Write Greek first, in plain and specific sentences. English pages carry the same content, not a summary.
- Use sentence case everywhere. Never apply `text-transform: uppercase`: Greek capitals drop their accents and the words change shape.
- Start buttons with a verb; name the product when the button sits away from it: «Ζητήστε δείγματα», «Ζητήστε πληροφορίες για Highline», «Κλείστε ραντεβού».
- Write manufacturer, collection and model names exactly as the manufacturer does: Kronos, Pierre Vive, SensiTerre, Dave Cabinet Highline.
- Describe material and use, not prestige: «Τοίχοι σε Loire Noble 120×280 cm, δάπεδο σε Loire Ancienne». No «premium», «luxury», «exclusive», no superlatives, no emoji.
- Never show prices, stock, delivery times, discounts or ratings. Availability reads «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας» until the business decides otherwise.
- Publish only facts that a source document states: codes, sizes, thicknesses, finishes, combinations. Separate colour and size lists do not prove every combination exists. Unknown facts go to the content register, not onto the page.
- Units with a non-breaking space: `120×280 cm`, `6 mm`. Greek decimal comma (`0,08 %`), English decimal point. Phones as `210 5772304`.
- Label every placeholder as one: «[Ορατό τμήμα: …]», «Εικόνα σε αναμονή». A demo form says that nothing was sent.

## Colour

Build with the `color-*` roles and the component tokens; reach `base-*` values only through them. There is one theme, light.

- Pages sit on `color-surface-page`. Quiet bands (the assist block, editorial pauses) use `color-surface-subtle`. Isolated products, swatch grounds and neutral notices use `color-surface-sunken`. The footer uses `footer-bg`.
- Set everything a visitor must read in `color-text-primary`. Use `color-text-secondary` for brand labels, meta, captions and technical labels. Use `color-text-disabled` only for the label of a disabled control.
- Give each view one primary action: `button-primary-bg` with `color-on-action-primary` on it. Everything else is secondary (`button-secondary-border`), ghost, or an underlined `color-text-link`.
- Mark selection in ink and shape, never in colour alone: `color-selected` with `color-on-selected` for chips and segmented options; a 2px `color-border-strong` outline plus a check badge for swatches; the 2px rule under the current navigation item.
- Draw control boundaries with `color-border-control` or the component tokens built on it (`input-border`). Keep `color-border-subtle` for dividers.
- Show keyboard focus as a 2px solid `color-focus-ring` at 2px offset on every interactive element; use `color-focus-ring-inverse` on the footer and over photography.
- Errors use `color-feedback-error` on `color-surface-page` or `color-feedback-error-subtle`. Confirmations use `color-feedback-success` (a blue-teal kept off the red–green axis) on `color-feedback-success-subtle`. Neutral notices (demo status, unknown availability) use `color-feedback-notice-subtle` with primary text. Each carries an icon and words.
- Add no other hues. Colour in the interface comes from the products' photographs.

| Text or mark | Ground | Contrast |
| --- | --- | --- |
| `color-text-primary` | page · subtle · sunken | 16.3 · 15.0 · 13.8 |
| `color-text-secondary` | page · subtle · sunken | 5.9 · 5.4 · 5.0 |
| `color-text-inverse` / `color-on-action-primary` | inverse, action-primary · action-primary-hover | 16.3 · 11.5 |
| `color-text-inverse-secondary` | inverse | 9.8 |
| `color-border-control` (boundary) | page · subtle · sunken | 4.1 · 3.7 · 3.4 |
| `color-feedback-error` | page · error-subtle | 7.0 · 6.2 |
| `color-feedback-success` | page · success-subtle | 7.3 · 6.6 |
| `color-focus-ring` | every light surface | ≥ 13.8 |

Never set `color-text-secondary` on `base-stone-200` (4.4:1) and never use `color-border-subtle` (1.3:1) as the only edge of a control.

## Typography

- Use one family, Manrope (`--font-sans`), self-hosted from `fonts/` in weights 300–700. It covers monotonic Greek and Latin and has tabular figures. Its licence (SIL OFL 1.1) is in `licenses/`.
- Apply the `type-*` styles; don't set ad-hoc sizes.

| Style | Size / line | Weight | Use |
| --- | --- | --- | --- |
| `type-display` | 56 / 60 | 300 | Rare page statements; `type-display-sm` 36/40 below 600px |
| `type-h1` | 40 / 46 | 400 | One per page: category, collection or model; `type-h1-sm` 30/36 |
| `type-h2` | 28 / 34 | 400 | Section headings; `type-h2-sm` 24/30 |
| `type-h3` | 20 / 26 | 500 | Sub-sections, panel and footer titles |
| `type-body-lg` | 18 / 28 | 400 | Collection and model introductions, two sentences at most |
| `type-body` | 16 / 26 | 400 | Running text |
| `type-body-sm` | 14 / 22 | 400 | Dense supporting copy, filter options |
| `type-collection-name` | 22 / 28 | 400 | Collection card titles |
| `type-product-name` | 18 / 24 | 500 | Model card titles |
| `type-brand-label` | 13 / 16 | 600 | Manufacturer line above a name |
| `type-fact` · `type-tech-data` | 14 / 20 | 400 | Card facts · specification values (tabular figures) |
| `type-tech-label` | 13 / 18 | 500 | Specification labels |
| `type-nav` · `type-label` · `type-button` | 15 · 14 · 15 | 500 · 500 · 600 | Navigation · field labels, chips · buttons |
| `type-caption` · `type-eyebrow` | 13 / 18 | 400 · 500 | Captions, counts · section tags after the lead rule |

- Keep display type light (300), like the logo's top line; keep headings at 400–500. Never bold a heading to make it louder.
- Switch to the `-sm` styles below 600px container width.
- Keep Greek running text at line height 1.6 (`type-body` is 16/26) and never set it tighter than 1.5, so accents and descenders never touch.
- Set sizes, codes and phone numbers with tabular figures (`.ad-tech`).
- Keep running text within `layout-measure` (68ch).

## Layout and spacing

- Use the page container: `layout-max-width` 1440px, margins `layout-margin-lg` / `-md` / `-sm` (40 / 32 / 16), gutters `layout-gutter-lg` / `-sm` (24 / 16), 12 / 8 / 4 columns.
- Let components respond to their container, not the window: `.ad-page` is the query container, with breakpoints at `layout-bp-md` (600px) and `layout-bp-lg` (1024px).
- Catalogue grids: collection cards three columns from 1024px, two from 600px, one below; model cards three, two, two. Row gap `space-card-row`; image to text `space-card-text`; name to facts `space-2`.
- Separate page sections with `space-section` (96px), `space-section-sm` (64px) below 600px. Space dense technical content with `space-2` to `space-4` and hairline rows.
- Keep the catalogue grid predictable. Editorial modules may change composition; grids never mix card sizes or go masonry.

## Imagery

- Frame with the `aspect-*` tokens: collection cards 4:5, model cards 1:1, gallery stage 4:5, editorial 3:2, wide 21:9 (from 1024px only), swatches 1:1.
- Crop context and material photographs with `object-fit: cover` and a chosen `object-position`; never crop away the product the caption names.
- Show isolated products and technical drawings with `object-fit: contain` on `card-media-bg`, 8% padding. Never crop them.
- Use the manufacturer's own material images for colours and surfaces. Never paint a flat tinted square in place of a material.
- Caption what is in the picture by role: «Τοίχος · Pierre Vive Morvan Noble 120×280».
- When an image is missing, show the sketch-block dot grid (`color-placeholder-dot` on `color-surface-sunken`) with «Εικόνα σε αναμονή». Never a stock photograph.
- Treat supplier imagery as review material until its publication rights are confirmed.

## Detail

- Keep the geometry square: `radius-none` for images, cards, panels and swatches; `radius-xs` (2px) only for buttons, inputs, chips and the focus ring.
- Lines: `border-hairline` for dividers and table rows; `border-strong` for selection; `border-rule` for the lead rule.
- The lead rule is the logo's device, the crossbar of the f extended: a `size-rule-lead` × `border-rule` (32×2px) ink line before an eyebrow and above the footer URL. Use it once per section, never as decoration.
- Lift only what floats: `shadow-overlay` for menus, popovers and drawers; `shadow-none` everywhere else. No gradients, no coloured left-border cards, no rounded cards.

## Motion

- Use `duration-fast` for hover and focus colour, `duration-base` for popovers and accordions, `duration-slow` for drawers; `easing-standard` in, `easing-exit` out.
- Animate opacity, colour, a drawer's slide and a 1.5% image zoom on card hover. No parallax, no autoplay, no scroll-triggered reveals.
- Under `prefers-reduced-motion: reduce` every duration is 0 (bundle.css handles it).

## Logo

- Place the supplied files from `assets/Logos/` unchanged: the Greek lockup on Greek pages, the Latin lockup on English pages; ink files on light grounds, paper files on `color-surface-inverse` or a calm dark area of a photograph.
- Size it at `size-logo-header` (168px) in the desktop header and `size-logo-header-sm` (136px) below 1024px; never below `size-logo-min` (128px) on screen or 30 mm in print.
- Keep clear space X on every side, where X = 0.35 × logo height (the height of the «o» in «floor»).
- Never redraw, recolour, stretch or animate it, never separate its rule, and never typeset the name in Manrope as a substitute. There is no compact mark or favicon yet.

## Iconography

- Use the system's icon set: 27 glyphs on a 20px grid, 1.5px stroke, square caps and mitred joins, echoing the logo's cut terminals. Inline them with `AfoiDeli.icon(name)` so they take `currentColor`; the files in `assets/Icons/` are single-ink `#231F20` for `<img>` use.
- Size icons at `size-icon` (20px), `size-icon-sm` (16px) inside chips and captions. Pair them with words; an icon-only button carries an `aria-label`.
- No emoji and no decorative icons.
- The set is provisional: no icons were supplied with the identity. Replace it if the identity's designer supplies one.

## Building with the system

- Load `tokens.css` (custom properties, `.type-*` classes and the Manrope `@font-face`), then `components/bundle.css` and `components/bundle.js`, one dependency-free script that defines `window.AfoiDeli`.
- Wrap each page in `.ad-page`; lay it out with `.ad-wrap`, `.ad-cols` and `.ad-span-*` / `.ad-start-*` (12-column placement from 1024px, stacked below).
- Render with the templates in `AfoiDeli.tpl` (data in, HTML out), then call `AfoiDeli.init(root)` once to attach behaviour: filters, swatch radio groups, the range explorer, gallery, search, shortlist and enquiry validation. `AfoiDeli.pages.category`, `.collection`, `.model` and `.kitchen` are reference compositions.
- Feed templates with catalogue data shaped as `components/index.d.ts` describes; `data/catalogue-demo.json` is the review dataset (also `AfoiDeli.demo`, to strip in production).
- For a WordPress theme, port each template to a template part fed by the catalogue's post types and keep `tokens.css` and `bundle.css` as the base stylesheets.
- Every token note and guideline is marked [retained], [refined] or [proposed]; the Decision register section holds the evidence, the assumptions and the open questions.
