# Afoi Deli website — project rules

This repository holds the Afoi Deli website: a catalogue-and-enquiry site for a retailer with showrooms in Peristeri and Kolonaki, built with Next.js, App Router and TypeScript. The brand book of the first design system describes the business; facts about it enter the site only through content records with a named source.

**Stage: a working prototype, in review (rewritten 2026-11-20 on GitHub's line, named "round 18" there; corrected for round 17 and, on 2026-11-23, for its cleanup).** **This file is frozen by the owner's word of 2026-11-22 ("Adopt the corrected copy, then freeze the file"): it changes only on his instruction, and a round that finds it untrue says so in `DECISIONS.md`.** The site is built and browsable in Greek and English, from content records, with an agent API for uploads and a site password for a hosted copy. Nothing is published: no record has status `published`. The makers' photographs in the records are cleared on the owner's statement (D-02, I-01); the category, Home and showroom photographs outside the records are still review material. The repository is private and the site runs on the owner's machine until his own server is ready (round 17). `DECISIONS.md` records every decision by round, in order, and is the place to look before changing anything a round decided. `SITE_PLAN.md` is the first iteration's plan, kept as the record of what was planned; its 4.6 says what replaced the checklist.

## 1. Sources, in order of authority

1. **The client's word**, as each round of `DECISIONS.md` records it, the latest first. Where an entry says a choice awaits the client's word, it is not decided.
2. **The Floor + Bath design system**, for how every page of the site looks: its grounds, type, rules, header, menu, footer and page compositions. It is the Claude Design project "MAIN WEBSITE LAYOUTS", vendored unchanged in `design-system/floor-bath/vendor/` (its pages in `design-system/floor-bath/source/`, reference only) and built into `design-system/floor-bath/generated/floor-bath.css` by `npm run floor-bath:build`. The client gave it on 2026-11-15 and asked for it on every page (round 13), chose its product sheet with "this is the layout" (round 14), and approved fourteen family layouts built on it (round 17, waves 4 and 6). No round put the question "is it the authority" to him in those words.
3. **The first design system**, for the components the pages are still built from (`components/ds`, ported from `design-system/vendor/`): their elements, classes, ARIA and behaviour. It is the artifact `https://claude.ai/artifact/5tF3ffSAT6ZmbkqmSmoJtb`. On the site its components are drawn as Floor + Bath through `styles/floor-bath/`; on the preview route (`/ds-preview`) it stands as it was written.
4. **The brief** (`AFOI-DELI-First-Iteration-Brief.md`) and **`SITE_PLAN.md`**, where no later round says otherwise.

The generic design skills installed under `.agents/skills` (taste, hallmark, minimalist, brutalist and the rest) never supply a colour, typeface, spacing value, layout or component for this project. Where a skill and the design systems differ, the design systems win.

Files in `reference/` and `product-pages-drafts/` are evidence of patterns the client likes. They are never used as assets: their publication rights are unknown, and from a reference page come the order and kind of sections only.

## 2. Working rules

- **Missing means list it, then ask.** If a page needs a colour, type style, spacing value, ratio, component or behaviour that neither design system has, say so, record it in `DECISIONS.md` and ask. Do not improvise it. A change a visitor would see is the client's to approve.
- **A new piece is built from what exists**: Floor + Bath's classes and tokens under the prefix `fb-` (`components/floor-bath`, `styles/floor-bath/`), or a site-level piece under `site-` using existing tokens.
- **The site departs from section 3 only where the list at its end says so.** Each departure names the round that took it. Do not extend one to a page it does not name, and do not add one without the client's word.
- **Never invent a specification** (section 4 below).
- **Every round ends in `DECISIONS.md`**: the request in the client's words, what changed by commit, what was checked and not checked, and what is left open.
- The client's standing engineering rules apply unchanged: tests first, 80% coverage, immutable data, small focused files, validation at boundaries, no secrets in code, code review and security review before commits, conventional commit messages.

## 3. Design rules

Each rule comes from the first design system's brand book, its accessibility document or its decision register, except where it is marked as the client's decision. The rules still hold on the preview route and wherever the list of departures at the end of this section is silent. Where a departure names a page or a component, the departure applies there and the rule applies everywhere else.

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

**Departures in use on the site.** Each follows from the client's instruction in the round named; `DECISIONS.md` has the wording, and says which the client has still to confirm in so many words.

- One clay tone behind the request areas, a surface only (round 8).
- Home opens with a photograph at the window's height, a two-column statement, sideways-scrolling rows, and a second photograph to the window's edges (round 12).
- The header is sticky, and on Home it lies over the photograph on a scrim (rounds 12 and 13). Breadcrumbs stand in place of the single back link (round 13).
- Kickers, labels and text buttons are uppercase; with `lang="el"` Greek capitals are set without accents (round 13).
- Floor + Bath's own values: its paper grounds and near-black ink, `clamp()` sizes, viewport media queries, large tight headings at line height 1.0, pills and circles where it draws them (round 13).
- Text over photographs on gradients, on the Home opener and the category tiles; an ink band for the company on Home (round 13).
- Text buttons with «↗» and «+» in place of filled buttons and icons; the logo as the design's image wordmark (round 13).
- The brand line on Home slides by itself; it pauses under the pointer, on focus and by a button, and stands still under reduced motion (round 14).
- Collection pages by family: a photograph to the window's edges as the opener, 4:5 colour slabs, round finish swatches, four across for similar collections and product cells, the editorial split before the range, a sideways photo row (round 15).
- The family layouts the owner approved, each chosen by the record's `category` (`FAMILIES` in `components/floor-bath/collection/model.ts`): sanitary ware, accessories, bathroom furniture and mirrors on the fittings layout; radiators, wellness, natural materials, parquet, «Σκίαστρα» and wall panels on the tile layout; kitchens on their own (round 17, waves 4 and 6). Within them: groups of one or two product cells side by side; each group, and an ungrouped grid, shows its first eight, then «Εμφάνιση όλων (n)»; a product without a photograph is a line of its name, never an empty frame (kitchens' compositions keep the placeholder); packshots on white are multiplied onto the ground (A-04), a large light object keeps its own white ground, and slab cut-outs lie on the page's ground (D-14); Testadura's renders stand trimmed of their white ground in the wide frame; parquet's planks stand whole in the widest frame; natural materials open on their name; wall panels show their patterns as cards of the maker's drawings (round 17, waves 2 to 6).
- The punch list the owner approved (round 17, 2026-11-20): the product sheet and the standard head in two columns from 761px (A-03); the action under the facts, not held (A-05); a compact request band whose fields open on a choice (A-06); product listings four across from 1051px, each group showing its first eight (A-07); kitchens' compositions two across (A-08); one or two similar collections as horizontal cards (A-21); «Ανά είδος / Ανά χώρο» over Home's tiles (A-17); one mark for "leads elsewhere", drawn from `--fb-go-mark`, and «+» only on buttons that open in place (A-23).
- Similar collections two across below 761px, on every collection page (round 17, wave 6). Every collection listing two across below 761px (round 17, wave 8).
- A results page for the search, `/search?q=`, built from the listings' cards under the standard head with a search field (round 17, wave 8; its look is still the owner's to confirm).
- A colour chart is a link that opens its own file at full size (round 17, wave 8).
- The language switch, «EL» and «EN», in the footer's bottom row (round 17, wave 1; its place is still the owner's to confirm).

Kept against Floor + Bath: `--muted` and secondary text darkened to pass AA; technical data on a light ground (the client's decision of 2026-10-03); a third header button for the saved list.

## 4. Content rules

- **Greek first.** English carries the same content, not a summary. Every copy field of a record has both languages. The site serves Greek at the root and English under `/en` (round 17, wave 1); the interface's words are in `messages/el.json` and `messages/en.json`, with the same keys (a test fails otherwise), never in a component.
- **Names** of manufacturers, collections and models are written exactly as the manufacturer writes them.
- **Never invent specifications.** Publish only what a source document states: codes, sizes, thicknesses, finishes, combinations. Separate lists of colours and sizes do not prove that every combination exists. Do not invent certifications, company claims, designer quotations or image credits either.
- **Unknown facts stay off the page.** They go to the record's `unknown` list. Where a source contradicts itself, record the conflict in the record's `flags`; a record with `flags` is not published until the conflict is resolved. This is stricter than the design system, which shows the majority value marked for checking in drafts (`SITE_PLAN.md` 2.7 item 18, 2.8).
- **Supplier values are stored and shown as printed.** Never round or convert them.
- **No prices, stock, delivery times, discounts or ratings**, and no cart wording. Availability reads «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας».
- **No promises the business has not confirmed**: response times, sample delivery, shipping.
- **Describe material and use, not prestige.** No «premium», «luxury», «exclusive», no superlatives, no emoji.
- **Buttons** keep the first design system's Greek labels, which are nouns («Αίτημα», «Προσθήκη στη λίστα»); links are imperatives. A button names the product when it sits away from it (the owner's word of 2026-11-22: keep the buttons, correct this rule).
- **Units** take a non-breaking space. Greek uses the decimal comma, English the decimal point, for the site's own numbers; a maker's printed value keeps the mark it is printed with, on the pages of both languages (the owner's word of 2026-11-22: figures exactly as printed, in both languages). Phones are written as the brand book shows.
- **Placeholders are labelled.** Seed copy for brands, collections, products, pages and stories begins with the literal `[PLACEHOLDER]` in both languages and never imitates real copy. A missing value is null, never a plausible number. Showroom and company details are the exception the plan proposes: the values the design system recorded from afoideli.gr, with a named source and status `review`; founding year null and footer line `[PLACEHOLDER]` (`SITE_PLAN.md` 2.10). This is the plan's default and awaits the client's confirmation (section 5); the alternative is `[PLACEHOLDER]`. In the review stage the markers show; at the production stage copy that begins with `[PLACEHOLDER]` renders nothing and the block it empties is left out (A-01). Every form sends one email when the mail settings are present (D-04, `lib/mail`); without `SMTP_HOST` it says that nothing was sent.
- **Alt text** describes the scene and names the product. Captions list what the photograph shows, by role.
- **One canonical page** per collection and per product. A colour, a size or a finish is never its own page or card.
- **A string that carries a fact is content, not interface.** It belongs in `content/`, with a source, not in `messages/`. The search's synonyms are content too: `content/site/synonyms.json`, a list the owner edits, checked by `content:check` (round 17, wave 8).
- **Options have three states**: documented (a source lists this exact option), unavailable (the source says the combination does not exist) and unknown (the source is silent: «Κατόπιν ερωτήματος», selectable, and it becomes a question in the enquiry). Show combinations only from code or availability tables.
- **Filters**: offer a facet only when the listing holds at least two values for it; never import manufacturer-only filters (designer, «new», proprietary technologies, sustainability programmes); no price or popularity sort.
- **Every control works or states its limitation next to it.**

## 5. Architecture rules

- Next.js App Router and TypeScript, on Node.js 22 (`engines` in `package.json`). No Tailwind, no CSS Modules.
- **Content is JSON records in `content/` behind one data layer, `lib/content`.** A template reads a record only through `@/lib/content`; no template reads a JSON file of `content/`, a stored type or a file path (the lint boundary in `eslint.site.config.mjs` enforces it).
- **Two older sources are still read and are to be retired, never extended**: the first system's demo dataset, through `components/prototype/demo-catalogue.ts` and the adapters in `components/ds-preview/demo` and `components/prototype/demo-*.ts`, in the review stage only, for Highline, Backwall and Flow, which come off at launch by the owner's word of 2026-11-22 (the Kronos and Florim brand pages and Home's tiles read the records since round 17, wave 8; Pierre Vive and SensiTerre are their makers' records since wave 3, and Kover Kitchen Outdoor is retired, A-22); and `prototype-data/itaca.json` and `octo-x.json`, the Cielo and Zucchetti data behind the two configurators, kept as owned data since their importer was deleted (wave 8; the taps and sanitary listings read the records since R-11). New work reads records.
- **How a record changes.** A digested record changes only through the digest and its sidecar (`scraping/<BRAND>/<COLLECTION>/data/site.json`). Nostromo, Poetica, Octo X and Itaca are kept by hand, by the owner's word of 2026-11-22, until they are collected again; each of their records says so.
- **One template per page type, fed by the record alone.** Collections: `components/floor-bath/collection`, the layout chosen by the record's `category`. Products: `components/floor-bath/product`. Brands: `components/prototype/BrandRecordView.tsx`. Adding a JSON record adds its page, its card on its category's page, on the Collections index and on its brand's page, its brand's place in the Brands index after the owner's seventeen (S-02), and its entry in the search (round 17, R-11 and R-12; GitHub's "round 18" built the same and was superseded at the merge of 2026-11-22). No slug or brand is named in code to make a page appear.
- `components/floor-bath` holds the templates and the shell; `components/prototype` holds the page wiring, the listings and the adapters; `components/ds` the ported components. The first two still import each other; new code keeps templates free of `components/prototype`.
- Addresses of records are built by `lib/content/routes.ts`; the prototype's own pages (categories, spaces, the demo pages) by `components/prototype/nav.ts`; `/kitchens/<slug>` only redirects since Kover's retirement. No other file should assemble a path; `components/prototype/demo-addresses.ts`, `site-pages.ts` and `lib/content/integrity/redirects.ts` still do (the two configurators add their selection to an address they are given).
- **Every page is rendered for its request** (`dynamic = "force-dynamic"` on the locale layout), so that it carries the nonce of its Content-Security-Policy; nothing is prebuilt. `proxy.ts` sets the policy, the security headers and the site password, and answers `/healthz` (whether the content loads) before any page; `lib/security` describes them.
- Files under `app/` export the page component, `generateMetadata` and `generateStaticParams` (the route's list of the slugs it knows, read by tests; it prebuilds nothing). The exceptions are the locale layout's `dynamic`; the two route handlers, the agent API's `app/api/[[...path]]/route.ts` and the search list's `app/[locale]/(site)/search/index/[version]/route.ts` (one document per language, fetched when a search field is first used; round 17, wave 8); `app/robots.ts` and `app/sitemap.ts`, each with its `dynamic`; the error and Not found files (`app/global-error.tsx`, `app/[locale]/error.tsx`, `app/[locale]/(site)/error.tsx`, `app/[locale]/(site)/not-found.tsx`); and `app/fonts.ts`. No page exports `dynamicParams` (it decides nothing under per-request rendering).
- **The agent API** (`/api/agent/v1`, `lib/agent-api`, `docs/agent-api.md`) lets an agent draft records and media as changesets; nothing reaches `content/` or `public/media/` until the owner publishes it from the command line. It validates with the site's own schemas.
- **The vendored design systems are never edited** (`design-system/vendor/`, `design-system/floor-bath/vendor/`). `tokens.css` and `floor-bath.css` are script output.
- Styles: the first system's `tokens.css` and `bundle.css` and the site's `styles/site.css` on every page; on the site's pages, after them, `floor-bath.css`, `design-system/site/floor-bath-tokens.css` and the hand-written layer in `styles/floor-bath/`. **No hand-written stylesheet holds a colour literal or a font family**: a value the systems do not name is a token in `design-system/site/` (`npm run verify`, check 3). `styles/site.css` keeps the first system's stricter rule (tokens only, no `clamp()`, only `@container page`); `styles/floor-bath/` may use Floor + Bath's `clamp()` sizes and viewport queries. The widths have one definition, `components/site/widths.ts`, and tests hold the stylesheets to it and let no new hand-written type value into the hand-written sheets (`tests/site/widths.test.ts`, `tests/scripts/`; round 17, wave 8). `floor-bath.css` holds only the Floor + Bath rules an element of the site can carry.
- Greek is served at the root and English under `/en` (round 17). Slugs are stored in content, never derived.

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

Decided since, each in the round of `DECISIONS.md` named:

- The demo stays local and the repository private, since the suppliers' photographs are not cleared for publication (rounds 11 and 14). Replaced in round 17: the site is hosted on the owner's own server, behind the site password first and open on launch day (D-01); the owner states every maker's permission (D-02, I-01). The repository stays private.
- Category photographs come from the brands' own collections, with a credits page (round 12).
- The Floor + Bath design on every page (round 13). The product page is the sheet; a kitchen composition has no page of its own and its address leads to its collection page (round 14).
- Tile and tap collection pages follow two reference pages, by the record's family (round 15).
- An agent API whose uploads go live only after the owner's approval, and a password for a hosted copy (round 16).
- Round 17 (`DECISIONS.md`, the owner's answers of 2026-11-20, 21 and 22): the site launches in Greek and English; enquiries go by email to his inbox, nothing kept (D-04); catalogue changes after launch through the agent on the server, each approved change also saved to the private repository (D-05); the Moodboard link removed until it is built (D-06); empty sub-categories hidden, empty main categories kept at the end of Home's grid, each opening an enquiry (D-07); an About page, built once his text and photographs arrive (D-08); the Octo X configurator inside its collection page (D-09); the tile colours band light (D-14); the showrooms' structured data once their facts are confirmed (D-11); the family layouts and the punch list of section 3; and tracking with a consent banner for Google and Meta, which replaces D-10's "no statistics" (2026-11-22, 16:25).
- Round 17's cleanup (`DECISIONS.md`, wave 8, his 36 answers of 2026-11-22): the search says when it finds nothing, has a results page and reads everyday Greek with a synonyms list he edits, and its list is fetched on first use, not carried by every page; technical tables scroll in their own box and listings are two across on phones; figures as printed in both languages; one name for one action («Κλείστε ραντεβού», «Αίτημα»); the brand pages and Home's tiles from the records in review as at launch; the four hand-kept collections; coverage of the server-side code as a step of the gate; this file adopted as corrected, then frozen.

Readings that still await the client's confirmation; do not treat them as decided:

- Floor + Bath is the authority for how pages look (section 1), and the departures of rounds 13 and 15 listed in section 3.
- The logo carries the Home item; there is no text item for it. About has no page and no link yet (D-08 waits for its text).
- Showroom and company values are shown as recorded from afoideli.gr with status `review`, not as `[PLACEHOLDER]`.

Deferred; none ships, and a page not yet built is named without a link (`/soon`, which every link list filters out, answers Not found): The Material Atelier; the `/products` index and Moodboard; pagination of long listings; the WordPress adapter (the agent API took its place). Built in round 17 and no longer deferred: English, sending enquiries, the sitemap and indexing, a showroom's structured data, the Privacy page's route and links (shown once the owner's notice exists). On the launch list, not deferred: About (D-08), the consent banner and the Cookies page with the tracking (2026-11-22), deployment. Not supplied: a favicon (the owner has one, I-03; it has not reached the repository); do not derive one.

## 8. Commands

- `npm run dev`: the development server; behind `proxy.ts` its pages do not hydrate, so test a production build (`DECISIONS.md`, round 17, wave 2). `npm run proto`: the production build served at port 3000 on this computer only, the local demo (`review-site.bat` on the owner's computer). `npm run serve`: the build behind a front proxy that shows a publish of the agent API without a restart.
- **`npm run check` is the gate before a merge.** It runs, in order: `audit` (needs the network), `lint` (ESLint with the content boundary, and Stylelint), `typecheck`, `test:coverage` (Vitest, with the coverage of the server-side code held to each folder's threshold in `vitest.config.ts`), `content:check` (every record against the schemas and the integrity rules), `ds:verify` (the vendored first system against its manifest), `build`, `e2e` (Playwright on Chromium, Firefox and WebKit against the build) and `verify`.
- `npm run verify`, after a build: every record has a page or a permanent redirect to one, in both languages; every internal link leads somewhere; no colour or font family is hardcoded outside `design-system/`, in the files git tracks or would track (`docs/`, `public/brands/` and `scraping/` are not scanned); every spec value is a placeholder or belongs to a sourced record.
- Content in: `npm run digest -- scraping/<BRAND>/<COLLECTION>` turns a collected folder into records (`scraping/README.md`); the older importers of Nostromo, Poetica and the Zucchetti and Cielo catalogue are deleted and those four collections are kept by hand (wave 8); the agent API is the route for an agent (`docs/agent-api.md`), with `agent:keygen`, `agent:review`, `agent:publish`, `agent:reject` and `agent:revert` for the owner.
- Design systems: `ds:sync` and `tokens:build` for the first, `floor-bath:build` for Floor + Bath, `demo-assets:build` for the preview route's images.
