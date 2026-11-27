# Afoi Deli website — project rules

This repository holds the Afoi Deli website: a catalogue-and-enquiry site for a retailer with showrooms in Peristeri and Kolonaki, built with Next.js, App Router and TypeScript. The brand book of the first design system describes the business; facts about it enter the site only through content records with a named source.

**Stage: in review, not launched.** **This file was rewritten on 2026-11-26 on the owner's instruction ("Rewrite it on the branch"), for the handoff to a developer, and is frozen again from that copy: it changes only on his instruction, and a round that finds it untrue says so in `docs/DECISIONS.md`.** The site is built and browsable in Greek and English, from content records, with an agent API for uploads and a site password for a hosted copy. Nothing is published: no record has status `published`. The makers' photographs in the records are cleared on the owner's statement, and the six category photographs on his statement of 2026-11-23 ("Clear them on my statement that the brands permit it, as for the makers' photographs"); the Home and showroom photographs outside the records are still review material. The repository stays private (the owner's decision); the site runs on his computer until his own server is ready.

`README.md` is the way in, and `docs/architecture.md` and `docs/styling.md` explain the code and the styles; this file holds the rules and the owner's standing decisions. `docs/DECISIONS.md` records every decision by round, in order, and is the place to look before changing anything a round decided. `docs/history/SITE_PLAN.md` is the first iteration's plan, kept as the record of what was planned; its 4.6 says what replaced the checklist.

## 1. Sources, in order of authority

1. **The owner's word**, as `docs/DECISIONS.md` records it, the latest prevailing. Where an entry says a choice awaits his word, it is not decided.
2. **The site as built**, for how every page looks: its templates and shell (`components/templates`, `components/shell`), components (`components/ui`) and styles (`styles/`). It is Floor + Bath's design with the first design system's components drawn in it, and since the owner chose one styling layer (section 7) the code is the only source of its look. The two original design packages in `design-system/` are background, never a source to re-import: the first design system (`design-system/vendor/`, the artifact `https://claude.ai/artifact/5tF3ffSAT6ZmbkqmSmoJtb`), the source of most rules of section 3, whose templates the parity tests hold the components' markup to; and Floor + Bath, the Claude Design project "MAIN WEBSITE LAYOUTS" (`design-system/floor-bath/`), whose layouts the shell and the templates follow.
3. **The first brief and plan**, kept as history in `docs/history/`: they hold only where no later decision says otherwise.

The generic design skills installed under `.agents/skills` (taste, hallmark, minimalist, brutalist and the rest) never supply a colour, typeface, spacing value, layout or component for this project. Where a skill and the site's design differ, the site's design wins.

Files in `reference/` and `product-pages-drafts/` (git-ignored) are evidence of patterns the client likes. They are never used as assets: their publication rights are unknown, and from a reference page come the order and kind of sections only.

## 2. Working rules

- **Missing means list it, then ask.** If a page needs a colour, type style, spacing value, ratio, component or behaviour that the site's design does not have, say so, record it in `docs/DECISIONS.md` and ask. Do not improvise it. A change a visitor would see is the client's to approve.
- **A new piece is built from what exists**: Floor + Bath's classes and tokens under the prefix `fb-` (`components/templates`, `components/shell`, `styles/pages/`, `styles/shell/`), or a site-level piece under `site-` using existing tokens.
- **The site departs from a rule of section 3 only where that rule names the exception.** Do not extend one to a page it does not name, and do not add one without the client's word.
- **Never invent a specification** (section 4 below).
- **Every round ends in `docs/DECISIONS.md`**: the request in the client's words, what changed by commit, what was checked and not checked, and what is left open.
- The client's standing engineering rules apply unchanged: tests first, 80% coverage, immutable data, small focused files, validation at boundaries, no secrets in code, code review and security review before commits, conventional commit messages.

## 3. Design rules

These rules hold on every page, the gallery (`/ds-preview`) included. Each comes from the first system's brand book, accessibility document or decision register, or from the owner's later instructions, except where it is marked as the client's decision. An exception holds only where its rule names it.

**Character.** Layouts are editorial and image-led, in the spirit of Mutina, Cedit, Quadrodesign and Sant'Agostino: photographs lead and text is short. One quiet system: ink, paper, warm stone, one typeface, square geometry. Colour in the interface comes from the products' photographs.

**Principles.** A card is a name, one specific line and two or three facts; colours and sizes are grouped inside one card; a page never repeats what it already states. An editorial module ends by naming the exact products in its photograph, and on catalogue pages it comes after the range (before it, on the collection pages by family). Any collection is reachable from the header in two moves; where the range does not open the page, a page index jumps to it.

**Colour**
- Use the `color-*` roles and the component tokens where one exists, otherwise Floor + Bath's palette, its paper grounds and near-black ink among them (the first tier of `styles/tokens.css`). Reach `base-*` values only through the roles. There is one theme, light.
- Pages sit on `color-surface-page`; quiet bands on `color-surface-subtle`; isolated products, swatch grounds and neutral notices on `color-surface-sunken`; the footer on `footer-bg`.
- Text a visitor must read is `color-text-primary`. Brand labels, meta, captions and technical labels are `color-text-secondary`. `color-text-disabled` is only for the label of a disabled control.
- `--muted` and `color-text-secondary` stay darker than Floor + Bath's grey, which fails AA for small text on paper.
- One primary action per view. Everything else is secondary, ghost or an underlined link.
- Mark selection in ink and shape, never in colour alone.
- Control boundaries use `color-border-control`. `color-border-subtle` is for dividers only.
- Never set `color-text-secondary` on `--line`, the hairline tone.
- Keyboard focus is a 2px solid `color-focus-ring` at 2px offset on every interactive element; `color-focus-ring-inverse` on the footer and over photography.
- Errors, confirmations and notices use the feedback tokens, each with an icon and words.
- Add no other hue, but one clay tone for the request areas, a surface only (`--site-color-surface-request`). No gradients, except under text on Home's opener and category tiles.
- No ink band behind technical data (the client's decision): it stays on a light ground, where Floor + Bath draws a dark one. Ink bands stay allowed elsewhere as the design system allows; the plan uses none outside the footer, Home adds the company's band, and adding another needs an entry in the plan and the client's approval. Ink stays where the system puts it inside components: primary buttons, selected chips and badges, the toast.

**Type**
- Manrope only, weights 300 to 700, self-hosted.
- Set text with the type classes of `styles/base.css` (`.type-*`, `.ad-*`, `.kicker`) or the type tokens of `styles/tokens.css`, among them Floor + Bath's `clamp()` sizes, `--t-*`. No ad-hoc sizes, weights or line heights; the literals the sheets still hold are listed in `tests/lint/type-literals.json`, which only shrinks.
- Each style has one use: `type-display` for rare page statements; `type-h1` for the page's name; `type-h2` for section headings; `type-h3` for sub-sections, panel and footer titles; `type-body-lg` for introductions, two sentences at most; `type-brand-label` for the manufacturer line above a name; `type-caption` for captions and counts; `type-eyebrow` for the section tag after the lead rule.
- Headings are Floor + Bath's, large and tight, at line height 1.0. Display type is light (300); headings are 400 to 500. Never bold a heading to make it louder.
- Sentence case everywhere but kickers, labels and text buttons, which are uppercase; with `lang="el"` Greek capitals are set without accents.
- The `-sm` styles apply below 600px container width.
- Greek running text is set at line height 1.6 (`type-body`, 16/26) and never tighter than 1.5. Running text stays within `layout-measure`.
- Sizes, codes and phone numbers use tabular figures.
- One `h1` per page.

**Layout**
- Every component sits inside `.ad-page`, which is a direct child of `<body>`. Nothing is rendered outside it.
- The components of `components/ui` respond to their container, not the window: the container is `page`, with breakpoints at 600px and 1024px. The shell and the page templates use Floor + Bath's window widths: phones to 760px, the collapsed menu to 1050px, wide layouts from 1051px, Home's tiles to 900px.
- Page width `layout-max-width`; margins and gutters from the layout tokens; twelve, eight and four columns. Openers on Home and on the collection pages by family may run to the window's edges.
- Catalogue grids: collection cards three, two and one across, and two across below 761px in every collection listing; model cards three, two and two, and four across from 1051px. Similar collections stand four across, two across below 761px, and as horizontal cards when there are one or two. A grid never mixes card sizes and is never masonry.
- Card grids: row gap `--s-block`; image to text, and text to the facts' hairline, 14px, which no token names.
- Sections are separated by Floor + Bath's rhythm, the `clamp()` steps `--s-section`, `--s-hero`, `--s-block` and `--s-row`.
- The header is sticky; on Home it lies over the opener, transparent, in paper. Its third text button, «Λίστα», opens the saved list, which Floor + Bath's header lacks. Breadcrumbs stand in place of a single back link. Sections are titled by content; no numbered or decorative chapters.

**Imagery**
- Frame images with the `aspect-*` tokens: collection cards 4:5, model cards 1:1, gallery stage 4:5, editorial 3:2, wide 21:9 from 1024px only, swatches 1:1. Home's opener stands at the window's height, and the collection pages by family draw colours as 4:5 slabs.
- Context and material photographs cover their frame with a chosen position; never crop away the product the caption names. Isolated products and drawings are contained on `card-media-bg` with the system's 8% inset and never cropped (the inset on the wide product stage is open in the plan's section 5).
- Colours and surfaces use the manufacturer's own material images. Never paint a flat tinted square.
- Caption what is in the picture, by role.
- A missing image shows the system's dot-grid placeholder with the system's label: «Εικόνα σε αναμονή» on Greek pages, "Image pending" on English pages. Never a stock photograph.
- Text over a photograph sits on a solid band, never directly on the image, except on Home's opener and category tiles, where it stands on gradients.
- Supplier imagery is review material until its publication rights are confirmed.

**Detail and motion**
- Square geometry: `radius-none` for images, cards, panels and swatches; `radius-xs` only for buttons, inputs, chips and the focus ring. Floor + Bath's pills and circles stand where it draws them, and the collection pages by family have round finish swatches.
- Hairlines for dividers and table rows; the strong weight for selection.
- The lead rule, a short ink line before an eyebrow and above the footer address, appears once per section and never as decoration.
- Shadow only on what floats: menus, popovers, drawers. No coloured left-border cards, no rounded cards.
- Motion confirms state. Animate opacity, colour, a drawer's slide and the small image zoom on card hover. No parallax, no autoplay, no scroll-triggered reveals, but for Home's line of brands, which slides by itself, pauses under the pointer, on focus and by a button, and stands still under reduced motion. Under reduced motion every duration is zero.
- `duration-fast` for hover and focus colour, `duration-base` for popovers and accordions, `duration-slow` for drawers; `easing-standard` in. No token names a curve for leaving; the menu panel moves both ways on `--ease-image`.

**Logo and icons**
- Use the supplied logo files unchanged: the Greek lockup on Greek pages, the Latin lockup on English pages; ink on light grounds, paper on ink. On Greek pages the header shows Floor + Bath's image of the Greek lockup (`public/floor-bath/`).
- Header width `size-logo-header`, and `size-logo-header-sm` below 1024px; never below `size-logo-min`; the header's logo is drawn 38px tall instead, 28px on phones. Keep the clear space the brand book defines.
- Never redraw, recolour, stretch or animate the logo, never separate its rule, and never typeset the name as a substitute. There is no favicon or compact mark; do not derive one.
- Use the system's icon set, inline so icons take the text colour, at `size-icon`, and `size-icon-sm` inside chips and captions. Pair icons with words; an icon-only button has an `aria-label`. No emoji, no decorative icons.
- Text buttons, uppercase over a rule, stand in place of filled buttons and icons, with one mark for "leads elsewhere", drawn from `--fb-go-mark`, and «+» only on buttons that open in place. The one filled button is a form's submit.

**Pages**
- **Home** may also take a two-column statement, sideways-scrolling rows and a second photograph to the window's edges. «Ανά είδος / Ανά χώρο» stands over its category tiles.
- **Collection pages** take the layout of their record's `category` (`FAMILIES` in `components/templates/collection/model.ts`): tiles, radiators, wellness, natural materials, parquet, «Σκίαστρα» and wall panels on the tile layout; taps, sanitary ware, accessories, bathroom furniture and mirrors on the fittings layout; kitchens on their own. On them: a sideways photo row; product cells four across, in groups of one or two side by side; each group, and an ungrouped grid, shows its first eight, then «Εμφάνιση όλων (n)»; kitchens' compositions two across. A product without a photograph is a line of its name, never an empty frame (kitchens' compositions keep the placeholder). Packshots on white are multiplied onto the ground, a large light object keeps its own white ground, and slab cut-outs lie on the page's ground; Testadura's renders stand trimmed of their white ground in the wide frame; parquet's planks stand whole in the widest frame; natural materials open on their name; wall panels show their patterns as cards of the maker's drawings. A colour chart is a link that opens its own file at full size.
- **The product sheet** and the standard collection head stand in two columns from 761px; its action stands under the facts, not held in view.
- **The request band** of collection and product pages is compact: its fields open on a choice.
- **The search's results page**, `/search?q=`, is built from the listings' cards under the standard head with a search field; its look stands ("Keep the cards, as built").
- **The language switch**, «EL» and «EN», stands in the footer's bottom row; its place is still the owner's to confirm.

## 4. Content rules

- **Greek first.** English carries the same content, not a summary. Every copy field of a record has both languages. The site serves Greek at the root and English under `/en`; the interface's words are in `messages/el.json` and `messages/en.json`, with the same keys (a test fails otherwise), never in a component.
- **Names** of manufacturers, collections and models are written exactly as the manufacturer writes them.
- **Never invent specifications.** Publish only what a source document states: codes, sizes, thicknesses, finishes, combinations. Separate lists of colours and sizes do not prove that every combination exists. Do not invent certifications, company claims, designer quotations or image credits either.
- **Unknown facts stay off the page.** They go to the record's `unknown` list. Where a source contradicts itself, record the conflict in the record's `flags`; a record with `flags` is not published until the conflict is resolved. This is stricter than the design system, which shows the majority value marked for checking in drafts (the plan's 2.7 item 18, 2.8).
- **Supplier values are stored and shown as printed.** Never round or convert them.
- **No prices, stock, delivery times, discounts or ratings**, and no cart wording. Availability reads «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας».
- **No promises the business has not confirmed**: response times, sample delivery, shipping.
- **Describe material and use, not prestige.** No «premium», «luxury», «exclusive», no superlatives, no emoji.
- **Buttons** keep the first design system's Greek labels, which are nouns («Αίτημα», «Προσθήκη στη λίστα»); links are imperatives. A button names the product when it sits away from it (the owner's word of 2026-11-22: keep the buttons, correct this rule).
- **Units** take a non-breaking space. Greek uses the decimal comma, English the decimal point, for the site's own numbers; a maker's printed value keeps the mark it is printed with, on the pages of both languages (the owner's word of 2026-11-22: figures exactly as printed, in both languages). Phones are written as the brand book shows.
- **Placeholders are labelled.** Seed copy for brands, collections, products, pages and stories begins with the literal `[PLACEHOLDER]` in both languages and never imitates real copy. A missing value is null, never a plausible number. Showroom and company details are the exception the plan proposes: the values the design system recorded from afoideli.gr, with a named source and status `review`; founding year null and footer line `[PLACEHOLDER]` (the plan's 2.10). This is the plan's default and awaits the client's confirmation (the plan's section 5); the alternative is `[PLACEHOLDER]`. In the review stage the markers show; at the production stage copy that begins with `[PLACEHOLDER]` renders nothing and the block it empties is left out. Every form sends one email when the mail settings are present (`lib/mail`); without `SMTP_HOST` it says that nothing was sent.
- **Alt text** describes the scene and names the product. Captions list what the photograph shows, by role.
- **One canonical page** per collection and per product. A colour, a size or a finish is never its own page or card.
- **A string that carries a fact is content, not interface.** It belongs in `content/`, with a source, not in `messages/`. The search's synonyms are content too: `content/site/synonyms.json`, a list the owner edits, checked by `content:check`.
- **Options have three states**: documented (a source lists this exact option), unavailable (the source says the combination does not exist) and unknown (the source is silent: «Κατόπιν ερωτήματος», selectable, and it becomes a question in the enquiry). Show combinations only from code or availability tables.
- **Filters**: offer a facet only when the listing holds at least two values for it; never import manufacturer-only filters (designer, «new», proprietary technologies, sustainability programmes); no price or popularity sort.
- **Every control works or states its limitation next to it.**

## 5. Architecture rules

- Next.js App Router and TypeScript, on Node.js 22 (`engines` in `package.json`). No Tailwind, no CSS Modules.
- **Content is JSON records in `content/` behind one data layer, `lib/content`.** A template reads a record only through `@/lib/content`; no template reads a JSON file of `content/`, a stored type or a file path (the lint boundary in `eslint.config.mjs` enforces it).
- **Two older sources are still read and are to be retired, never extended**: the first design system's demo dataset, through `components/pages/demo-catalogue.ts` and the adapters in `components/ds-preview/demo` and `components/pages/demo-*.ts`, at the review stage only, for Highline, Backwall and Flow, which come off at launch by the owner's word of 2026-11-22; and `configurator-data/itaca.json` and `octo-x.json`, the Cielo and Zucchetti data behind the two configurators, kept by hand as owned data. New work reads records.
- **How a record changes.** A digested record changes only through the digest and its sidecar (`scraping/<BRAND>/<COLLECTION>/data/site.json`). Nostromo, Poetica, Octo X and Itaca are kept by hand, by the owner's word of 2026-11-22, until they are collected again; each of their records says so.
- **One template per page type, fed by the record alone.** Collections: `components/templates/collection`, the layout chosen by the record's `category`. Products: `components/templates/product`. Brands: `components/pages/BrandRecordView.tsx`. Adding a JSON record adds its page, its card on its category's page, on the Collections index and on its brand's page, its brand's place in the Brands index after the seventeen of the owner's list, and its entry in the search. No slug or brand is named in code to make a page appear.
- `components/templates` holds the page templates and `components/shell` the header, menu and footer; `components/pages` the page wiring (the routes' views, listings, navigation, enquiry and search wiring, adapters); `components/ui` the ported components; `components/site` small shared pieces. Templates and `components/pages` still import each other (`tests/templates/template-imports.test.ts` lets that list only shrink); new code keeps templates free of `components/pages`.
- Addresses of records are built by `lib/content/routes.ts`; the site's own pages (categories, spaces, the demo pages) by `components/pages/nav.ts`; `/kitchens/<slug>` only redirects. No other file should assemble a path; `components/pages/demo-addresses.ts`, `site-pages.ts` and `lib/content/integrity/redirects.ts` still do (the two configurators add their selection to an address they are given).
- **Every page is rendered for its request** (`dynamic = "force-dynamic"` on the locale layout), so that it carries the nonce of its Content-Security-Policy; nothing is prebuilt. `proxy.ts` sets that policy and checks the site password, and answers `/healthz` (whether the content loads) before any page; `next.config.ts` the other security headers of every response; `lib/security` holds them.
- Files under `app/` export the page component, `generateMetadata` and `generateStaticParams` (the route's list of the slugs it knows, read by tests; it prebuilds nothing). The exceptions are the locale layout's `dynamic`; the two route handlers, the agent API's `app/api/[[...path]]/route.ts` and the search list's `app/[locale]/(site)/search/index/[version]/route.ts`; `app/robots.ts` and `app/sitemap.ts`, each with its `dynamic`; the error and Not found files (`app/global-error.tsx`, `app/[locale]/error.tsx`, `app/[locale]/(site)/error.tsx`, `app/[locale]/(site)/not-found.tsx`); and `app/fonts.ts`. No page exports `dynamicParams` (it decides nothing under per-request rendering).
- **The agent API** (`/api/agent/v1`, `lib/agent-api`, `docs/agent-api.md`) lets an agent draft records and media as changesets; nothing reaches `content/` or `public/media/` until the owner publishes it from the command line. It validates with the site's own schemas.
- **The two original design packages, `design-system/vendor/` and `design-system/floor-bath/`, are never edited.** They are kept for reference and for the parity tests; no page loads them as stylesheets, and `npm run ds:verify` holds the first to its manifest, byte for byte (`design-system/README.md`).
- **Styles are the files under `styles/`, written by hand; nothing generates them.** The locale layout imports `styles/index.css` alone, which imports `tokens.css`, `base.css`, then the sheets of `components/` (one per component of `components/ui`), `shell/` and `pages/` (one per template), in cascade order; the gallery adds `preview.css` (`docs/styling.md`). **Colour values and font families stand only in `styles/tokens.css`**: a value it does not name becomes a token there (`npm run verify`, check 3). The widths have one definition, `components/site/widths.ts`, to which `tests/site/widths.test.ts` holds every query of the sheets.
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
- Pieces the design system lacks are approved through `SITE_PLAN.md` (`docs/history/`); the design-system artifact stays unchanged.
- **The Material Atelier is ignored for now**: no page, no navigation entry, no link.

Decided since, each in `docs/DECISIONS.md` under its date:

- The demo stays local and the repository private, since the suppliers' photographs are not cleared for publication (2026-11-14 and 15). Replaced on 2026-11-20: the site is hosted on the owner's own server, behind the site password first and open on launch day; the owner states every maker's permission. The repository stays private.
- Category photographs come from the brands' own collections, with a credits page (2026-11-14).
- The Floor + Bath design on every page (2026-11-15). The product page is the sheet; a kitchen composition has no page of its own and its address leads to its collection page (2026-11-15).
- Tile and tap collection pages follow two reference pages, by the record's family (2026-11-19).
- An agent API whose uploads go live only after the owner's approval, and a password for a hosted copy (2026-11-19).
- The owner's answers of 2026-11-20, 21 and 22: the site launches in Greek and English; enquiries go by email to his inbox, nothing kept; catalogue changes after launch through the agent on the server, each approved change also saved to the private repository; the Moodboard link removed until it is built; empty sub-categories hidden, empty main categories kept at the end of Home's grid, each opening an enquiry; an About page, built once his text and photographs arrive; the Octo X configurator inside its collection page; the tile colours band light; the showrooms' structured data once their facts are confirmed; the family layouts and the punch list of section 3; and tracking with a consent banner for Google and Meta, which replaces the earlier "no statistics" (2026-11-22, 16:25).
- The cleanup (his 36 answers of 2026-11-22): the search says when it finds nothing, has a results page and reads everyday Greek with a synonyms list he edits, and its list is fetched on first use, not carried by every page; technical tables scroll in their own box and listings are two across on phones; figures as printed in both languages; one name for one action («Κλείστε ραντεβού», «Αίτημα»); the brand pages and Home's tiles from the records in review as at launch; the four hand-kept collections; coverage of the server-side code as a step of the gate; this file adopted as corrected, then frozen.
- One styling layer (2026-11-26, "Merge into one"): the first system's components are drawn only as Floor + Bath, and changes to the two Claude Design projects are no longer imported.

Readings that still await the client's confirmation; do not treat them as decided:

- The exceptions to the first system's rules that came with Floor + Bath (2026-11-15) and with the collection pages by family (2026-11-19), now in section 3.
- The logo carries the Home item; there is no text item for it. About has no page and no link yet (it waits for his text).
- Showroom and company values are shown as recorded from afoideli.gr with status `review`, not as `[PLACEHOLDER]`.

Deferred; none ships, and a page not yet built is named without a link (`/soon`, which every link list filters out, answers Not found): The Material Atelier; the `/products` index and Moodboard; pagination of long listings; the WordPress adapter (the agent API took its place). Built since and no longer deferred: English, sending enquiries, the sitemap and indexing, a showroom's structured data, the Privacy page's route and links (shown once the owner's notice exists). On the launch list (`docs/launch-list.md`), not deferred: About, the consent banner and the Cookies page with the tracking (2026-11-22), deployment. Not supplied: a favicon (the owner has one; it has not reached the repository); do not derive one.

## 8. Commands

- `npm run dev`: the development server at `http://localhost:3000`, where pages hydrate and reload on a saved change. `npm run proto`: the production build served at port 3000 on this computer only, the local demo (`review-site.bat` on the owner's computer). `npm run serve`: the build behind a front proxy that shows a publish of the agent API without a restart.
- **`npm run check` is the gate before a merge.** It runs, in order: `audit` (needs the network), `lint` (ESLint with the content boundary, and Stylelint), `typecheck`, `test:coverage` (Vitest, with the coverage of the server-side code held to each folder's threshold in `vitest.config.ts`), `content:check` (every record against the schemas and the integrity rules), `ds:verify` (the vendored first design system against its manifest), `build`, `e2e` (Playwright against the build, in the Chromium projects only, by the owner's word: "Chrome only is enough") and `verify`. `npm run e2e:all` adds Firefox and WebKit, outside the gate.
- `npm run verify`, after a build: every record has a page or a permanent redirect to one, in both languages; every internal link leads somewhere; no colour or font family is hardcoded outside `styles/tokens.css` and `design-system/`, in the files git tracks or would track (`docs/`, `public/brands/` and `scraping/` are not scanned); every spec value is a placeholder or belongs to a sourced record.
- Content in: `npm run digest -- scraping/<BRAND>/<COLLECTION>` turns a collected folder into records (`scraping/README.md`); the older importers of Nostromo, Poetica and the Zucchetti and Cielo catalogue are deleted and those four collections are kept by hand; the agent API is the route for an agent (`docs/agent-api.md`), with `agent:keygen`, `agent:review`, `agent:publish`, `agent:reject` and `agent:revert` for the owner. `test:fetch` tests the makers' downloader, outside the gate.
- `npm run demo-assets:build` writes the gallery's image list (`design-system/generated/`); `README.md` lists every command.
