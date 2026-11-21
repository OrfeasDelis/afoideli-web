# Round 17, wave 5: collector «w5-surfaces» (Original Parquet, Euval, Opificio Ceramico, 4Design)

Branch `round-17/w5-collect-surfaces`, worktree `/home/claude/wt/collect-b`, one commit on `55d637d`. Every value was read on
2026-11-21 with a live Firecrawl fetch (`maxAge: 0`) from the maker's own site or file host (markdown, links, raw HTML, the
PDF parser; once, image OCR). Nothing was downloaded; nothing outside `scraping/` changed; nothing was pushed.

## 1. What I did

- `671f769` feat: Original Parquet Impregnati, Euval Matheria, Opificio Ceramico Beat and 4Design Decoratives collected from the makers' own pages and sheets, with brand files for the two new makers and a download list of 280 files.
  - **Error in that message:** it says «185 images, 92 PDFs and three logos». The list holds **188 images, 89 PDFs and 3 logos**. I did not amend the commit (the brief forbids rewriting history); the orchestrator may fix the wording at merge.

Files (all under `/home/claude/wt/collect-b/`):
- `scraping/ORIGINAL-PARQUET/IMPREGNATI/` `IMPREGNATI.txt`, `data/collected.json`
- `scraping/EUVAL/MATHERIA/` `MATHERIA.txt`, `data/collected.json`
- `scraping/OPIFICIO-CERAMICO/BEAT/` `BEAT.txt`, `data/collected.json`; `scraping/OPIFICIO-CERAMICO/brand.json`
- `scraping/4DESIGN/DECORATIVES/` `DECORATIVES.txt`, `data/collected.json`; `scraping/4DESIGN/brand.json`
- `scraping/_fetch/manifest-w5-surfaces.jsonl` (280 lines), `scraping/_fetch/images-map-w5-surfaces.md`
- `raw/` in each collection folder (git-ignored):
  - 38 pages as read: raw HTML, metadata, and markdown where it was requested. Original Parquet has 11, Euval 18, Opificio
    Ceramico 1 and 4Design 8.
  - One WordPress media API answer (Original Parquet).
  - Opificio's two media answers and its stylesheet were read inline and not saved.
- The generator that wrote the four `collected.json`, the list and the map from one set of values is outside the repository:
  `/home/claude/round17/tools-w5-surfaces/gen/` (with `save_raw.py`, `content.py`, `fourd_parse.py` and the zod check beside it).

### robots.txt (read first, 2026-11-21)

All four hosts serve the same Yoast block: `User-agent: *`, an empty `Disallow:`, a sitemap line. Everything is allowed,
including `/wp-content/uploads/` and `/wp-json/`. Each `collected.json` records it under `robots`.

### Per collection

| | Original Parquet, Impregnati | Euval, Matheria | Opificio Ceramico, Beat | 4Design, Decoratives |
|---|---|---|---|---|
| Owner's family | Parquet | Natural materials: natural terrazzo | Natural materials: surfaces | Wall panels |
| Pages read | 13 pages + 2 PDFs + media API + 1 image OCR (16 addresses) | 21 pages + 11 PDFs (32 addresses) | 7 pages, 1 stylesheet, 2 media API calls, 5 PDFs (14) | 10 pages + 6 PDFs (18; one answered with a robot check) |
| Products / lines | — | — | — | 7 lines in 2 groups |
| Colours | 9 | 9 (codes 82.10 … 83.20) | 4 | — |
| Finishes / surfaces | 0 printed for Impregnati (brand list of 5 surface aspects + 3 finishes, not tied) | 5 surfaces (EUVAL® general) | 2 textures (Seed, Rain) | 13 finishes on the pages; 16 in the Techno Veneers sheets; 14 in the Bark sheet; 1 to 3 finish types per line |
| Formats / sizes | 9 formats (thickness 15 mm, top layer 4 mm) | 9 product-type rows (slabs, tiles, large tiles, skirting, stair skirting, treads, riser, pre-glued steps, sills), EUVAL® general | 1 (20x50, 10 mm) | 2 to 4 sheet and panel sizes per line |
| Patterns / variants | — | — | — | 88 (Arch 18, Wave 17, Milled 16, Geometric cover 7, Deco laser 16, Quadra 7, Bark 7) |
| Combinations proven | 9 colours × 9 formats × 2 grades (each colour's sheet page lists all) | none per colour | 8 (SEED and RAIN rows × 4 colours) | none (no finish tied to a variant) |
| Article codes | 0 | 0 (only the 9 colour codes) | 0 | 0 (the variant's name is its identifier) |
| Technical rows with norms | 0 | 54 (9 colours × 6, EN 13748-1, DIN 51130) | 11 (ISO 10545, ASTM) | per-variant build-up values for 51 Techno Veneers variants and 7 Geometric cover variants |
| Documents found | 4 (sheet 9 pp., synoptic, care manual, catalogue 2026) | 16 | 6 (5 PDFs + CAD ZIP) | 65 (6 product sheets, 58 variant sheets, Techno Veneers catalogue) |
| Images on the list | 24 | 24 | 10 | 130 |

What each kind of collection is (for Records and Design):
- **Impregnati** leads with two galleries per colour: one slat picture and one room photograph. Then come the formats, the
  grading and the species. A visitor chooses a colour, a format and a grade.
- **Matheria** leads with its colours: nine mixes, each with its own page, card, photograph and sheet. Sizes, thicknesses and
  surfaces are EUVAL®'s general ones; nothing ties them to a Matheria colour. A visitor chooses a colour, then a product type,
  size, thickness and surface.
- **Beat** leads with an opening video and captioned room photographs («Rain Ash»). It is one size in two textures and four
  colours. A visitor chooses a texture and a colour.
- **Decoratives** is a system of seven lines. Each line has substrates, sheet and panel supports, finish types and a list of
  patterns. A visitor chooses a line, a pattern, a support, a substrate and a veneer. Each line could be a collection of its own
  (each product carries `line` for the sidecar's `select`), and each pattern a product.

### What the makers do not print

- **Impregnati:**
  - no code, finish, surface, construction or support, joint, edge or use;
  - underfloor heating appears only in the OCR of a symbols image;
  - no technical value with a norm, no designer.
- **Matheria:**
  - no article code;
  - nothing tying a size, thickness or surface to a colour;
  - compressive strength only on the 82.xx web pages, in no sheet;
  - no opening photograph, no grout or packaging.
- **Beat:**
  - no article code, no slip resistance, no breaking-strength value (only «Conforme According to»), no Italian page (the
    Italian address answers with the English page).
- **Decoratives:**
  - no article code;
  - no per-variant values for Deco laser and Quadra (their «technical sheet» has no link);
  - no use outdoors or in wet areas, no fire class per product;
  - no tie between a finish and a variant;
  - no pixel size for the opening and project photographs.

### Contradictions, recorded as printed (in each `collected.json`'s `notes`)

1. **Impregnati, Jumbo herringbone angle.** The 650 mm herringbone is «JUMBO SPINA 45°» on the English pages. It is
   «JUMBO SPINA 38°» on the Italian page and «Jumbo Spina 38°» on the sheet. The 380 mm one is «JUMBO SPINA SMALL 38°» in
   English and «JUMBO SMALL» in Italian and on the sheet.
2. **Impregnati, Superdoghe 260 length.** The English pages print «length 2.200 mm»; the Italian page prints «1.900/2.200 mm».
3. **Impregnati, first colour name.** It is «Tinto Noce Miele» on the English slat caption and «Noce Miele» on the room
   photograph, the Italian page and the sheet.
4. **Matheria, R10 surface.** The specification, the Slabs page and the catalogue pair R10 with «honed R10». The Terrazzo
   technical specifications page prints «polished R10». The other three sources list «Polished» with no class.
5. **Matheria, specification against the Slabs page and catalogue:**
   - slabs «305x125cm» against «305×125 cm / 305×140 cm»;
   - slab thickness «2 - 3 - 4cm» against «from 2 till 6cm»;
   - large tiles «2 - 3 - 4cm» against «3cm – 4cm»;
   - inside the catalogue, blocks «305×125×90cm» against «305×125×85cm and 305×140×85cm».
6. **Matheria, brand-wide ranges.** The technical page gives EUVAL® bending «7,9 - 12,1 MPa» and water absorption
   «4,2 - 5,2%». Matheria's sheets print 7 to 7,7 N/mm2 and 3,3 to 4,5 %.
7. **Beat, use.** The use line reads «Wall (indoor and outdoor)». A captioned photograph on the page and in the catalogue shows
   «Pavimento / Floor: Seed Stone». The catalogue says NeoClay™ «can be used for wall and floor tiles».
8. **Beat, one photograph.** `13_OpificioCeramico_Rain_Clay-2.jpg` is captioned «Parete: Rain Stone»; its file name and media
   title say Rain Clay. It is tied to nothing.
9. **Decoratives, sheet width.** Every Techno Veneers variant page and every product page prints sheets «3130 x 1220 mm». The
   sheets' common materials page prints «3130 x 1200 mm».
10. **Decoratives, finish lists.**
    - The pages show 13 finishes; the Techno Veneers sheets list 15 veneers and «Bamboo ecrù»; the Bark sheet lists 14 woods.
      The added names are Oak, Rosewood and Thermo Oak, and on Bark «DOVE-GREY OAK».
    - The pages say Makassar is «AVAILABLE FOR TECHNO VENEERS PANELS ONLY»; the sheets say it is «only available for some
      products».
11. **Decoratives, Bark sizes.** The page prints sheets «3130 × 600 MM» and rigid panels; the Bark sheet prints sheets of
    1220 and 600 mm and no rigid panels.
12. **Decoratives, names and values that differ:**
    - «WAVE P30R» / «WAVE P30 R»; «WAVE P37.5» / «WAVE P37,5»; «MILLED P35F15 S.SLIM» / «MILLED P35F15 SUPER SLIM»;
    - ARCH S3P3's mills spacing «5 mm (1,8 + 4,2)» does not add up;
    - WAVE P8 prints «8,4 mm»;
    - the FSC number is «C164854» in the Bark sheet and «G164854» in the bespoke folder.

### The download list (`scraping/_fetch/manifest-w5-surfaces.jsonl`)

280 lines, 280 distinct URLs and targets.

| | Images | PDFs | Logos | Total |
|---|---|---|---|---|
| Original Parquet, Impregnati | 24 (1 opener 1400×388, 9 slats 1000×227, 9 room photographs ≈900×1200, symbols, formats drawing, 3 grading pictures) | 3 | 0 | 27 |
| Euval, Matheria | 24 (9 cards 1800 or 2048 px square, 9 colour-page photographs 1800×1200, 3 stills, 3 drawings) | 16 | 0 | 40 |
| Opificio Ceramico, Beat | 10 (captioned photographs, up to 2500×1890) | 5 | 1 (`_logos/opificio-ceramico.png`) | 16 |
| 4Design, Decoratives | 130 (7 cards 1280×1600, 7 openers, 7 renders, 88 variant pictures, 13 finish swatches 888×1230, 8 project photographs) | 65 | 2 (`_logos/4design.png`, `_logos/4design-compact.svg`) | 197 |
| **Total** | **188** | **89** | **3** | **280** |

By host: www.4designsrl.it 197, euval.com 40, originalparquet.com 27, opificioceramico.com 16.

**Not on the list, and why:**
- **Original Parquet**
  - «CATALOGUE 2026», `https://originalparquet.com/PDF/corporate.pdf`. It is over 50 MiB: Firecrawl would not parse it, and
    `fetch.py` refuses files over 40 MB.
  - A dark Original Parquet logo. The site serves only the light one, already on `manifest-images.jsonl`.
- **Euval**
  - Nothing more. Its logo is already listed (`_logos/euval.webp`), and there is no opening photograph.
- **Opificio Ceramico**
  - The Beat opening video (`C0175.mov`) and the CAD texture ZIP (`/download/9248/`): `fetch.py` takes images and PDFs only.
  - The designers' portrait and the NeoClay and About pages' pictures: they show no Beat option.
- **4Design**
  - The full-size project photographs. The lightbox links point to devmad.it, not the maker's host; the 4designsrl.it files the
    page shows are listed instead.
  - Brand certificates (FSC, EPD, ISO) and the company profile: brand-level.
  - Whatever `/en/finishes/` shows: robot check, not read.

## 2. How I checked it

- **The digest's own schemas.** `parseCollected` passed on the four `collected.json` files and `parseBrandSidecar` on the two
  `brand.json` files, both from `scripts/lib/digest/schemas.ts`. Controls that also pass: `KRONOS/PIERRE-VIVE/data/collected.json`
  and `KRONOS/brand.json`.
  - Node 22 runs the `.ts` directly; a resolve hook points `zod` at the main checkout's copy (4.6.7), because this worktree has
    no `node_modules`.
- **Download list.**
  - Every line has exactly `url`, `to`, `page` and `what`; every one is https, on its maker's own host, and targets an image,
    SVG or PDF under `scraping/`.
  - No URL or target is repeated (case-insensitive).
  - No target clashes with another manifest's line or with a file in `/home/claude/afoideli-web/scraping/` or this worktree.
  - `fetch.py`'s own `target_of` accepted all 280.
  - `urllib.robotparser` with `fetch.py`'s user agent and the robots text the four hosts serve allows all 280.
  - Every image and document in each `collected.json` has a line. The exceptions are the files stated above: corporate.pdf and
    the CAD ZIP, which have `file: null` and a `notOnDownloadList` note.
- **Cross-checks between sources:**
  - Matheria: the nine colour pages' values against the nine sheets agree, except the decimal mark and units noted above.
  - Beat: the technical table in the catalogue and in the technical sheet is the same.
  - Impregnati: the colour names agree across the English page, the Italian page and the sheet, except item 3 above.
  - Decoratives: every variant name on the pages was matched to its sheet page, with the two renamings noted above.
- **Scope.** `git show --stat HEAD` lists only the 12 files above. No co-author or session line. `git status` is clean, apart
  from the ignored `raw/` folders. The `scraping/_fetch/__pycache__` my import of `fetch.py` created was removed.
- **Not run.** vitest, lint, typecheck, the digest and the build were not run. No page was looked at and no server started:
  only data under `scraping/` changed.

## 3. Not verified

- **No listed file has been seen.** `fetch.py` has not run.
  - The kind of each picture (slat, room, render, still) comes from its position, caption or file name.
  - Pixel sizes come from the img attributes, srcsets or the sites' media records.
  - The 4Design openers and project photographs have no stated size: measure them after the download.
- **PDF reading:**
  - All PDFs were read through Firecrawl's PDF parser. Page numbers come from the parser's page breaks, or from the 4Design
    sheets' own contents lists.
  - The 51 Techno Veneers variants' values were read once, from the three product sheets, and not compared with the 58
    per-variant sheets, which were not read.
  - The Original Parquet sheet's figures (56 to 73, per format and grade) sit under a heading the parser did not return. They
    are not recorded; they may be list prices.
  - The synoptic sheet came back as OCR noise.
  - The symbols image was read only by OCR.
- **Not read:**
  - Original Parquet: the French page.
  - Euval: the German pages, the Italian colour pages but NUREK, the Italian specification, the laying and care PDFs (their web
    pages were read), the FILA and Möller sheets, the certifications page.
  - 4Design: the Italian product pages, the Techno Veneers catalogue, `/en/finishes/` (robot check), the Resources page.
- **Pages read inline were not saved to `raw/`.** These are the Italian Matheria and NUREK pages; Opificio's Download, NeoClay
  and About pages and the Italian address; 4Design's Italian Decoratives page and About page; and the parsed text of every PDF.
  Their addresses are in the list files and their values in `collected.json`; the PDFs themselves are on the download list.
- **Translations.** The two Greek brand summaries are my translations, not reviewed.

## 4. Choices I made on the owner's behalf

1. **No `brand.json` for Original Parquet or Euval.** The task said they already have a brand on the site; see section 6, which
   shows the digest still needs one. Their facts (legal name, VAT number, address, sources) are in each `collected.json`'s
   `brand` block.
2. **Impregnati's sheet figures are not recorded**, because they may be prices. Each format row lists all nine colours,
   because every colour's sheet page lists all nine formats.
3. **Impregnati's format lines** are kept whole (`printed`, `printedIt`). They are split only at the first « – » into thickness
   («mm. 15 (nobile 4 mm.)*», unit first, as printed) and size. Colour names follow the Italian page and the sheet; the English
   variants are kept.
4. **Matheria's general EUVAL® specification** is recorded as the collection's surfaces and size rows, each with `colours: []`
   (no per-colour proof). The other sources' different values are kept in `printedElsewhere`. Colour code and name are kept
   separate («82.10», «SIVAK»).
5. **Beat:** Seed and Rain are surfaces (textures), Snow, Stone, Clay and Ash are colours. The packing table is not collected.
6. **Decoratives** is one collection with seven products (lines) and their variants nested in them. The 58 per-variant sheets
   are listed although not read, because each pattern's own download is a sheet.
7. **Target names.** 4Design files are named `<line>__<served name>`, with `finish__` and `project__` prefixes. Elsewhere the
   served names are kept.
8. **Not listed:** the designers' portrait, brand certificates and the material and company pages' pictures, because they show
   no option of these collections.

## 5. Questions for the owner

1. **Impregnati: is the 650 mm Jumbo Spina 45° or 38°?** (The English page says 45°; the Italian page and the sheet say 38°.)
   And is the Superdoghe 260 length 2.200 or 1.900/2.200 mm?
   - (a) Ask Original Parquet.
   - (b) Follow the Italian page and the sheet (two sources).
   - (c) Leave those two formats out until answered.
   - **Recommendation: (a), with (c) meanwhile**, so the other seven formats can be published.
2. **Impregnati prints no finish** («available in … different finishes», none named).
   - (a) Ask Original Parquet which finishes Impregnati comes in. The 2026 catalogue may say, but it is over 40 MB; you could
     download it by hand.
   - (b) Publish with no finish and take the finish by enquiry.
   - (c) Show the brand's general Surfaces & Finishes list, marked as brand-wide.
   - **Recommendation: (a), with (b) meanwhile.**
3. **Matheria: show EUVAL®'s general sizes, thicknesses and surfaces on the Matheria page?** Every colour page links that
   specification, but it names no collection.
   - (a) Show them as EUVAL® ranges, with «polished» held back until its class is confirmed (item 4 above).
   - (b) Show only the colours and their sheets; sizes by enquiry.
   - (c) Ask Euval which apply to Matheria.
   - **Recommendation: (a) and (c).**
4. **Beat: wall only, or floors too?** The use line says «Wall (indoor and outdoor)»; a photograph shows Seed Stone on a floor.
   - (a) Ask Opificio Ceramico.
   - (b) Wall only, and leave the floor photograph's caption out.
   - (c) Show both as printed.
   - **Recommendation: (a), with (b) meanwhile.**
5. **4Design: one page or seven?**
   - (a) One collection «Decoratives» with seven products.
   - (b) Seven collections (Arch, Wave, Milled, Geometric cover, Deco laser, Quadra, Bark), each with its patterns as products.
   - (c) Only the lines whose sheets give values (Arch, Wave, Milled, Geometric cover, Bark).
   - **Recommendation: (b).** Each line has its own page, sizes and patterns, and Arch, Wave and Milled print values for every
     pattern.
6. **4Design: sheet width 1220 or 1200 mm, and which finish list?** The pages show 13 finishes; the sheets list 16 and 14.
   - (a) Ask 4Design.
   - (b) Use what the product pages print (1220 mm, 13 finishes).
   - (c) Leave both out.
   - **Recommendation: (a), with (b) meanwhile** for the finishes and the width left out.
7. **Photographs of the two new brands.** Your 2026-11-20 statement covers Original Parquet and Euval, not Opificio Ceramico or
   4Design. Their `brand.json` files therefore have no rights line.
   - (a) Confirm that your statement covers them too.
   - (b) Ask each maker.
   - (c) Use placeholders until then.
   - **Recommendation: (a)** if that is so.

## 6. Found outside my task

- **Original Parquet and Euval have no brand record.** Neither has `scraping/<BRAND>/brand.json` or `content/brands/*.json`;
  they appear only in `components/prototype/brands.ts`, `category-brands.ts` and `categories.ts`. The digest reads
  `<BRAND>/brand.json` for every collection (`scripts/digest-collected.ts:170`), so Records must write both. The facts are in
  the `brand` blocks.
- **The digest refuses a thickness not printed in mm.** Euval prints centimetres («2 - 3 - 4cm»), and Original Parquet prints
  «mm. 15». Records must decide how to show them without converting.
- **No field list exists for natural materials or wall panels.** The proposed parquet fields match Impregnati only in part:
  species, grade and wear layer («nobile 4 mm») are printed; construction, surface, edge, installation and underfloor heating
  are not.
- **4Design's site put one page behind a SiteGround robot check.** If `fetch.py` receives that check instead of a file, it will
  refuse the line by content type («text/html»), and a second run may be needed.
- **`fetch.py`'s 40 MB limit** excludes Original Parquet's corporate catalogue.
- **The parser fails on some PDFs.** On image-heavy pages Firecrawl's PDF parser returns OCR noise (the Original Parquet
  synoptic sheet). No value was taken from such text.

## 7. For DECISIONS.md

**Wave 5, collector «w5-surfaces» (`671f769`).** I collected four new collections from the makers' own sites on 2026-11-21:
Original Parquet Impregnati (parquet), Euval Matheria (natural terrazzo), Opificio Ceramico Beat (natural surfaces) and 4Design
Decoratives (wall panels). All four robots.txt files allow everything.

- **Impregnati:**
  - 9 colours, each with a slat picture and a room photograph;
  - 9 formats, 15 mm with a 4 mm top layer, in two grades to UNI EN 13489, oak;
  - no code, finish or norm table;
  - the technical sheet's per-grade figures are not recorded (possibly prices).
- **Matheria:**
  - 9 colours with codes, pages and sheets, each with six values to EN 13748-1 and DIN 51130;
  - EUVAL®'s general sizes, thicknesses and surfaces, which name no collection;
  - the 2025 catalogue lists only the six 82.xx colours.
- **Beat:**
  - NeoClay™, handmade and extruded, 20x50 at 10 mm;
  - textures Seed and Rain in Snow, Stone, Clay and Ash, all 8 combinations printed;
  - a norm table and suggested Mapei grouts.
- **Decoratives:**
  - 7 lines and 88 patterns;
  - per-pattern build-up values for Arch, Wave, Milled and Geometric cover;
  - substrates, supports and veneer finishes.
- **Brand files** for Opificio Ceramico and 4Design, without a rights line.
- **Download list** `manifest-w5-surfaces.jsonl`: 280 lines (188 images, 89 PDFs, 3 logos), mapped in
  `images-map-w5-surfaces.md`.

**Conflicts recorded, not resolved.**
- Jumbo Spina 45° or 38°; Superdoghe length.
- Matheria's R10 surface, honed or polished; slab and tile sizes and thicknesses between the specification and the catalogue.
- Beat on floors.
- 4Design sheet width 1200 or 1220 mm; three finish lists; Bark sizes.

**Open.**
- Brand records for Original Parquet and Euval.
- Thicknesses printed in cm or unit first.
- Field lists for natural materials and wall panels.
- The owner's word on the two new brands' photographs.
- Original Parquet's 2026 catalogue (too large for `fetch.py`).
- Measuring 4Design's opener and project sizes after the download.
