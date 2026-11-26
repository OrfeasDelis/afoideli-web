# Round 17, wave 5: Records track (part 1 of the wave: steps 1 to 3 for six of ten collections)

Branch `round-17/w5-records` in `/home/claude/afoideli-web`, 17 commits on `round-17/finalize` (`de3e30e`), nothing pushed.
No status became `published`; `CLAUDE.md`, `DECISIONS.md`, vendor and generated files were not touched by hand. No picture or
PDF is on this machine yet, so every sidecar was **dry-run only** (the real digest follows the download). The session was cut
off once by the server; nothing was lost.

**Done:** step 1 (taxonomy), step 2 (family field lists, the thickness refusal), the owner's rights confirmation for Zebis,
Opificio Ceramico and 4Design, brand files for Original Parquet and Euval, and step 3 for **Beat, Matheria, Impregnati,
Emisferi and Faces & Figures**. **Not done:** step 3 for **4Design Decoratives, Inda Testadura, Zebis Smile, Antonio Lupi
Street and Collage** (section 9 says exactly what each needs). Step 4 (designer notes) is in section 6 for all six families.

## 1. What I did

| Item | Commit | Where |
|---|---|---|
| Taxonomy: «Φυσικά υλικά / Natural materials» (subs «Φυσικό terrazzo / Natural terrazzo», «Επιφάνειες / Surfaces») and «Πάνελ τοίχου / Wall panels», all `proposed: true`; menu order; floors-and-walls space | `93ff9ae` | `content/taxonomy/categories.json` (end of file); `components/prototype/nav.ts` `NAV_ORDER`, `PANEL_COLUMNS`; `components/prototype/spaces.ts`; tests in `tests/content/taxonomy.test.ts`, `tests/content/seed.test.ts`, `tests/prototype/nav-categories.test.ts`, `tests/prototype/category-photos.test.ts`, `tests/prototype/spaces.test.ts` |
| Owner's confirmation (2026-11-21 20:07) for Zebis, Opificio Ceramico, 4Design | `52532f0`, `409ef23` | `scripts/lib/rights.ts` `OWNER_RIGHTS_CONFIRMATION`; the three `brand.json` `rights`; `tests/scripts/clear-image-rights.test.ts` (no maker awaits him; each file states one of the two sentences; no stale «no rights line» sentence) |
| Thickness stored and shown as printed | `15253f7` | `lib/content/schemas/shared.ts` `Thickness` (number of mm, or the printed text; «N mm» as text is refused); `lib/content/schemas/records.ts`; `lib/content/resolve/common.ts` `thicknessText`; `scripts/lib/digest/range.ts` `printedThickness` (refuses only a value with no mm/cm); `scripts/lib/digest/decor-products.ts` |
| Family field lists | `4e284b1`, `e81495d`, `3adf8f8` | `scraping/schemas/categories.json`, `scraping/schemas/model.mjs` (collector thickness may be text), regenerated files, `docs/family-schemas.md`, `tests/scripts/family-schemas.test.ts` |
| Brand files Original Parquet, Euval (owner's 2026-11-20 statement) | `f99c3bb`, `6b771b3` | `scraping/ORIGINAL-PARQUET/brand.json`, `scraping/EUVAL/brand.json`; documents map fixed in 4Design, Euval, Opificio Ceramico (the digest refused a cited document not mapped) |
| Digest: `brandWide` (lists printed for the maker's whole range are not shown) | `4f139e9` | `scripts/lib/digest/schemas.ts`, `digest.ts` `withoutBrandWide` |
| Digest: a size row's printed `name` is its label; `withheldFormats` by name; `formatLegend` for printed marks | `7363bfa` | `schemas.ts`, `digest.ts` `withoutWithheldFormats`, `formatLegendOf`, `range.ts`, `leftout.ts` |
| Sidecars (dry run passes) | `7067fe3` Beat, `f206174` Matheria, `5ae93cf` Impregnati, `69005b3` Emisferi, `09e03bc` Faces & Figures | each `scraping/<BRAND>/<COLL>/data/site.json`; builders in `/tmp/r17/build/w5/*.py` (outside the repo) |

Family fields now (all labels el/en): furniture `composition, material, top, washbasin, washbasinSize, sinkPosition, depth,
installation, opening, overflow`; mirrors `layers, frame, frameThickness, glass, material`; shading `production, material,
nominalSize, thickness, realSize, use, mounting, complementaryPieces`; parquet `species, grade, topLayer`; natural-materials
`material, surface, slipResistance, applications`; wall-panels `substrate, bendingRadius, finishType, finishThickness,
millSpacing, supplied`; tiles gains `production, nominalSize, thickness, realSize, use, classification`. Fields none of the
makers prints were removed and named in each family's evidence. All four "proposed" families are now `basis: uploaded`.

## 2. How I checked

- Tests first for every item; each failed before its change.
- Dry runs (`node /tmp/r17/build/dry.ts <folder>`, pixel sizes patched in memory only) pass for the five sidecars:
  Beat 4 colours × 2 textures, 11 norm rows; Matheria 9 colours with codes and swatches, 6 rows × 9 colour columns;
  Impregnati 9 colours, 7 named formats, legend «*»/«**»; Emisferi 3 colours, 1 product, 10 rows; Faces & Figures 4
  colours × 2 finishes, 8 products, 21 rows. Every record passes `CollectionSchema`/`ProductSchema`.
- `npm run lint` clean; `npm run typecheck` clean; whole unit suite 289 files, 4466 passed, 8 skipped; `npm run content:check`
  268 files, no problems; `npm run build` passes; Chrome suite (chromium + controls, run because the menu order changed): 377 passed, 2 skipped.

## 3. Not verified

- No picture or PDF seen. Every alt text except Matheria's card (seen in round 17 as the category photograph) is written from
  the maker's caption and marked in the sidecar's `notes` for rewriting after the download.
- Values resting on parsed PDFs (Beat's and Emisferi's tables, Matheria's colour sheets, Faces & Figures' sheets) are marked
  provisional in each record's `unknown`; no technical table is final.
- The real digest (writing records and media) has not run: no files.

## 4. Choices made on the owner's behalf (defaults until he answers)

1. Labels: «Φυσικά υλικά / Natural materials», «Φυσικό terrazzo / Natural terrazzo», «Επιφάνειες / Surfaces», «Πάνελ τοίχου /
   Wall panels»; menu: Natural materials after Terrazzo, Wall panels after Parquet. «Όψη terrazzo» left as it is.
2. Sub-categories of Natural materials have no page of their own (only tiles and sanitary ware have sub pages); both
   collections list on `/categories/natural-materials`.
3. Beat: wall and outdoor as its own use line; the floor caption and NeoClay's "wall and floor" sentence recorded as a **flag**
   (the record will not publish until resolved). Bilingual cells shown in their English part, Greek from the glossary.
4. Matheria: Euval's general sizes, thicknesses and surfaces kept out (`brandWide`), reason in unknown; uses: floor only
   (the colour pages' «Floor tiles / Stairs / … Slabs»); hero is the 83.10 KOREN slab photograph (no opening photograph exists).
5. Impregnati: JUMBO SPINA 45° and SUPERDOGHE 260 withheld; no finish; brand «Euval» / «Original Parquet» as the owner writes.
6. Emisferi in Σκίαστρα; profiles shown by name as «Συμπληρωματικά τεμάχια» (they have no records, so no `related`);
   adhesive as a collection key fact; the SO/S0 row withheld.
7. Faces & Figures in tiles; **plain tiles are the collection's range, not a product** (a product page would repeat the
   range); Body's sizes (five versions) and production (Artisanal vs Industrial) withheld; Noses Glossy picture untied.
8. A thickness printed «mm. 15 (nobile 4 mm.)*» or «10 cm» is stored as text; the record refuses «N mm» stored as text.

## 5. Questions for the owner (collectors' and mine), each with a recommendation

1. **Category labels and places** (section 4.1). Recommend accepting as proposed.
2. **Does Terrazzo move** from the tile looks to Natural materials? Recommend: yes, once Matheria is digested, so terrazzo is
   in one place; keep «Όψη terrazzo» only for tile collections that imitate it.
3. **Beat on floors?** Ask Opificio Ceramico; recommend wall only until they confirm.
4. **Polished Matheria slip class** (R10 vs none) and Euval's general sizes: ask Euval; recommend keeping them off until a
   Matheria-specific table exists.
5. **Impregnati**: JUMBO SPINA 45° or 38°; SUPERDOGHE 260 length 2.200 or 1.900/2.200; which finishes Impregnati is sold in;
   whether the sheet's figures are prices. Ask Original Parquet; recommend withheld meanwhile.
6. **Impregnati's sizes print English words** («width 190 mm. – length 1.900 mm»), which the Greek page shows as printed.
   Recommend: allow a Greek rendering of the words only («πλάτος», «μήκος»), values unchanged — needs a digest change and your word.
7. **Emisferi's family**: Σκίαστρα (Mutina's own filing) or tiles? Recommend Σκίαστρα.
8. **SO or S0** (Emisferi, Body), and the 6” vs 7” inch values (Faces & Figures): to be read on the rendered sheets after the
   download; recommend withheld until then.
9. **Body's size** (five versions) and production: ask Mutina; recommend withheld.
10. **Plain tiles as range, not product** (section 4.7): recommend accepting.
11. Collector questions still open (bath): Inda's six stealth-proxy pages (recommend re-read, keep marked); Street as one page
    with a configuration table (recommend); Collage as one page listing its 21 codes, and ask Antonio Lupi for sizes and lit
    versions (recommend); SMILE 120 lacquer 9003 vs 9005 (ask Zebis; leave out meanwhile); Zebis catalogues over 40 MB (download
    by hand, never offer: they print prices); Testadura's 56 finishes without swatches (names only; ask Inda for its chart).
12. Collector questions (surfaces, Mutina) not repeated above are folded into 3–9.

## 6. For the designer: the six families, from the real data

- **Natural materials.** Leads: a material or slab photograph (Beat: room photographs; Matheria: the 83.10 KOREN slab, no
  opening photograph exists). Visitor chooses: a colour (Matheria: 9, each code + name, with its own sheet download) or a
  texture × colour (Beat: Seed/Rain × Snow/Stone/Clay/Ash, one size 20x50, 10 mm). No product pages: the collection is the
  page. Must show: the range with swatches (Beat has none: placeholders), the norm table (Matheria: 9 colour columns, needs
  the scrolling table with pinned first column), uses, the per-colour sheets as downloads. Matheria has no sizes at all.
- **Parquet (Impregnati).** Leads: a very wide opening photograph (1400×388; low resolution for 21:9). Visitor chooses a
  colour (9 slat swatches 1000×227, a long thin ratio — the 1:1 swatch frame will crop hard; propose a slat-shaped swatch or
  room photograph per colour) and a named format (7 rows with labels such as «SPINA ITALIANA 90°»). Must show: the format
  table with names, the printed thickness text and the footnote legend («*», «**»); grades; wood species. The size key fact
  is long (seven sizes in one line): the format table should carry it instead.
- **Shading (Emisferi).** Leads: an installation photograph. Visitor chooses a colour (3). One product (the element) with its
  specs (production, material, nominal size, «10 cm», real size, use, complementary pieces). Must show the UNI EN 772 table,
  the adhesive key fact, downloads. The format row's real-size note mixes Greek and English («Πραγματικό μέγεθος 33x33x10 cm
  with a tolerance…»), as the digest prints realSize as printed.
- **Tiles (Faces & Figures).** Leads: the collection photograph. Visitor chooses a plain tile colour × finish (4 × matt/glossy)
  — sizes listed as a key fact only, no size row (no combination proved: «Κατόπιν ερωτήματος»); then 8 products in three
  kinds (Figure: 4 matt colours; five elements and Face: Chalk matt/glossy; Body: Chalk/Cotto, «9 cm»). Products show
  nominal size, thickness, real size, use, classification. One technical table with two value columns (Faces & Figures, Body).
- **Furniture (Testadura, Smile, Street) — from the collected data, not yet digested.** Testadura: series photographs lead;
  products are 21 washbasins (type line, finishes with swatches, a sheet each); 56 series finishes are names only; no sizes or
  codes. Smile: 20 models, each a room photograph, detail, drawing, a Greek composition description (field `composition`);
  material charts are pictures; no per-model colours. Street: no product pages; one page with photographs and a
  configuration table (console code + depth «prof. 40/47» + sink modules + sink position + fitting + material + overflow) —
  the product layout cannot carry 40 configurations; **Design must build a configuration table section** (40 rows, ~6
  columns, scrolling with pinned first column). Its photographs: only three openers until Antonio Lupi supplies the 195 held.
- **Mirrors (Collage).** One page, no products: 21 codes as printed, each tied only to captioned photographs (a code list with
  the photographs that show it), two builds (3 layers / frame 5,4 cm; 2 layers / 4,2 cm), 3 mm silver glass, bronze-finish
  aluminium frame. No sizes, shapes or lighting. Design needs a "codes as printed" list section.
- **Wall panels (4Design) — not yet digested.** Seven lines (Arch, Wave, Milled, Geometric cover, Deco laser, Quadra, Bark), one
  collection each; each line's patterns (7 to 18, 88 in all) are its products, each a panel picture (no code: the name is the
  identifier) and, for five lines, a sheet with finish thickness and mill spacing. Lines show substrates, sizes by kind
  (sheets, rigid, flexible panels), bending radius, finish types and the 13-finish carousel (swatches 888×1230). Withheld: the
  three disagreeing finish lists and the 1200/1220 sheet width.

## 7. Found outside my task

- The collectors' brand files cited source documents without mapping them; the digest refuses that (fixed in `6b771b3`).
- The family list's «Καθρέφτες» differs from the taxonomy's «Καθρέπτες» (not changed).
- Product key-fact values print in English on Greek pages (e.g. «Unglazed and not rectified porcelain stoneware»): the digest
  translates type lines and labels through the glossary but not spec values. A glossary pass for values would fix it.

## 8. Changes outside my files

`components/prototype/nav.ts` and `spaces.ts` (menu order and space membership), `lib/content/schemas/shared.ts`,
`records.ts`, `lib/content/resolve/common.ts` (thickness), and the brand files of 4Design, Opificio Ceramico and Zebis.
No message keys added.

## 9. What remains (step 3), exactly

1. **4Design Decoratives**: the patterns are nested in `products[].variants`, not collected products. Needs either a digest
   feature (a sidecar `variantProducts: { from: "variants", ... }` making each variant a product of its line) or a
   collector-style flattening of the variants into `products[]` with a note. Then seven sidecars `site.<line>.json` with
   `select {by: "line"}`, `withheld` for the finish lists and the sheet width.
2. **Inda Testadura**: fits the current shapes (washbasins as products, `type` lines, finishes with swatches); needs the
   sidecar, `leftOut` for `optionalCladding`, `types`, `washbasinCards`, `readVia`; Tiziano Bianco's glossy/matt conflict as a
   product flag; Caravaggio's name conflict.
3. **Zebis Smile**: fits (20 models as products, `composition` from the Greek description; English from `catalogueEn`); SMILE
   120's lacquer withheld; names copied byte for byte (Greek Epsilon, Mu); slugs given per item (the names carry Greek letters).
4. **Antonio Lupi Street**: needs a record field and a digest mapping for a configuration table (the collected
   `configurations`), plus the Design section above; the parsed sheet is provisional and pages 41–46 unread.
5. **Antonio Lupi Collage**: needs a record field for "codes as printed with their photographs" (collected `models`), or the
   21 codes as facts; then the sidecar.
6. After the download, for all ten: view every picture, rewrite alts, check every PDF-derived value on the rendered page, run
   the real digest, measure pixel sizes.

## 10. For DECISIONS.md

**Wave 5: the owner's new families (Records, `93ff9ae` … `09e03bc`).** Two categories join the taxonomy with proposed labels:
«Φυσικά υλικά / Natural materials» (natural terrazzo: Euval Matheria; surfaces: Opificio Ceramico Beat) and «Πάνελ τοίχου /
Wall panels» (4Design); the menu places them after Terrazzo and after Parquet; «Όψη terrazzo» stays until the owner decides.
Furniture, mirrors, shading and parquet field lists now follow what the collected makers print; fields none prints were
removed. A thickness printed in another unit or order («10 cm», «mm. 15 (nobile 4 mm.)*») is stored and shown as printed.
A sidecar may keep a maker's whole-range lists off a record (`brandWide`), withhold a named format whose sources disagree
(`withheldFormats`), and explain printed footnote marks (`formatLegend`). Sidecars for Beat, Matheria, Impregnati, Emisferi
and Faces & Figures are written and dry-run; the real digest follows the download.

**Image rights, 2026-11-21.** Asked whether his statement of 2026-11-20 covers Zebis, Opificio Ceramico and 4Design, the owner
answered «Yes» (20:07 Athens). Their brand files name `OWNER_RIGHTS_CONFIRMATION`; no maker awaits him. Drawings cut from data
sheets are not covered by it and stay as they are until he answers separately.
