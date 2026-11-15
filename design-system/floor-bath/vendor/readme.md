# AFOI DELI — Floor + Bath · Design System

Athens material house (two showrooms: Peristeri, Kolonaki) presenting architectural surfaces, bathrooms, kitchens and complete material systems from Italian partner brands. The site is a **product-discovery and project-enquiry experience — not ecommerce**: no pricing, cart, checkout or discount language, ever. Actions are "Explore", "Request information", "Request a sample", "Download documentation", "Visit the showroom", "Discuss a project".

**Sources** (stored under `uploads/`, may be detached later):
- `uploads/AFOI-DELI-Claude-Design-Import-Pack/` — design-safe snapshot of the published site, source state `e7064d4416faca1f25a94bbaa8df2130d06b3dd2`, generated 28 Aug 2026. Contains `site-source/` (production HTML/CSS/JS/assets) and `design-context/` (DESIGN-SYSTEM.md, COMPONENT-INVENTORY.md, CATALOGUE-GUARDRAILS.md, ROUTE-INVENTORY.json, ASSET-MANIFEST.md, handoff prompts).
- Live reference: https://afoi-deli-distilled.orfeasdel.chatgpt.site/
- `uploads/logo-black.png`, `uploads/logo-white.png` — AFOI DELI marks (copied to `assets/`).

**Visual thesis** (verbatim from the pack): "Contemporary Athenian restraint meets Italian material culture." Architectural, editorial, tactile, quietly luxurious.

## CATALOGUE GUARDRAILS (non-negotiable)

The verified catalogue logic is not a design surface. Never invent SKUs, finishes, dimensions, performance ratings, compatible components or downloads. Authority lives in `site-source/public/data/catalogue/*.json` and `catalogue-collections.js`. Never assume colour × finish × size matrices are complete; invalid combinations are hidden or clearly unavailable. Hierarchy: Collection Wrapper → Product Group → Model Family → Model/Version → Configuration/Variant → SKU → Media State → Evidence. See `design-context/CATALOGUE-GUARDRAILS.md` for per-collection rules (SensiTerre, ZPA551, I Catini, SOHO).

## CONTENT FUNDAMENTALS

- **Tone**: calm, factual, editorial, materially literate. Short declarative sentences. "Products for complete interiors." "Begin with the material. Build the atmosphere." "See the material at full scale."
- **Voice**: first-person plural for the house ("We can build a focused material edit"), direct second person for the reader ("Start with what you need." "Bring us a plan, a fragment or a question.").
- **Casing**: sentence case for headings and body; UPPERCASE reserved for kickers/utility labels ("AFOI DELI · ATHENS" via CSS text-transform). Never title case.
- **Separators**: middle dot `·` joins metadata ("Florim · SensiTerre", "Athens · Greece"); em-dash-free, uses commas and periods.
- **Numbers**: zero-padded ordinals as graphic elements — "01", "02" … "13". Tabular numerals for codes.
- **Links/actions**: verb-first, lowercase-sentence, arrow suffix "↗" ("Browse products", "Plan a visit ↗", "Start a project ↗").
- **No emoji, no exclamation marks, no marketing superlatives.** Credibility language instead: credits, sources, "supplier reference photography" notes.
- **Greek/Italian proper nouns** kept exact: Peristeri, Kolonaki, Ceramica Sant'Agostino, Antonio Lupi.

## VISUAL FOUNDATIONS

- **Color**: two paper tones (`--paper #EEE9DF`, `--paper2 #F7F3EB`), near-black ink (`#1D1C19`), warm grey muted (`#777168`), hairline `rgba(29,28,25,.23)`. A third warm surface `#D8D1C5` for reference/technical bands, `#C8C1B6` image-placeholder ground. Dark charcoal (ink) panels create pauses in the paper sequence. No other hues — color comes from photography and brand logos.
- **Type**: Manrope only (300/400/500/600), Arial fallback. Display headings huge (`clamp(62px…166px)`), weight 500–600, line-height .82–.9, negative tracking −.03em to −.08em. Kickers: 10px, 600, uppercase, .17em tracking. Body 15px/1.55. Metadata 8–11px. Do not introduce another display font.
- **Spacing/layout**: 1560px max shell, `clamp(18px,3vw,50px)` gutters, section padding `clamp(80px,10vw,155px)`. Editorial asymmetry is intentional: staggered grids, offset cards (`padding-top:11vw`), 12-col compositions, three-part heading grids (.45fr/1.4fr/.65fr). Mobile is recomposed, not compressed (breakpoints 1050px, 760px).
- **Shape**: square architectural geometry. **No rounded cards, no shadows.** Only pills (filters, `border-radius:999px`), circles (gallery arrows, swatch dots). Boxes rare; thin 1px rules everywhere carry structure — bordered grid cells share hairlines.
- **Backgrounds**: flat paper tones and full-bleed photography. No gradients, no textures, no illustration.
- **Imagery**: architectural context, macro material detail, real supplier product photography, warm tones, vertical/near-vertical crops for collections. Image credits overlay bottom-right in translucent ink capsules (`rgba(29,28,25,.78)` + blur). Never stock luxury interiors or invented renders.
- **Motion**: slow and restrained. Image hover scale 1.025 over 800ms `cubic-bezier(.2,.65,.2,1)`. Nav links: 1px underline sweeps in .25s. Arrows translate (3px,−3px) on hover. Reduced-motion respected (all transitions off). No carousels, cursors, page transitions.
- **Hover/press**: background shifts to paper2 or `rgba(29,28,25,.035)` with inline padding ease; dark panels hover `#34322D`. Focus-visible: 2px ink outline, offset 2px. No opacity fades on text, no shrink press states.
- **Transparency/blur**: only the sticky header (`rgba(238,233,223,.94)` + 12px blur) and image-credit capsules (8px blur).
- **Buttons**: not boxes — uppercase 11px letter-spaced text with 1px bottom border and trailing ↗ that translates on hover. Sole filled button: form submit (ink block, no radius). Inputs: borderless, 1px bottom border only.

## ICONOGRAPHY

- **There is no icon set.** The site uses typographic devices exclusively: `↗` (action/external), `→` implicit in "next" rows, `·` separators, zero-padded numerals ("01"), and 7px dot indicators (`.lab-mode i`). Do not introduce an icon font or SVG icon library.
- Brand logos are the only pictorial marks: `assets/brands/logos/` (9 partners, png/svg, rendered `object-fit:contain` inside `#E4DED4` wells).
- AFOI DELI's own mark is the typographic wordmark (`AFOI DELI` + small `FLOOR + BATH`); bitmap versions in `assets/logo-black.png` / `assets/logo-white.png`. `assets/favicon.svg` is the favicon.
- Product visualisations (faucet, radiator, basin) are CSS/SVG parametric diagrams in `css/catalogue.css` — data-driven states, not decoration. No emoji anywhere.

## Index

- `styles.css` → imports `tokens/` (fonts, colors, typography, layout) + `css/site.css` + `css/catalogue.css`. Since the Phase 2 re-map these two files ARE the ground truth: every display size and rhythm value is a token step (`--t-page/display/section/card/lead`, `--s-section/hero/block/row`, `--gap/--gap-tight`); `HANDOFF-BACK-TO-SITE` carries the CSS delta to production.
- `assets/` — logos, brand logos, moodboards, showrooms, reference + product photography (all supplier-credited).
- `guidelines/` — foundation specimen cards (Design System tab).
- `components/global/` — EditorialLink, Kicker, Shell, Surface, MetaRow, ImageFrame, SectionHeading, PrototypeNotice. Navigation lives in `_ds_nav.js` (loaded after the bundle): Wordmark (`mark="image"|"text"`, `light`), Header (`Search +` · `Menu +`, `variant="sticky"|"over-image"`), MenuPanel, Breadcrumb, PageToolbar, Tabs, Stepper, SectionNav, RelatedRail, Gallery, Footer (compact sitemap). Retired: MobileMenu, MegaMenu.dc.html.
- `components/catalogue/` — ProductCard, CollectionCard, FilterPill, SearchField, EmptySearchState, FactRail, EditorialGallery, TechnicalTable, SelectorGroup, SwatchGroup, ConfigReadout, VariantCard, DownloadsGrid, RelatedRoute.
- `ui_kits/website/` — interactive multi-screen recreation (Home, Collections, Showrooms, Contact).
- `SKILL.md` — agent skill entry point.

**Intentional additions** (Phase 2 navigation reconstruction): `MenuPanel` — the one menu (tree from `product_type`, counts from `listed()`, Library column, showrooms, social; sheet with accordions ≤1050px) · `Breadcrumb` — every ancestor linked, current as text, mobile truncation · `PageToolbar` — one filter model (Tabs rows, facet lists, query, applied chips, count, sort name/brand; compact bar + bottom sheet on mobile) · `Tabs` — the one segmented control (`role="tablist"`, arrow keys, pill or large) · `Stepper` — progressive choices with a persistent `ConfigReadout` summary and the enquiry hand-off · `SectionNav` — sticky jump links with scroll-spy · `RelatedRail` — ≤4 cards, grid on desktop, scroll on mobile · `Gallery` — `EditorialGallery` images with one control set. Rules: `+` opens or closes in place and rotates to × while open; `↗` navigates; no third device. Motion: 300ms `--ease-image`, off under reduced motion. Everything else maps 1:1 onto `design-context/COMPONENT-INVENTORY.md`.

**Notes**: Manrope loads from Google Fonts exactly as the live site does (no local binaries shipped). The Tubes SOHO featured card on the live site hotlinks a tubesradiatori.com image with a coded fallback — the kit uses the fallback asset.
