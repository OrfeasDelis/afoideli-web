# Round 17, wave 5, the downloaded files: Records D (Original Parquet Impregnati, Euval Matheria)

Branch `round-17/w5e-woodstone` in `/home/claude/wt/w5-woodstone`, three commits on `5d9b9b8`, nothing pushed. No status
became `published`. Not touched: `CLAUDE.md`, `DECISIONS.md`, the taxonomy, `nav.ts`, the family field lists, vendor and
generated files. Scripts are outside the repository in `/home/claude/round17/tools-w5e-woodstone/`; renders in `/tmp/w5e-woodstone/`.

## 1. What I did

| Commit | What |
|---|---|
| `b1c25b6` | fix: a size row's printed name leads its size instead of becoming a row label (digest, `range.ts`) |
| `cf743c1` | feat: Original Parquet Impregnati digested from its downloaded files |
| `69762e8` | feat: Euval Matheria digested from its downloaded files |

### 1.1 The two shared-code changes (for the merge)

- **`scripts/lib/digest/range.ts` (`b1c25b6`).** Before: a size row with a printed `name` got `label: name`. A row's
  `label` must be a badge of the record's `formatLegend` (SITE_PLAN.md 2.8, integrity rule 3, `lib/content/integrity/keys.ts`),
  so `content:check` refused Impregnati's first real record (seven problems). That digest feature (commit `7363bfa`) had
  only been dry-run, so the clash never showed. Now: the row has no label, and its `format` is `"<name>: <size>"`
  («DOGHE TOSCANE 190: width 190 mm. – length 1.900 mm**»). The size key fact (`sizeFact`) still lists the sizes without
  names. Only rows whose collected `name` is set change; **no other collection in the repository has named size rows**
  (checked across every `collected.json`), so the other agents' records are unaffected. The comment on `name` in
  `scripts/lib/digest/schemas.ts` says the same. Test: `tests/scripts/digest/digest-collection.test.ts` (the named-row
  test rewritten, one new test for the key fact), written first and seen failing.
- **`scraping/EUVAL/brand.json` (`69762e8`).** Two sentences only, both about values that waited for the rendered page:
  the specification source's `page` now says «Producer EurAgglo s.r.l. - EUVAL® terrazzo» was seen on page 2 (no longer
  «to be checked»); the 1974 sentence in `unknown` now cites the catalogue's PDF page 9 (seen) and says it dates the
  concept of EUVAL® terrazzo, not the company, so the summary states no year. Name, slug, summary, rights unchanged.
  `content/brands/euval.json` and `content/brands/original-parquet.json` are new: the digest writes a brand record when
  none exists.

### 1.2 Original Parquet Impregnati

**Arrived:** all 27 files (24 pictures, 3 PDFs), every checksum matching `results.jsonl`. Pixel sizes measured from the
files agree with `collected.json` (slats 1000×227; rooms 900×1200, 901×1200, Cognac 1000×1333, Milano Eleganza 742×994;
opener 1400×388; symbols 782×134; formats drawing 1800×2341; grading 1000×838; grade floors 400×908).

**Viewed and tied:**
- The nine colour pictures are close-ups of an oak surface filling the 1000×227 frame, grain lengthwise, no edge or joint;
  each shows the tone its caption names. They stay the swatches. **Milano Eleganza's** («JumboSpina_milanoeleganza»),
  checked at 2×: straight grain, no herringbone. The tie stays.
- The nine room photographs show a plank floor from above with objects on it, each in its captioned tone.
- **The opener is a detail of the Noce Miele photograph** (same amphora and floor): template match 0.895 at 63 % scale,
  against 0.28–0.55 for the others, confirmed by eye. The page now shows the whole Noce Miele photograph as hero (framed
  on floor and amphora) and card; the strip is left out so the stage does not show one photograph twice. Alt texts
  rewritten from what is seen.
- **Symbols picture**, read on the picture (the collector had OCR only): French indoor-air label A+; «adatto a
  riscaldamento a pavimento»; E1 HCHO; «Cfl-s1 … a richiesta»; «resistenza agli agenti chimici a richiesta»; FSC®
  C106780; PEFC/18-31-932; «normativa 11622-1» (no class marked). Three became facts (underfloor heating, E1, A+); the
  rest is named in `unknown`.
- Not used (brand-wide): formats drawing, grading table, two grade floors.

**What the rendered pages corrected** (`impregnati.pdf`, 9 pages at 100 and 300 dpi plus its text layer; `sinottica.pdf`
rendered where it shows Impregnati's formats):
- **The sheet prints an article code for every colour, format and grade: 162** (e.g. «SD/RO/2/SX» Superdoghe 260, Noce
  Miele, Standard Prime; «…/RX» Select Rustico). Earlier files said «no code». Recorded in `collected.json`
  (`sizes[].sheetCodes`). **Five break the sheet's own pattern** (Milano Eleganza: Spina Francese prints SPUN…, Spina
  Ungherese prints SPFR…; Noce Scuro: Tre Formati «TR/RO/EU/SX» beside «TR/RO/U/RX»), recorded as `irregular`.
  **Not shown**: a size row holds one code per colour, Impregnati has two (per grade). A key fact «Κωδικοί: ανά χρώμα,
  μέγεθος και ποιότητα, στις τεχνικές προδιαγραφές» says where they are.
- **The boxed figures (54–73)** beside each code have no heading and are the same for every colour: not beyond doubt,
  may be prices. Not recorded, not shown.
- First colour: the sheet prints «NOCE MIELE» (page 1); only the English slat caption says «Tinto».
- Footnote: «* nominale ± 0,5 mm.» on every page (parser: «** nominale 0,5 mm.*»). «Doghe Toscane» everywhere (parser's
  «Toscano»/Cyrillic «е» were its own).
- **Withheld formats:** the sheet (9 pages), the synoptic sheet and the formats drawing shown on the English Formats page
  all print **Jumbo Spina 38°**; sheet and synoptic print **Superdoghe 260 length 1.900/2.200**. Only the English pages'
  text says 45° and 2.200. Both stay withheld; their notes name every source.
- No finish is printed anywhere seen; the 2026 catalogue (>50 MB) is not on this machine.

**Record** `content/collections/original-parquet-impregnati.json`: 9 colours with slat swatches, group «Χρώματα/Colours»;
7 format rows (2 withheld); thickness as printed («mm. 15 (nobile 4 mm.)*» and without *); legend «*», «**»; 5 facts;
3 key facts (sizes, species, codes); 2 downloads (on request); 0 products; 10 pictures in
`public/media/original-parquet/impregnati/` (rights cleared under the owner's statement); 10 `unknown`; 0 flags.

### 1.3 Euval Matheria

**Arrived:** all 40 files (24 pictures, 16 PDFs), checksums matching. Measured: **the six 82.xx cards are 2200×2200**,
not 1800×1800 as collected (the collector took the srcset's largest size); corrected, otherwise the digest refuses.

**Viewed and tied:** the nine cards are square close-ups of each colour, matching each page's description; they stay the
swatches with their codes. The nine colour-page photographs each show the colour's slab standing in Euval's factory hall;
the three 83.xx stills show a sample with other materials; three general drawings. **No opening photograph exists**: the
collection page has a title, a subtitle, one sentence and the nine cards. The record's hero and card are now the **KOREN
still life** (sample with a woven fabric, brown stone and leaf), not the slab-in-the-factory photograph; it is not
promoted to anything else, and `unknown` says so.

**What the rendered pages corrected** (nine sheets rendered and compared with their text layers; specification pages
1, 2, 4; catalogue PDF pages 9, 29, 38):
- **All 54 rows (6 × 9) agree** in value, norm and required value. Units now as printed: «N/mm²», «cm³/ 50 cm²»,
  «kg/m³» (45 cells). The two required-value cells the sheets print empty now show empty (`technical.blanks`).
- **R10 surface:** the specification (p. 2) and the catalogue (p. 38) print «honed R10» and «polished» with no class, as
  the Slabs page; only the technical-specifications web page prints «polished R10». Still a disagreement; Euval's
  general surfaces and sizes stay off (`brandWide`), the conflict in `unknown`.
- Catalogue p. 29 shows only the six 82.xx colours (the 83.xx are later).

**Record** `content/collections/euval-matheria.json`: 9 colours (code as note, swatch), group «Χρώματα/Colours»; technical
table 6 rows × 10 columns (required value + one per colour); 11 downloads on request; use floor; 1 fact; no sizes,
thicknesses or surfaces; 10 pictures in `public/media/euval/matheria/`; 7 `unknown`; 0 flags.

## 2. How I checked it

- `npm run lint`: exit 0. `npm run typecheck`: exit 0. `npm run content:check`: 274 files, no problems.
- `npm run build`: exit 0 (4 «Dynamic filesystem access» warnings, the same as earlier builds).
- Whole unit suite: first run 290 files, 4485 passed, 1 failed (`tests/prototype/brands.test.ts`: the two brands now have
  pages), 8 skipped. Fixed; the affected tests pass alone (10 files, 187 tests). Final whole run after the commits: see §8.
- Chrome suite (chromium + controls, my own config, run once before the stop): 377 passed, 2 skipped. Per the
  orchestrator, not rerun.
- Screenshots from the production server on 3400 (scrolled, every picture waited for; all 200, no broken picture):
  both collections, Greek and English, 1440 and 390; Matheria's technical table opened (el 1440, en 390); both brand pages
  and both category pages at 1440. In `/home/claude/round17/shots/w5e-woodstone/`. Server stopped by PID after matching
  `/proc/<pid>/cwd`; ports 3400–3402 closed.

## 3. The pages today, and what the designer needs

Both fall on the **standard collection layout** (`familyOf`: no family entry for `parquet` or `natural-materials`): head
with one photograph, range, sizes, files, enquiry band.

**Impregnati** (needs a parquet layout):
- **Slat pictures**: 1000×227 strips shown as 1:1 chips (the middle of each). A slat-shaped swatch, or the colour's room
  photograph (nine, 3:4), would show the wood; the record has one picture per colour today.
- **Long named-format table**: seven rows «NAME: size in English words». The column heading says «Μέγεθος (cm)» though
  sizes are mm; the thickness badge is set in capitals («MM. 15 (NOBILE 4 MM.)»); at 390 the thickness column scrolls out
  of view; the legend lists «— δεν διατίθεται» though nothing is unavailable; the «Μεγέθη» key fact repeats all seven.
- **Grades and 162 codes** have no place (a third axis: grade).
- The 3:4 photograph is cut to the head's 3:2 frame.

**Matheria** (needs a natural-materials layout):
- **A page without an opener**: one square still in a 3:2 frame. Per colour there are a slab-in-factory photograph and
  (83.xx) a still if a layout wants one per colour.
- **Norm table of nine colour columns**: at 1440 five colour columns show, the rest scroll; at 390 the colours begin
  off-screen; «R9 - R10 - R11» wraps. «Value required» stays English on Greek pages; the specific gravity row's blank
  norm shows «[PLACEHOLDER]».
- **Eleven download cards**, nine one-per-colour sheets: a long column at 390; tie each sheet to its colour.
- The note «Μεγέθη και κωδικοί δεν δίνονται» means article codes while the range shows colour codes.

**Brand pages** now come from the new brand records; Euval's has its logo, Original Parquet's none (light-only on its site).

## 4. Not verified

- Chrome suite after the final commits (the orchestrator runs it on the merged branch); Firefox and WebKit: not run.
- The FILA, Möller, laying, care and Voci-di-capitolato PDFs were glanced at (first page) and checked to name no Matheria
  colour; not read. The care manual and synoptic sheet were read only for what concerns Impregnati.
- Original Parquet's 2026 catalogue: not on this machine. Euval's German and Italian colour pages: not read.
- Greek copy remains translated and marked for the owner's review.

## 5. Choices I made on the owner's behalf

1. Impregnati: the whole Noce Miele photograph as hero and card; the opener strip (a detail of it) left out.
2. Matheria: the KOREN still as hero and card instead of the factory slab.
3. Options group «Χρώματα / Colours» for both (the makers' word), so the range is not headed «Φινιρίσματα».
4. Impregnati's 162 codes recorded but not shown; a key fact points to the sheet.
5. Three facts from the symbols picture; on-request marks, FSC/PEFC and UNI 11622-1 left off.
6. Matheria's units with printed superscripts; blank cells shown blank.
7. A format's printed name before its size (the digest fix).
8. Both Impregnati formats still withheld, although four maker sources now agree against its English pages.

## 6. Questions for the owner

1. **Jumbo Spina 38° or 45°; Superdoghe 260 length.** (a) Follow the technical sheet now (38°, 1.900/2.200) and tell
   Original Parquet about its English pages; (b) keep both withheld until it answers; (c) ask, decide on the answer.
   **Recommendation: (a)**: the sheet is the maker's specification and carries the codes.
2. **Impregnati's codes by grade.** (a) Add a grade to the record so each colour × format × grade shows its code;
   (b) a per-format code table built by the designer; (c) keep pointing to the sheet. **Recommendation: (a), (c)
   meanwhile**; ask Original Parquet about the five irregular codes first.
3. **The boxed figures beside the codes** look like prices per grade. **Recommendation:** treat them as prices, never shown.
4. **Original Parquet's logo**: light-only on the site, but the sheet prints a dark lockup. (a) Ask for a file; (b) cut
   it from the sheet unchanged; (c) keep the name written. **Recommendation: (a), (c) meanwhile.**
5. **Impregnati's on-request marks (Cfl-s1, chemical resistance) and FSC or PEFC.** **Recommendation:** off until
   Original Parquet says on what terms.
6. **Matheria's «polished» slip class and Euval's general sizes** (open since w5-records). **Recommendation:** ask Euval;
   keep them off meanwhile.

## 7. Found outside my task

- `scraping/schemas/categories.json`, parquet `evidence`, says Impregnati prints no code and no underfloor heating; both
  are now known to be printed. Not changed (shared file); correct at the regeneration.
- Technical table column headings are not translated («Value required» in English on Greek pages: Matheria, Emisferi, DIN).
- A norm printed blank shows «[PLACEHOLDER]»; `technical.blanks` covers value cells only.
- The format matrix's first column is always «Μέγεθος (cm)»; its legend always lists «— δεν διατίθεται».

## 8. Tests changed outside my files, and the final run

- `tests/prototype/collections-index.test.tsx`: `euval-matheria` under natural-materials (after SensiTerre),
  `original-parquet-impregnati` under parquet (after Poetica); facet labels add «Φυσικά υλικά»/«Natural materials» and
  «Παρκέ»/«Parquet» in the index's order.
- `tests/prototype/brands.test.ts`: `WITH_PAGE` adds `original-parquet` and `euval`.
- `tests/scripts/digest/digest-collection.test.ts`: the named-row tests.
- `tests/prototype/brand-list.test.tsx`: no change needed (both brands are among the owner's seventeen).
- No message keys added.

Final whole unit suite: 290 files, 4486 passed, 8 skipped, 0 failed (on the committed branch at 69762e8).

## 9. For `DECISIONS.md`

**Wave 5, the downloaded files, Records D (`b1c25b6`, `cf743c1`, `69762e8`).** Original Parquet Impregnati and Euval
Matheria are digested from their downloaded files; every picture was viewed and every sheet read on its rendered pages.
Impregnati's sheet prints an article code per colour, format and grade (162, five irregular); the record has no place
for a grade, so they stay in `collected.json` and a key fact says where they are printed; the unlabelled figures beside
them are not recorded. The sheet, the synoptic sheet and the formats drawing side with the Italian page on Jumbo Spina
38° and Superdoghe 1.900/2.200; both formats stay withheld until the owner or Original Parquet decides. Impregnati's
opener is a detail of its Noce Miele photograph, which the page shows whole; the symbols picture gives three facts
(underfloor heating, E1, indoor-air A+). Matheria's nine sheets agree with the collected values in all 54 rows, now with
their printed superscripts; the collection has no opening photograph and the page shows the KOREN still life. A size
row's printed name now leads its size instead of becoming a row label (rule 3).
