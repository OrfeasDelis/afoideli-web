# Round 17 · Designer's audit (read-only)

The punch list is `docs/round-17/punch-list.json`: 30 items, best first. Nothing in the repository was changed. Every screenshot, mock and script is under `/home/claude/round17/shots/audit/`.

## Verdict

The Floor + Bath system holds together well. Kickers, text buttons, hairlines, paper grounds and the collection-page rhythm (one 57.6px step at 1440) are the same everywhere I measured. No page has a console error, layout shift, missing image or image without `alt`.

What still looks like a prototype is the content and the edges:

- 64 pages show «[PLACEHOLDER]» copy.
- 7 of Home's 12 category tiles lead to empty pages.
- At 1024 the product sheets stack into one column, so the action is 1.5 to 2.4 screens down.
- 60 Zucchetti sheets show their photograph as a white square.
- Pages outside the collection template (Home, brands, listings, contact, showrooms) still use round 13's display scale and 115 to 244px gaps.

Most fixes are small and use tokens and classes the pages already have.

## Punch list at a glance

| id | title | severity | tag | effort |
|---|---|---|---|---|
| A-01 | Hide «[PLACEHOLDER]» copy from visitors on 64 pages | launch-blocking | NEEDS DECISION | M |
| A-02 | Empty categories and sub-categories are dead ends from Home and menu | high | NEEDS DECISION | M |
| A-03 | Two columns from 761px on product sheets and standard collection heads | high | IN SYSTEM | S |
| A-04 | Zucchetti product photographs show as white squares on 60 sheets | high | IN SYSTEM | S |
| A-05 | The held action bar covers finishes on 26 product sheets | high | NEEDS DECISION | S |
| A-06 | The enquiry band takes a third of every product page | high | NEEDS DECISION | M |
| A-07 | Category listings: four product cards across, as on collection pages | high | NEEDS DECISION | S |
| A-08 | Poetica: compositions two across, the sequence kept | high | NEEDS DECISION | S |
| A-09 | Tile split openers: the facts in the first view | high | IN SYSTEM | M |
| A-10 | Brands index: cards sized by content, no empty logo wells | high | IN SYSTEM | S |
| A-11 | Home: one section step between sections, not three | high | IN SYSTEM | S |
| A-12 | Brand, listing, contact pages: the collection pages' heading scale | high | IN SYSTEM | M |
| A-13 | Link the Octo X configurator from the collection head | high | NEEDS DECISION | S |
| A-14 | Itaca configurator: unavailable options fail contrast and repeat reasons | high | IN SYSTEM | S |
| A-15 | Soft 1200×600 tap heroes stretched across the window | high | NEEDS OWNER INPUT | S |
| A-16 | Itaca's 18 product cards show only 8 different pictures | high | NEEDS OWNER INPUT | M |
| A-17 | Browsing by space has no entry outside the menu | high | NEEDS DECISION | M |
| A-18 | Finish swatches: white chip corners and ragged columns | polish | IN SYSTEM | S |
| A-19 | Underline the brand and collection links in product sheet kickers | high | IN SYSTEM | S |
| A-20 | No favicon: a blank tab icon and a 404 | high | NEEDS OWNER INPUT | S |
| A-21 | Similar collections: a lone card in a four-column row | polish | NEEDS DECISION | M |
| A-22 | Move the Kover kitchen page onto the product sheet | polish | NEEDS DECISION | M |
| A-23 | «+» on links, «↗» on buttons, against the system's rule | polish | IN SYSTEM | S |
| A-24 | No visible text under 10px | polish | IN SYSTEM | S |
| A-25 | Two hairlines 20px apart above every breadcrumb | polish | IN SYSTEM | S |
| A-26 | Footer statement leaves «την» alone on a line | polish | IN SYSTEM | S |
| A-27 | Contact: the showrooms listed twice in one column | polish | IN SYSTEM | S |
| A-28 | Phones download 1920px showroom photographs and raw logos | polish | IN SYSTEM | S |
| A-29 | Short tile pages need photographs only Kronos can give | polish | NEEDS OWNER INPUT | S |
| A-30 | Console warning on every page: Permissions-Policy 'bluetooth' | polish | IN SYSTEM | S |

## 1. What I did

This was a read-only task, so there are no commits. The branch `round-17/audit` is still at `bbebb23`, and `git status` is clean after the build.

What I examined:

- **Rules and history:** `CLAUDE.md`; `DECISIONS.md` rounds 11 to 16 and the 2026-10-08 Poetica entry; `prompts/aesthetic-review.md` (lenses A to F); the Floor + Bath readme and tokens; `styles/floor-bath/*.css`; the generated `floor-bath.css` where a rule came from there.
- **The live site:** 38 page types and variants, each at 390×844, 1024×768 and 1440×900 (114 runs). Each run made a full-page screenshot, a first-view screenshot and a metrics file (headings, kickers, buttons, sections, images with their weights, console, layout shift, LCP).
- **Interaction states:** menu panel (3 widths), header search with results and with none, saved list, card hover, keyboard focus (Home, Kore), filters applied, the filter sheet at 390, a zero-result filter, an empty sub-category, the enquiry form with errors (1440, 390), a selected finish, and reduced motion.
- **The owner's references:**
  - the two saved pages (`tile-schema.html`, `faucets-schema.html`), rendered in Chrome at 1440 and 390;
  - the 49 distinct images in `reference/`, on two contact sheets;
  - the collected material for Effe Yoku, Tubes Terre, Decor Walther, Ceramica Cielo Enjoy and Flaminia App (`collected.json` and images, on contact sheets).
- **Mocks:** 13 of them, made by injecting CSS (and in three cases moving existing elements) into the running page in the test browser. No files were touched.

## 2. How I checked it

- `npm run build` in `/home/claude/wt/audit` passed in 29 s. I served it with `npx next start -p 3017` (port 3000 was taken; see section 4).
- **Crawl:** `scripts/crawl.mjs` from `/` found 193 addresses. 191 answer 200 with one `h1` each; `/en` and the test address answer 404.
- **Screenshot and metrics runs:** `scripts/run-pages.mjs` did all 114 runs.
  - Results: 0 page errors, 0 broken images, 0 images without `alt`, 0 horizontal overflow.
  - CLS was 0 on every run, both during load and after scrolling.
  - The only console messages: the Permissions-Policy `bluetooth` warning on every page, and `favicon.ico` 404 on first load.
- **Other scripts:**
  - `scripts/states.mjs`: interaction states.
  - `scripts/mocks.mjs`, `mock-brands.mjs`, `mock-poetica.mjs`, `mock-taps.mjs`, `mock-1024.mjs`: before and after measurements.
  - `scripts/blank.py`: bands of empty page ground per screenshot.
  - `/tmp/rhythm.mjs`: painted gaps between blocks (saved to `rhythm.log` and `rhythm2.log`).
  - `/tmp/lensf.mjs`: text under 11px, contrast, target sizes (saved to `lensf.log`).
  - `/tmp/held.mjs`: the held action on all 131 product pages (saved to `held.txt`).
  - `/tmp/jsweight.mjs`: script, style and HTML weight.
  - A Python pass over all 191 pages counted «[PLACEHOLDER]» in the visible HTML (saved to `placeholder-pages.txt`).
- **Pages I looked at myself, at full size:**
  - Home, brands, Fantini, Kronos, collections, tiles, wellness, terrazzo, Kore, Giant, Crush, Nostromo, Octo X, Itaca, Poetica, a placeholder collection, the tap, Zucchetti, Itaca cabinet, Octo X, Kover and Highline sheets, and Credits: at 1440.
  - Home, Kore, Nostromo, the tap sheet, brands and Itaca: at 390.
  - Home, Kore, Nostromo and the tap sheet: at 1024.
  - Showrooms, Kolonaki, Contact, the bathroom space and the taps category: at half size.
  - The two reference pages at 1440, and every mock.

## 3. Not verified

- **Firefox and WebKit:** not run (not installed here). Chrome 153 only.
- **Device pixel ratio:** every screenshot and image weight was taken at DPR 1. I did not measure what a DPR 2 or 3 phone downloads.
- **Speed:** LCP times are local-server times, not field or throttled measures. No Lighthouse run.
- **Reference photographs:** the two saved reference pages render without their photographs. Their images are on the manufacturers' servers, which this machine cannot reach, and the pages' scripts were removed when they were saved. I judged their structure, type sizes and section heights, not their imagery.
- **Mocks:** each was measured on the page it was made on, at the widths named. None was tested across all pages of its type, at other widths, or for keyboard behaviour.
- **Pages not looked at closely:** the six placeholder collections beyond `brand-a-collection-1`, all 131 product pages beyond the six sheets (I measured the held action on all 131 but looked at only six), and the ds-preview pages.
- **Screen readers:** not tested; ARIA was read from the markup only.
- **Visual families judgement:** done from contact sheets of the collected images, not from finished records. Another agent is importing Effe, Tubes and Decor Walther now.

## 4. Choices I made on the owner's behalf

- **Port 3017 instead of 3000.** Port 3000 was held by a `next-server` (PID 420) started at 20:03 from `/home/claude/afoideli-web`, before this round's folders existed. I did not start it and did not stop it. I told the orchestrator by message, served my own build on 3017, and stopped it at the end.
- **The «+» and «↗» rule (A-23)** comes from the Floor + Bath readme ("+ opens or closes in place … ↗ navigates; no third device"). I treated it as part of the system the pages follow.
- **Product pages count.** I counted the 131 product pages the crawl reaches (`/products/…`, plus `/kitchens/kover-kitchen-outdoor` separately), not the 168 records. Records without a reachable page were not audited.
- **Mocks and the site's security policy.** The site's Content-Security-Policy correctly blocks injected styles, so the mock browser contexts bypassed CSP. The site itself was not changed.
- **Ordering.** I ordered the list by how many visitors meet each problem and how badly. Placeholders and dead ends come first; console hygiene comes last.

## 5. Questions for the owner

1. **Placeholder copy at launch (A-01).**
   - a) Hide every placeholder block in production until the copy arrives.
   - b) Write the copy before launch.
   - c) Both: hide now, write later.
   - **I recommend c.**
2. **Empty categories (A-02).**
   - a) Hide empty sub-categories; keep the five empty top-level categories on Home, moved to the end of the grid, each linking to an enquiry.
   - b) Hide every empty category until its first record.
   - c) Leave as now.
   - **I recommend a.**
3. **The held action on product sheets (A-05).**
   - a) Put the actions under the facts, not held.
   - b) Put them at the column's end, not held.
   - c) Keep them held and reserve room for them.
   - **I recommend a.**
4. **The enquiry at the foot of collection and product pages (A-06).**
   - a) A compact band: request types first, fields open on choice.
   - b) A one-line strip linking to /contact with presets.
   - c) Keep the full form.
   - **I recommend a.**
5. **Product cards on listings (A-07).**
   - a) Four across.
   - b) Four across, plus the first eight per collection, then «Εμφάνιση όλων».
   - c) Keep three.
   - **I recommend b.**
6. **Poetica's compositions (A-08).**
   - a) Two across, the first composition wide.
   - b) Keep the long sequence.
   - **I recommend a.**
7. **The Octo X configurator (A-13).**
   - a) A link from the collection head.
   - b) A slot on the collection page (adds about 2,064px to an 8,131px page).
   - c) Leave it unlinked.
   - **I recommend a.**
8. **Browsing by space on Home (A-17).**
   - a) Bring back «Ανά είδος / Ανά χώρο» over the category tiles.
   - b) Menu only.
   - **I recommend a.**
9. **One or two similar collections (A-21).**
   - a) Horizontal cards.
   - b) Leave the section out under three.
   - c) Keep as now.
   - **I recommend a.**
10. **The Kover kitchen page (A-22).**
    - a) Move it onto the product sheet.
    - b) Retire it (demo data).
    - c) Keep it.
    - **I recommend a if Kronos kitchens launch, otherwise b.**

The owner inputs the list needs:

- 33 Fantini summaries (or one per product type), the assist block's title and text, and two showroom texts (A-01).
- Hero photographs at 2400px or wider from Fantini and Zucchetti (A-15).
- Ceramica Cielo's per-article product images (A-16).
- A favicon (A-20).
- 13 brand logo files (A-10).
- Crush and Giant photographs from Kronos (A-29).
- Decor Walther packshots on white or transparent grounds (see the accessories direction below).

## 6. Found outside my task

- **Enquiry form sends nothing.** Every form reads «Δοκιμαστική φόρμα: δεν αποστέλλεται τίποτα». A site going to deployment needs either sending (SITE_PLAN 6 deferred it) or a clear alternative such as phone or email.
- **Placeholder records are served.** 6 placeholder seed collections (`/collections/brand-a-collection-1` and others), their 18 products and 3 placeholder brands answer 200, although no page links to them. They should not be reachable in production.
- **`/en` answers 404.** English is another agent's task this round.
- **Port 3000** is held by a server started at 20:03 from `/home/claude/afoideli-web` (see section 4).
- **Optimizer output format.** The image optimizer answered `image/jpeg` to `curl` for WebP sources. I did not check what it sends to Chrome, which asks for WebP.
- **Search index.** The header search still uses the demo dataset's index (round 14 open). «kore» finds Kore, but results depend on the demo list.

## 7. For `DECISIONS.md`

> ## A designer's audit and a punch list for the owner (round 17, 2026-11-20)
>
> **The request.** The owner wants to "fine tune some more aesthetic details" before deployment and chose a designer's audit over writing the list himself: nothing visual changes until he approves the list item by item. Read-only; branch `round-17/audit` at `bbebb23`, no commits. Audited against the Floor + Bath system on the pages (rounds 13 to 15), with the lenses of `prompts/aesthetic-review.md`.
>
> **How.** The production build served on port 3017 (3000 was held by another process). 38 page types and variants at 390, 1024 and 1440 (114 runs): full-page and first-view screenshots, headings, kickers, buttons, section boxes, image sizes and weights, console, layout shift and LCP for each; interaction states (menu, search, saved list, hover, focus, filters, zero results, form errors, selected option, reduced motion); the owner's two saved reference pages, rendered without their remote photographs; the collected Effe, Tubes, Decor Walther, Cielo Enjoy and Flaminia App material. No console error, layout shift, broken image or image without `alt` on any run; one `h1` on every page.
>
> **The list.** `punch-list.json`: 30 items (1 launch-blocking, 18 high, 11 polish; 16 in the system, 10 needing a decision, 4 needing the owner's photographs, copy or files), each with its measurement, the exact change in the system's terms and cropped evidence. The main findings: «[PLACEHOLDER]» copy on 64 of 191 pages; 7 of Home's 12 category tiles lead to empty pages; at 1024 the product sheet and the standard head stack, putting the action 1.5 to 2.4 screens down; Zucchetti's white-ground photographs show as white squares on 60 sheets (the sheet's gallery lacks the system's multiply blend); the held action covers finishes on 26 sheets; the enquiry band is a third of a product page; brand, listing, contact and showroom pages keep round 13's 66px headings and 115 to 244px gaps where collection pages use 29px and 57.6px.
>
> **Round 15's open questions, the designer's recommendations.** The tile colours band stays light: the owner refused ink behind technical data (2026-10-03), and Kronos's cut-out slabs turn into white rectangles on ink (mock). The Octo X configurator keeps its page and is linked from the collection head. The 1200×600 tap heroes need larger files from Fantini and Zucchetti; until then a wide opener is drawn no wider than its file. Short tile pages are not padded: their facts move into the split opener and Kronos is asked for photographs.
>
> **Directions for the next families** (sanitary ware and kitchens on new layouts; wellness, radiators and accessories from the collected material): sanitary ware and accessories lean on the fittings layout (grouped product cells, finish dots), kitchens, wellness and radiators on the tile layout (opener, material or colour band, sizes and codes).
>
> **Open.** The owner's answers to the ten decisions and the inputs listed with them. Firefox and WebKit not run; images measured at DPR 1.

---

## Consistency table (1440; measured, rounded)

Every page type uses the same kicker: 10px, weight 600, uppercase, 0.17em (1.7px), in `--color-text-secondary`.

Every page type uses the same buttons: text buttons at 11px uppercase 0.12em with a 1px underline, 44px tall. The one filled ink button is the form submit (10px). Home's hero links are 13px.

The enquiry band's heading is 29px on collection and product pages and 66px on brand, contact, showroom and kitchen pages.

| Page type (example) | Page name (h1) | Section headings (h2) | Gaps between blocks | Opener / first photograph | Other frames |
|---|---|---|---|---|---|
| Home `/` | visually hidden; statements 40 to 66px | 26, 40, 46, 66px | 115 / 218 / 115 / 159 | window-high, cross-fading photographs | tiles 1.2:1 to 3.5:1 (grid spans), showrooms 1.8:1 |
| Brands index | 121px | card names 29px | 57 / 230 | none | logo wells 2.8:1 |
| Brand, record-built (Fantini) | 121px | 66px | 57 / 244 / 230 | 2.1:1 | 4:5 collections, 1:1 products |
| Brand, demo-built (Kronos) | 121px | 66px | 57 / 230 | none | 4:5, 1:1 |
| Collections index | 121px | card names 29px | 58 / 115 | none | 4:5 |
| Category (tiles, taps) | 92px | 66px | 58 / 115 | none | 4:5 cards; products 1:1, three across |
| Sub-category, space | 92px | 66px | 58 / 115 | none | 1:1 products; space tiles 1.7:1 and 1.2:1 |
| Collection, tile, wide opener (Kore) | 66px | 29px | 20, then 57 to 58 (67 once) | 2.38:1, window-wide, at most 0.8 of the window | 4:5 about, 0.70 photo row, 4:5 slabs |
| Collection, tile, split opener (Giant, Crush) | 66px | 29px | 20, then 57 to 58 | 4:5 split, 576×720 | 4:5 |
| Collection, fittings (Nostromo, Octo X) | 66px | 29px, groups 16px | 20, 28, then 57 to 58 | 2.33:1, window-wide | head photograph stretches 3:2 to 4:5; cells 1:1, four across |
| Collection, standard (Itaca) | 66px | 29px | 57 to 58 (101 once) | gallery 3:2 in the head | 1:1 cards, four across |
| Collection, kitchens (Poetica) | 66px | 29px | 57 to 67 | gallery 3:2 in the head | sequence 3:2 and 2.3:1 |
| Product sheet | 48px | 29px; «Στοιχεία», «Επιλογές» as 10px kicker-style h2 | 20, 57, 58 | stage 3:2 | swatch chips 48px |
| Kitchen composition (Kover) | 121px | 66px | 115 / 116 | 2.1:1 | drawing 1.9:1 |
| Showrooms index | 121px | card names 29px | 57 / 244 | 2.3:1 | none |
| Showroom (Κολωνάκι) | 121px | 66px | 57 / 116 / 115 / 115 | 2.3:1 | none |
| Contact | 121px | 29px and 66px | 115 | none | none |
| Credits, Soon, Not found | 121px | none | none | none | Credits 3:2 |

At 390 the collection and product pages step 30px. Home steps 68 / 126 / 68 / 112, and the Fantini page 30 / 149 / 136.

## Round 15's open design questions: recommendations

1. **Light or black ground for the tile colours band: keep it light.**
   - The owner decided on 2026-10-03 that there is no ink band behind technical data, and this band carries the sizes and codes.
   - Kronos's slab images are cut-outs on white. On ink they become six white rectangles (mock: `mocks/cmp-m1-colours.png`).
   - Lunaris's black band works because its swatches are full-bleed material photographs, which the Kronos journal does not give.
   - Revisit only for a collection whose swatches are full-bleed and whose band carries no codes.
2. **Where the Octo X configurator lives: its own page, linked from the collection head** (A-13; mock `mocks/cmp-m2-octox.png`).
   - A slot on the collection page would add the configurator's 2,064px (874 to 2,938 on its page at 1440) to an 8,131px page. That is against the owner's "lower empty space".
3. **The soft 1200×600 tap heroes: ask Fantini and Zucchetti for files at 2400px or wider** (A-15).
   - Until then, draw a wide opener no wider than its file, centred on the page ground (mock `mocks/cmp-m3-hero.png`: sharp, 103px less tall).
   - The other option, a split opener for small heroes, loses the reference's window-wide first image.
4. **Tile pages that are short because the source has few photographs: do not pad them.**
   - Move the facts into the split opener so the first screen reads as complete (A-09; mock `mocks/cmp-m4-giant.png`).
   - Ask Kronos for press photographs (A-29).
   - No repeats and no stock photographs. A short, honest page fits the owner's wish for compact pages.

## Design direction for the next families

Each family needs four things decided: what leads, the section order, what the standard layout lacks for it, and which layout it is closest to.

### Sanitary ware (Itaca today; Cielo Enjoy and Flaminia App next) — closest to fittings

**What leads.** One bathroom photograph of the collection. Enquiry has 2000×1357 landscapes (window-wide opener by the tile rule); Flaminia App has 1200×1586 portraits (split opener).

**Section order.**

1. Opener.
2. Head: name, designer, introduction, facts (product count, ceramic colours count), actions.
3. Ceramic colours band: Cielo's own 500×500 glossy colour images as round chips, multiplied onto the ground.
4. Products grouped by use from each product's type line (Νιπτήρες, Λεκάνες, Μπιντέ, Αξεσουάρ), in the fittings cells. Use isolated images where the source has them (Flaminia's 2667×2667 white packshots, multiplied) and context crops otherwise.
5. Which colour each product comes in, as the three states (documented, unavailable, unknown). Enjoy's products list between 9 and 25 colours each, so the separate lists do not prove every combination.
6. Configurator, if any (Itaca).
7. Files, showrooms, similar collections, enquiry.

**What the standard layout lacks.** Grouped products, isolated product images (A-16), and a colour-by-product view.

### Kitchens (Poetica) — closest to the tile layout, without the colour and size band

**What leads.** The composition photograph, window-wide. Poetica's hero is 1600×800.

**Section order.**

1. Opener with «Κλείστε ραντεβού σχεδιασμού».
2. Compositions two across with their captions, the first one wide (A-08).
3. Door types as a compact two-column list of names, with no swatches or finishes (the owner's 2026-10-08 decision).
4. «Η σειρά» editorial split.
5. Files on request, showrooms with the appointment, the enquiry preset to showroom.

**What the standard layout lacks.** An opener, a compact composition grid, and the appointment as the page's first action.

### Wellness (Effe Yoku) — closest to the tile layout, with model cards

**What leads.** An atmosphere photograph: `sh-gallery-1` is 1660×1528, nearly square (split opener); `spa-gallery-1` is 2560×1609 (wide opener).

**Section order.**

1. Opener.
2. About: Marco Williams Fagioli, the introduction.
3. The four models (Yoku SH, Spa, H, S) as large cards two across. Each card shows the manufacturer's 2400×2000 isometric drawing (contained, multiplied) and its versions with their printed dimensions. Yoku SH's dimension conflict stays off the page until resolved.
4. Materials band: eight wood and stone finishes. The images are 697×451, so the chips should be 3:2.
5. Two brochures, showrooms, an enquiry preset to «Μελέτη έργου».

**What the standard layout lacks.** A versions-by-dimensions view per model, and 3:2 material chips.

### Radiators (Tubes Terre) — closest to the tile layout

**What leads.** A tall photograph, since the product is vertical. The images are 1152×1701 portraits, so a split opener in the 4:5 frame.

**Section order.**

1. Opener.
2. About: Sebastian Herkner.
3. Colours band: five colours as 4:5 slabs from Tubes' own colour-chart scans (737×1287 manufacturer images, not painted tints).
4. The three configurations (Electric h.140; Bathroom with a coloured or galvanic towel rail) with their codes as printed. The codes include placeholders such as `TE# 1400 tttt`; the source must explain them before they are shown.
5. Accessories as a list of code and name (shelves, towel rails, thermostats; the source has no images for most).
6. Technical data in the one disclosure: electrical data, about 30 kg.
7. Four files (datasheet, colour chart, installation manual), showrooms, enquiry.

**What the standard layout lacks.** 4:5 colour slabs (the tile layout has them) and an accessories list without pictures.

### Accessories (Decor Walther: three series, ten products) — closest to fittings

**What leads.** The one context photograph (`brownie-sbg-1-06.jpg`, 4000×3000, wide opener), or no opener.

**Section order.**

1. Head. The source calls it "a selection, not a collection of the supplier"; the page must not present it as a Decor Walther collection.
2. Series as groups (Brownie, Stone, Crystal) in the fittings cells, with finish dots (2 to 36 finishes per product), the 7-digit codes and type lines.
3. Showrooms, enquiry.

**What the standard layout lacks.** Grouping by series rather than by use.

**Blocking problem: needs owner input.** Most packshots are 1080×1080 on black, and some PNGs carry stray black shadow shapes. In paper cells they would read as black squares, and an ink cell would put a dark band behind codes, which the owner refused. Ask Decor Walther for white or transparent packshots.

## Accessibility and performance (lens F)

- **Focus.** A 2px solid ring at 2px offset on every element tabbed: ink on paper, paper over Home's photograph, and the whole cell for product cells. The skip link «Μετάβαση στο περιεχόμενο» is the first stop and visible (229×47).
- **Targets.** Header buttons and text buttons are 44px tall, and save toggles 44px. Card links stretch over their cards. Breadcrumb links are 17px tall, which is allowed as inline text. I found no failing target.
- **Headings.** One `h1` on every page (Home's is visually hidden). The sheet's «Στοιχεία» and «Επιλογές» are h2 in kicker style, which is fine.
- **Alternative text.** No image without `alt` on 114 runs. Decorative images and the swatch chips (named by their label) have `alt=""`.
- **Contrast.** The site's text passes, except Itaca's unavailable options at 3.35:1 (A-14). Secondary text #625e57 measures 5.3:1 and muted #6a635a 4.9:1. Text under 10px: A-24.
- **Reduced motion.** The brand line stands still (no animation), the hero's transition is 0s and scrolling is not smooth. No other motion was found.
- **Layout shift.** 0 on all runs.
- **Largest image per page type (encoded bytes at 1440).**
  - Home: the hero's 1920w file is 85KB, and the page's 26 images total 1.1MB; the largest single image is parquet-foyles.jpg at 199KB for a 670×398 tile.
  - Kover: 290KB hero.
  - Showrooms index: 120KB, also on phones (A-28).
  - Kore: 137KB opener.
  - Collection pages: 154 to 360KB in all.
  - Product sheets: 22 to 98KB in all.
- **Other weight (Chrome, 1440).** 181 to 203KB of compressed JS per page (592 to 660KB decoded), 40KB of CSS, 18 to 30KB of compressed HTML. Nostromo's HTML is 373KB decoded with 1,639 DOM nodes; the taps category has 1,457 nodes.
- **LCP element.** The Home hero image; the opener or stage image on detail pages. Measured at 150 to 980ms on the local server, which is not a field value.
