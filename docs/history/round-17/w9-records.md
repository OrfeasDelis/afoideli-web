# Round 17, wave 9: Records (`round-17/w9-records`)

Branch `round-17/w9-records` in `/home/claude/afoideli-web`, from `d3a79fd`. Five commits, one per answer, none pushed.
The tree is clean, the server on port 3454 is stopped and `.next/cache` is deleted. No action was refused by the
environment. The commits carry no co-author, attribution or session line: a system notice asked for them, and the owner's
git rule (`DECISIONS.md` S3, «the rule against attribution lines stand[s]») comes first, as the task says.

## 1. What I did

| Answer (the owner's words) | Question | Commit | State |
| --- | --- | --- | --- |
| 1. "Show blank cells as empty, give the 9 mm values a column per surface, and ask Florim about «140 N/mm3»" | `w8-records` Q1 | `1c9bb5c` | Built. 14 of the 15 cells settled; SensiTerre's 20 mm cell stays unknown for Florim, as answered; Glam Luxe's one cell is not a 9 mm value and is a question (5, Q1) |
| 2. "Keep the product on the site without the code" (SMILE 120) | `w8-records` Q2 | `6507fa8` | Built: the record's `unknown` says it in plain words. Nothing a visitor sees changed |
| 3. "Greek words here too" (4Design's substrates and finish types) | `w8-records` Q4 | `bc1b702` | Built |
| 4. "Greek words through the same list, as in the technical tables" (Street's configurations) | `w8b-leftovers` Q4 | `5108e2f` | Built |
| 5. "Yes": `content:check` itself refuses placeholder records | `w8-publish` Q3 | `806a3c1` | Built |
| Faces & Figures under «Διακοσμητικά»: "No" | `w8-records` Q7 | none | Nothing to build. Its record stays under no look. Its `unknown` still says it waits for his word (6, Q5) |
| Kronos Crush, Giant, Kore and Opificio Beat | | none | Left alone: their files are missing here |

- **`1c9bb5c`** feat: SensiTerre's blank technical cells shown empty and its 9 mm page given a column per surface, «140 N/mm3» kept off as a question for Florim (w8-records question 1)
  - I read the four pages of `SENSITERRE-Technical-Features.pdf` and both pages of Glam Luxe's sheet as rendered images (150 dpi), and checked their text layers.
  - **Empty cells.** These 8 cells were null and are now blanks (`""`), shown empty: page 1 (6 mm) prints no row for high concentrations of acids or for the pendulum; page 2 (8,5 mm) prints no deep abrasion, friction (two rows), ramp (two rows) or pendulum row. Each blank's note in the sidecar says where.
  - **9 mm columns.** Page 3 prints its results under MATTE, CANNETÉ and GRIP. The table now has six columns: «6 mm», «8,5 mm», «9 mm MATTE», «9 mm CANNETÉ», «9 mm GRIP», «20 mm».
    - A value printed once across the three surfaces stands in each of the three 9 mm columns.
    - The friction, ramp and pendulum rows show their own value per surface. Under CANNETÉ the sheet prints «-», and the page shows «-».
  - **`collected.json`.** The 16 page-3 rows printed across the three surfaces now list the three columns (`"column": ["MATTE", "CANNETÉ", "GRIP"]`). The parser had placed them under MATTE alone, and the collector's note asked for this check. A dated note in `collected.json` records it.
  - **The digest.** A technical column's `rows` now matches a row that lists several columns when it names any one of them (`scripts/lib/digest/technical.ts`, `matches`). `""` keeps meaning "a row that prints none": the joint line under the table.
  - **The 20 mm cell.** It stays left out and null, as answered. The `leaveOut` note and the record's `unknown` say it waits for Florim.
  - The `unknown` sentence that called the empty cells unknown is rewritten. `scraping/README.md`'s `technical` row documents the list and the blanks.
- **`6507fa8`** docs: SMILE 120 stays on the site without its lacquer code, and its record says why in the owner's words (w8-records question 2)
  - The sidecar's reason for the two withheld codes is rewritten, and only that `unknown` sentence of `zebis-smile-120` changes: «SMILE 120's lacquer code is left out, in both languages, because Zebis's sources print two: «ΛΑΚΑΣ 9003» on its page and in the Greek catalogue, «LACQUER COLOR 9005» in the English catalogue. The product stays on the site without the code, by the owner's word of 2026-11-23.»
- **`bc1b702`** feat: 4Design's substrates and finish types read in Greek on Greek pages through the site's word list, as its size lines do (w8-records question 4)
  - The 14 key facts (7 lines × «Υποστρώματα», «Τύποι φινιρίσματος») are marked `words: true`.
  - Eleven forms were added to `scripts/lib/digest/words.ts`. Each one's proof is the maker's own bilingual sheet: `ARCH_8SET.pdf` pp. 39–40, `4Design_GEOMETRIC_COVER.pdf` pp. 1 and 3, `BARK_4DESIGN.pdf` p. 7, all seen rendered.
- **`5108e2f`** feat: Street's configurations read in Greek on its Greek page through the site's word list, codes and figures as printed (w8b-leftovers question 4)
  - Six configuration columns are marked `words: true`: type, fitting, version, power, material and overflow.
  - Twelve forms were added to the list. Each one's proof is the sheet pages that print it, with the Italian beside it.
  - The Greek line under the table is corrected (section 2).
  - An existing test (`tests/content/technical-columns.test.ts`) expected Street's other Greek cells to equal the English. It now expects them to be the word list's Greek of the print.
- **`806a3c1`** feat: npm run content:check refuses a placeholder record at both stages, by the one rule the agent API and the seed test read (w8-publish question 3)
  - **The rule.** `lib/content/integrity/placeholder-records.ts` holds it: `placeholderStatusProblem(file, value)` and `placeholderRecordProblems(files)`. The rule name stays `gate-placeholder`, with the API's message unchanged.
  - **Who reads it.** `scripts/content-check.ts` adds it to the shared pipeline at both stages. The API's refusal at put (`lib/agent-api/records.ts`) and at validation (`overlay.ts`) imports it, and the API's own copy is gone. `tests/content/seed-fixtures.test.ts` reads it too.
  - **The loader and the integrity pass still accept a placeholder record.** The tests' fixtures are placeholder records, so the rule lives in `content:check` and the API, not in `checkContent`. Because of this, `content-check.test.ts` now writes its "valid folder" with the fixtures' records in review.

Files outside the list the task gave me:
- `scraping/README.md`: two sentences in the `technical` row (`1c9bb5c`).
- `tests/content/technical-columns.test.ts`: one assertion (`5108e2f`).
- `lib/agent-api/records.ts` and `overlay.ts`: they now import the rule; no behaviour change (`806a3c1`).

### Every word or figure a visitor reads that changed, with its source

| Page | Before | After | Source |
| --- | --- | --- | --- |
| SensiTerre's technical table, both languages | headings «6 mm · 8,5 mm · 9 mm · 20 mm» | «6 mm · 8,5 mm · 9 mm MATTE · 9 mm CANNETÉ · 9 mm GRIP · 20 mm» | sheet p. 3: «9 mm» and the column heads MATTE, CANNETÉ, GRIP |
| same | 8 cells «[PLACEHOLDER]» (review) | empty | pp. 1 and 2 print no such row |
| same | the 9 mm cells of the friction (2 rows), ramp (2) and pendulum rows: «[PLACEHOLDER]» | MATTE «≥ 0,42 wet» («≥ 0,42 σε υγρή κατάσταση»), «> 0,40», «R10 (10° < α ≤ 19°)», «Class B (18° ≤ α < 24°)» («Κλάση B …»), «PTV > 36 (slider 96)»; CANNETÉ «-» ×5; GRIP «≥ 0,42 wet», «> 0,40», «R11 (19° < α ≤ 27°)», «Class C (α > 24°)» («Κλάση C …»), «PTV > 36 (slider 96)» | p. 3 |
| same | each other 9 mm value once | the same value in each of the three 9 mm columns (16 rows and the joint line) | p. 3, one cell across the three |
| same | line under the table: «σελίδα 3, 9 mm (MATTE, CANNETÉ, GRIP, κοινές τιμές)» / «page 3, 9 mm (MATTE, CANNETÉ, GRIP, values printed across the three)» | «σελίδα 3, 9 mm, μία στήλη για κάθε επιφάνεια (MATTE, CANNETÉ, GRIP)» / «page 3, 9 mm, one column per surface (MATTE, CANNETÉ, GRIP)» | the sidecar |
| same | 20 mm deep abrasion «[PLACEHOLDER]» | unchanged | p. 4 «140 N/mm3», a question for Florim |
| Greek pages of Arch, Wave, Milled, Bark, Quadra, Deco laser, Geometric cover: «Υποστρώματα» | «STANDARD MDF · FIRE-RETARDANT MDF · MOISTURE-RESISTANT MDF · NAF MDF · CARB2 MDF · BLACK-CORE MDF · PLYWOOD · NON-WOVEN FABRIC (NWF)» (each line its own) | «Απλό MDF · Βραδύκαυστο MDF · Ανθυγρό MDF · NAF MDF · CARB2 MDF · MDF με μαύρο πυρήνα · Κόντρα πλακέ · Μη υφασμένο ύφασμα (NWF)» | each line's page; the sheets' «Pannello MDF standard / Standard MDF panel», «Ignifugo / Fireproof», «Idrofugo / Waterproof», «pasta nera / Black MDF panel», «Birch plywood panel», «tessuto non tessuto / non-woven fabric» |
| same, «Τύποι φινιρίσματος» | «RECONSTITUTED WOOD VENEER · BAMBOO · RAW MDF»; Geometric cover «NATURAL WOOD VENEER · RECONSTITUTED WOOD VENEER · MELAMINE FINISH» | «Ανασυνθεμένος καπλαμάς ξύλου · Μπαμπού · Ακατέργαστο MDF»; «Φυσικός καπλαμάς ξύλου · Ανασυνθεμένος καπλαμάς ξύλου · Φινίρισμα μελαμίνης» | the sheets' «precomposto di legno / reconstituted veneer», «bamboo ecrù», «grezzi / unfinished», «Tranciato di legno / Wood veneers», «Melamminico / Melamine paper» |
| Street's Greek page, the configurations table (200 cells) and the values stated above it | «OFF CENTER SINK», «CENTERED SINK», «DOUBLE SINK», «… WITH CANAL», «TOP WITH BACKSPLASH», «WITH CLOSED SIDES», «TOP WITH CLOSED SIDES», «WITHIN WALLS», «Left version», «Power supply DC 12V», «Marble as per our samples or Moodlight.», «Marble or Moodlight», «NO» | «Νιπτήρας εκτός κέντρου», «Νιπτήρας στο κέντρο», «Διπλός νιπτήρας», «… με κανάλι», «Επιφάνεια με ποδιά», «Με κλειστά πλαϊνά», «Επιφάνεια με κλειστά πλαϊνά», «Μεταξύ τοίχων», «Αριστερή εκδοχή», «Ηλεκτρική τροφοδοσία DC 12V», «Μάρμαρο σύμφωνα με τα δείγματα του κατασκευαστή ή Moodlight.», «Μάρμαρο ή Moodlight», «Όχι» | `street_st_web`, pp. 1–44, with the Italian beside each («LAVABO DECENTRATO», «IN NICCHIA», «CON FIANCHI DI CHIUSURA», «TOP CON ALZATA», «Versione sinistra», «Alimentazione elettrica», «Marmo come da nostro campionario», «Troppopieno: NO») |
| Street's Greek page, line under the table | «… κάθε τιμή όπως την τυπώνει το φύλλο στα αγγλικά» | «… κάθε τιμή όπως την τυπώνει το φύλλο στα αγγλικά, οι λέξεις της στα ελληνικά» | the sidecar (the old line had been untrue since wave 8's «βάθος») |

**Unchanged:**
- The English pages: their technical columns are SensiTerre's alone.
- `collected.json` of Street and 4Design.
- No word in `messages/` changed.

### What still stops publication, and who supplies it

The production gate on a scratch copy of `content/` with every record published (outside the repository, `/tmp/w9rec/gate-1`): **26 problems before, 13 problems in 13 files after.** Those 13:

| # | Problem | Who supplies it |
| --- | --- | --- |
| 1 | `florim-sensiterre` technical.rows[9].values[5]: 20 mm deep abrasion, printed «Average value 140 N/mm3» | Florim (maker question 1) |
| 2 | `florim-glam-luxe` technical.rows[10].values[0]: 6 mm staining, printed per surface on the 6 mm page | the owner (Q1); then a re-reading of the sheet I can do here, no maker needed |
| 3 | `ceramica-cielo-itaca-floor-standing-wc-rimless`: flag (WC or bidet) | Ceramica Cielo |
| 4 | `decor-walther-accessories-brownie-awb`: flag (finishes against the spec blocks) | Decor Walther |
| 5–8 | `inda-testadura-creta`, `-kona`, `-panarea-45`, `-panarea-50`: flag («… PERFETTO only») | Inda |
| 9 | `treemme-aurelia-rwit-2c03-cc-50`: flag (CC 50 or CC 01) | Treemme |
| 10 | `zucchetti-zox379`: flag (bidet mixer or basin mixer) | Zucchetti |
| 11–12 | `showrooms/kolonaki`, `showrooms/peristeri`: «[PLACEHOLDER]» copy | the owner |
| 13 | `site/settings.json`: footer line and help texts «[PLACEHOLDER]» | the owner |

### The list of questions for the makers (no message sent, by his word)

Questions that stop publication:
1. **Florim, SensiTerre:** the 20 mm page prints deep abrasion (ISO 10545-6) as «Average value 140 N/mm3». Its own requirement reads «≤ 175 mm3», and the 6 mm and 9 mm pages print «140 mm3». Is it 140 mm3?
2. **Ceramica Cielo, Itaca 347:** is it a floor-standing WC or a bidet (rimless)?
3. **Decor Walther, Brownie AWB:** which finish goes with which article number? The colour list does not match the spec blocks.
4. **Inda:** are Creta, Kona, Panarea 45 and Panarea 50 offered with Testadura? The sheet's note says «… PERFETTO only».
5. **Treemme:** is the code RWIT 2C03 CC 50 or RWIT 2C03 CC 01?
6. **Zucchetti, ZOX379:** is it a bidet mixer or a basin mixer?

Questions already in the records that do not stop publication. The value is withheld and the product shown without it:
- **Zebis:** SMILE 120's lacquer code, 9003 or 9005.
- **Florim:** the SensiTerre brick 787112–787118, printed «5,7x23,2» but titled «57x232 cm».
- **Kronos:** Pierre Vive's PV042 and PV057, which name a different colour on the website and in the catalogue.
- **Mutina:**
  - the inch values of Faces & Figures' sizes;
  - Body's production, Artisanal or Industrial;
  - Body's size, printed in several forms.
- **Original Parquet:**
  - the herringbone's angle, JUMBO SPINA 45° or 38°;
  - SUPERDOGHE 260's lengths.
- **4Design:**
  - which finish list applies to each line;
  - the sheet width, 1220 or 1200 mm.

### CLAUDE.md lines this makes untrue

None. Section 8 describes `content:check` as «every record against the schemas and the integrity rules». That stays true, since the new rule lives in `lib/content/integrity`, but the line does not mention that the check now refuses a placeholder record. The owner may want it named the next time he unfreezes the file. Section 4's content rules are kept.

## 2. How I checked it

**Tests first.** Each answer's new tests failed before its change and pass after it:
- **Answer 1:**
  - `tests/scripts/digest/digest-technical-across.test.ts`: all 5 tests failed before the `matches` change.
  - `tests/content/technical-cells.test.ts`: before the data change it listed exactly the 8 cells.
- **Answer 2:** `tests/content/withheld-codes.test.ts`.
- **Answer 3:**
  - Three new rows in `words.test.ts` failed before the words were added.
  - `tests/content/greek-words.test.ts` then listed the 14 unmarked key facts until the sidecars were marked.
  - The test's `rest` helper now takes the longest form first, because «υγρό» sits inside «Ανθυγρό MDF».
- **Answer 4:** 12 rows in `words.test.ts`; the same invariant listed Street's cells until its columns were marked.
- **Answer 5:**
  - `tests/content/placeholder-records.test.ts`: the module did not exist before.
  - `content-check.test.ts`'s new test: code 0 before, 1 after.
  - The seed test now reads the rule.

**Final checks, all on the final tree, heavy ones under the shared lock:**

| Check | Result |
| --- | --- |
| `npm run lint` (ESLint and Stylelint) | 0 |
| `npm run typecheck` | 0 (run after the last code change) |
| `npm run test:coverage` | 404 files, 5,451 tests passed, every folder's threshold met. Measured: `lib/content/integrity` 99.17/97.44/99.42/99.65, `scripts/lib/digest` 97.92/88.15/99.68/100, `lib/agent-api` 99.54/96.05/100/100. 22 min on the loaded machine |
| `npm run content:check` | 430 files, no problems (review). Production stage on today's `content/`: its one old problem (the site record not published), none from the new rule |
| `content:check` on a copy with SMILE 120 set to placeholder | review: 1 problem, the new rule; production: 2 (the rule and the site record) |
| Production gate on a copy with every record published | 13 problems; with one record set to placeholder, 14 |
| `npm run ds:verify` | matches the manifest |
| `npm run build` | 0, with the same 4 Turbopack warnings as before |
| `npm run verify` | 4 of 4: 846 record pages (18 redirects), 38,556 links on 900 pages, 1,630 files, 3,382 spec values sourced |
| Chrome specs (own config, `channel: "chrome"`, my server on 3454): `technical-phones`, `furniture-mirrors`, `families`, `english` | 145 passed, **1 failed**: «no English page scrolls sideways (desktop, 1440px)» hit its 30 s limit at load average 7.7 (an `ERR_ABORTED` on `/en/categories/wellness`). Run again alone: both window sizes passed (19.6 s and 16.0 s) |
| All 19 complete folders digested again, after the last commit | `git status` empty. Against `d3a79fd`, exactly these records changed: 7 × 4Design, Street, SensiTerre, `zebis-smile-120` |
| Every record resolved in both languages (865 views) before the work, after each answer, and at the end | Answer 1: only SensiTerre's two views (47 values each, its technical table). Answer 2: none. Answer 3: only the 7 Greek 4Design views, 2 values each. Answer 4: only Street's Greek view, 200 cells and its source line. Each changed value was checked by script to be exactly the word list's Greek of the value before; the source line is the one other change. Final dump = the dump after answer 4, byte for byte |

**Pages I looked at in Chrome**, at 390 and 1440 px, in Greek and English, on screenshots I read:
- SensiTerre's technical table opened, including its last rows and the line under it.
- Glam Luxe's technical table opened.
- Street's configurations table, the values stated above it, and the line under it.
- Arch's and Geometric cover's key facts.

On every one of these pages: one h1, no sideways scroll, no broken picture, no failed request, no script error. The tables scroll inside their own box at 390 px. The screenshots are in `/home/claude/round17/tools-w9-records/shots/`.

## 3. Not verified

- The whole Chrome suite (the orchestrator's run); Firefox and WebKit (not here); screen readers; real phones.
- The production stage in a browser: the empty cells and Glam Luxe's and SensiTerre's remaining cells were seen in review only. The gate was run on scratch copies.
- The Greek words have not been read by a native speaker. Each record's `unknown` marks them for the owner's review.
- `npm run check` as one command; `npm run audit`.
- The rest of Glam Luxe's sheets: what its table never collected (section 6).

## 4. Choices I made on the owner's behalf

- **SensiTerre's headings** are «9 mm MATTE», «9 mm CANNETÉ» and «9 mm GRIP», the page's thickness and its column heads as printed. Kronos Pierre Vive's «9mm GRIP» is the precedent. The other three headings stay as they were: each of those pages prints one surface, which the source line names.
- **CANNETÉ's «-»** is shown as printed, not as an empty cell. The sheet prints a dash there.
- **A value printed once across the three surfaces repeats in each 9 mm column.** The table spans only a value equal in every column, so the long joint line appears three times (question 3).
- **SensiTerre's `collected.json`** was corrected after re-reading the rendered page, with a dated note, as wave 8 did for its eight rows.
- **Glam Luxe's 6 mm staining cell is left unknown.** The answer names the 9 mm values, and splitting Glam Luxe's 6 mm column would change its whole table (question 1).
- **The Greek words.**
  - «Απλό MDF», «Βραδύκαυστο MDF», «Ανθυγρό MDF», «MDF με μαύρο πυρήνα», «Κόντρα πλακέ», «Μη υφασμένο ύφασμα», «Ανασυνθεμένος καπλαμάς ξύλου», «Φυσικός καπλαμάς ξύλου», «Μπαμπού», «Ακατέργαστο MDF», «Φινίρισμα μελαμίνης».
  - «Νιπτήρας εκτός κέντρου / στο κέντρο», «Διπλός νιπτήρας», «με κανάλι», «Επιφάνεια με ποδιά», «(Επιφάνεια) Με κλειστά πλαϊνά», «Μεταξύ τοίχων», «Αριστερή εκδοχή», «Ηλεκτρική τροφοδοσία», «Όχι».
  - Street's «our samples» is translated «τα δείγματα του κατασκευαστή». «Our» is Antonio Lupi's, and «μας» would read as Afoi Deli's.
- **Kept as printed:** NAF, CARB2, MDF and (NWF) as classes and names; DC 12V; Moodlight, the maker's name for its material.
- **No term was left untranslated for lack of certainty.** The ones I hold least certain are in question 4.
- **Phrases are listed whole,** so that no other record's table changes. «NO» is the one short form: the only other table that prints it, Pierre Vive's «NO DAMAGE», gives that value whole in its glossary.
- **The placeholder rule** is in `content:check` and the API, not in the loader. It reuses the rule name `gate-placeholder`, already the API's for this refusal, so no closed list changed.

## 5. Questions for the owner

1. **Glam Luxe's 6 mm staining.** Its 6 mm page prints «Class 4» across GLOSSY and MATTE SILK and «Class 5» for MATTE LEATHER. The cell is unknown, so Glam Luxe cannot be published.
   - (a) The same rule as SensiTerre: three 6 mm columns (GLOSSY, MATTE SILK, MATTE LEATHER), read from the rendered page. **Recommended.**
   - (b) One 6 mm cell naming the surfaces: «Class 4 (GLOSSY, MATTE SILK) · Class 5 (MATTE LEATHER)».
   - (c) Keep it unknown.
2. **SensiTerre's 8,5 mm column shows «± 0.15%», «± 0.10%», «± 0.20%».** The rendered page 2 and its text layer print «± 0,15%», «± 0,10%», «± 0,20%»; the collector misread them.
   - (a) Correct them to the print through the sidecar's technical `fixes`. **Recommended:** his rule, figures exactly as printed.
   - (b) Leave them.
3. **The 9 mm values printed once across three surfaces now repeat in each column**, the joint line three times.
   - (a) Keep. **Recommended:** each surface's value is stated, as he asked.
   - (b) Have the template span the three 9 mm columns for such rows. This is a new piece for the Pages track.
4. **The new Greek words** (section 4).
   - (a) As written. **Recommended.**
   - (b) Corrections. The likeliest alternatives:
     - «Κοινό MDF» for «STANDARD MDF»;
     - «Μαύρο MDF» for «BLACK-CORE MDF»;
     - «Σε εσοχή» for «WITHIN WALLS» (the Italian «IN NICCHIA»);
     - «Επιφάνεια με πλάτη» for «TOP WITH BACKSPLASH».
5. **Faces & Figures' `unknown`** still says it is filed under no look «until the owner says whether «Διακοσμητικά» fits it».
   - (a) Write his «No» into that sentence at the next digest of Mutina. **Recommended.** A visitor does not see it.
   - (b) Leave it.

## 6. Found outside my task

- **SensiTerre's 8,5 mm decimal points:** question 2.
- **Glam Luxe's technical values join the sheet's two columns into one cell.** For example «≥ 0,5% Average value 0,08%» and «≥ 700 Average value 1350 N»: the sheet prints the standard's requirement and the test result in separate columns. The collected text layer runs them together, and the page shows the requirement as part of the result.
- **Glam Luxe's table lacks the rows its sheets print per surface:** friction, ramps, pendulum, high acids, and the 9 mm low acids. They were never collected; its `unknown` says so.
- **Faces & Figures' stale `unknown` sentence:** question 5.
- **`docs/agent-api.md` (lines 115–117)** says the API and the seed test refuse a placeholder record. `content:check` now does too. I left it to its owner.
- **`tests/e2e/english.spec.ts`'s overflow test** visits every English page within one 30 s test. It timed out once on this loaded machine and passed alone in 19.6 s.

## 7. For `DECISIONS.md`

### The records: the owner's answers of 2026-11-23 (round 17, wave 9, Records)

Branch `round-17/w9-records`, five commits.

- **Florim's 15 cells** («Show blank cells as empty, give the 9 mm values a column per surface, and ask Florim about «140 N/mm3»»). Read on SensiTerre's rendered sheet.
  - Eight cells whose page prints no such row are blanks, shown empty.
  - The 9 mm page has one column per surface (MATTE, CANNETÉ, GRIP): a value printed across them stands in each, and CANNETÉ's «-» as printed. `collected.json` lists the columns such a value is printed across.
  - The 20 mm deep abrasion stays unknown, a question for Florim.
  - Glam Luxe's 6 mm staining, printed per surface on its 6 mm page, is not a 9 mm value; it stays unknown pending his word (`1c9bb5c`).
- **SMILE 120** («Keep the product on the site without the code»). Kept as built. Its record says the code is left out because Zebis's sources print 9003 and 9005, by his word (`6507fa8`).
- **4Design** («Greek words here too»). The seven lines' substrates and finish types read in Greek on Greek pages, through the site's word list. Each word's proof is in the maker's bilingual sheets; NAF, CARB2, MDF and (NWF) stay as printed (`bc1b702`).
- **Street** («Greek words through the same list, as in the technical tables»). The configurations' type, fitting, version, power, material and overflow read in Greek on the Greek page. Codes and figures stay as printed; the English page and `collected.json` are unchanged (`5108e2f`).
- **Placeholder records** («Yes»). `npm run content:check` refuses one at both stages. The rule is `lib/content/integrity/placeholder-records.ts`, read by the agent API's refusal and by the seed test (`806a3c1`).
- Faces & Figures stays out of «Διακοσμητικά» («No»): nothing built. Kronos Crush, Giant and Kore and Opificio Beat are left: their files are missing.
- **What stops publication:** 13 problems, down from 26.
  - Florim's 20 mm cell.
  - Glam Luxe's 6 mm cell (his decision).
  - Eight flagged records: Cielo, Decor Walther, four of Inda, Treemme, Zucchetti.
  - His showroom and site texts.
- **Checked:**
  - lint, typecheck, the unit suite with coverage (404 files, 5,451 tests, every threshold), `content:check`, `ds:verify`, build, `verify` 4 of 4;
  - the Chrome specs with tables (145 passed; one 30 s timeout under load, which passed when run again);
  - every folder digested again (only the records these answers concern changed);
  - 865 resolved views (only SensiTerre's, the 4Design Greek and Street's Greek views changed, and only as answered);
  - the pages at 390 and 1440 px in both languages.
- **Not checked:** the whole Chrome suite, Firefox, WebKit, the production stage in a browser, a native reader of the Greek words.
- **Open for him:**
  - Glam Luxe's 6 mm cell;
  - SensiTerre's three 8,5 mm values printed with a comma and shown with a point;
  - the repeated 9 mm values;
  - the new Greek words;
  - Faces & Figures' `unknown` sentence.
