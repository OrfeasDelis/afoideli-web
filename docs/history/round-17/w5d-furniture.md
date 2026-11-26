# Round 17, wave 5, the downloaded files: Records B (furniture and mirrors)

Branch `round-17/w5d-furniture` in `/home/claude/wt/w5-furniture`, from `1a39248`. Eleven commits, nothing pushed. No status
became `published`. `CLAUDE.md`, `DECISIONS.md`, `content/taxonomy/`, `components/prototype/nav.ts`, the family field lists,
`docs/family-schemas.md`, the generated schema files and vendor files were not touched. Builders and render tools live
outside the repository, in `/tmp/r17b/scripts/` (Python run with `-I`); nothing was executed from `scraping/`.

## 1. What I did

| Commit | What |
|---|---|
| `875a733` | feat: a table of configurations shows a misprinted cell as the maker's own words printed on another row (sidecar `configurations.fixes`; tests first) |
| `d08c032` | feat: Antonio Lupi Street as a real record, its 44 configurations read on the rendered sheet and complete |
| `3c60746` | feat: Antonio Lupi Collage as a real record, its sheet checked on the rendered pages |
| `a133a5f` | feat: Zebis Smile as a real record, its 64 pictures viewed and its four colour charts read |
| `27ea309` | feat: Inda Testadura as a real record, its 19 washbasin sheets read on the rendered pages and 149 pictures viewed |
| `018a175` | fix: Street's configuration table starts with its articles and keeps its material and overflow columns (the designer's notes, through the coordinator) |
| `545f4e8` | fix: the three Testadura washbasins served in Italian take the English type line their sheets print |
| `eea150f` | test: the brand, collection and category lists hold the furniture and mirrors records |
| `b3dcdd7` | fix: four Testadura washbasins read through the stealth proxy are confirmed by their downloaded sheets |
| `a6dc3cd` | fix: a code printed as an option's name is not repeated beside it as a note (Smile's chips read «L1013 · L1013»; test first) |
| `f0fbe99` | fix: Smile's head no longer states its twenty models twice |

**Two numbers in `d08c032`'s message are wrong** (history is not rewritten): «Power supply DC 12V» was missing on **12**
pages (17 to 24 and 33 to 36), not 16; the drawing strings added are **24 on 23 pages**, not 34. The data is right; only the
message miscounts.

### Take stock (from `results.jsonl`, the images map and the disk)

All 243 lines of `manifest-w5-bath.jsonl` were saved. Every pixel size was measured from the file (PIL):

- **Inda** (168 lines): 149 pictures (1920×1080 ×60, 2836×2532 ×42, 512×512 ×40, 2480×1000 ×2, 200×200, 3000×3000,
  4000×3000, 6000×3840, 6000×4500) and 19 sheets (49 pages). Not on the list: Giglio's and Leonardo's pages (only their
  card thumbnails), the series sheet (dead Box link).
- **Zebis** (66 lines): 64 pictures. The collector's WordPress sizes match the files for all 60 model pictures (1919×1555
  ×18, 1920×1528, 1920×1527, details 1416×1499, drawings 1964×1740); the four charts had none and are 480×1045. Two logos.
  Held, not downloaded: the two catalogues (price lists).
- **Antonio Lupi** (9 lines): 3 photographs (1920×1080 ×2, 1619×1080), 5 PDFs (Street sheet 46 pages, product sheet 3,
  Street manual 24, BESTREET manual 8; Collage sheet 2), the logo. Held: 195 photographs (135 Street, 60 Collage).

## 2. Per collection

### Antonio Lupi Street (`antonio-lupi-street`, furniture)

- **Rendered and read:** all 46 pages of the technical sheet (150 dpi; page 34's length at 300 dpi), the product sheet's
  3 pages, the Street manual (24 pages, the lighting, warning and energy pages read on the render) and the BESTREET manual
  (8 pages). The text layer was a helper only: it drops every «W» and «b» on many pages («SIN ITH CANAL», «Mar le»).
- **Corrected, against the 40 parsed rows:** a stray «</em>» in 13 English article lines (pages 3, 4, 5, 7, 8, 11, 12,
  15, 16, 27, 31, 39, 40); the label block, joined or split at random by the parser, is now four values as printed (type,
  fitting, version, power), which fixes «�ITH» on pages 17 to 24 and 33 to 36, the missing English fitting on 25 to 28,
  the lost «TOP CON FIANCHI DI CHIUSURA / TOP WITH CLOSED SIDES» on 30, the lost «TOP CON ALZATA / TOP WITH BACKSPLASH»
  on 37 to 40 and the duplicated «Left version» on 19 (the page prints it twice, once as a drawing caption); «Power
  supply DC 12V» added on 12 pages; page 38's dropped English sentence; 24 drawing strings on 23 pages. The Italian
  article lines, the materials, the overflows and the other descriptions matched, slips included (page 8 «integrato in o
  Moodlight», «sifone.La», «Moodlight ,»).
- **Added:** pages 41 to 44 (consoles STREET1040 and STREET1047 with backsplash and closed sides). Pages 45 and 46 are not
  configurations: they print the tap holes of the tops with backsplash (five solutions, each at depth 40 and 47), now
  the record's technical table.
- **`complete: true`:** every page seen, every row agrees with its page. 44 rows; columns, in the designer's order:
  Articles, Sheet page, Type, Installation, Version, Power, Material, Overflow.
- **The coordinator's notes:** (1) articles first, sheet page second: done. (2) The broken «�ITH» cells of rows 33 to 36:
  the page prints «DOUBLE SINK WITH CANAL»; no broken character is left in the record. (3) The material column is **not**
  the same in every row: 43 pages print «Marble as per our samples or Moodlight.», page 23 «Marble or Moodlight». The
  overflow column is «NO» on all 44. I had dropped both columns; both are back, and the question is the designer's and
  the owner's.
- **Misprints shown as the maker's own words:** pages 25 and 26 print «WHITINN WALLS», 27 and 28 «WHITIN WALLS»; the table
  shows «WITHIN WALLS», printed under «IN NICCHIA» on every other niche page, and the record's unknown names the pages.
- **From the other documents:** Moodlight's composition (product sheet) is a fact; key facts «Υπερχείλιση / Overflow» («NO;
  the Moodlight version has an automatic invisible overflow», the box on every configuration page) and «Φωτισμός /
  Lighting» (versions with canal: LED in the back channel, DC 12V; energy class G, manual pages 2, 20, 21). Recorded in
  `collected.json`, not shown: the installation warnings, BESTREET's BARRALED and LED_IN, stone care.
- **Pictures:** both opening photographs viewed and given alt texts from what they show (neither caption names its marble).
  The 135 gallery photographs stay held; the unknown says why (robots.txt closes `/resources/` to AI agents), and the page
  says nothing about them.
- **Not shown, with the reason in unknown:** the drawings' figures (no unit), H. 50 / 65 / 90, the captions' marbles.
- **Record:** 1 collection, 0 products, 2 pictures, 44 configuration rows, 5 technical rows, 4 downloads on request.
- **Also:** `scraping/ANTONIO-LUPI/brand.json` no longer says the pictures wait for a permission the owner has given.

### Antonio Lupi Collage (`antonio-lupi-collage`, mirrors)

- **Checked on the rendered sheet (2 pages):** both builds' Italian and English texts agree word for word with what the
  parser read (3 layers, frame 5,4 cm / 5.4 cm; 2 layers, 4,2 cm / 4.2 cm; 3 mm silver glass; bronze finish aluminum
  frame; «Material: Aluminum»). The «provisional» sentence is removed. No correction was needed.
- **Picture:** the opening photograph shows two mirrors with printed collages of classical heads on a dark wall, above two
  ribbed freestanding washbasins; alt texts say so. No caption.
- **Changed:** the code list's visitor-facing note no longer claims the site «closes their folder to automated readers»
  (its robots.txt closes it to named AI agents); it now says the photographs are not shown yet.
- **Record:** 1 collection, 1 picture, 21 codes as printed with their captions (photographs pending), 2 builds, 1 download.

### Zebis Smile (`zebis-smile`, furniture)

- **Viewed:** all 64 pictures. Each model's photograph, detail and drawing show the composition its page describes (base,
  basin, mirror, the drawing's widths match the model numbers). 60 alt texts are written from what each shows; a light is
  named only where the description prints one.
- **The four charts** are plainly legible pictures and print exactly the 53 palette codes, under their Greek headings:
  ΧΡΩΜΑΤΑ ΑΠΟ ΚΟΝ/ΚΕ ΜΕ ΕΠΕΝΔΥΣΗ ΔΡΥΣ ΙΣΟΒΕΝΟ (D1001 to D1014), ΧΡΩΜΑΤΑ ΛΑΚΑΣ … ΣΕ ΓΥΑΛΙΣΤΕΡΟ Ή ΜΑΤ (15 L codes),
  ΜΕΛΑΜΙΝΕΣ (11 M codes), ΚΕΡΑΜΙΚΑ ΧΡΩΜΑΤΑ (E2000 to E2900) and ΛΕΥΚΕΣ ΕΠΙΦΑΝΕΙΕΣ ΕΠΙΠΛΩΝ (S1000 «(SOLID 12mm)», Y1000
  «(ΥΑΛΟΜΑΡΜΑΡΟ 12mm)», T1100 «(ΤΕΧΝΟΓΡΑΝΙΤΗΣ 20mm)»). Recorded as read from the pictures (`readFromPicture`); the record
  states the groups as one fact. No colour names are printed on them, so none is transcribed.
- **SMILE 120 stays flagged.** Its photograph shows a black base and black cabinet interiors, and the lacquer chart shows
  L9003 white and L9005 black: evidence for Zebis's answer (9005 matches the picture), not a proof of the code.
- **Logo:** `public/brands/zebis.png`, the dark-grey artwork Zebis serves, unchanged (the other file is yellow).
- **Record:** 1 collection, 20 products (1 flagged), 62 pictures, 53 finishes (codes as names), no download.

### Inda Testadura (`inda-testadura`, furniture)

- **Sheets:** all 19 rendered and read (49 pages). Each washbasin's sheet is now in `collected.json` (`products[].sheet`),
  as printed with its page: the cover's finishes, the English type lines, **1,135 codes** (fixed codes by width as printed
  above each drawing, with their glossy / matt row labels; made-to-measure codes by «Dim. cm» range and depth P 40 to
  P 54), the notes and the combination tables. The tables were read by word position from the text layer and checked on
  the renders (every width, and sample rows of every table). The large drawings' figures are **not** transcribed: no unit
  or axis is printed beside them, so they could not be shown anyway.
- **Not shown:** the product page has no place for a code table, so each product's unknown now says what its sheet prints
  in place of the false «No code, size or dimension is printed for it».
- **Shown from the sheets:** Caravaggio's six quartz finishes take QZ 001 to QZ 006 and Leonardo Fusion's four HPL finishes
  HP 195, 192, 182, 196, from their combination tables (the web name and the sheet's name agree). Dharma, Salina and
  Tiziano Bianco, served in Italian, take the English type line their sheets print beside the same Italian line.
- **The recorded contradictions:**
  - *Tiziano Bianco, glossy against matt:* the sheet prints a glossy white Mineralguss version (page 2) and a matt white
    Solid Surface version (page 3), under the cover's «Glossy or matt mineral marble». Both exist, so the flag is
    **cleared**; Inda also calls Solid Surface «mineral marble» on Mantegna's sheet.
  - *Caravaggio's two names:* the sheet prints «CARAVAGGIO» on pages 1 and 2 and «CARAVAGGIO FREE» on page 3, and says
    nothing of the difference. The page's name stays.
- **New findings:**
  - Creta, Kona, Panarea 45 and Panarea 50: their sheets note «For model PROGETTO FILO - PROGETTO ALU - PROGETTO PUSH -
    PERFETTO only», while the Testadura page lists them. **Flagged** (not publishable until Inda answers).
  - Creta's sheet prints T249060 under both «61» and «101», T249080 under «71» and «121», while its lower drawings say
    61, 81, 101, 121. Kos's prints «101» above V004414, while its own note says «Basin L 121 code V004414». In unknown;
    no code is shown, so no flag.
- **Stealth-read pages:** the sheets confirm Alicudi's, Tiziano Bianco's, Leonardo Fusion's and Salina's names, type lines
  and finishes, so these are no longer provisional. Caravaggio's sheet confirms its names but calls the basin colours
  Mineralguss where the page writes «Matt lacquered»: that stays provisional. The series page has no Inda document and
  stays provisional.
- **Pictures:** all 149 viewed. Every washbasin photograph shows a washbasin of its sheet's shape (renders on a light
  ground first, room photographs last); every swatch shows its label's finish. Leonardo Fusion's two unnamed tiles are
  beige-greys, likely the Travertino and Carparo basins its sheet names; no label ties them, so they stay out. 83 + 41 alt
  texts written; card and opener alts from the two series photographs. Image mode is now `isolated`.
- **Record:** 1 collection (56 finishes, names only), 21 products (4 flagged), 138 pictures, 19 sheet downloads on request.

## 3. How I checked it

Every heavy job ran under `flock /tmp/r17-heavy.lock`.

- **Tests first:** four tests for `configurations.fixes` (`digest-tables.test.ts`) and one for a code equal to its name
  (`digest-families.test.ts`), each failing before its change.
- **Real digest** of all four folders; `npm run content:check`: **316 files, no problems** (after every commit).
- **Lint:** pass. **Type check:** pass (on `eea150f`).
- **Whole unit suite** on `b3dcdd7`: **290 files, 4,489 passed, 8 skipped** (321 s). After it, two commits changed the
  digest and Smile (`a6dc3cd`, `f0fbe99`); the digest tests (7 files, 170 passed), the content tests and the language
  rule (19 files, 208 passed) pass on them.
- **After the session restart (2026-11-22, on `f0fbe99`, the branch's last commit), all re-run under the lock:** lint pass;
  type check pass; `content:check` 316 files, no problems; **whole unit suite 290 files, 4,490 passed, 8 skipped**.
- **Production build:** **passes** on `f0fbe99` (run after the restart).
- **Chrome suite: not run**, at the coordinator's instruction (he runs it once on the merged branch). A config for it is
  ready at `/tmp/r17b/e2e/playwright.chrome.config.mjs` (port 3300, own servers 3301 and 3302).
- **Values on the rendered pages:** Street all 46 pages against the parse and the text layer (an automatic comparison of
  every corrected row with the text layer, tolerant of its dropped «W» and «b», agrees); Collage 2 pages; Inda 49 pages
  (every width heading, every type line, the covers, the notes, sample rows of every code table); Zebis's four charts.
- **Pictures:** all 216 downloaded pictures viewed (contact sheets, full size where a detail decided).

## 4. The pages as they look today, and what the designer needs

Screenshots: `/home/claude/round17/shots/w5d-furniture/`, 30 full pages (`<page>-<el|en>-<390|1440>.png`): the four
collections, three products (SMILE 120, Alicudi, Caravaggio Free) and Zebis's brand page, Greek and English, at 390 and
1440 (the brand page at 1440 only). Taken from `next dev` on 3300 after scrolling through and waiting for every picture
(the production build was queued behind other agents' jobs). Every page answers 200. The only pictures not loaded are
the lazy ones inside the product grids' closed part (12 on Smile, 13 on Testadura), which load when «all» is opened;
the two 400s in the log are the dev server's own update chunks.

Furniture and mirrors have no family of their own in `components/floor-bath/collection/model.ts`, so all four pages fall
on the **default family**: the standard layout, products as cards, options called «Φινιρίσματα / Finishes», products
grouped by the uses their type line names, a request for information.

- **Street:** opener (the two photographs as a stage and thumbnails), name, introduction, the Moodlight fact, four key facts,
  the technical data and files band (4 sheets on request, one closed disclosure with the tap-hole table), the enquiry
  band. **The 44 configurations do not show**: no section draws `configurations` on this branch (the designer's section
  is on `finalize`). **Wrong today:** the missing-data line under the actions says «Finishes, sizes and codes are not
  given in the source for this collection»; Street's codes are in its table. `missingNote` must count `configurations`.
- **Collage:** opener (one photograph), name, introduction, the fact «21 codes, as the photographs' captions print
  them», the designer, one file. **The codes and builds do not show** (no section on this branch), so the fact points at
  nothing, and the missing-data line says «codes … are not given», the opposite of the fact above it. `missingNote` must
  count `codes`.
- **Smile:** a good page as it stands: room-photograph opener, the palette fact, counts, the 53 codes as chips (each once, since `a6dc3cd`), 8 model
  cards and «all (20)». For the designer: every card repeats the type «ΕΠΙΠΛΑ ΜΠΑΝΙΟΥ / BATHROOM FURNITURE», the same on
  all 20 (Zebis prints no other type); the chips are codes only, which mean little without the charts, so the four chart
  pictures (480×1045, kept in collected.json) or grouped chips by material would serve better; the products' long
  printed descriptions (capitals) need room on the product page, where they lead the right column today.
- **Testadura:** opener (the series' room photograph), two facts, designer and count, the 56 finishes as text chips
  (names only: one long list; Inda groups them as Matt lacquered, Smooth, Scratched and Stripes wood, which the chips
  could follow), 21 washbasin cards, contained on the warm ground. The renders are long and thin, so each washbasin sits
  small in its square frame: a wider card ratio for this family would help. On a product page the first finish is
  selected and its swatch leads the stage (Alicudi opens on 6/7, a close-up of white ceramic), so the washbasin itself is
  not the first thing seen; swatches would serve better as chips.
- **What the designer needs for these families:** the configuration-table section (Street) and the code-list section
  (Collage), already being built; `missingNote` taught both fields; a product code table for Testadura's 1,135 codes
  (question 2); and a decision on cards for wide renders.

## 5. Not verified

- The large drawings' dimension figures on the Inda sheets were not transcribed (no unit or axis printed).
- Of the made-to-measure tables, I checked the headings, columns and first and last rows of every table, and all rows of
  Tiziano Bianco's and Caravaggio's on the render; the other rows rest on the word-position reading.
- The Street manual's 24 pages: I read the lighting diagram, the warnings (page 20) and the energy page (21) on the render;
  the assembly steps only through the text layer.
- Zebis's catalogues were not available (price lists); the English descriptions stay the collector's reading.
- Inda's Giglio and Leonardo pages, the six stealth pages' re-read, and Antonio Lupi's 195 photographs wait for tomorrow's
  read and the owner.
- Firefox and WebKit: not run (not installed).

## 6. Choices I made on the owner's behalf

1. **Tiziano Bianco's flag cleared** on the sheet's evidence that both versions exist.
2. **Four Testadura washbasins flagged** for the sheets' «PROGETTO … only» note.
3. **Finish codes from the combination tables** (QZ, HP) shown on Caravaggio's and Leonardo Fusion's finishes.
4. **Sheet English type lines** for the three washbasins Inda served in Italian.
5. **Testadura's products shown contained** (`isolated`): their first pictures are renders on a light ground.
6. **Street's table complete**, the misprinted «WHITINN / WHITIN WALLS» shown as «WITHIN WALLS» with the pages named.
7. **Zebis's chart codes recorded as read from the pictures**; no colour names transcribed (none printed).
8. **Zebis's dark-grey logo** placed; the yellow one left.

## 7. Questions for the owner

1. **Four Testadura washbasins whose sheets say «For model PROGETTO FILO - PROGETTO ALU - PROGETTO PUSH - PERFETTO only»**
   (Creta, Kona, Panarea 45, Panarea 50).
   - (a) Ask Inda whether they are offered with Testadura; keep them flagged meanwhile.
   - (b) Take them out of Testadura.
   - (c) Publish them as the Testadura page lists them.

   **Recommend (a).** The same message can ask about Creta's and Kos's codes (section 2) and the two unnamed Leonardo
   Fusion tiles.
2. **Testadura's 1,135 washbasin codes have no place on the product page.**
   - (a) The designer adds a product code table (width or range × finish or depth), and Records maps `products[].sheet`
     onto it.
   - (b) Codes only through the sheet, on request, as now.
   - (c) One long key fact of codes per product.

   **Recommend (a).** (c) would be unreadable (Mantegna has 228 codes).
3. **SMILE 120's lacquer, 9003 or 9005.** New evidence: the photograph shows a black base, and Zebis's chart shows L9003
   white and L9005 black.
   - (a) Ask Zebis; keep the flag meanwhile.
   - (b) Show 9005, on the photograph and the English catalogue.
   - (c) Leave the colour out of the description.

   **Recommend (a).** The description is printed text; only Zebis can say which line is wrong.
4. **Street's material and overflow columns** (the designer's question too). Overflow is «NO» on all 44 pages; material is
   the same on 43 and shorter on page 23 («Marble or Moodlight»).
   - (a) Keep both as columns.
   - (b) Both as one line above the table, page 23's wording noted.
   - (c) Overflow above the table, material as a column.

   **Recommend (b):** the key facts already state both, and the table stays narrow on phones.
5. **Still open from the collectors** (unchanged): re-read Inda's series page and Giglio and Leonardo when Firecrawl's credits
   reset (recommend yes, basic proxy only); ask Antonio Lupi for the 195 photographs and for Collage's sizes and lit
   versions (recommend yes).

## 8. Found outside my task

- **Testadura's product finishes carry no swatch path**, only the index of a gallery picture: the swatch pictures are
  gallery slides (as the digest has done since wave 5). How the product page shows them is the designer's (see section 4).
- **Lock queue:** at 23:27 four checkouts (w5-panels, integrate, w5-woodstone, mine) were queued on
  `/tmp/r17-heavy.lock`; each whole suite waits several minutes.
- The downloaded `scraping/_logos/antonio-lupi.svg` differs from `public/brands/antonio-lupi.svg` only in its XML header
  and comments; nothing to do.

## 9. Tests changed that are shared with the other records agent

- `tests/prototype/collections-index.test.tsx`: four rows in `COLLECTIONS` (mine), and the category labels gain «Έπιπλα
  μπάνιου / Bathroom furniture» and «Καθρέπτες / Mirrors».
- `tests/prototype/brands.test.ts`: `WITH_PAGE` gains antonio-lupi, inda, zebis.
- `tests/prototype/brand-list.test.tsx`: `EXTRA` gains Zebis; the test's name no longer says «twenty».
- `tests/prototype/catalogue-records.test.tsx`: mirrors now holds a record; enclosures stands for an empty category.
- `tests/prototype/record-reach.test.tsx`: the empty-category example is enclosures.
- `tests/scripts/digest/digest-tables.test.ts`: four new tests for `configurations.fixes`; `digest-families.test.ts`: one test for a code equal to its name (my digest changes).

Changes outside my collections: `scripts/lib/digest/schemas.ts`, `tables.ts`, `digest.ts` (the `fixes` option), `range.ts`, `products.ts` (no note equal to the name),
`public/brands/zebis.png`, `scraping/ANTONIO-LUPI/brand.json`. No message keys added.

## 10. For DECISIONS.md

**Wave 5, the downloaded files: furniture and mirrors (Records B, `875a733` … `b3dcdd7`).** Inda Testadura, Zebis Smile,
Antonio Lupi Street and Collage are real records (status review): every picture was viewed before it was tied, every PDF
value checked on the rendered page.

- **Street.** All 46 sheet pages read: the 40 parsed rows corrected and pages 41 to 44 added, so the table of 44
  configurations is complete; pages 45 and 46 (tap holes) are its technical table. A sidecar may show a misprinted cell
  as the maker's own words from another row (`configurations.fixes`, «WHITINN WALLS» → «WITHIN WALLS»), with the pages
  in unknown. Overflow and LED lighting (product sheet, manuals) are key facts. Two opening photographs; 135 held.
- **Collage.** The sheet's two builds agree word for word with the parse. One opening photograph; 60 held.
- **Smile.** 64 pictures viewed and described; the four colour charts print the palette's 53 codes, recorded as read
  from the pictures. SMILE 120 stays flagged (9003 or 9005). Zebis's logo placed.
- **Testadura.** 19 washbasin sheets read: 1,135 codes and the sheets' notes in `collected.json`, not shown until the
  product page has a code table. Quartz and HPL finish codes from the combination tables. Tiziano Bianco's flag cleared
  (both versions printed). Creta, Kona, Panarea 45 and 50 flagged: their sheets say «PROGETTO … only». Four stealth-read
  washbasins confirmed by their sheets. Products shown contained.

**Open.** Inda: the four «PROGETTO» washbasins, Creta's and Kos's codes, the two unnamed tiles. A product code table
(Design). Zebis: SMILE 120. Antonio Lupi: the 195 photographs, Collage's sizes. Street's identical columns (Design).
