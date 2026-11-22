# Round 17, wave 6 · Sizes: full report

*The agent's environment refused its report file, so it gave the report in its hand-back, as the brief allows. The orchestrator saved that text here, word for word.*

Branch `round-17/w6-sizes` in `/home/claude/wt/w5-panels`. It has 5 commits on `0dcab98`, the worktree is clean, nothing was pushed, and there are no attribution lines (DECISIONS.md S3). Server 3600 was stopped by PID after matching `/proc/<pid>/cwd`, and ports 3600 to 3619 are closed. My scripts, logs and crawls are in `/home/claude/round17/tools-w6-sizes/`. Screenshots are in `/home/claude/round17/shots/w6/sizes/` (90 files and `views.json`).

**One failure to know first:** the whole unit suite had 1 failed test. It is a timeout under machine load in code I did not touch; details in section 2.

## 1. What I did

| Commit | Item |
|---|---|
| `a2bc67d` | 1. Impregnati's sizes read «πλάτος» and «μήκος» on the Greek page; figures and marks are as printed |
| `8266cea` | 2. Impregnati's head states its thickness once, with the asterisk, and leaves the sizes to the sizes tab |
| `864ad6f` | 3a. Each 4Design line states its minimum bending radius once, as its page prints it |
| `183c842` | 3b. Bark's seven renders fill their cards |
| `70efeaa` | 3c. A pattern's card states the finish thickness and mill spacing that tell it from its line's others |

Item 3 is three commits, one per bullet, so that each change is whole on its own.

**Item 1.**
- New sidecar option `sizeWords` (`{ "width": "πλάτος", "length": "μήκος" }`). With it, the digest writes each size row's `format` as `{ en: printed name: printed size, el: the same with those words, matched whole }`. The sizes key fact is written the same way.
- The record schema's `FormatRow.format` is now `Text` (a string, or both languages). The resolver gives each page its language.
- Greek row example: «DOGHE TOSCANE 190: πλάτος 190 mm. – μήκος 1.900 mm**». English rows are unchanged.
- Figures, units, punctuation, asterisks and the formats' names are untouched, and `collected.json` is untouched.
- The digest adds a sentence to `unknown` naming the translated words, and I removed the old sentence that said the Greek page shows them as printed.
- It is opt-in: a listed word that no size prints, or an English word left untranslated in a size, stops the digest. A test checks that every other record's formats are still plain strings.
- It does not touch a real size's note: I left that line alone because Emisferi's note belongs to the Technical agent.

**Item 2.**
- New sidecar options `sizeFact: false` and `thickness: { use, note }`.
- The head no longer has the long «Μεγέθη» line. It now reads «Είδος ξύλου Δρυς (Oak) · Χρώματα 9 · Πάχος mm. 15 (nobile 4 mm.)*», then «Κωδικοί».
- The asterisk's note («* Ονομαστικό πάχος ευγενούς στρώσης +/- 0,5 mm») stays in the legend under the sizes table, and each format's row keeps its own printed thickness.
- Basis, which I checked myself: the English page (saved HTML) prints the asterisk on its 4 plank lines and not on its 5 herringbone lines. The Italian page (saved markdown) prints «(nobile 4 mm.)*» on all 9 lines. The technical sheet's page 1, rendered, prints «mm. sp. 15/4*» for all 9. The `unknown` note says this.
- `thickness.use` must be a printed form. If the forms differ by more than the legend's marks, or every row prints the thickness one way, the digest refuses.

**Item 3a.** The radius is now a key fact in six sidecars, placed after the sizes:
- Arch «100 MM»; Wave, Milled, Deco laser, Quadra and Bark «250 MM». Values are as each line's page prints them.
- I checked each value on the saved line pages, and on the rendered sheets at 200 dpi: ARCH_8SET p3 «100 mm», WAVE p3 and MILLED p3 «250 mm», BARK_4DESIGN p5 «250mm». The text layers of all 18 / 17 / 16 pattern pages agree.
- Geometric cover gets none. Its page prints none (markdown and HTML; the HTML's ten hits are CSS `border-radius`), and neither does its sheet: 14 pages seen at low resolution, plus the text layers of all 8 Geometric cover PDFs.
- Deco laser and Quadra have no technical sheet, so their page is the only source.
- Each pattern keeps its own radius fact.

**Item 3b.** I looked at the seven Bark pictures (1121×1400): bark texture to every edge, with no ground and no edge of a piece.
- `products.imageMode` is now `context`. The cards cover their square frame.
- As a consequence, the 7 Bark product pages now draw the picture in the 3:2 covering frame, which is the product sheet's existing rule for context pictures. Before, it was the contained square frame.

**Item 3c.** The cards already had a place for facts: the model card's facts line (`.ad-facts`, «two or three facts under a hairline») and the `ProductCard.facts` view field, which no record filled. So I built no new visual piece; I added the data path:
- New optional product field `cardFacts`, which the digest writes from the product's key facts on the fields the sidecar names (`products.cardFacts`). Format is «label: value» in both languages.
- The digest refuses a field the family lacks, a field no product states, a field every product states alike, and a field named twice.
- One resolver line passes the facts to the card.
- Results: Arch's 18 cards show finish thickness and mill spacing (S3P3 and S11P37 show only the value they keep). Wave's 17 show both (P23.5 and P30 only the finish thickness). Milled's 16 show both. Geometric cover's 7 show mill spacing (three read «Μεταβλητή»).
- Bark, Deco laser and Quadra hold only the radius, which is the same on every pattern, so their cards show nothing.
- Withheld values stay off: finishes, sheet width, Bark's sizes, and the four pattern values.
- The type line stays: it is the only place on the page that names the series.

## 2. How I checked it
- **Reproducible digest:** on the untouched branch, `npm run digest` for both folders rewrote nothing (0 files). After that, each digest changed only the intended records and never a picture.
- **Lint and types:** `npm run lint` exit 0; `npm run typecheck` exit 0.
- **Content:** `npm run content:check`: 427 files, no problems.
- **Build:** `npm run build` (under the lock) exit 0, with the same four "Dynamic filesystem access" warnings as the base build.
- **Whole unit suite (under the lock): FAILED.** 314 files; 4,658 passed, 8 skipped, **1 failed**.
  - Failing test: `tests/agent-api/media.test.ts` › "refuses a photograph of more pixels than the optimizer is asked to decode". It timed out at the 5,000 ms limit: 6,503 ms in the suite, 5,342 ms run alone. The load average was 4 to 7 on 2 CPUs.
  - With `--testTimeout=30000`, all 35 tests in that file pass.
  - My branch does not change `lib/agent-api` or its tests (empty diff against `0dcab98`).
  - Expected total: the baseline 4,601 plus my 58 new tests is 4,659, which matches 4,658 passed plus 1 failed.
- **Crawl:** base build and final build, 854 pages each, all 200. 30 pages differ and I accounted for every line:
  - Impregnati, el and en: sizes key fact removed, one «Πάχος», 7 Greek row names (el only).
  - 7 line pages, el and en:
    - Six gain the radius cell (4 lines each).
    - Arch, Wave, Milled and Geometric cover add `ul.ad-facts` per card (74, 70, 68, 21 lines).
    - Bark's 7 cards change from `ad-media--1x1 ad-media--contain` to `ad-media--1x1`.
  - 7 Bark product pages, el and en: the stage changes from `ad-media--1x1 ad-media--contain` to `ad-media--3x2`.
  - No listing, brand, category or other page differs.
- **Screenshots:** 45 before and 45 after: Impregnati (sizes tab opened), the seven lines and Bark's seven product pages, each Greek 1440, Greek 390 and English 1440.
  - All 90 have one h1, no sideways overflow, no broken picture, no empty frame, no 4xx and no page error.
  - I looked at every one, in detail or as contact sheets with crops of each changed region.
- **Page heights** (before → after):
  - Impregnati: el 1440 3174→3160, el 390 4606→4446.
  - Arch: el 1440 5753→5871, el 390 7800→8142.
  - Milled: el 390 7780→8234.
  - Wave: el 390 7780→8216.
  - Geometric cover: el 390 7088→7324.
  - Bark, Deco laser and Quadra: unchanged (the radius filled an existing slot).
  - Bark product pages: 1440 2377→2122, 390 2703→2585.

## 3. Not verified
- The Chrome e2e suite was not run (the brief leaves it to the orchestrator), and I changed no spec. Firefox, WebKit and screen readers: not run. Coverage (`test:coverage`): not run.
- Widths other than 390 and 1440, including 1024.
- The radius on the sheets' other pattern pages was read from the PDF text layer; I rendered only Arch/Wave/Milled page 3 and Bark page 5.
- The English and Italian Impregnati pages were read from the saved raw files, not the live pages.
- Bark product pages other than OAK were seen only at contact-sheet size before the change.
- Keyboard use of the sizes tab.

## 4. Choices made on the owner's behalf
1. Impregnati's thickness is stated with the asterisk, as the Italian page and the sheet print it for all nine formats. Its note stays only in the legend under the sizes table, because the head shows no legend and changing that would be a layout change.
2. The radius stays on each pattern's own page as well as the line's.
3. Deco laser's and Quadra's radius rests on their page alone, since they have no sheet.
4. Card facts are «label: value», using the family's labels, in key-fact order, with each value whole as printed. That includes mill spacing breakdowns such as «20 mm (10 vuoto + 10 pieno)/ (10 empty + 10 full)».
5. The cards keep their type line.
6. Bark's product pages follow the context rule into the 3:2 covering frame.
7. `sizeWords` matches whole words, case-sensitive, as printed.

## 5. Questions for the owner
1. **4Design's «Μεγέθη» key facts** (six lines) print English words: «RIGID PANELS 3000 (GRAIN DIRECTION) × 1200 MM», «FLEXIBLE PANELS», «SHEETS». (a) Greek for the words, figures and «MM» as printed, his own rule; (b) leave as printed. **Recommend (a).** These are hand-written key facts, so the fix is a sidecar change, not `sizeWords`.
2. **The mill spacing printed in Italian and English** («vuoto/pieno», «empty/full») now shows on the cards as it does on the pattern pages. On phones a card carries up to five lines of facts. (a) Keep it whole (built); (b) Greek for the words on pages and cards, per his answer on technical values; (c) cards state the finish thickness only. **Recommend (b).**
3. **Impregnati's asterisk** in the head has its note under the sizes table, in the second tab. (a) Keep (built); (b) a legend line in the head (layout change). **Recommend (a).**
4. **«h»/«H» for height** in Ceramica Cielo's (25 products) and Effe Yoku's (3) dimensions, e.g. «cm 35 x 53 x 42 h». (a) Leave it, as an abbreviation rather than a word; (b) «υ» on Greek pages. **Recommend (a).**

## Other collections that print words in their sizes (the check item 1 asked for)
I scanned every record and every `collected.json`.
- **English words inside printed sizes, on Greek pages:**
  - 4Design's six «Μεγέθη» key facts (question 1).
  - Mutina Emisferi's size-row note: «Πραγματικό μέγεθος 33x33x10 cm with a tolerance of 5 mm (artisanal product)». This is the Technical agent's collection; its element's page already reads «με ανοχή … (χειροποίητο προϊόν)».
  - Mutina DIN's note: «Πραγματικό μέγεθος Rete/net 304x304 mm …».
- **Names, which stay as printed:** SensiTerre «Esagono 22x20 cm»; Pierre Vive «Grip» and «MODULO 80/120».
- **Abbreviation:** «h»/«H» (question 4).
- **Already Greek:** Faces & Figures' products.
- **Not shown:** Matheria's brand-wide sizes («from cutting list») are withheld.

## 6. Found outside my task
- The agent-api media test times out under load (above).
- English pages show 4Design's decimal commas as printed («15,6 mm»).
- The non-breaking-space helper does not handle the upper-case unit «MM» («100 MM», «1200 MM»).
- At 390, the head lays three short facts out with one alone in its row: «Προϊόντα» on Wave and Milled, «Πάχος» on Impregnati. Deco laser and Quadra had this before and are now paired. It is the layout's arrangement; I did not change it.
- Geometric cover's sidecar maps «MINIMUM BENDING RADIUS», which its line never prints (harmless).

## Owner answers built, and how to see them
- **"English words … inside sizes … Put only the words in Greek":** `/collections/original-parquet-impregnati`, tab «Μεγέθη και πάχη»; `/en/...` keeps the printed text.
- **The tile report's Records items:**
  - Impregnati's head: same page.
  - 4Design's radius and card facts: `/collections/4design-arch` and the other lines.
  - Bark: `/collections/4design-bark` and `/products/4design-bark-oak`.

## Shared files changed (for the merge)
- `scripts/lib/digest/schemas.ts`: `sizeWords`, `sizeFact`, `thickness` (after `formatLegend`); `products.cardFacts` (after `products.specs`).
- `scripts/lib/digest/size-words.ts`: new file.
- `scripts/lib/digest/range.ts`: the rowsOf `format` line (the real-size note line is untouched); `statedThickness` and `thicknesses`; `sizeFact`.
- `scripts/lib/digest/digest.ts`: `checkSizeWords`; two `unknown` entries.
- `scripts/lib/digest/products.ts`: `specFacts` returns keyed facts; card facts.
- `lib/content/schemas/shared.ts`: `FormatRow.format` is now `Text`.
- `lib/content/schemas/records.ts`: `ProductSchema.cardFacts`.
- `lib/content/resolve/common.ts`: `formatRowView`.
- `lib/content/resolve/cards.ts`: `productCard`.
- `lib/content/views.ts`: comments only.
- `scraping/README.md`: four rows in the sidecar table.
- No message keys added. No list tests changed. Eight new test files.
- **Conflict risk:** the Technical agent may also edit `shared.ts` (TechTable), `common.ts` (techTableView) and the real-size note line in `range.ts`. These are separate hunks, 3 or more lines apart. The Furniture agent may edit summaries in `products.ts`, which are separate functions.

## What a later agent must still do
- Questions 1 and 2, once the owner answers.
- Emisferi's and DIN's real-size notes. The `sizeWords` mechanism could cover a real size's note, but that line is the Technical agent's.

## 7. For DECISIONS.md
> **Round 17, wave 6 · Sizes (`a2bc67d`, `8266cea`, `864ad6f`, `183c842`, `70efeaa`).**
> - English words a maker prints inside its sizes read in Greek on Greek pages, the words only (the owner's answer). A sidecar's `sizeWords` gives their Greek. A size row's format is then the printed text in `en` and the same text with those words in Greek in `el`, and the sizes key fact likewise. Figures, units, marks and format names stay as printed, `collected.json` keeps the print, and `unknown` names the words. Impregnati: «width» «πλάτος», «length» «μήκος». Opt-in.
> - Impregnati's head: no «Μεγέθη» key fact (`sizeFact: false`; the sizes tab lists the formats). One thickness, «mm. 15 (nobile 4 mm.)*», as the Italian page and the sheet print it for all nine formats (`thickness.use`); the asterisk's note stays in the legend under the sizes.
> - 4Design: each line states its minimum bending radius as its page prints it (Arch 100 MM; Wave, Milled, Deco laser, Quadra and Bark 250 MM; Geometric cover prints none). Bark's renders are context pictures and fill their cards. A product may carry `cardFacts`, the key facts that tell it from its collection's others, shown in the card's facts line: finish thickness and mill spacing on Arch, Wave and Milled; mill spacing on Geometric cover.
> - Open: the English words in 4Design's size key facts and mill spacing; Emisferi's and DIN's real-size notes.
