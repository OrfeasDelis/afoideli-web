# CLAUDE.md cut to its rules on 2026-12-05: what changed

On the owner's instruction (his "do all the above" to the recommendation "cut `CLAUDE.md` to rules"), on the branch
`maintenance/compact`, from `main` at `00efd1ae`. Old file 193 lines, 5,104 words, 33,340 bytes; new file 192 lines,
4,824 words, 31,648 bytes: 1,692 bytes (5.1%) fewer.

**What went:** narration (who decided what on which date, what replaced what, the "built since" and "decided since"
chronicle), statements made twice, and one sentence on where the rules come from. **What did not change:** every rule.
Where a rule held a story, the rule stays and the story goes; `docs/DECISIONS.md` keeps the story.

**Why not half.** Once the narration and the repetitions are out, what is left is rules, already written tightly. Half
the size would mean dropping rules or rewriting most of them in other words, and the rules that rounds 19 and 21
recorded as differing from the site are held word for word for the owner's decision (marked **word for word** below).
A wording pass over the other rules was judged to save little (a few hundred bytes a section) for the risk of changing
what one means, and was not made.

**Checked mechanically, old file against new:**

- The eight section headings are unchanged, so the README's links to sections 2 to 7 and the citations of sections 1,
  3 and 4 (`.gitignore`, `docs/agent-api.md`) still hold.
- Every backticked path, token, class and command of the old file is in the new one, and none was added.
- Every sentence of the old file that is not word for word in the new one, and every sentence of the new file that is
  not word for word in the old one, is a row below whose last column says what changed.
- Numbers and quotations that left, each a row below: "Rewrite it on the branch" (row 5), "no statistics"
  (row 156), 36 (row 157), 2026-11-22 four times (row 94, row 96, row 110,
  row 111), "2026-11-14 and 15" (row 145), 2026-11-15 (row 149), 2026-11-19 (row 152), and "section 3" in a
  pointer to it (row 155). Added: 2026-12-05 (row 5).
- Section 6 is unchanged, word for word.

## Rows

Rows follow the old file's order. "Unchanged" means word for word. "Where" names the section and, inside section 3,
the group.

| # | Old: where | Old (shortened) | New | Change |
| --- | --- | --- | --- | --- |
| 1 | Title | "Afoi Deli website — project rules" | Title | unchanged |
| 2 | Opening, ¶1 | "This repository holds the Afoi Deli website: a catalogue-and-enquiry site for a retailer with showrooms in Peristeri and Kolonaki, built with Next.js, App Router and TypeScript." | Opening, ¶1 | "built with Next.js, App Router and TypeScript" removed: said again in 5, first bullet ("Next.js App Router and TypeScript, on Node.js 22") |
| 3 | Opening, ¶1 | "The brand book of the first design system describes the business; facts about it enter the site only through content records with a named source." | Opening, ¶1 | unchanged |
| 4 | Opening, ¶2 | "Stage: in review, not launched." | Opening, ¶2 | unchanged |
| 5 | Opening, ¶2 | "This file was rewritten on 2026-11-26 on the owner's instruction ("Rewrite it on the branch"), for the handoff to a developer, and is frozen again from that copy: it changes only on his instruction, and a round that finds it untrue says so in `docs/DECISIONS.md`." | Opening, ¶2 | rewritten as instructed: "rewritten for the developer handoff on 2026-11-26, cut to its rules on 2026-12-05 on the owner's instruction, and frozen again: it changes only on his instruction, and a round that finds it untrue says so in `docs/DECISIONS.md`". The rule (frozen; it changes only on his instruction; a round that finds it untrue says so in the log) is unchanged. Narration removed: his words of 2026-11-26, "Rewrite it on the branch" (`docs/decisions/22-round-19-developer-handoff.md`) |
| 6 | Opening, ¶2 | "The site is built and browsable in Greek and English, from content records, with an agent API for uploads and a site password for a hosted copy." | none | narration removed: a description of the stage. Each part is a rule elsewhere: Greek and English (7), content records (5), the agent API (5), the site password (5, `proxy.ts`; 7, hosting) |
| 7 | Opening, ¶2 | "Nothing is published: no record has status `published`." | Opening, ¶2 | unchanged |
| 8 | Opening, ¶2 | "The makers' photographs in the records are cleared on the owner's statement, and the six category photographs on his statement of 2026-11-23 ("Clear them on my statement …"); the Home and showroom photographs outside the records are still review material." | Opening, ¶2 | unchanged |
| 9 | Opening, ¶2 | "The repository stays private (the owner's decision); the site runs on his computer until his own server is ready." | Opening, ¶2 | unchanged, **word for word** (round 19 found the repository public on GitHub; the sentence waits for him) |
| 10 | Opening, ¶3 | "`README.md` is the way in, and `docs/architecture.md` and `docs/styling.md` explain the code and the styles; this file holds the rules and the owner's standing decisions." | Opening, ¶3 | unchanged |
| 11 | Opening, ¶3 | "`docs/DECISIONS.md` records every decision by round, in order, and is the place to look before changing anything a round decided." | Opening, ¶3 | unchanged (the path is now the log's index, which lists the entries of `docs/decisions/`) |
| 12 | Opening, ¶3 | "`docs/history/SITE_PLAN.md` is the first iteration's plan, kept as the record of what was planned; its 4.6 says what replaced the checklist." | Opening, ¶3 | unchanged |
| 13 | 1, item 1 | "The owner's word, as `docs/DECISIONS.md` records it, the latest prevailing. Where an entry says a choice awaits his word, it is not decided." | 1, item 1 | unchanged |
| 14 | 1, item 2 | "The site as built, for how every page looks: its templates and shell (…), components (`components/ui`) and styles (`styles/`)." | 1, item 2 | unchanged |
| 15 | 1, item 2 | "It is Floor + Bath's design with the first design system's components drawn in it, and since the owner chose one styling layer (section 7) the code is the only source of its look." | 1, item 2 | "since the owner chose one styling layer (section 7)" becomes "under one styling layer (section 7)": who chose it is section 7's ("Merge into one"). The rule is unchanged |
| 16 | 1, item 2 | "The two original design packages in `design-system/` are background, never a source to re-import: the first design system (`design-system/vendor/`, the artifact …), the source of most rules of section 3, whose templates the parity tests hold the components' markup to; and Floor + Bath, … "MAIN WEBSITE LAYOUTS" (`design-system/floor-bath/`), whose layouts the shell and the templates follow." | 1, item 2 | unchanged |
| 17 | 1, item 3 | "The first brief and plan, kept as history in `docs/history/`: they hold only where no later decision says otherwise." | 1, item 3 | unchanged |
| 18 | 1 | "The generic design skills installed under `.agents/skills` (taste, hallmark, minimalist, brutalist and the rest) never supply a colour, typeface, spacing value, layout or component … the site's design wins." | 1 | unchanged |
| 19 | 1 | "Files in `reference/` and `product-pages-drafts/` (git-ignored) are evidence of patterns the client likes. They are never used as assets …" | 1 | unchanged |
| 20 | 2 | "Missing means list it, then ask. …" | 2 | unchanged |
| 21 | 2 | "A new piece is built from what exists: Floor + Bath's classes and tokens under the prefix `fb-` …, or a site-level piece under `site-` …" | 2 | unchanged |
| 22 | 2 | "The site departs from a rule of section 3 only where that rule names the exception. Do not extend one … and do not add one without the client's word." | 2 | unchanged |
| 23 | 2 | "Never invent a specification (section 4 below)." | 2 | unchanged |
| 24 | 2 | "Every round ends in `docs/DECISIONS.md`: the request in the client's words, what changed by commit, …" | 2 | unchanged |
| 25 | 2 | "The client's standing engineering rules apply unchanged: tests first, 80% coverage, …, conventional commit messages." | 2 | unchanged |
| 26 | 3, intro | "These rules hold on every page, the gallery (`/ds-preview`) included." | 3, intro | unchanged |
| 27 | 3, intro | "Each comes from the first system's brand book, accessibility document or decision register, or from the owner's later instructions, except where it is marked as the client's decision." | none | narration removed: where the rules come from. Section 1, item 2 still names the first design system as "the source of most rules of section 3", and the one rule marked "(the client's decision)" keeps its mark |
| 28 | 3, intro | "An exception holds only where its rule names it." | 3, intro | unchanged |
| 29 | 3, Character | "Layouts are editorial and image-led, in the spirit of Mutina, Cedit, Quadrodesign and Sant'Agostino … Colour in the interface comes from the products' photographs." | 3, Character | unchanged |
| 30 | 3, Principles | "A card is a name, one specific line and two or three facts; … a page index jumps to it." | 3, Principles | unchanged |
| 31 | 3, Colour | "Use the `color-*` roles and the component tokens where one exists, otherwise Floor + Bath's palette … There is one theme, light." | 3, Colour | unchanged |
| 32 | 3, Colour | "Pages sit on `color-surface-page`; quiet bands on `color-surface-subtle`; … the footer on `footer-bg`." | 3, Colour | unchanged |
| 33 | 3, Colour | "Text a visitor must read is `color-text-primary`. … `color-text-disabled` is only for the label of a disabled control." | 3, Colour | unchanged |
| 34 | 3, Colour | "`--muted` and `color-text-secondary` stay darker than Floor + Bath's grey, which fails AA for small text on paper." | 3, Colour | unchanged |
| 35 | 3, Colour | "One primary action per view. Everything else is secondary, ghost or an underlined link." | 3, Colour | unchanged |
| 36 | 3, Colour | "Mark selection in ink and shape, never in colour alone." | 3, Colour | unchanged |
| 37 | 3, Colour | "Control boundaries use `color-border-control`. `color-border-subtle` is for dividers only." | 3, Colour | unchanged, **word for word** (round 19, point 11) |
| 38 | 3, Colour | "Never set `color-text-secondary` on `--line`, the hairline tone." | 3, Colour | unchanged, **word for word** (round 19, marked to confirm) |
| 39 | 3, Colour | "Keyboard focus is a 2px solid `color-focus-ring` at 2px offset on every interactive element; `color-focus-ring-inverse` …" | 3, Colour | unchanged |
| 40 | 3, Colour | "Errors, confirmations and notices use the feedback tokens, each with an icon and words." | 3, Colour | unchanged |
| 41 | 3, Colour | "Add no other hue, but one clay tone for the request areas, a surface only (`--site-color-surface-request`). No gradients, except under text on Home's opener and category tiles." | 3, Colour | unchanged, **word for word** (round 19: the clay tone is drawn nowhere) |
| 42 | 3, Colour | "No ink band behind technical data (the client's decision): … Ink stays where the system puts it inside components: primary buttons, selected chips and badges, the toast." | 3, Colour | unchanged |
| 43 | 3, Type | "Manrope only, weights 300 to 700, self-hosted." | 3, Type | unchanged |
| 44 | 3, Type | "Set text with the type classes of `styles/base.css` (`.type-*`, `.ad-*`, `.kicker`) or the type tokens of `styles/tokens.css`, … `tests/lint/type-literals.json`, which only shrinks." | 3, Type | unchanged |
| 45 | 3, Type | "Each style has one use: `type-display` for rare page statements; … `type-eyebrow` for the section tag after the lead rule." | 3, Type | unchanged, **word for word** (round 19, point 9) |
| 46 | 3, Type | "Headings are Floor + Bath's, large and tight, at line height 1.0. Display type is light (300); headings are 400 to 500. Never bold a heading to make it louder." | 3, Type | unchanged, **word for word** (round 19, point 5) |
| 47 | 3, Type | "Sentence case everywhere but kickers, labels and text buttons, which are uppercase; with `lang="el"` Greek capitals are set without accents." | 3, Type | unchanged |
| 48 | 3, Type | "The `-sm` styles apply below 600px container width." | 3, Type | unchanged, **word for word** (round 19, point 7) |
| 49 | 3, Type | "Greek running text is set at line height 1.6 (`type-body`, 16/26) and never tighter than 1.5. Running text stays within `layout-measure`." | 3, Type | unchanged, **word for word** (round 19, point 6) |
| 50 | 3, Type | "Sizes, codes and phone numbers use tabular figures." | 3, Type | unchanged |
| 51 | 3, Type | "One `h1` per page." | 3, Type | unchanged |
| 52 | 3, Layout | "Every component sits inside `.ad-page`, which is a direct child of `<body>`. Nothing is rendered outside it." | 3, Layout | unchanged |
| 53 | 3, Layout | "The components of `components/ui` respond to their container, not the window: … Home's tiles to 900px." | 3, Layout | unchanged |
| 54 | 3, Layout | "Page width `layout-max-width`; margins and gutters from the layout tokens; twelve, eight and four columns. Openers … may run to the window's edges." | 3, Layout | unchanged, **word for word** (round 19, point 8) |
| 55 | 3, Layout | "Catalogue grids: collection cards three, two and one across, … Similar collections stand four across, two across below 761px, and as horizontal cards when there are one or two. …" | 3, Layout | unchanged, **word for word** (round 21: similar collections stand two across from 761 to 1050px) |
| 56 | 3, Layout | "Card grids: row gap `--s-block`; image to text, and text to the facts' hairline, 14px, which no token names." | 3, Layout | unchanged, **word for word** (round 19, marked to confirm) |
| 57 | 3, Layout | "Sections are separated by Floor + Bath's rhythm, the `clamp()` steps `--s-section`, `--s-hero`, `--s-block` and `--s-row`." | 3, Layout | unchanged, **word for word** (round 19, point 3) |
| 58 | 3, Layout | "The header is sticky; … «Λίστα», opens the saved list, … no numbered or decorative chapters." | 3, Layout | unchanged |
| 59 | 3, Imagery | "Frame images with the `aspect-*` tokens: collection cards 4:5, … draw colours as 4:5 slabs." | 3, Imagery | unchanged |
| 60 | 3, Imagery | "Context and material photographs cover their frame … the system's 8% inset and never cropped (the inset on the wide product stage is open in the plan's section 5)." | 3, Imagery | unchanged, **word for word** (round 19, point 12) |
| 61 | 3, Imagery | "Colours and surfaces use the manufacturer's own material images. Never paint a flat tinted square." | 3, Imagery | unchanged |
| 62 | 3, Imagery | "Caption what is in the picture, by role." | 3, Imagery | unchanged |
| 63 | 3, Imagery | "A missing image shows the system's dot-grid placeholder … «Εικόνα σε αναμονή» … "Image pending" … Never a stock photograph." | 3, Imagery | unchanged |
| 64 | 3, Imagery | "Text over a photograph sits on a solid band, never directly on the image, except on Home's opener and category tiles, where it stands on gradients." | 3, Imagery | unchanged |
| 65 | 3, Imagery | "Supplier imagery is review material until its publication rights are confirmed." | 3, Imagery | unchanged |
| 66 | 3, Detail and motion | "Square geometry: `radius-none` for images, cards, panels and swatches; `radius-xs` only for … round finish swatches." | 3, Detail and motion | unchanged |
| 67 | 3, Detail and motion | "Hairlines for dividers and table rows; the strong weight for selection." | 3, Detail and motion | unchanged |
| 68 | 3, Detail and motion | "The lead rule, a short ink line before an eyebrow and above the footer address, appears once per section and never as decoration." | 3, Detail and motion | unchanged, **word for word** (round 19, point 9) |
| 69 | 3, Detail and motion | "Shadow only on what floats: menus, popovers, drawers. No coloured left-border cards, no rounded cards." | 3, Detail and motion | unchanged |
| 70 | 3, Detail and motion | "Motion confirms state. … but for Home's line of brands, which slides by itself, … Under reduced motion every duration is zero." | 3, Detail and motion | unchanged, **word for word** (round 19: the line stands still; the rule is his decision) |
| 71 | 3, Detail and motion | "`duration-fast` for hover and focus colour, … `easing-standard` in. No token names a curve for leaving; the menu panel moves both ways on `--ease-image`." | 3, Detail and motion | unchanged, **word for word** (round 19, point 4) |
| 72 | 3, Logo and icons | "Use the supplied logo files unchanged: … (`public/floor-bath/`)." | 3, Logo and icons | unchanged |
| 73 | 3, Logo and icons | "Header width `size-logo-header`, and `size-logo-header-sm` below 1024px; never below `size-logo-min`; the header's logo is drawn 38px tall instead, 28px on phones. …" | 3, Logo and icons | unchanged, **word for word** (round 19, point 10) |
| 74 | 3, Logo and icons | "Never redraw, recolour, stretch or animate the logo, … There is no favicon or compact mark; do not derive one." | 3, Logo and icons | unchanged, with section 7's favicon line (row 175) folded in: "There is no favicon or compact mark (the owner has a favicon; it has not reached the repository); do not derive one." |
| 75 | 3, Logo and icons | "Use the system's icon set, inline … No emoji, no decorative icons." | 3, Logo and icons | unchanged |
| 76 | 3, Logo and icons | "Text buttons, uppercase over a rule, … drawn from `--fb-go-mark`, … The one filled button is a form's submit." | 3, Logo and icons | unchanged |
| 77 | 3, Pages | "Home may also take a two-column statement, sideways-scrolling rows and a second photograph to the window's edges. «Ανά είδος / Ανά χώρο» …" | 3, Pages | unchanged, **word for word** (round 19, point 14) |
| 78 | 3, Pages | "Collection pages take the layout of their record's `category` (`FAMILIES` in `components/templates/collection/model.ts`): … A colour chart is a link that opens its own file at full size." | 3, Pages | unchanged |
| 79 | 3, Pages | "The product sheet and the standard collection head stand in two columns from 761px; …" | 3, Pages | unchanged |
| 80 | 3, Pages | "The request band of collection and product pages is compact: its fields open on a choice." | 3, Pages | unchanged |
| 81 | 3, Pages | "The search's results page, `/search?q=`, … its look stands ("Keep the cards, as built")." | 3, Pages | unchanged |
| 82 | 3, Pages | "The language switch, «EL» and «EN», stands in the footer's bottom row; its place is still the owner's to confirm." | 3, Pages | unchanged |
| 83 | 4, Greek first | "English carries the same content, not a summary. Every copy field of a record has both languages." | 4, Greek first | unchanged |
| 84 | 4, Greek first | "The site serves Greek at the root and English under `/en`" | none | removed as said twice more: 5, last bullet ("Greek is served at the root and English under `/en`") and 7, first bullet ("Greek at the root, English under `/en`") |
| 85 | 4, Greek first | "the interface's words are in `messages/el.json` and `messages/en.json`, with the same keys (a test fails otherwise), never in a component." | 4, Greek first | unchanged (now its own sentence, "The interface's words …") |
| 86 | 4 | "Names of manufacturers, collections and models are written exactly as the manufacturer writes them." | 4 | unchanged |
| 87 | 4 | "Never invent specifications. Publish only what a source document states: … Do not invent certifications, company claims, designer quotations or image credits either." | 4 | unchanged |
| 88 | 4 | "Unknown facts stay off the page. They go to the record's `unknown` list. … `flags` … This is stricter than the design system, … (the plan's 2.7 item 18, 2.8)." | 4 | unchanged |
| 89 | 4 | "Supplier values are stored and shown as printed. Never round or convert them." | 4 | unchanged |
| 90 | 4 | "No prices, stock, delivery times, discounts or ratings, and no cart wording. Availability reads «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας»." | 4 | unchanged |
| 91 | 4 | "No promises the business has not confirmed: response times, sample delivery, shipping." | 4 | unchanged |
| 92 | 4 | "Describe material and use, not prestige. No «premium», «luxury», «exclusive», no superlatives, no emoji." | 4 | unchanged |
| 93 | 4, Buttons | "Buttons keep the first design system's Greek labels, which are nouns («Αίτημα», «Προσθήκη στη λίστα»); links are imperatives. A button names the product when it sits away from it" | 4, Buttons | unchanged |
| 94 | 4, Buttons | "(the owner's word of 2026-11-22: keep the buttons, correct this rule)" | none | narration removed: the story of the rule's correction (his answer to CN-16, `docs/history/round-17/owner-answers-cleanup.md`; `docs/decisions/20-round-17-wave-8.md`). The corrected rule stands, row 93 |
| 95 | 4, Units | "Units take a non-breaking space. Greek uses the decimal comma, English the decimal point, for the site's own numbers; a maker's printed value keeps the mark it is printed with, on the pages of both languages" | 4, Units | unchanged |
| 96 | 4, Units | "(the owner's word of 2026-11-22: figures exactly as printed, in both languages)" | none | narration removed: who decided it and when (`docs/decisions/20-round-17-wave-8.md`). The rule says it in row 95, and row 89 ("stored and shown as printed") holds the rest. See "Removed, with the doubt stated", 1 |
| 97 | 4, Units | "Phones are written as the brand book shows." | 4, Units | unchanged |
| 98 | 4, Placeholders | "Seed copy … begins with the literal `[PLACEHOLDER]` in both languages and never imitates real copy. A missing value is null, never a plausible number." | 4, Placeholders | unchanged |
| 99 | 4, Placeholders | "Showroom and company details are the exception the plan proposes: … (the plan's 2.10). This is the plan's default and awaits the client's confirmation (the plan's section 5); the alternative is `[PLACEHOLDER]`." | 4, Placeholders | unchanged (awaits the client's confirmation) |
| 100 | 4, Placeholders | "In the review stage the markers show; at the production stage copy that begins with `[PLACEHOLDER]` renders nothing and the block it empties is left out." | 4, Placeholders | unchanged |
| 101 | 4, Placeholders | "Every form sends one email when the mail settings are present (`lib/mail`); without `SMTP_HOST` it says that nothing was sent." | 4, Placeholders | unchanged |
| 102 | 4 | "Alt text describes the scene and names the product. Captions list what the photograph shows, by role." | 4 | unchanged |
| 103 | 4 | "One canonical page per collection and per product. A colour, a size or a finish is never its own page or card." | 4 | unchanged |
| 104 | 4 | "A string that carries a fact is content, not interface. … `content/site/synonyms.json`, a list the owner edits, checked by `content:check`." | 4 | unchanged |
| 105 | 4 | "Options have three states: documented …, unavailable … and unknown (… «Κατόπιν ερωτήματος» …). Show combinations only from code or availability tables." | 4 | unchanged |
| 106 | 4 | "Filters: offer a facet only when the listing holds at least two values for it; …; no price or popularity sort." | 4 | unchanged |
| 107 | 4 | "Every control works or states its limitation next to it." | 4 | unchanged |
| 108 | 5 | "Next.js App Router and TypeScript, on Node.js 22 (`engines` in `package.json`). No Tailwind, no CSS Modules." | 5 | unchanged |
| 109 | 5 | "Content is JSON records in `content/` behind one data layer, `lib/content`. … (the lint boundary in `eslint.config.mjs` enforces it)." | 5 | unchanged |
| 110 | 5, older sources | "Two older sources are still read and are to be retired, never extended: … for Highline, Backwall and Flow, which come off at launch by the owner's word of 2026-11-22; and `configurator-data/itaca.json` and `octo-x.json`, … New work reads records." | 5, older sources | "by the owner's word of 2026-11-22" removed: who decided and when (`docs/decisions/20-round-17-wave-8.md`). The rule ("which come off at launch") is unchanged |
| 111 | 5, How a record changes | "A digested record changes only through the digest and its sidecar (…). Nostromo, Poetica, Octo X and Itaca are kept by hand, by the owner's word of 2026-11-22, until they are collected again; each of their records says so." | 5, How a record changes | "by the owner's word of 2026-11-22" removed, as in row 110. The rule is unchanged |
| 112 | 5 | "One template per page type, fed by the record alone. … No slug or brand is named in code to make a page appear." | 5 | unchanged |
| 113 | 5 | "`components/templates` holds the page templates … new code keeps templates free of `components/pages`." | 5 | unchanged |
| 114 | 5 | "Addresses of records are built by `lib/content/routes.ts`; … (the two configurators add their selection to an address they are given)." | 5 | unchanged |
| 115 | 5 | "Every page is rendered for its request (`dynamic = "force-dynamic"` on the locale layout), … `lib/security` holds them." | 5 | unchanged |
| 116 | 5 | "Files under `app/` export the page component, `generateMetadata` and `generateStaticParams` … No page exports `dynamicParams` (…)." | 5 | unchanged |
| 117 | 5 | "The agent API (`/api/agent/v1`, `lib/agent-api`, `docs/agent-api.md`) … until the owner publishes it from the command line. It validates with the site's own schemas." | 5 | unchanged |
| 118 | 5 | "The two original design packages, `design-system/vendor/` and `design-system/floor-bath/`, are never edited. … (`design-system/README.md`)." | 5 | unchanged |
| 119 | 5 | "Styles are the files under `styles/`, written by hand; nothing generates them. … `tests/site/widths.test.ts` holds every query of the sheets." | 5 | unchanged |
| 120 | 5 | "Greek is served at the root and English under `/en`. Slugs are stored in content, never derived." | 5 | unchanged |
| 121 | 6 | "Target WCAG 2.2 AA, as part of each component, not a later pass." | 6 | unchanged |
| 122 | 6 | "Every interactive element shows the focus ring. Focus is never removed without a replacement." | 6 | unchanged |
| 123 | 6 | "Targets are at least `size-touch`." | 6 | unchanged |
| 124 | 6 | "Dialogs (…) have `role="dialog"` and `aria-modal`: focus moves in, stays in and returns to the opener; …" | 6 | unchanged, **word for word** (round 19: the filter drawer sends focus to the first filter when its opener is hidden; the sentence waits for him) |
| 125 | 6 | "Search is a combobox: … the result count is announced politely." | 6 | unchanged |
| 126 | 6 | "A skip link is the first focusable element, visible on focus, and jumps to `#main`." | 6 | unchanged |
| 127 | 6 | "Option groups are radio groups with roving tabindex and arrow keys." | 6 | unchanged |
| 128 | 6 | "Cards have one link, on the name, stretched over the card; the save toggle is a separate button with `aria-pressed`." | 6 | unchanged |
| 129 | 6 | "Selected, unavailable and unknown states each have a cue that is not colour. Links are underlined." | 6 | unchanged |
| 130 | 6 | "Technical tables keep their structure on narrow screens and scroll inside a labelled region with the first column pinned. They never become cards." | 6 | unchanged |
| 131 | 6 | "Forms: every field has a visible label; optional fields say «(προαιρετικό)»; …" | 6 | unchanged |
| 132 | 6 | "Form fields carry `aria-invalid` and `aria-describedby`; name, email and phone carry `autocomplete` values." | 6 | unchanged |
| 133 | 6 | "Decorative images, and the logo image inside its named link, take `alt=""`." | 6 | unchanged |
| 134 | 6 | "Gallery thumbnails are buttons with `aria-current`; …" | 6 | unchanged |
| 135 | 6 | "Filter popovers are buttons with `aria-expanded` holding checkboxes; … update a `role="status"` line." | 6 | unchanged |
| 136 | 6 | "Set `lang` on the page. The language links read «EL» / «EN», … Under reduced motion nothing moves." | 6 | unchanged |
| 137 | 7, 2026-10-03 | "Greek and English; Greek at the root, English under `/en`." | 7, 2026-10-03 | unchanged |
| 138 | 7, 2026-10-03 | "Navigation, as the client typed it: Home page, Brands, Collections, Products, Contact, Moodboard, Showrooms." | 7, 2026-10-03 | unchanged |
| 139 | 7, 2026-10-03 | "Home opens with a full-width photograph and a centred statement. Product opens with a title row, then the images." | 7, 2026-10-03 | unchanged, **word for word** (round 19, point 14) |
| 140 | 7, 2026-10-03 | "Technical data sits in one disclosure beside the downloads, on a light ground." | 7, 2026-10-03 | unchanged |
| 141 | 7, 2026-10-03 | "Showrooms have an index and a page each for Peristeri and Kolonaki." | 7, 2026-10-03 | unchanged |
| 142 | 7, 2026-10-03 | "Pieces the design system lacks are approved through `SITE_PLAN.md` (`docs/history/`); the design-system artifact stays unchanged." | 7, 2026-10-03 | unchanged |
| 143 | 7, 2026-10-03 | "The Material Atelier is ignored for now: no page, no navigation entry, no link." | 7, 2026-10-03 | unchanged |
| 144 | 7, decided since | "Decided since, each in `docs/DECISIONS.md` under its date:" | 7, decided since | unchanged |
| 145 | 7, decided since | "The demo stays local and the repository private, since the suppliers' photographs are not cleared for publication (2026-11-14 and 15)." | none | narration removed: the decision that the next sentence replaced, with its reason (`docs/decisions/03-round-11-demo-readiness.md` to `05-round-13-floor-bath-on-every-page.md`) |
| 146 | 7, decided since | "Replaced on 2026-11-20: the site is hosted on the owner's own server, behind the site password first and open on launch day; the owner states every maker's permission." | 7, decided since, 1st | the rule as a plain item with its date: "The site is hosted on the owner's own server, … (2026-11-20)." "Replaced on" removed (what replaced what) |
| 147 | 7, decided since | "The repository stays private." | Opening, ¶2 | removed here as said twice: the opening keeps it (row 9) |
| 148 | 7, decided since | "Category photographs come from the brands' own collections, with a credits page (2026-11-14)." | 7, decided since, 2nd | unchanged |
| 149 | 7, decided since | "The Floor + Bath design on every page (2026-11-15)." | 1, item 2 | removed here as said elsewhere: section 1, item 2 ("for how every page looks: … Floor + Bath's design"). Its exceptions of that date still await confirmation (row 167) |
| 150 | 7, decided since | "The product page is the sheet; a kitchen composition has no page of its own and its address leads to its collection page (2026-11-15)." | 7, decided since, 3rd | unchanged |
| 151 | 7, decided since | "Tile and tap collection pages follow two reference pages, by the record's family (2026-11-19)." | 7, decided since, 4th | unchanged |
| 152 | 7, decided since | "An agent API whose uploads go live only after the owner's approval, and a password for a hosted copy (2026-11-19)." | 5 | removed here as said elsewhere: 5, the agent API ("nothing reaches `content/` or `public/media/` until the owner publishes it"); 5, "`proxy.ts` … checks the site password"; 7, hosting ("behind the site password first") |
| 153 | 7, decided since | "The owner's answers of 2026-11-20, 21 and 22: the site launches in Greek and English; enquiries go by email to his inbox, nothing kept; catalogue changes after launch through the agent on the server, each approved change also saved to the private repository; the Moodboard link removed until it is built;" | 7, decided since, 5th | unchanged |
| 154 | 7, decided since | "empty sub-categories hidden, empty main categories kept at the end of Home's grid, each opening an enquiry; an About page, built once his text and photographs arrive; the Octo X configurator inside its collection page; the tile colours band light; the showrooms' structured data once their facts are confirmed;" | 7, decided since, 5th | unchanged |
| 155 | 7, decided since | "the family layouts and the punch list of section 3;" | 3 | removed as a pointer to what section 3 states (Pages: the collection pages by family; the product sheet, the request band and the rest of the punch list) |
| 156 | 7, decided since | "and tracking with a consent banner for Google and Meta, which replaces the earlier "no statistics" (2026-11-22, 16:25)." | 7, decided since, 5th | the rule and its date unchanged; "which replaces the earlier "no statistics"" removed (what replaced what; `docs/decisions/18-round-17-launch-list.md`) |
| 157 | 7, decided since | "The cleanup (his 36 answers of 2026-11-22):" | 7, decided since, 6th | "his 36 answers of" removed (a count in the story, `docs/decisions/20-round-17-wave-8.md`); the date stays: "The cleanup (2026-11-22):" |
| 158 | 7, the cleanup | "the search says when it finds nothing," | 7, the cleanup | unchanged |
| 159 | 7, the cleanup | "has a results page" | 3, Pages | removed here as said elsewhere: 3, Pages ("The search's results page, `/search?q=`, …") |
| 160 | 7, the cleanup | "and reads everyday Greek with a synonyms list he edits, and its list is fetched on first use, not carried by every page;" | 7, the cleanup | unchanged |
| 161 | 7, the cleanup | "technical tables scroll in their own box" | 7, the cleanup | unchanged (kept: section 6 says it for narrow screens only) |
| 162 | 7, the cleanup | "and listings are two across on phones; figures as printed in both languages;" | 3, Layout; 4 | removed here as said elsewhere: 3, Layout ("two across below 761px in every collection listing"; model cards "three, two and two"); 4, Units and "Supplier values are stored and shown as printed" |
| 163 | 7, the cleanup | "one name for one action («Κλείστε ραντεβού», «Αίτημα»); the brand pages and Home's tiles from the records in review as at launch;" | 7, the cleanup | unchanged |
| 164 | 7, the cleanup | "the four hand-kept collections; coverage of the server-side code as a step of the gate; this file adopted as corrected, then frozen." | 5; 8; Opening | removed: the hand-kept collections are 5, "How a record changes"; coverage is 8, the gate's `test:coverage`; "this file adopted as corrected, then frozen" is narration (the freeze of 2026-11-22, "Adopt the corrected copy, then freeze the file", `docs/decisions/20-round-17-wave-8.md`), and the opening states the freeze that holds now |
| 165 | 7, decided since | "One styling layer (2026-11-26, "Merge into one"): the first system's components are drawn only as Floor + Bath, and changes to the two Claude Design projects are no longer imported." | 7, decided since, 7th | unchanged |
| 166 | 7, awaiting | "Readings that still await the client's confirmation; do not treat them as decided:" | 7, awaiting | unchanged |
| 167 | 7, awaiting | "The exceptions to the first system's rules that came with Floor + Bath (2026-11-15) and with the collection pages by family (2026-11-19), now in section 3." | 7, awaiting | unchanged, **word for word** (round 19, point 13) |
| 168 | 7, awaiting | "The logo carries the Home item; there is no text item for it. About has no page and no link yet (it waits for his text)." | 7, awaiting | unchanged |
| 169 | 7, awaiting | "Showroom and company values are shown as recorded from afoideli.gr with status `review`, not as `[PLACEHOLDER]`." | 7, awaiting | unchanged |
| 170 | 7, deferred | "Deferred; none ships, and a page not yet built is named without a link (`/soon`, …): The Material Atelier; the `/products` index and Moodboard; pagination of long listings; the WordPress adapter" | 7, deferred | unchanged |
| 171 | 7, deferred | "(the agent API took its place)" | none | narration removed: what replaced what; the agent API is section 5's |
| 172 | 7, deferred | "Built since and no longer deferred: English, sending enquiries, the sitemap and indexing, a showroom's structured data," | none | narration removed (the "built since" chronicle). Each stands elsewhere as it is: English (7, first bullet; 5), sending enquiries (4, "Every form sends one email …"; 7, "enquiries go by email"), the sitemap and indexing (5 names `app/sitemap.ts` and `app/robots.ts`), a showroom's structured data (7, "once their facts are confirmed") |
| 173 | 7, deferred | "the Privacy page's route and links (shown once the owner's notice exists)." | 7, deferred | as a plain sentence: "The Privacy page's route and links are built; they show once the owner's notice exists." |
| 174 | 7, deferred | "On the launch list (`docs/launch-list.md`), not deferred: About, the consent banner and the Cookies page with the tracking (2026-11-22), deployment." | 7, deferred | unchanged |
| 175 | 7, deferred | "Not supplied: a favicon (the owner has one; it has not reached the repository); do not derive one." | 3, Logo and icons | moved into section 3's favicon rule (row 74), where "do not derive one" already stood |
| 176 | 8 | "`npm run dev`: … `npm run proto`: … (`review-site.bat` on the owner's computer). `npm run serve`: …" | 8 | unchanged |
| 177 | 8 | "`npm run check` is the gate before a merge. It runs, in order: … `e2e` (… by the owner's word: "Chrome only is enough") and `verify`. `npm run e2e:all` adds Firefox and WebKit, outside the gate." | 8 | unchanged |
| 178 | 8 | "`npm run verify`, after a build: … (`docs/`, `public/brands/` and `scraping/` are not scanned); …" | 8 | unchanged |
| 179 | 8, content in | "Content in: `npm run digest -- scraping/<BRAND>/<COLLECTION>` turns a collected folder into records (`scraping/README.md`);" | 8, content in | unchanged |
| 180 | 8, content in | "the older importers of Nostromo, Poetica and the Zucchetti and Cielo catalogue are deleted and those four collections are kept by hand;" | 5 | narration removed: the importers' deletion (`docs/decisions/20-round-17-wave-8.md`). The four collections kept by hand: 5, "How a record changes" (Nostromo, Poetica, Octo X, Itaca) |
| 181 | 8, content in | "the agent API is the route for an agent (`docs/agent-api.md`), with `agent:keygen`, `agent:review`, `agent:publish`, `agent:reject` and `agent:revert` for the owner. `test:fetch` tests the makers' downloader, outside the gate." | 8, content in | unchanged |
| 182 | 8 | "`npm run demo-assets:build` writes the gallery's image list (`design-system/generated/`); `README.md` lists every command." | 8 | unchanged |

## Unsure, and kept

1. Section 4, "Unknown facts" (row 88): "This is stricter than the design system, which shows the majority value
   marked for checking in drafts (the plan's 2.7 item 18, 2.8)." An explanation, but it names the behaviour of the
   design system that the rule overrides, so it stays.
2. Short reasons inside rules: "which fails AA for small text on paper" (row 34), "where Floor + Bath draws a dark
   one" (row 42), "which Floor + Bath's header lacks" (row 58), "(a test fails otherwise)" (row 85), "(it
   decides nothing under per-request rendering)" (row 116). Each says what the rule departs from or why it cannot be
   relaxed.
3. Section 7, the cleanup: "technical tables scroll in their own box" (row 161). Section 6 says technical
   tables scroll inside a labelled region "on narrow screens"; the cleanup's words name no width, so they stay.
4. Section 7: "the site launches in Greek and English" (row 153), beside the first bullet's "Greek and English": it says
   launches.
5. Section 2: "Never invent a specification (section 4 below)" (row 23), which repeats section 4's rule: kept as
   the working rule it is.
6. Section 1, item 2: "the source of most rules of section 3" (row 16). With section 3's sentence on where its rules
   come from gone (row 27), this is the one place that says it.
7. The opening's "its 4.6 says what replaced the checklist" (row 12): a pointer into history, kept as a named path
   and section.
8. "Greek is served at the root and English under `/en`" stays twice (row 120, row 137); only section 4's copy
   went (row 84).

## Removed, with the doubt stated

1. Section 4, Units (row 96): "(the owner's word of 2026-11-22: figures exactly as printed, in both
   languages)". These are his words, though not in quotation marks; the rule states them in its own words (row 95)
   and row 89 holds "as printed". If a reviewer reads them as a quotation that fixes the rule's meaning, they go
   back word for word.
2. Section 4, Buttons (row 94): "(the owner's word of 2026-11-22: keep the buttons, correct this rule)".
   The story of the rule's correction; the corrected rule stands.
3. Section 7: "his 36 answers" (row 157), a count in the story.
4. Section 3's sentence on where its rules come from (row 27).
5. Section 7: "Built since and no longer deferred: …" (row 172). A status; each item is built, and where a rule goes
   with it, the rule is stated elsewhere.
