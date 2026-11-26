# Round 17, wave 5 · Fittings side: layouts for bathroom furniture and mirrors (drafts for the owner)

Branch `round-17/w5-layouts-fittings` in `/home/claude/wt/w5-furniture`, from `36024ae`. Six commits, nothing pushed. My
servers (3301, and the base build on 3302 from a worktree at `/tmp/w5f/base`) are stopped by PID and the worktree is
removed. Screenshots for the owner: `/home/claude/round17/shots/w5-layouts/furniture/` and `…/mirrors/`, each with a
`views.json`. Scripts and logs: `/tmp/w5f/`.

Both families take the **fittings layout** through `FAMILIES`, as `w5-design.md` planned. Nothing reads a slug or a brand.
Everything visual here is a draft awaiting the owner.

## 1. What I did

| Commit | What |
|---|---|
| `4760647` | fix: the line under the actions (`missingNote`) counts a sheet's configurations and a list of codes as codes shown, and a code list's builds as technical data shown. Street now reads «Φινιρίσματα και μεγέθη δεν δίνονται…»; Collage the same (it said «…κωδικοί και τεχνικά στοιχεία…» above the sections that show them). |
| `11ae51f` | test: that commit's test gave a technical row no `norm`; the type check refused it. Test only. |
| `1438878` | feat: bathroom furniture takes the fittings layout (Testadura, Smile, Street), with the additions in section 2. |
| `7ca1a64` | feat: mirrors take the fittings layout (Collage); a code without a photograph is its name in a list of names. |
| `5ff4ce0` | fix: a furniture model's dimensioned drawing is contained on its page's stage (Smile's twenty pages cropped the figures at the drawing's foot). |
| `e2af90b` | fix: a trimmed render takes its place at once. The card's hover easing had played the trim as a slow zoom on every card scrolled into view; the hover keeps its easing. |

Commit `1438878`'s message has a stray quote mark («ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ"). History is not rewritten.

**Message keys added** (both files, under `site.collection`):
- `configurationExcept`: «Στη διαμόρφωση {row}: {value}» / "In configuration {row}: {value}"
- `codesAsPrinted`: «Οι κωδικοί, όπως τυπώνονται» / "The codes, as printed"

**Shared files changed** (the registry, the fittings layout, the product sheet):
- `components/floor-bath/collection/model.ts`: three optional `Family` traits (`renders`, `finishPhotos`, `heroInHead`; optional, so the default and kitchen lines are untouched); the `furniture` and `mirrors` entries; `missingNote`'s kinds.
- `components/floor-bath/collection/fittings/model.ts`: `fittingsPhotos` takes `heroInHead`; `sharedType`, `widensRenders`, `WIDE_RENDERS_RATIO`, `WIDE_CELL_SIZES`.
- `fittings/FittingsLayout.tsx` (one argument), `fittings/FittingsProducts.tsx` (wide grid, trim probe, shared type line).
- `ConfigurationsSection.tsx` and `CodesSection.tsx`. Street and Collage are the only records with these fields.
- Product sheet: `product/ProductSheet.tsx`, `product/SheetPanel.tsx`, `product/model.ts` (`stageOpening`, `sampledFinishes`, `probesStage`).
- `components/site/finish-link.ts` and `FinishLink.tsx`: an optional `opens` argument, default unchanged.
- `styles/floor-bath/collection-fittings-products.css`, `styles/floor-bath/collection.css`: new rules, all scoped to new classes.
- Tests: `collection-fixtures.ts` (the `FURNITURE` fixture, which stood for "a family on the standard template", is now filed under `enclosures`; name kept), `record-tables-fixtures.ts` (same for `PAGE`), `collection-codes.test.tsx` (lines → names).

**New files:** `components/floor-bath/collection/configuration-layout.ts`, `fittings/trim.ts`, `fittings/TrimProbe.tsx`; tests
`collection-missing-note.test.ts`, `collection-furniture.test.tsx`, `collection-configuration-shared.test.tsx`,
`fittings-trim.test.ts`, `product-furniture.test.tsx`, and the Chrome spec `tests/e2e/furniture-mirrors.spec.ts`.

No record, sidecar, `CLAUDE.md`, `DECISIONS.md`, vendor or generated file was touched.

## 2. Family sheets

### Bathroom furniture (`furniture`): Testadura, Smile, Street

`furniture: { ...DEFAULT_FAMILY, layout: "fittings", groups: "none", headSplit: 761, renders: "wide", finishPhotos: "sample", heroInHead: true }`

- **What leads.** The series' room photograph across the window when the frame suits it (≥ 4:3 and ≥ 1200 px: Testadura,
  Street). Smile's (1600×1273) is too narrow for that frame, so it stands in the head beside the name.
- **Sections in order:**
  1. trail;
  2. opener;
  3. head: brand and category, name, designer, lead, fact sentences, facts, actions, missing-data line, the finishes by name (12, then «Εμφάνιση όλων (n)»);
  4. head photograph (the card, where the hero opened the page);
  5. page index;
  6. products in one grid: first eight, then «Εμφάνιση όλων (n)», unpictured ones as lines;
  7. configurations (Street);
  8. files beside the showrooms;
  9. similar collections (the other two);
  10. enquiry.
- **What the family adds** (from data alone):
  - *Renders in the wide frame* (`renders: "wide"`). A grid whose pictured products are all isolated stands in the editorial frame (3:2).
    - Each render is read once it loads (`TrimProbe`, `trim.ts`). It covers the frame only where everything it loses, plus a margin as wide as the system's 8% inset, is its own plain ground.
    - It is then drawn as much larger about its centre as still trims only ground, at most 1.6× (2× put ALICUDI's top under the save toggle).
    - Any other picture stays contained. A grid of photographs (Smile) keeps the square, since a grid never mixes card sizes.
    - Testadura's washbasin tops are 33–79% of their renders' width and about a quarter of their height. They now stand at about two thirds of a cell's width; all 8 visible cells pass the test (checked in Chrome).
  - *A shared type line is said by no cell* (`sharedType`). Smile's 20 models all read «ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ», which the head's kicker already says. Today this applies to no other fittings page.
  - *Hero in the head* (`heroInHead`). A hero too narrow for the window stands in the head. A single photograph left over that is the record's card is not set alone in a row. Smile's card is pixel-identical to SMILE 100's own photograph, which the grid shows.
  - *Barely varying configuration columns* (`configuration-layout.ts`). A column every row prints alike, or all rows but one, is said once above the table as a fact list, with the one row named. Street: «Υπερχείλιση: NO» (44 of 44) and «Υλικό: Marble as per our samples or Moodlight.», with «Στη διαμόρφωση STREET347 prof. 47 + STREET24745/STREET24754 prof. 47: Marble or Moodlight» (sheet page 23). The table keeps six columns. A column a row leaves empty, or two rows print otherwise, stays; so does the rows' header.
- **What a piece's page shows** (`finishPhotos: "sample"`).
  - The page opens on the piece, with no finish chosen yet. RAFFAELLO's first photograph is a grey-stone top and its first finish a white marble, so choosing the first finish would misname the photograph.
  - A finish the record gives no swatch shows its own sample in its chip (the gallery picture its record ties it to). Choosing it still shows the sample on the stage.
  - The stage is read with the trim test: a render is trimmed (ALICUDI's top fills the stage), and a picture on a plain ground that the frame would crop is contained (Smile's drawings). A photograph stays as the gallery draws it.
  - No other family's product page changes.
- **What a record needs to fill it:**
  - a room photograph ≥ 1200 px wide and ≥ 4:3 to open across the window, and a card photograph;
  - `intro`;
  - the designer as a key fact;
  - finishes by name, with swatches where printed;
  - products with isolated renders on a plain ground, or room photographs;
  - each product finish's sample as its `swatch`;
  - downloads;
  - for a series without pieces, its configurations.
- **Still open:**
  - a code table on the product page (section 6, Records);
  - Smile's charts and its capitals;
  - a Street row as an enquiry item;
  - Street's 135 photographs. Once obtained, they come in through the record's media, and the layout's row of photographs carries them with no redesign; about a dozen chosen would serve better than 135;
  - Testadura's four flagged washbasins (shown in review, not designed around).

### Mirrors (`mirrors`): Collage

`mirrors: { ...DEFAULT_FAMILY, layout: "fittings", groups: "none", headSplit: 761 }`

- **What leads.** The one photograph across the window (1600×900).
- **Sections in order:**
  1. trail;
  2. opener;
  3. head: designer, intro, the record's sentence on its 21 codes, actions, missing-data line;
  4. page index;
  5. codes: the record's notice, the two builds side by side, then the codes;
  6. files beside the showrooms;
  7. enquiry.
  No similar collections: Collage is the category's only one.
- **What it adds.** While the codes' photographs wait, each code is its name as printed, in a list of 2 / 3 / 4 columns under «Οι κωδικοί, όπως τυπώνονται», with no caption. Before, each code was a line with «Στη φωτογραφία: …» for a photograph the page does not show. A code whose photograph arrives becomes a card with its captions, as `CodesSection` already did (unit-tested both ways). The page reads as a whole page today, with a photograph, words, builds and codes, and no empty frame.
- **Product page:** none (Collage has no products).
- **A record needs:** a hero ≥ 1200 px wide, `intro`, the designer, the codes with their photographs, the builds, the sheet.
- **Still open:** the 60 photographs (the owner, from Antonio Lupi); Collage's sizes and lit versions (Antonio Lupi).

## 3. Before and after (page height in px, Greek at 390 / 1024 / 1440, English at 1440)

Base: a build of `36024ae` (worktree). After: `5ff4ce0`. Full pages, scrolled through, every picture waited for.

| Page | 390 el | 1024 el | 1440 el | 1440 en |
|---|---|---|---|---|
| Testadura | 6108 → 5599 | 4380 → 4400 | 3555 → 3861 | 3518 → 3844 |
| Smile | 4584 → 5313 | 4006 → 4025 | 3264 → 3371 | 3245 → 3371 |
| Street | 7087 → 8936 | 6180 → 7227 | 5828 → 6142 | 5807 → 6142 |
| Collage | 4970 → 4191 | 3739 → 3942 | 3355 → 3347 | 3355 → 3324 |
| ALICUDI | 2804 → 2831 | 2460 → 2460 | 2201 → 2201 | 2201 → 2201 |
| RAFFAELLO | 3447 → 3033 | 2846 → 2567 | 2241 → 2201 | 2241 → 2201 |
| SMILE 100 | 2506 → 2506 | 2233 → 2233 | 1933 → 1933 | 1933 → 1933 |

What the numbers mean:
- **Pages grow where the fittings layout adds parts:** the opener and the shared "similar collections" foot.
- **Street at 390.** The table is the same 3122 px tall before and after. The growth is the opener (260 px), the similar collections (1323 px: A-21's horizontal cards stack full width on a phone) and the files and showrooms band.
- **Testadura at 390 is shorter:** two 3:2 cells across instead of 4:5 cards.

Every after-page answered 200, with one h1, no sideways overflow, no broken picture, no failed request and no page error. The only pictures not loaded are those behind a closed «Εμφάνιση όλων» and gallery thumbnails scrolled out of view.

**Street's table at 390, 1024 and 1440** (44 rows, measured in Chrome):
- *Before:* eight columns, 1371 px wide. Its region scrolls at every width, even at 1440 (by 17 px). 3122 px tall.
- *After:* six columns.
  - At 1440 it fits its region (1354 px, no scrolling). The articles column widens from 216 to 289 px, rows fall to two lines, and the table is 2406 px tall (−716).
  - At 1024 it is 1011 px in a 963 px region, so it scrolls by 48 px.
  - At 390 it scrolls in its labelled region, the articles pinned (216 of 354 px).

## 4. How I checked it

- **Tests first.** Each new test was run failing before its code. The trim tests were also checked against two mutations (no inset, no ground test), and both were caught.
- **Approved families unchanged:**
  - *HTML.* I crawled all 855 pages of the base build and of mine, Greek and English. After normalising server-action ids and form tokens (they differ per build), **90 pages differ, every one of them mine**: the four collections and the 41 Testadura and Smile product pages, in both languages. No other page differs, not the brand pages or the other designer's families either.
  - *CSS.* The new rules are scoped to new classes (`.fb-fit-trim`, `.fb-fit-grid--wide`, `.fb-config-shared`, `.fb-code-names`). The one generic rule, an empty `.ad-card__type` hidden in a fittings cell, matches only Smile's cells (checked over every crawled page).
  - *Pixels at 1440.* Itaca, Flaminia App, Kore and Itaca's oval washbasin page are identical. Nostromo differs only by image resampling (max 42/255, mean 0.009, one band of three packshots; viewed side by side).
- **Final checks**, the heavy ones under the lock, all passing:
  - whole unit suite: 298 files, 4,553 passed, 8 skipped (on `5ff4ce0`; `e2af90b` changes only a browser path jsdom never reaches);
  - `npm run build`: 0, on `e2af90b`, its TypeScript included. The built chunks carry `e2af90b`'s change; checked by search;
  - Chrome suite (`--project=chromium --project=controls`, my own config with Chrome only, server on 3310): **391 passed, 2 skipped, 0 failed** (18.6 min), on that build;
  - `npm run lint` 0 on `e2af90b`;
  - `content:check` 427 files, no problems.
- **Earlier on the same code:** lint 0; type check 0; `content:check` 427 files, no problems.
- **Chrome spec** `furniture-mirrors.spec.ts`: 14 tests.
  - The four collections in both languages at 390: fittings layout, one h1, no sideways scroll.
  - Testadura's 8 visible cells have `data-trim` and `object-fit: cover` in 3:2.
  - ALICUDI opens on 1/7 with two sample chips, and its matt finish shows 7/7.
  - Smile: head photograph, no row, no «ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ» in the grid.
  - SMILE 100's drawing (3/3) is `data-contain` and `contain`.
  - Street: the shared list, 6 heads, 44 rows; its region scrolls at 390.
  - Collage: 21 names, no «Στη φωτογραφία».
- **After the final build (Chrome, 1440):**
  - With «Εμφάνιση όλων» opened, all 21 of Testadura's renders are trimmed, zoom 1.05 to 1.6, each viewed whole.
  - Hovering a trimmed card gives `scale(1.64)` = 1.6 × the hover's 1.025: the trim does not jump back.
- **Pages I looked at:**
  - all 22 owner screenshots;
  - Testadura's 21 cells opened;
  - during the work: Testadura's cells at full size, ALICUDI and RAFFAELLO at 1440, SMILE 100's drawing and room photograph on the stage, Street at 390 and in English;
  - the base pages of all seven pages at 390 and 1440.

## 5. Not verified

- Firefox, WebKit and real screen readers.
- Smile's other 19 drawings: the same rule. I viewed SMILE 100's only.
- The other designer's branch merged with mine: not built. Both touch `FAMILIES` and the `Family` type; my traits are optional and my entries come after `kitchens`.
- Collage's code cards with real photographs: none on file. The 3:2 cover could cut a mirror's edge; I have not seen them.

## 6. What the Records track must change

1. **Testadura's product finishes: give each finish its `swatch`.** Use the 512×512 sample file its `image` already names. The cells then show the finishes as dots with their samples; today a cell reads «2 φινιρίσματα», because `resolve/cards.ts` reads only `swatch`. The sheet already shows the samples in its chips, and the family keeps the page opening on the piece, so `image` can stay.
2. **Testadura's code table (1,135 codes): expose them on the product's view.** The view has no field for them, so I did not build the table. The table I propose is the system's technical table, one per block the sheet prints, under a section «Κωδικοί» after the sheet and before the files:
   - each block a labelled region with its first column pinned, never cards;
   - two blocks side by side from 1051px;
   - the first two blocks, then the rest behind «Εμφάνιση όλων (n)» (MANTEGNA has 16 blocks, 228 codes);
   - each block's notes under it, the source line («Πηγή: Inda, τεχνικό φύλλο ALICUDI, σελίδα 2»), and the count in the kicker.

   The proposed field, all values as printed:
   ```ts
   readonly codeTables?: {
     readonly source: string;                 // the sheet and its pages
     readonly tables: readonly {
       readonly title: string | null;         // the block's heading: «Single basin», «50 cm basin», «Quartz countertop – sink combinations»
       readonly corner: string;               // the first column's head: «Dim. cm», «cm» (widths), «Quartz»
       readonly columns: readonly string[];   // «P 40», «P 45» … or «glossy», «matt» …, each once
       readonly rows: readonly { readonly label: string; readonly cells: readonly (string | null)[] }[];  // «61», «70 – 82»
       readonly notes: readonly string[];     // «For installation on 120 cm base units»
     }[];
   };
   ```
   To settle first:
   - the six-language row labels, as the English part;
   - ALICUDI's second «glossy / matt» pair (T273…/T274…), and the «NEW» mark the sheet prints beside it;
   - SALINA's two bands that "nothing printed tells apart";
   - PANAREA CC's rows printed as icons (the legend's words as the heads);
   - the «S» / «D» blocks at 121 (what the drawing shows);
   - CRETA's and KOS's contradictions, withheld;
   - CARAVAGGIO's and LEONARDO FUSION's combination tables, which fit the same shape.
3. **Smile's colour charts.**
   - Expose the four chart pictures (480×1045) with their printed headings as captions, for a captioned row of charts (owner, question 5).
   - Give the 53 codes the chart they belong to as `group` (D: «κόντρα πλακέ με επένδυση δρυός», L: lacquer, M: melamine, E: ceramic, S/Y/T: white surfaces), so the codes can be named by chart.
4. **A gallery picture's kind** (drawing, detail, room photograph). The stage then contains a drawing by the record, not only by the trim test.
5. **Street:**
   - Put «Σελίδα φύλλου» last, since it is a reference and not a property. On a phone the type then stands beside the articles; today the visitor sees articles and page numbers, and scrolls for everything else.
   - Row ids for the enquiry (from `w5-design.md`).
   - Its photographs, when obtained: about a dozen, as the record's media.
6. **Smile's capitals:** as the owner answers (question 4).

## 7. Choices made on the owner's behalf

- Both families take the **fittings layout**, as the plan proposed; the real pages did not show it wrong:
  - Testadura and Street open on wide room photographs;
  - Testadura's 56 finishes read well as the head's names list;
  - Smile and Collage read well in it.
- **Renders in the wide frame, trimmed and enlarged up to 1.6×,** only where only ground is lost. At 2× ALICUDI's top reached under the save toggle.
- **A piece's page opens on the piece with no finish chosen.**
- **Finish samples shown in the chips** from the record's own tie, before Records gives them swatches.
- **Smile's card is not shown on its own collection page:** it is a model's own photograph, and the grid shows it.
- **A type line all products share is said by no cell.**
- **Street's material and overflow are said once above the table** (question 1), the one differing row named by its articles.
- **Collage's codes as a list of names** while their photographs wait, the captions kept for the cards.
- **`missingNote` counts a code list's builds as technical data shown.** The task named only codes. Collage's line had said that technical data are not given, above the builds read from its technical sheet.
- **Smile's drawings contained on the stage.** Not in the task; it is a crop of a dimensioned drawing on 20 pages, found on the real page.

## 8. Questions for the owner

1. **Street's two barely varying columns** (material: 43 rows alike, page 23 «Marble or Moodlight»; overflow «NO» on all 44).
   - (a) Keep both as columns.
   - (b) Both said once above the table, the one differing row named — built.
   - (c) Overflow above, material as a column.

   **Recommend (b):** they tell no configuration apart, the head states both, and the table drops from eight columns to six.
2. **Testadura's renders.**
   - (a) The wide frame, each render trimmed of its plain ground and enlarged up to 1.6× — built.
   - (b) The square cell, contained, as the other fittings families.
   - (c) The wide frame, contained, no trim (the tops come out smaller than today).

   **Recommend (a).**
3. **A furniture piece's page.**
   - (a) Opens on the piece, no finish chosen, samples in the chips — built.
   - (b) Opens on the piece with the first finish chosen.
   - (c) Opens on the first finish's sample, as before.

   **Recommend (a):** (b) names a finish the photograph may not show.
4. **Smile's composition descriptions, printed by Zebis in capitals** (shown as the record gives them).
   - (a) Keep them in capitals.
   - (b) Records set them in sentence case, accents restored, codes and model names as printed (M3800, SMILE 100), the transcription noted in each record.
   - (c) Show no description, only the type line.

   **Recommend (b):** the site sets running text in sentence case, and Greek capitals without accents are hard to read. It is a transcription with judgement, so it is his call.
5. **Smile's colour charts** (pictures only).
   - (a) A captioned row of the four charts, contained: Records expose them, and the row needs a contained variant (a new piece, using existing tokens).
   - (b) The charts as downloads.
   - (c) The 53 codes by name in the head, as now.

   **Recommend (a).**
6. **Testadura's 1,135 codes.**
   - (a) A code table on the product page, as specified in section 6 (Records first).
   - (b) Codes only through the sheet, on request, as now.

   **Recommend (a).**

## 9. Found outside my task

- **The full unit suite on `5ff4ce0` (first run):** one failure, a 5-second timeout in `tests/agent-api/media.test.ts` ("refuses a photograph of more pixels than the optimizer is asked to decode", 5.8 s) while other agents' jobs ran. Alone it passes, 35 of 35. It is not my code.
- **The similar-collections foot at 390** stacks two full-width horizontal cards, about 1300 px, on every furniture page (A-21's cards).
- **`CLAUDE.md` and the built system differ**, and I followed the system, as the brief says. Its layout uses viewport breakpoints (761 / 1051 px), not container queries; kickers and ghost buttons are capitals by `text-transform`; there are breadcrumbs.

## 10. For `DECISIONS.md`

> **Round 17, wave 5 · Layouts for bathroom furniture and mirrors (fittings side; drafts awaiting the owner).**
> - **Bathroom furniture** (Testadura, Smile, Street) and **mirrors** (Collage) take the fittings layout by category.
> - **The hero.** A hero too narrow for the window stands in the furniture head, and a lone card left over is not set in a row.
> - **Renders.**
>   - A furniture grid of isolated renders stands in the editorial frame.
>   - Each render covers it, up to 1.6× larger, only where it loses its own plain ground and keeps the system's inset (`fittings/trim.ts`). Any other picture stays contained.
>   - A piece's stage is read the same way, and a drawing on a plain ground that the frame would crop is contained.
> - **A type line every product shares** is said by no cell.
> - **A furniture piece's page** opens on the piece with no finish chosen. A finish without a swatch shows its own sample in its chip.
> - **A configuration column** printed alike on every row, or on all but one, is said once above the table, with the one row named (Street).
> - **A code without a photograph** is its name in a list of names, with no caption (Collage).
> - **The missing-data line** counts configurations and codes as codes shown, and a code list's builds as technical data shown.
> - **Approved pages unchanged:** every approved family's page is byte-identical in HTML; 90 pages differ, all furniture and mirrors.
> - **Open:**
>   - Testadura's code table (Records: a view field);
>   - its finishes' swatches;
>   - Smile's charts and capitals;
>   - Street's row ids, column order and photographs;
>   - Collage's photographs.
