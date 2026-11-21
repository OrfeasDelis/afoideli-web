# Round 17, wave 5, the downloaded files: Records C (Mutina Faces & Figures)

Branch `round-17/w5e-mutina` in `/home/claude/afoideli-web`, two commits on `5d9b9b8`, nothing pushed. No status became
`published`; no flag was needed. Not touched: `CLAUDE.md`, `DECISIONS.md`, vendor and generated files, the taxonomy, `nav.ts`,
the family field lists, the owner's untracked `product-pages-drafts/` and `scraping/KRONOS/_scripts/`.

## 1. What I did

| Commit | What |
|---|---|
| `7dbd69e` | Digest: three small sidecar abilities (below), tests first, documented in `scraping/README.md`. |
| `92144cd` | Faces & Figures: `collected.json` corrected from rendered pages, sidecar rewritten after viewing every picture, 1 collection + 8 product records, 45 pictures; three listing tests gain the collection. |

### The three digest changes (for the merge: all are opt-in; a sidecar that does not use them digests exactly as before)
1. **`products.items[...].untied: [{ image, note }]`** (`schemas.ts`, `products.ts` `untiedPictures`). A picture `collected.json` gives a product that, seen, does not show it is neither in the product's gallery nor written; the note goes to the product's `unknown`. Refused: an image the product does not have; tying a finish to, or carding, an untied picture (it is no longer "a picture this product shows"). *Why:* Mutina's data gives «Noses Glossy» an 880 px file that is byte for byte the «Nipples Glossy» file; without this the Noses gallery showed nipples. Before, the only filter was `imageKinds`, by kind, for all products.
2. **`products.items[...].ownFinishes: "<reason>"`** (`schemas.ts`, `products.ts` `hasOwnFinishes`). A product's finishes take no swatch from a collection option of the same name (`provedImage` looks swatches up by name only). Refused when no finish of the product shares a name with an option that has a picture. *Why:* Body's terracotta «Chalk» took the plain tiles' porcelain «Chalk Glossy» picture as its swatch. I checked every existing product record: no other collection is in that case.
3. **`technical.blanks[].norm`** (optional; `schemas.ts`, `technical.ts` `withBlanks`). A blank cell can name its row's norm, where two rows share a label under different norms. *Why:* Faces & Figures' table has two «water absorption» rows (ISO 10545/3 for the porcelain, UNI EN 772-21 for Body); each sheet leaves the other's column empty. Without the norm the blank hit both rows and was refused. Existing blanks without `norm` behave as before.

Digest tests: 171 pass (6 new in `digest-products.test.ts` and `digest-families.test.ts`).

### What arrived
All 53 files (manifest lines 16–68), checksums matching `results.jsonl`: 21 photographs (2640×1650 or 2074×2640), 26 data pictures 880×880 and one 440×440; 5 PDFs (collection catalogue 44 p., technical sheet 60 p., Body catalogue 12 p., Body sheet 20 p., press release 2 p.).

### Viewed and tied (all 48 pictures, contact sheets, full size where a detail decided)
- Plain tiles (8): one tile filling the frame per colour × finish; tied as the data ties them (range material images and swatches).
- Figure (4): its two shapes on white per colour. Elements (10): three tiles each, Chalk matt/glossy. Face (2): its eight elements. Body (2): three shapes stacked, Chalk off-white, Cotto orange.
- **«Noses Glossy»**: the 880 px file = Nipples Glossy file (identical sha256), shows nipples → `untied`. The 440 px file shows three glossy nose tiles, the same the sheet's page 23 shows as NOSES Chalk Glossy → Noses' glossy finish (soft on a dense screen: 440 px).
- Photographs match their captions except **ambient-06, captioned «Figure Mud»**: its tiles measure the Clay picture's colour (bathtub white matches the pictures' white). Kept in Figure's gallery, alt names no colour, reason in `unknown`.
- Not used (7): the two editorial pictures (hand in clay, clay studies), ambient-04 (uncaptioned), ambient-05/17/19 (plain tiles; five photographs placed are enough), the untied Noses file.
- All alt texts (5 collection photographs, 28 product pictures) rewritten from what is seen, Greek and English.

### What the rendered pages corrected (in `collected.json`, each with a `checked` note naming document and page)
- **Body soluble salts «S0»**, not «SO»: rendered page 10 of Body's sheet, the glyph is the same narrow zero as in «>10%» above; the collection sheet's page 30 is pixel-identical at 400 dpi; both text layers read «S0» in all languages. Row now shown.
- **Real sizes** as printed: «+-2mm tolerance» (p. 19), «+- 2mm» (Figure, p. 20), «+-2mm tolerence» (elements/Face, p. 24, Mutina's spelling), «+-5mm» (Body, sheet p. 9; IT p. 4, ES p. 14). Collector had «+2mm», «± 2mm», «± 5mm»/«+5mm».
- DIN rows' required value «–» (en dash, p. 25); packing sizes/sets «30·30 cm», «1set = 6pcs» etc. (p. 25, Body p. 10); layout labels: both documents print LAYOUT 1–6 beside their mixes (catalogue p. 40, sheet p. 21).
- Added from rendered pages: each product's «nominal sizes» from the sheets (pp. 20, 22, Body p. 8) and the catalogue's «15x15 cm, 15x30 cm, 30x30 cm» (p. 35).
- Everything else agrees: both technical tables, catalogue pp. 35–39, Body catalogue p. 8, press release.

### Withheld (in `unknown`, with which document prints what)
- **Inches for 15 cm**: page 7”; catalogue (pp. 35, 37, 38) and sheet (pp. 18, 22) 6”. Plain-tile size rows withheld (`withheldLists.sizes`); sizes stated as the catalogue prints them alone, «15x15 cm, 15x30 cm, 30x30 cm». Elements' and Face's nominal sizes withheld; real sizes shown.
- **Body's size, six forms**: collection page «9,5·18·9 cm (3,8”·7,3”·3,5")», Body page «9,5·18,5·9 cm (3,8’’·17,3’’·43,5’)», catalogues «9,5·18,5 cm (3,8”·7,3”)», sheets «9,5·h.18,5·9 cm (3,8”·h.7,3”·3,5)», data «9,5 x 19,5cm x 9cm» (Chalk) / «9,5 x 18,5cm x 9cm» (Cotto). Thickness «9 cm» and the real size shown.
- **Body's production**: «Artisanal» (sheets, catalogues, Body page) vs «Industrial» (collection page). Not shown.
- Colour/finish × size: no table → «on request».

### The record
- `content/collections/mutina-faces-figures.json`, name «Faces & Figures» (designer as key fact, as DIN/Emisferi), tiles, review: 4 colours × Matt/Glossy with 8 material images; 0 size rows; key facts designer, «Μεγέθη απλών πλακιδίων 15x15 cm, 15x30 cm, 30x30 cm», «Πάχος πλακιδίων 10 mm»; 3 fact lines (one: plain tiles' uses by finish); technical table 22 rows × 3 columns, 26 cells blank by a sheet's own layout (no «[PLACEHOLDER]» cells); 4 downloads on request; hero ambient-01, card ambient-07, portraits 16 and 18, wide 10.
- 8 products, image mode isolated: Figure (4 finishes, 7 pictures), Eyes/Ears/Nipples (2, 3), Mouths/Noses/Face/Body (2, 4); every finish tied to its own picture.
- 45 pictures written, rights cleared under the brand file's owner statement. `content:check`: 279 files, no problems.

### The page today (approved tile layout; screenshots in `/home/claude/round17/shots/w5e-mutina/`)
Collection el/en at 1440 and 390, opened technical table el/en, four product pages (Figure, Noses, Face, Body) el 1440/390 and en 1440, Noses with Chalk Glossy chosen, Body with Cotto chosen. No broken image, no 4xx.
- Reads well: opener on the white still life; about split with the lobby photograph and the facts; photo row; range band with four colour slabs and Matt/Glossy; 8 product cards; downloads and disclosure.
- **For the designer:**
  - Products are three kinds (a tile shape, figurative relief tiles, a brick) in one alphabetical grid; Body leads. A grouping (Figure · elements · Face · Body) would read better.
  - Card grounds differ: Body, Ears, Eyes, Face multiply onto stone; Figure, Mouths, Nipples, Noses show a white box (the light-object rule keeps their white). Same collection, two looks.
  - The range's «Διαθέσιμα μεγέθη (Chalk · Matt)» line is empty (no size rows, by design): it reads as missing.
  - Technical row norms of label-less rows read «[PLACEHOLDER]» (DCOF, VOC, EPD…): a site-wide resolver rule (`techTableView`), also on DIN, Emisferi, Glam Luxe.
  - Column headings «VALUE REQUIRED», «FACES & FIGURES», «BODY» stay English on the Greek page (sidecar headings are printed strings).
  - Body's product page lists four files with two pairs of identical titles («Τεχνικά χαρακτηριστικά…», «Κατάλογος»): its own sheet/catalogue and the collection's.
  - Product facts in Greek through the glossary; the classification and real-size values keep English words where printed.

## 2. How I checked it
- Lint and type check: clean (after the last change).
- Digest tests 171 pass; listing tests (collections-index, brand-list, kronos-records, record-reach) pass.
- Whole unit suite before the third digest change: 290 files, 4486 passed, 3 failed (the three tile-listing expectations, then fixed), 8 skipped. Rerun on the two commits: 290 files, 4491 passed, 8 skipped, 0 failed.
- `content:check`: 279 files, no problems. Production build: passes (6 pre-existing Turbopack warnings from `lib/content/sources/files.ts`).
- Chrome suite (chromium + controls), before the blanks change: 377 passed, 2 skipped. Not rerun, as the coordinator asked.
- Server on 3200, stopped by PID after checking `/proc/<pid>/cwd`.

## 3. Not verified
- Firefox, WebKit: not run. Chrome suite not rerun after the last digest change (which touched only the technical blanks; build and screenshots after it are fine).
- The sheets' ES/FR pages rendered only for Body's real size (ES); other ES/FR values compared by text layer only.
- Which element design comes in 15×15 vs 15×30: only photographs, not words.
- The ZIP archives, the Italian press release, the installation video: not downloaded.

## 4. Choices made on the owner's behalf
1. Inch values withheld everywhere; plain-tile sizes shown in cm as the catalogue prints them.
2. Record name «Faces & Figures», designer as a fact.
3. «Figure Mud» photograph kept, its alt naming no colour.
4. Body stays a product of this collection (its own page/catalogue/sheet are downloads).
5. Cells a sheet does not print are blank, not unknown.
6. Seven pictures unused (listed above).

## 5. Questions for the owner
1. **Inch values (7” page / 6” documents)**: (a) ask Mutina; (b) follow the documents (6”); (c) keep cm only. Recommend (c) now, (a) in parallel.
2. **Body's size and production**: (a) ask Mutina; (b) follow the technical sheet («9,5·h.18,5·9 cm», Artisanal). Recommend (a); (b) if no answer before launch.
3. **«Figure Mud» photograph shows Clay-coloured tiles**: (a) keep uncoloured alt; (b) drop it; (c) ask Mutina. Recommend (a).
4. **Products grid**: (a) group Figure / elements / Face / Body; (b) leave alphabetical. Recommend (a), a Design-track change.

## 6. Found outside my task
- Label-less technical rows show «[PLACEHOLDER]» as their norm on every record (`lib/content/resolve/common.ts`).
- Product cards of one collection mix multiplied and white-boxed grounds (light-object rule).
- Product download titles repeat when a product cites two documents of the same title (Body).
- The collector's `collected.json` notes claimed some layout labels exist in one document only: wrong, a parser artefact.

## 7. Tests changed outside my files
- `tests/prototype/collections-index.test.tsx`: `mutina-faces-figures` under tiles after `mutina-din`.
- `tests/prototype/kronos-records.test.tsx`: the tiles listing gains `/collections/mutina-faces-figures` after DIN.
- `tests/prototype/record-reach.test.tsx`: tiles count 7 → 8 («8 συλλογές»), and the address after DIN.
- `brand-list.test.tsx`: unchanged (Mutina's line stays «Πλακάκια · Σκίαστρα»).
Any other agent adding a tile collection touches the same three lines.

## 8. For DECISIONS.md
**Wave 5, the downloaded files, Records C (`7dbd69e`, `92144cd`).** Mutina Faces & Figures is digested from its downloaded files: every picture viewed, the sheets and catalogues read on rendered pages. Body's soluble salts are «S0»; the real sizes, packing and DIN dashes are corrected as printed. The data's «Noses Glossy» 880 px picture is the Nipples file and is untied; its 440 px picture shows the noses. The inch values (7” page, 6” documents), Body's six printed sizes and its production are withheld; plain-tile sizes are stated in centimetres as the catalogue prints them. The digest gains three opt-in sidecar fields: a product's `untied` pictures, a product's `ownFinishes`, and a technical blank's `norm`.
