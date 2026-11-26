# Round 17, wave 6 · Furniture: Smile's sentence case and colour charts, Testadura's swatches, Street's column order

Branch `round-17/w6-furniture` in `/home/claude/wt/w5-furniture`, from `0dcab98`. Four commits, one per item, nothing pushed,
no attribution lines, committed with the repository's own identity. `CLAUDE.md`, `DECISIONS.md`, vendor and generated files
untouched. My servers (3301 base, 3302 after, 3303 Playwright's) are stopped by PID and the ports are free; my base
worktree (`/tmp/w6f/base`) is removed. Scripts, logs and the two crawls: `/tmp/w6f/`.

## 1. What I did

| Commit | Item |
|---|---|
| `c2e8873` | feat: Smile's descriptions and type line read in sentence case, Greek accents restored, codes and names as printed |
| `1ad1c35` | feat: Smile's four colour charts stand as a captioned row of pictures, each code naming its chart |
| `d887507` | feat: Testadura's finishes take their own samples as swatches, so the cells show them as dots |
| `7e434c2` | feat: Street's configurations table puts «Σελίδα φύλλου» last, so the type stands beside the articles on a phone |

**Item 1 (`c2e8873`).** The sidecar holds each model's description in sentence case (`products.items[].sentenceCase`, both
languages) and the type line (`products.typeLines`). The new `scripts/lib/digest/sentence-case.ts` checks every
transcription against the printed text: the same letters and digits in the same order (case, accents, punctuation and the
Latin look-alike capitals aside), and every printed code kept whole. collected.json keeps the capitals. Each of the 20
records says in `unknown` that its type line and description are a transcription, and names the Latin capitals it wrote
as Greek («ME», «ΑΠO», «ΣΥΡΤΑΡΙA», «MAT»). The review sentence no longer claims that a description printed in Greek
translates the English. Example, SMILE 100: «Βάση με ανάκλιση/συρτάρι και καθρέπτης με ερμάριο σε χρώμα μελαμίνης Μ3800 ·
Νιπτήρας πορσελάνης SMILE 100» / "Melamine base with tilt/drawer and melamine mirror cabinet in color M3800 · SMILE 100
porcelain washbasin"; type «Έπιπλα μπάνιου» / "Bathroom furniture".

**Item 2 (`1ad1c35`).**
- Record: an optional `charts` on the collection (each `{ id, image }`, the image's caption required) and an optional
  `chart` on an option. Integrity rule 3 checks that each chart id is unique, that an option's chart is one of the record's,
  and that no product finish names one.
- View: `CollectionView.charts` (each chart's image, caption and codes in the record's order) and `OptionView.chart`.
- Digest: `scripts/lib/digest/charts.ts` maps collected.json's `materialCharts` through the sidecar's `charts` (id, alt,
  caption). The Greek caption is checked against the chart's printed headings, the English against the English catalogue's
  headings over the same codes (`finishes[].group`). Every chart code must be an option, on one chart only. The charts stand
  in the order of the codes they print: lacquer, melamine, plywood, surfaces, as the head lists them.
- Smile: 4 charts (480×1045, written as WebP at their own size); all 53 codes name their chart (15 + 11 + 14 + 13).
- Layout: `fittings/ChartRow.tsx`, after the page index and before the products. It is the photograph row's form with each
  chart contained whole in the system's 4:5 frame and inset, on its own white (no multiply: the charts' whites are colours,
  L9003 and M1010), its caption under it. Four across from 1051px; below, a sideways row in a labelled region with the two
  step buttons, always drawn so nothing moves when the row is measured. The page index gains «Χρωματολόγια». The head's code
  list is unchanged.
- The row's scrolling (`useScrollRow`, `StepButtons`) moved out of `PhotoRow.tsx` into `shared/row-scroll.tsx`, unchanged;
  `CollectionFigure` takes an opt-in `contain`. A record without charts renders as before.

**Item 3 (`d887507`).** New sidecar flag `products.finishSamples`. A finish tied to its own picture (finishImages) takes it as
its swatch too. Each such picture must be one collected.json marks as `kind: "swatch"`. Testadura: 55 finishes of 18
washbasins; each swatch equals the gallery sample the finish's `image` already names (checked file by file). DHARMA, SALINA
and TIZIANO BIANCO have no samples and keep their count line.

**Item 4 (`7e434c2`).** The sidecar lists `pdfPage` last; the redigested record's columns follow. Every row keeps the same
cells under the same heads (checked programmatically, both languages).

## 2. How I checked it

**Tests first.**
- Item 1: 22 tests, run failing before the code.
- Item 2: record tests (6 of 8 failing) and digest tests (12 of 12 failing) run before the code. The 8 layout tests were
  written before `ChartRow` but first run after it; I then removed the row from the layout and 1 test failed, so they catch it.
- Item 3: 3 tests, run failing first.
- Item 4: the e2e assertion was written before the data change.
- New test files: `digest-sentence-case`, `digest-charts`, `digest-finish-samples`, `tests/content/colour-charts`,
  `tests/floor-bath/collection-charts` (53 tests). The furniture spec gained 3 tests and 2 assertions.

**Final checks, all passing:**
- `npm run lint`: 0 (eslint and stylelint).
- `npm run typecheck`: 0.
- `npm run content:check`: 427 files, no problems.
- Whole unit suite, under the lock: **311 files, 4,654 passed, 8 skipped** (468 s; the baseline's 306 / 4,601 plus my 5
  files and 53 tests).
- `npm run build`: 0, on `7e434c2`.
- My spec `tests/e2e/furniture-mirrors.spec.ts`: **17 passed**, Chrome, my own config `/tmp/w6f/tools/pw.config.mjs` (port 3303).
- The photograph row after the refactor, driven in Chrome on `/collections/ceramica-cielo-enjoy`: «Επόμενες» scrolls it,
  «Προηγούμενες» becomes available, the grid view switches.

**Crawl, base `0dcab98` (built in its own worktree) against `7e434c2`:** 854 pages each, all 200. **50 differ, 804 are
identical** after normalising the per-build ids. Every one is accounted for:
- Smile's collection page, el and en: exactly two changes, the index entry «Χρωματολόγια» and the inserted `#charts`
  section.
- Smile's 20 product pages, el and en: exactly three lines each (meta description, summary, type line).
- Testadura's collection page, el and en: only the cells' finish dots (194 lines each, all inside `.fb-fit-dots`).
  Testadura's product pages: unchanged (the chips already showed the same files).
- Street's collection page, el and en: the table's column order; every row the same cells under the same heads.
- **Not on my list but expected:** `/brands/zebis` and `/categories/furniture`, el and en. These list Smile's model cards,
  and only their type line changed («ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ» → «Έπιπλα μπάνιου», "BATHROOM FURNITURE" → "Bathroom furniture";
  every changed line checked).

**Page heights (px): Greek 1440 / Greek 390 / English 1440, before → after**

| Page | Before | After |
|---|---|---|
| Smile | 3371 / 5313 / 3371 | 3979 / 5925 / 3979 |
| Testadura | 3861 / 5599 / 3844 | 3821 / 5612 / 3804 |
| Street | 6142 / 8936 / 6142 | unchanged |
| SMILE 100, MATRIX 070, ALICUDI | | unchanged |

Every page has one h1, no sideways overflow, no broken picture, no failed request and no page error.

**Screenshots:** `/home/claude/round17/shots/w6/furniture/`, 32 files with `views.json`.
- Before and after for the three collection pages (Greek 1440 and 390, English 1440), SMILE 100 and MATRIX 070 (same
  three), and ALICUDI (Greek 1440).
- Full pages, scrolled through, cut above the enquiry band. I looked at all 32, the phone ones included, each pair side by
  side; I zoomed in on Testadura's dots, Street's table at 1440 and 390, and the chart row at 1024.

## 3. Not verified

- Firefox, WebKit and real screen readers: not run. The whole Chrome suite: not run (the brief leaves it to the orchestrator).
- Screenshots of only 2 of Smile's 20 product pages. The other 18 changed in the same three lines (crawl), and every
  transcription was checked by the digest and proofread word by word.
- No screenshots of `/brands/zebis` and `/categories/furniture` (el and en). Their only change is the type line on
  Smile's cards (crawl, every changed line read).
- English phone screenshots were not taken (the brief asks for Greek 1440 and 390 and English 1440).
- The English catalogue's headings rest on its text layer (`raw/…EN…excerpt.md`): the PDF is not on file (over the download
  limit), so «LINEA/WAVE/STripes» was not seen on a rendered page.
- **Legibility of the charts' printed codes:** at 1440 a chart is drawn about 160 px wide and its codes are too small to
  read; at 1024 (about 236 px) they read; on a 390 phone (about 156 px) they do not. The swatches read at every width, and
  the head lists every code as text.
- My branch merged with the other four wave 6 branches, or on top of `round-17/merge-github-main`: not built. It stands
  on `0dcab98`.
- `docs/family-schemas.md` not regenerated. It reads only `products.specs` from the sidecars, which I did not change; I did
  not run `build.mjs` to confirm.

## 4. Choices made on the owner's behalf

1. **The type line «ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ» is set in sentence case too** («Έπιπλα μπάνιου» / "Bathroom furniture"), as the task
   asked me to decide. **So is the English of each description**, which Zebis's catalogue also prints in capitals.
2. **Kept as printed:**
   - the codes: «Μ3800» keeps the Greek capital Mu the pages print (the palette prints a Latin M); «7036», «9003»,
     «RAL 7047», «D1013»;
   - the model and washbasin names (SMILE 100, MATRIX 090, ELEGANCE 080, ISVEA 050, TOP 046);
   - the ceramic colour names SLATE GREY and SLATE BLACK, and MDF.
3. **In lower case:** every Greek word, «push open», and «solid» (the white surface's material, «SOLID SURFACE» in the
   English catalogue).
4. **Latin capitals inside Greek words are written as Greek letters** («ME» → «με», «ΑΠO» → «από», «ΣΥΡΤΑΡΙA» → «συρτάρια»,
   «MAT» → «ματ»). Each record names the words it changed.
5. **The composition's parts are separated by « · »**, the separator the record already used for the English catalogue's
   lines, and each part starts with a capital. SMILE 100Ε's mirror, which the catalogue breaks over two lines, is read as
   one phrase.
6. **The review sentence of a Greek-printed description** now says only the type, labels and values are translated.
7. **Chart captions are the printed headings in sentence case:** the Greek from each chart, the English from the English
   catalogue. The English caption spells the chart's «LINEA/WAVE/STRIPES»; the catalogue's text reads «STripes». Each
   language keeps its own heading where they differ: ceramic «ΕΠΙΦΑΝΕΙΩΝ ΚΑΙ ΝΙΠΤΗΡΩΝ» against «OF FURNITURE AND
   COUNTERTOPS». Both differences are in the record's `unknown`.
8. **Chart order follows the palette** (lacquer, melamine, plywood, surfaces), as the head lists the codes. Zebis's popup
   orders them alphabetically.
9. **Chart row:**
   - it stands where the photograph row would, after the page index and before the products;
   - no grid choice;
   - each chart keeps its own white instead of the system's multiply;
   - the step buttons are always drawn below 1051px.
10. **A code names its chart by an id (`chart`), not by `group`** as the designer's note suggested. The charts are four, the
    printed groups five, and `group` text would have needed new copy.
11. **`finishSamples` requires the collector's `kind: "swatch"`** for every sample it turns into a swatch.

## 5. Questions for the owner

1. **The charts' captions.**
   - (a) The printed headings in sentence case (built).
   - (b) Zebis's short names: «Κόντρα πλακέ», «Λάκα», «Μελαμίνη», «Επιφάνειες».
   - (c) The short name, then the heading.

   **Recommend (a):** it is what the chart itself prints.
2. **The charts' size at 1440.**
   - (a) Four across, contained (built): the codes inside are too small to read, and the head lists them.
   - (b) Two across from 1051px: legible, but the section is about twice as tall.
   - (c) Four across, each chart also opening at full size.

   **Recommend (a)**, with (c) if he wants the codes legible in the picture.
3. **«SOLID» in the descriptions.**
   - (a) «solid», lower case (built).
   - (b) «SOLID», as the name of Zebis's white surface S1000.

   **Recommend (a).**
4. **Testadura's type lines**, which are capitals in both languages (outside this task).
   - (a) Leave them.
   - (b) Set them in sentence case as Smile's now are (`products.typeLines` exists for it).

   **Recommend (b).**

## 6. Found outside my task (left alone)

- Testadura's type lines are in capitals in both languages, for example «ΕΝΣΩΜΑΤΩΜΕΝΟΣ ΝΙΠΤΗΡΑΣ ΑΠΟ ΓΥΑΛΙΣΤΕΡΟ Ή ΜΑΤ
  ΚΕΡΑΜΙΚΟ» and "INTEGRATED WASHBASIN GLOSSYOR MATTE CERAMIC" (question 4).
- Smile's collection record still says "The source prints no Greek: the Greek copy of this record translates…". This is the
  digest's generic line for `copy.greek: "translated"`; Zebis does print Greek pages.
- Playwright's element screenshot of a sideways-scrolling row clipped the bottom of the region and its captions at 1024.
  Full-page and viewport screenshots draw the same row correctly. `selector` jobs of `shots.mjs` mislead on these rows.
- The similar collections stack full width on phones on all three pages (the Phones agent's task).

## 7. For `DECISIONS.md`

> **Round 17, wave 6 · Furniture (`c2e8873` … `7e434c2`).** The owner's answers of 22 November on Smile, and two notes of the
> approved furniture layout.
> - **Sentence case.** A sidecar may set printed capitals in sentence case (`products.items[].sentenceCase`,
>   `products.typeLines`). The digest checks each transcription letter for letter against the print, codes kept whole, and
>   collected.json keeps the capitals. Smile's 20 descriptions and its type line read «Βάση με ανάκλιση/συρτάρι … Μ3800 ·
>   Νιπτήρας πορσελάνης SMILE 100», «Έπιπλα μπάνιου». Each record names the Latin capitals it wrote as Greek letters.
> - **Colour charts.** A collection may hold colour charts (`charts`, each picture captioned with its printed heading), and
>   an option names its chart (`chart`, integrity rule 3). The fittings layout shows them after the page index, in the
>   photograph row's form, each contained whole on its own white: four across from 1051px, a scrolling row below. Smile:
>   four charts, 53 codes.
> - **Finish samples.** A finish's own picture that the collector marks as a swatch is its swatch too
>   (`products.finishSamples`): Testadura's cells show their finishes as dots with their samples.
> - **Street.** «Σελίδα φύλλου» is the table's last column.
> - **Unchanged pages.** 804 of 854 pages are identical. The 50 that differ are these three collections, Smile's 20 models,
>   and the two pages that list Smile's cards (type line only).
> - **Open:**
>   - captions, chart size and «solid» (the owner);
>   - Testadura's capitals.

## 8. Owner answers built, and how to see them

- **«Set them in sentence case with accents; codes and model names stay as printed»:** any Smile model, for example
  `/products/zebis-smile-100` and `/en/…`, on the line under the name and under «Τύπος».
- **«Show them as a captioned row of pictures»:** `/collections/zebis-smile` and `/en/…`, the «Χρωματολόγια» section
  after the page index.
- **The approved furniture layout's notes 6.1 and 6.5:**
  - `/collections/inda-testadura`: the cells' dots;
  - `/collections/antonio-lupi-street`: the table's last column.

## 9. Shared files changed (all opt-in; other records unchanged, as the crawl shows)

- **Digest:**
  - `scripts/lib/digest/products.ts` (sentence case, finish samples, review sentence);
  - `schemas.ts` (`sentenceCase`, `typeLines`, `finishSamples`, `charts`, collected `materialCharts`);
  - `digest.ts`, `leftout.ts`;
  - new `sentence-case.ts`, `charts.ts`.
- **Record schemas and integrity:** `lib/content/schemas/shared.ts` (`Option.chart`), `records.ts` (`ColourChart`, `charts`),
  `lib/content/integrity/keys.ts`.
- **Views:** `lib/content/views.ts` (`ChartView`, `OptionView.chart`, `CollectionView.charts`), `lib/content/resolve/common.ts`,
  `resolve/records.ts`.
- **Layout:**
  - `components/floor-bath/collection/fittings/FittingsLayout.tsx`, `fittings/model.ts` (`charts` in the section order,
    `hasCharts`), new `fittings/ChartRow.tsx`;
  - `shared/PhotoRow.tsx` (refactor only; its HTML is identical on every page), `shared/CollectionFigure.tsx`, new
    `shared/row-scroll.tsx`;
  - `styles/floor-bath/collection-fittings.css` (new rules at the end, scoped to `.fb-tile-photos--charts`).
- **Messages:** `messages/el.json`, `messages/en.json`.
- **Tests:** `tests/e2e/furniture-mirrors.spec.ts`. No list test changed.

**Message keys added** (both files):
- `site.collection.charts`: «Χρωματολόγια» / "Colour charts"
- `site.collection.chartRow.label`: «Σειρά χρωματολογίων» / "Row of colour charts"
- `site.collection.chartRow.previous`: «Προηγούμενα χρωματολόγια» / "Previous colour charts"
- `site.collection.chartRow.next`: «Επόμενα χρωματολόγια» / "Next colour charts"
- `site.units.charts.one` / `.other`: «χρωματολόγιο» / «χρωματολόγια», "colour chart" / "colour charts"

## 10. What a later agent must still do

- **Merge:** the orchestrator merges the five branches. Expect overlap in `products.ts`, `schemas.ts`, the views, the
  messages and `collection-fittings.css`.
- **The Chrome suite** on the merged branch.
- **Not shown yet:** which of the four charts each model's popup shows (`products[].materialCharts`, still left out with its
  reason).
- **Waiting on Zebis:** SMILE 120's 9003 / 9005 flag is unchanged; each language keeps its printed code.
