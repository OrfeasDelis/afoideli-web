# Afoi Deli website — project rules

This repository will hold the Afoi Deli website: a catalogue-and-enquiry site for a retailer with showrooms in Peristeri and Kolonaki, built with Next.js, App Router and TypeScript, in Greek and English. The design system's brand book describes the business; facts about it enter the site only through content records with a named source.

**Stage: planning. No code exists yet.** `SITE_PLAN.md` holds the sitemap, schema, component mapping and build checklist. Nothing in that checklist starts until the client approves it.

## 1. Sources, in order of authority

1. **The brief** (`AFOI-DELI-First-Iteration-Brief.md`) and **the client's answers** recorded in `SITE_PLAN.md` 0.3.
2. **The design system**, for every colour, typeface, spacing value and component. It is the artifact `https://claude.ai/artifact/5tF3ffSAT6ZmbkqmSmoJtb`: read `project/README.md` (the brand book) and `project/tokens.json` first. After step 1.1 of the checklist its files are in `design-system/vendor/`.
3. **The layout reference**, `https://claude.ai/artifact/4LoB54HMpCL67SZKFTuHYG`: the artboards the client picked and the sections the client ticked decide page structure and section order (`SITE_PLAN.md` 3.2 and 3.3). Where a ticked section uses a value the system lacks, the value is replaced by a token or the piece is specified in `SITE_PLAN.md` 3.5. It is never improvised.
4. **`SITE_PLAN.md`**.

The generic design skills installed under `.agents/skills` (taste, hallmark, minimalist, brutalist and the rest) never supply a colour, typeface, spacing value, layout or component for this project. Where a skill and the design system differ, the design system wins.

Files in `reference/` are evidence of patterns the client likes. They are never used as assets: their publication rights are unknown, and the logo comes from the design system.

## 2. Working rules

- **Missing means list it, then stop.** If a page needs a colour, type style, spacing value, ratio, component or behaviour the design system does not have, add it to `SITE_PLAN.md` (3.5 or 3.6) and ask. Do not improvise it.
- **A missing piece is built only from its approved specification** in `SITE_PLAN.md` 3.5, as a site-level component with class prefix `site-`, using existing tokens and existing `.ad-*` and `.type-*` classes only.
- **Deviations from the design system's design rules are the ones listed in `SITE_PLAN.md` 3.8 and no others.** (The schema's differences from the system's types are listed in `SITE_PLAN.md` 2.7.) They are: (1) `.ad-display` names in the Collection and Product title rows; (2) five entry tiles across on Home; (3) the title row and photograph before the collection range; (4) six header items and no products panel; (5) one centred statement on Home and on Product; (6) the Home opener running to the window edge; (7) the wide product image stage; (8) the 4:5 detail split, and editorial splits on Brand and About; (9) the accordion as a page-level disclosure; (10) fonts through `next/font/local`; (11) the range selector in place of `RangeExplorer`. Each applies only while the client has not refused it. Do not extend one to a page it does not name.
- **Never invent a specification** (section 4 below).
- **Stop for review where the brief says so.** The planning iteration ends with `SITE_PLAN.md` and `CLAUDE.md`.
- The client's standing engineering rules apply unchanged: tests first, 80% coverage, immutable data, small focused files, validation at boundaries, no secrets in code, code review and security review before commits, conventional commit messages.

## 3. Design rules

Each rule comes from the design system's brand book, its accessibility document or its decision register, except where it is marked as the client's decision. Where a rule below meets one of the eleven deviations listed in section 2, the deviation applies on the pages it names and the rule applies everywhere else.

**Character.** Layouts are editorial and image-led, in the spirit of Mutina, Cedit, Quadrodesign and Sant'Agostino: photographs lead and text is short. One quiet system: ink, paper, warm stone, one typeface, square geometry. Colour in the interface comes from the products' photographs.

**Principles.** A card is a name, one specific line and two or three facts; colours and sizes are grouped inside one card; a page never repeats what it already states. An editorial module ends by naming the exact products in its photograph, and on catalogue pages it comes after the range. Any collection is reachable from the header in two moves; where the range does not open the page (deviation 3), a page index jumps to it.

**Colour**
- Use the `color-*` roles and the component tokens. Reach `base-*` values only through them. There is one theme, light.
- Pages sit on `color-surface-page`; quiet bands on `color-surface-subtle`; isolated products, swatch grounds and neutral notices on `color-surface-sunken`; the footer on `footer-bg`.
- Text a visitor must read is `color-text-primary`. Brand labels, meta, captions and technical labels are `color-text-secondary`. `color-text-disabled` is only for the label of a disabled control.
- One primary action per view. Everything else is secondary, ghost or an underlined link.
- Mark selection in ink and shape, never in colour alone.
- Control boundaries use `color-border-control`. `color-border-subtle` is for dividers only.
- Never set `color-text-secondary` on `base-stone-200`.
- Keyboard focus is a 2px solid `color-focus-ring` at 2px offset on every interactive element; `color-focus-ring-inverse` on the footer and over photography.
- Errors, confirmations and notices use the feedback tokens, each with an icon and words.
- Add no other hue. No gradients.
- No ink band behind technical data (the client's decision). Ink bands stay allowed elsewhere as the design system allows; `SITE_PLAN.md` uses none outside the footer in this iteration, so adding one needs an entry in the plan and the client's approval. Ink stays where the system puts it inside components: primary buttons, selected chips and badges, the toast.

**Type**
- Manrope only, weights 300 to 700, self-hosted.
- Set text with the system's `.type-*` or `.ad-*` classes. No ad-hoc sizes, weights or line heights.
- Each style has one use: `type-display` for rare page statements; `type-h1` for the page's name; `type-h2` for section headings; `type-h3` for sub-sections, panel and footer titles; `type-body-lg` for introductions, two sentences at most; `type-brand-label` for the manufacturer line above a name; `type-caption` for captions and counts; `type-eyebrow` for the section tag after the lead rule.
- Display type is light (300); headings are 400 to 500. Never bold a heading to make it louder.
- Sentence case everywhere. Never `text-transform: uppercase`: Greek capitals drop their accents.
- The `-sm` styles apply below 600px container width.
- Greek running text is set at line height 1.6 (`type-body`, 16/26) and never tighter than 1.5. Running text stays within `layout-measure`.
- Sizes, codes and phone numbers use tabular figures.
- One `h1` per page.

**Layout**
- Every component sits inside `.ad-page`, which is a direct child of `<body>`. Nothing is rendered outside it.
- Components respond to their container, not the window: the container is `page`, with breakpoints at 600px and 1024px. No viewport media queries for layout.
- Page width `layout-max-width`; margins and gutters from the layout tokens; twelve, eight and four columns.
- Catalogue grids: collection cards three, two and one across; model cards three, two and two. A grid never mixes card sizes and is never masonry.
- Card grids: row gap `space-card-row`, image to text `space-card-text`, name to facts `space-2`.
- Sections are separated by `space-section`, and `space-section-sm` below 600px.
- The header is not sticky. One back link on detail pages; no breadcrumbs. Sections are titled by content; no numbered or decorative chapters.

**Imagery**
- Frame images with the `aspect-*` tokens: collection cards 4:5, model cards 1:1, gallery stage 4:5, editorial 3:2, wide 21:9 from 1024px only, swatches 1:1.
- Context and material photographs cover their frame with a chosen position; never crop away the product the caption names. Isolated products and drawings are contained on `card-media-bg` with the system's 8% inset and never cropped (the inset on the wide product stage is open in `SITE_PLAN.md` section 5).
- Colours and surfaces use the manufacturer's own material images. Never paint a flat tinted square.
- Caption what is in the picture, by role.
- A missing image shows the system's dot-grid placeholder with the system's label: «Εικόνα σε αναμονή» on Greek pages, "Image pending" on English pages. Never a stock photograph.
- Text over a photograph sits on a solid band, never directly on the image.
- Supplier imagery is review material until its publication rights are confirmed.

**Detail and motion**
- Square geometry: `radius-none` for images, cards, panels and swatches; `radius-xs` only for buttons, inputs, chips and the focus ring.
- Hairlines for dividers and table rows; the strong weight for selection.
- The lead rule, a short ink line before an eyebrow and above the footer address, appears once per section and never as decoration.
- Shadow only on what floats: menus, popovers, drawers. No coloured left-border cards, no rounded cards.
- Motion confirms state. Animate opacity, colour, a drawer's slide and the small image zoom on card hover. No parallax, no autoplay, no scroll-triggered reveals. Under reduced motion every duration is zero.
- `duration-fast` for hover and focus colour, `duration-base` for popovers and accordions, `duration-slow` for drawers; `easing-standard` in, `easing-exit` out.

**Logo and icons**
- Use the supplied logo files unchanged: the Greek lockup on Greek pages, the Latin lockup on English pages; ink on light grounds, paper on ink.
- Header width `size-logo-header`, and `size-logo-header-sm` below 1024px; never below `size-logo-min`. Keep the clear space the brand book defines.
- Never redraw, recolour, stretch or animate the logo, never separate its rule, and never typeset the name as a substitute. There is no favicon or compact mark; do not derive one.
- Use the system's icon set, inline so icons take the text colour, at `size-icon`, and `size-icon-sm` inside chips and captions. Pair icons with words; an icon-only button has an `aria-label`. No emoji, no decorative icons.

## 4. Content rules

- **Greek first.** English carries the same content, not a summary. Every copy field has both languages.
- **Names** of manufacturers, collections and models are written exactly as the manufacturer writes them.
- **Never invent specifications.** Publish only what a source document states: codes, sizes, thicknesses, finishes, combinations. Separate lists of colours and sizes do not prove that every combination exists. Do not invent certifications, company claims, designer quotations or image credits either.
- **Unknown facts stay off the page.** They go to the record's `unknown` list. Where a source contradicts itself, record the conflict in the record's `flags`; a record with `flags` is not published until the conflict is resolved. This is stricter than the design system, which shows the majority value marked for checking in drafts (`SITE_PLAN.md` 2.7 item 18, 2.8).
- **Supplier values are stored and shown as printed.** Never round or convert them.
- **No prices, stock, delivery times, discounts or ratings**, and no cart wording. Availability reads «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας».
- **No promises the business has not confirmed**: response times, sample delivery, shipping.
- **Describe material and use, not prestige.** No «premium», «luxury», «exclusive», no superlatives, no emoji.
- **Buttons start with a verb**, and name the product when the button sits away from it.
- **Units** take a non-breaking space. Greek uses the decimal comma, English the decimal point. Phones are written as the brand book shows.
- **Placeholders are labelled.** Seed copy for brands, collections, products, pages and stories begins with the literal `[PLACEHOLDER]` in both languages and never imitates real copy. A missing value is null, never a plausible number. Showroom and company details are the exception the plan proposes: the values the design system recorded from afoideli.gr, with a named source and status `review`; founding year null and footer line `[PLACEHOLDER]` (`SITE_PLAN.md` 2.10). This is the plan's default and awaits the client's confirmation (section 5); the alternative is `[PLACEHOLDER]`. The demonstration form says that nothing was sent.
- **Alt text** describes the scene and names the product. Captions list what the photograph shows, by role.
- **One canonical page** per collection and per product. A colour, a size or a finish is never its own page or card.
- **A string that carries a fact is content, not interface.** It belongs in `content/`, with a source, not in `messages/`.
- **Options have three states**: documented (a source lists this exact option), unavailable (the source says the combination does not exist) and unknown (the source is silent: «Κατόπιν ερωτήματος», selectable, and it becomes a question in the enquiry). Show combinations only from code or availability tables.
- **Filters**: offer a facet only when the listing holds at least two values for it; never import manufacturer-only filters (designer, «new», proprietary technologies, sustainability programmes); no price or popularity sort.
- **Every control works or states its limitation next to it.**

## 5. Architecture rules

- Next.js App Router and TypeScript. No Tailwind, no CSS Modules.
- **All content is local JSON behind one data layer, `lib/content`.** Templates import `@/lib/content` and nothing else for content. No template reads a JSON file, a stored type or a file path.
- **One template per page type**, generated from the content files. Brand, collection and product pages are never written by hand: adding a JSON file adds a page.
- Every address is built by `lib/content/routes.ts`. No component assembles a path.
- Files under `app/` export only the page component, `generateStaticParams` and `generateMetadata`, so the content source can change later without touching templates.
- **The vendored design system is never edited.** `tokens.css` is generated from `tokens.json`. Ported components keep the system's elements, classes and ARIA; state is carried by `hidden`, `aria-*` and `data-count`, as the stylesheet expects.
- Site-level styles live in one stylesheet, `styles/site.css`: every colour, spacing, radius, border, shadow, duration and ratio value is a `var(--token)` or a `calc()` of tokens; no type declarations, no colour literals, no `clamp()`; only `@container page` at the system's two widths.
- Greek is served at the root and English under `/en`. Slugs are stored in content, never derived.

## 6. Accessibility rules

Target WCAG 2.2 AA, as part of each component, not a later pass.

- Every interactive element shows the focus ring. Focus is never removed without a replacement.
- Targets are at least `size-touch`.
- Dialogs (mobile navigation, saved list, filter sheet, and search on phones) have `role="dialog"` and `aria-modal`: focus moves in, stays in and returns to the opener; Escape and the scrim close them.
- Search is a combobox: up and down arrows move through results, Enter opens, Escape clears, and the result count is announced politely.
- A skip link is the first focusable element, visible on focus, and jumps to `#main`.
- Option groups are radio groups with roving tabindex and arrow keys.
- Cards have one link, on the name, stretched over the card; the save toggle is a separate button with `aria-pressed`.
- Selected, unavailable and unknown states each have a cue that is not colour. Links are underlined.
- Technical tables keep their structure on narrow screens and scroll inside a labelled region with the first column pinned. They never become cards.
- Forms: every field has a visible label; optional fields say «(προαιρετικό)»; messages say how to fix the problem; on a failed submit the error summary takes focus and links to each field.
- Form fields carry `aria-invalid` and `aria-describedby`; name, email and phone carry `autocomplete` values.
- Decorative images, and the logo image inside its named link, take `alt=""`.
- Gallery thumbnails are buttons with `aria-current`; left and right arrows step when the gallery has focus; changes are announced.
- Filter popovers are buttons with `aria-expanded` holding checkboxes; Escape closes and returns focus; the count and chips update a `role="status"` line.
- Set `lang` on the page. The language links read «EL» / «EN», each with an accessible name for its language. Under reduced motion nothing moves.

## 7. The client's decisions (2026-10-03)

- Greek and English; Greek at the root, English under `/en`.
- Navigation, as the client typed it: Home page, Brands, Collections, Products, Contact, Moodboard, Showrooms.
- Home opens with a full-width photograph and a centred statement. Product opens with a title row, then the images.
- Technical data sits in one disclosure beside the downloads, on a light ground.
- Showrooms have an index and a page each for Peristeri and Kolonaki.
- Pieces the design system lacks are approved through `SITE_PLAN.md`; the design-system artifact stays unchanged.
- **The Material Atelier is ignored for now**: no page, no navigation entry, no link.

Readings that await the client's confirmation (`SITE_PLAN.md` section 5). They are the plan's defaults; do not treat them as decided:

- The logo carries the Home item; there is no text item for it.
- `/collections` and `/products` are new index pages.
- Moodboard is the brief's "Inspiration / projects" page: one page at `/moodboard`.
- About is linked from the footer only.
- Showroom and company values are shown as recorded from afoideli.gr with status `review`, not as `[PLACEHOLDER]`.

Deferred, in `SITE_PLAN.md` section 6: The Material Atelier, category pages and the products panel, kitchen composition pages and the `Programme` type, Moodboard story pages, pagination, an A to Z brand index, sending enquiries (with a booking date picker), the WordPress adapter and on-demand revalidation, structured data, the cookie banner and the Privacy and Cookies pages, redirects, deployment. Not supplied, in section 7: a favicon. None ships; do not derive one.

## 8. Commands

None exist yet. The checklist adds them as it goes: step 1.2 adds `npm run check` and the design-system sync and manifest scripts; step 3 adds `npm run content:check`. By step 11 `npm run check` runs lint, type check, unit tests, the content check, the manifest check, the end-to-end tests and the production build.
