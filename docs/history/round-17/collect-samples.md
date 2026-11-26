# Round 17: collect-samples. The sample items, collected from the makers' own sites (D-03)

Branch `round-17/collect-samples`, directory `/home/claude/wt/collect-a`, five commits on `6de4645`. Every value was read
on 2026-11-20 with a live fetch (`maxAge: 0`) from the maker's own site or file host, with `markdown`, `rawHtml`,
`links` or the PDF parser, never `summary` or `query`. Nothing came from the demo data. Kover Kitchen Outdoor was not
collected (A-22). Nothing outside `scraping/` changed.

## 1. What I did

Commits, one per collection and then the brand files:

- `a92333b` feat: Kronos Pierre Vive, collected from the maker's collection page and catalogue (D-03): 140 codes in 35 size rows, 36 decors, mosaics and trims, and 217 files on the download list.
- `993c5b1` feat: Florim SensiTerre, collected from the maker's collection page, technical sheet and catalogue (D-03): 126 background tiles in 22 size rows, 38 decors and 36 special pieces, and 212 files on the download list.
- `9edc9a8` feat: Kronos Kover Bathroom, Dave Cabinet Highline and Dave Cabinet Backwall, collected from the maker's Kore & More journal (D-03). The journal prints no codes, sizes or finishes. It is on the download list.
- `a886401` feat: Kronos Flow, washbasins and shower trays, collected from the maker's Kore & More journal and event page (D-03). No model, code or size is printed.
- `69e1081` feat: the Kronos and Florim brand files say what each maker's own site prints about itself, to replace the demo's brand pages (D-03).

Every item was found. Not one is "found under another name" or "not found".

| Sample item | Manufacturer | Found | Pages read | Products | Colours | Sizes | Decors | Files on the list |
|---|---|---|---|---|---|---|---|---|
| Pierre Vive (collection) | Kronos (Kronos 2 ceramiche S.p.A.) | Found as named, on its own page | Collection page (EN: markdown, links, raw HTML, embedded article data; IT: links and metadata); the WordPress media API; the catalogue (71 PDF pages); robots.txt on three hosts | — (tile collection) | 4 colours, 4 surfaces | 35 rows, 140 codes | 36 rows: 24 decors and mosaics, 12 trims | 217 (216 images, 1 PDF) |
| The six Pierre Vive decors | Kronos | Found as named, with codes, in the catalogue's code table (PDF p. 67) and the page's decor tabs | As above | — | 4 each | — | Vestige PV136–139, Collage A/B PV131–134, Trace Mix PV146–149, Papillon PV151–154, Mosaico 3,5x15 PV141–144, Mosaico 3x3 PV186–189 | Included above (24 per-code images) |
| SensiTerre (collection) | Florim (Florim S.p.A. SB) | Found as named, on its own page | Collection page (markdown, raw HTML, Next.js page data); the technical sheet (4 pp.); the catalogue (133 pp.); robots.txt on two hosts | — (tile collection) | 16 colour entries under 6 headings; 10 surfaces | 22 rows, 126 codes | 74 rows: 38 decors in 8 families, 36 special pieces | 212 (205 images, 7 PDFs) |
| Dave Cabinet Highline | Kronos | Found as named: a heading in the Kore & More journal, PDF p. 16. No web page | The event page `/kore-more/`; the journal (23 pp.); a site search and media-library searches for «kover», «highline», «backwall» and «flow»; the K-LAB pages «Bespoke bathroom furniture» and «Bespoke washbasins» | 1 (in collection «Kover Bathroom») | 0 | 0 | 0 | The journal, 1 shared line |
| Dave Cabinet Backwall | Kronos | Found as named: journal, PDF p. 14. No web page | As above | 1 (in «Kover Bathroom») | 0 | 0 | 0 | Shared line |
| Flow | Kronos | Found as a range: «new washbasins and shower trays» (journal, PDF p. 20) and the event page's sentence. No model is named | As above | 0 | 0 | 0 | 0 | Shared line |
| Kronos brand page | Kronos | Found: About us, the site's title and footer, the journal's back cover | 3 sources | — | — | — | — | 0 (the logo is on collect-images' list) |
| Florim brand page | Florim | Found: legal notices, the home page's title, the SensiTerre catalogue's back cover, and the Glam Luxe sheet's footer, kept from the existing file | 4 sources | — | — | — | — | 0 (`public/brands/florim.png` exists) |

Download list `scraping/_fetch/manifest-samples.jsonl`: 430 lines, 430 distinct targets and URLs.
- By host: kronosceramiche.com 218, florim-cdn.thron.com 212.
- Pierre Vive 217, SensiTerre 212, and one line for the journal `KoreMore.pdf`, targeted at `scraping/KRONOS/CRUSH/documents/KoreMore.pdf`, its one copy (see section 4).

Files, all under `/home/claude/wt/collect-a/`:
- `scraping/KRONOS/PIERRE-VIVE/PIERRE-VIVE.txt`, `scraping/KRONOS/PIERRE-VIVE/data/collected.json`
- `scraping/FLORIM/SENSITERRE/SENSITERRE.txt`, `scraping/FLORIM/SENSITERRE/data/collected.json`
- `scraping/KRONOS/KOVER-BATHROOM/KOVER-BATHROOM.txt`, `scraping/KRONOS/KOVER-BATHROOM/data/collected.json`
- `scraping/KRONOS/FLOW/FLOW.txt`, `scraping/KRONOS/FLOW/data/collected.json`
- `scraping/KRONOS/brand.json`, `scraping/FLORIM/brand.json` (both rewritten)
- `scraping/_fetch/manifest-samples.jsonl`

Main sources:
- https://kronosceramiche.com/collections/pierre-vive/, and its catalogue https://kronosceramiche.com/src/uploads/sites/3/2026/08/pierre-vive.pdf («PIERRE VIVE TIMELESS NATURE»).
- https://www.florim.com/en/products/all-collections/sensiterre.
- https://kronosceramiche.com/kore-more/, and its journal https://kronosceramiche.com/src/uploads/sites/3/2026/09/KoreMore.pdf.
- For the brands: https://kronosceramiche.com/company/, https://www.florim.com/en/legal-notices and https://www.florim.com/en/.

What each file holds, in the examples' shape:
- Every value carries its source: a page address, or `<file>#page=<n>` for a PDF.
- Each file records `retrieved` (2026-11-20) and `robots`, and `notes` list every conflict and every reading choice.
- `articles[]` keeps every printed field per code. Pierre Vive has 176 entries: the website's row and the catalogue's label. SensiTerre has 200.
- Pierre Vive's 216 images carry pixel sizes from the site's WordPress media records. SensiTerre's 205 carry none (section 3).
- Untied pictures are listed as untied:
  - Pierre Vive's 15 gallery photographs and its opening photograph print no captions. They are listed with no colour.
  - Only the circle image beside each colour heading carries that heading as its caption.
  - SensiTerre's 51 gallery photographs carry Florim's own list of the products each shows (`shown`). The page prints no role caption.

## 2. How I checked it

- **The digest's own schemas.** `parseCollected` and `parseBrandSidecar` from `scripts/lib/digest/schemas.ts` were run on all four `collected.json` files and both `brand.json` files: all six OK.
  - Node 22 runs the `.ts` directly. A resolve hook points `zod` at the main checkout's copy (4.6.7, as locked), because this worktree has no `node_modules`.
  - Controls: the KORE, GLAM-LUXE and ENJOY examples also pass.
- **A script that mirrors the digest rules needing no sidecar, plus the manifest checks** (thickness in mm, codes keyed by collected colours, surfaces collected, one colour per decor name, a pixel size per image, a download line for every image and document; manifest lines https, under `scraping/`, image/SVG/PDF, no duplicate target).
  - Pierre Vive: 0 problems.
  - SensiTerre: 10 problems, all the multi-colour decors (question 5). Its 205 images have no pixel size (section 3).
  - Kover Bathroom 3 and Flow 1: «document documents/KoreMore.pdf has no download line». This is expected. The digest resolves the file through `brand.json` `documents` (`documentPath`, `scripts/lib/digest/context.ts:68`) to `KRONOS/CRUSH/documents/KoreMore.pdf`, which is on the list.
- **Manifest.** 430 lines, 430 distinct targets and URLs. Every line has exactly `url`, `to`, `page` and `what`. All are https, under `scraping/`, and on the two makers' hosts.
- **Code cross-checks between each maker's two sources.**
  - Pierre Vive: the website's 164 rows against the catalogue's 176 codes. The 164 are in both and agree in size. They agree in colour except PV042 and PV057 (question 1). The 12 trim codes are only in the catalogue.
  - SensiTerre: the page data and the catalogue print the same 200 codes. Only the code set was compared (section 3).
- **Live Italian metadata.** One more live read on 2026-11-20 confirmed the Italian Pierre Vive page's meta description (section 6).
- **Scope.** `git diff --name-only 6de4645..HEAD` lists only files under `scraping/`. No commit has a co-author or session line. `git status` is clean.
- **Not run:** vitest, lint, type check, the digest, the build. No page was looked at and no server was started: only data under `scraping/` changed, and the worktree has no `node_modules`.

## 3. Not verified

- **No file on the list has been seen.** `fetch.py` has not run, because no shell here reaches the makers' sites. Every `what` rests on the page's text and markup.
- **SensiTerre pixel sizes.** All 205 images have width and height null: the page data prints none and the files were not seen.
  - The digest refuses a card or hero photograph without a pixel size, and the shell compares recorded sizes with the files.
  - Someone must measure them after the download.
- **Pierre Vive, behind scripts or blocks:**
  - The per-article «Product details» panel, loaded by a script (a POST to `admin-ajax.php` with a nonce). Not read.
  - `Terra-Crea.pdf`, one of the page's two technical-sheet links. It answered with a robot-check page and was not read (and it is another collection's file, section 6).
- **Pierre Vive catalogue, read through Firecrawl's PDF parser, with these gaps:**
  - The technical table (PDF p. 69) came back with OCR-like errors: five value cells under four column headings. Only 10 rows whose value does not depend on the column were recorded. Left out until the rendered page is read:
    - chemical resistance; slip resistance (DIN EN 16165 Annexes A and B); PTV; DCOF;
    - bending and breaking strength; deep abrasion; length and width;
    - the SKE 2.0 rows (EN 12825, EN 1339);
    - the norms of the three deviation rows.
  - The two Battiscopa surfaces (Noble PV181–184, Ancienne PV126–129) come only from the reading order of p. 67.
  - Close's inch size (2¾" on p. 67, 2 3/8" on pp. 43 and 69).
  - Garbled captions (pp. 8, 9, 23, 31, 49) and the p. 3 thickness labels. Not recorded.
  - The catalogue's photographs. They are inside the PDF and were not extracted.
  - Packaging (pieces, m², kg, boxes per pallet, p. 69). Printed but not collected.
- **Pierre Vive Italian page.** Only its links and metadata were read, not its text.
- **SensiTerre catalogue (133 pages; the parser returned 132 parts).**
  - On image-only pages the parser invented content: a fake web address and a hexadecimal colour table. Only text corroborated elsewhere was used.
  - Its values are cited by the file's address without page numbers.
  - Its tables were compared by code set only, not cell by cell.
- **SensiTerre technical sheet.**
  - Whether p. 3's single values span the MATTE, CANNETÉ and GRIP columns.
  - Which thickness each page covers. The text read does not say.
  - Left out as garbled: the ramp rows on pp. 1 and 3, and p. 2's mm requirements.
- **SensiTerre, other pages and files not read:**
  - The 16 colour pages (their addresses are recorded in `colourPage`).
  - The Italian page.
  - The three LEED sheets and the two declarations of performance. They are listed only, with pages null.
- **Kover Bathroom and Flow.**
  - Page numbers were counted from the parser's page separators. Check them on the downloaded journal (section 6).
  - The products' photographs are inside the journal and were not extracted, so `images[]` is empty.
  - The event page's 34 gallery photographs carry only file names and are tied to nothing. They are not listed.
- **Translations.** The two Greek brand summaries are my translations and have not been reviewed.

## 4. Choices I made on the owner's behalf

1. **PV042 and PV057** are keyed under Orval, as the website's table prints them. The catalogue prints «LOIRE» and «LOIRE GRIP» on those lines; its labels are kept in `articles[]` and the conflict is in `notes`.
2. **Trace** is recorded as a surface (the catalogue: p. 3, the p. 64 heading, the packaging table), not as a decor (the website's «Decors» tab). Both readings are kept.
3. **Pierre Vive names and sizes.**
   - Sizes are written as the catalogue prints them («120x120 - 48”x48”», «… Grip», «MODULO 80 GRIP»).
   - Colours are in the case of the catalogue's text (Loire, Orval, Morvan, Brionne).
   - Decor names use the maker's «x» («Mosaico 3,5x15»), not the demo's «×».
4. **Pierre Vive's technical table** holds only the 10 rows that do not depend on the column. The rest waits for the rendered page (section 3).
5. **Packaging is not collected.** It is not a price, but the task did not ask for it and the parse is unreliable.
6. **SensiTerre colours** are the 16 entries Florim prints (colour plus texture, such as «Sabbia Rigatino»), each with its heading in `group`. They are not merged into six colours.
7. **SensiTerre's brick** uses the size field «5,7x23,2 cm», which the catalogue also prints. The title «57x232 cm» and its inch size are recorded as a conflict (question 6).
8. **SensiTerre's four awards** (printed as logos) are not collected. I read «describe material and use, not prestige» as excluding them. They can be added if the owner wants them.
9. **Kover Bathroom** is recorded as a collection named as the journal prints it, «Kover Bathroom» (pp. 11 and 13), in category furniture.
   - Each product's type is the line it is printed under, «KOVER Bathroom».
   - No finish is recorded. The captions name the Pierre Vive surfaces the photographed pieces are clad in (Morvan Noble, Brionne Noble), not what is offered. The demo listed Morvan Noble as a «documented» finish of Highline; that is not repeated.
   - I read A-22 as retiring the Kover kitchen page only.
10. **Flow** is recorded as a collection in category sanitary, with no products, because the journal names no model. The demo had Flow as one model.
11. **One copy of the journal.** `brand.json` maps `KoreMore.pdf` to `CRUSH/documents/KoreMore.pdf`, where Kore, Giant and Crush already cite it. The download line targets that path. `fetch.py` keeps a file that is already there.
12. **Brand files.**
    - The summaries keep only the makers' factual words. Kronos's «supreme representatives of Italian excellence» and «exclusive, bespoke design services», and Florim's «wide range of high-quality», are left out and noted in `unknown`.
    - Kronos's legal name and town follow the journal's back cover. The footer's two addresses are sourced.
    - Florim's legal name follows the website's legal notices: «Florim S.p.A. SB». Before, it was «Florim S.p.A. SB a socio unico», from a technical sheet. All three printed forms are recorded.
13. **The Kronos logo line was removed.** The same URL and target are already on collect-images' list (`eed0f04`, `scraping/_fetch/manifest-images.jsonl` line 91), and the logo is not a brand-file field.

## 5. Questions for the owner

Every item was found. There is no unfound item to decide.

1. **PV042 and PV057: Orval or Loire?** The website says Orval Ancienne (40x80 and grip 60x60); the catalogue says LOIRE and LOIRE GRIP.
   - (a) Ask Kronos, and publish those two codes after the answer.
   - (b) Publish the collection without those two codes until then.
   - (c) Follow the website.

   **Recommendation: (a) with (b) meanwhile.** A record with flags is not published, so keeping two codes off lets the rest go ahead.
2. **The other Pierre Vive differences** (Mosaico 3x3 at 3 or 9 mm; Close at 2¾" or 2 3/8"; Trace Mix 30x40 or 40x30; Trace a surface or a decor; 20 mm «grip» or not).
   - (a) The next agent reads the rendered PDF pages (43, 62, 64–69), and only real conflicts go to Kronos.
   - (b) Show the majority value marked for checking.
   - (c) Leave those fields off.

   **Recommendation: (a)**, with the fields off until it is done. Several may be parse errors.
3. **Kover Bathroom has a description and a photograph caption per product, and nothing else** (no code, size, finish or web page).
   - (a) Ask Kronos for the Kover Bathroom data sheet, then publish.
   - (b) Publish two pages now with the description and the journal's photographs, and everything else by enquiry.
   - (c) Leave them out until Kronos supplies data.

   **Recommendation: (a)**, with (b) as the launch fallback. Bathroom furniture is also not among the families locked this round.
4. **Flow names no model.**
   - (a) Ask Kronos for the Flow range (models, sizes, codes).
   - (b) Publish Flow as a collection page with the journal's text and photograph, and no products.
   - (c) Leave Flow out for now.

   **Recommendation: (a)**, with (b) only if Flow must show at launch.
5. **Ten SensiTerre decors are printed in two or three colours** (Intreccio, Tappeto and Cubo, colour «Mix»), each with one code. The digest's decor products expect exactly one colour per name.
   - (a) Change the digest to accept them (a code task).
   - (b) Leave these ten off until then and publish the other 28 decors and 36 special pieces.
   - (c) Show them on the collection page only, without decor products.

   **Recommendation: (a)**, with (b) meanwhile. Florim prints them as real articles.
6. **The SensiTerre brick** (codes 787112–787118): «5,7x23,2» in the size field and the catalogue, but titled «57x232 cm» with a matching inch size and image names.
   - (a) Ask Florim.
   - (b) Show 5,7x23,2 cm, on the two printed sources.
   - (c) Leave the brick off until resolved.

   **Recommendation: (a) with (c) meanwhile.**
7. **The new brand text reaches the site only by hand.** The digest writes a brand record only when none exists (`scripts/digest-collected.ts:154–155`). `content/brands/kronos.json` and `florim.json` exist and still hold the old summaries and Florim's old legal name.
   - (a) The import agent rewrites both records from the brand files.
   - (b) Delete them so the digest writes new ones.
   - (c) Keep the old records.

   **Recommendation: (a)**, with the Greek summaries reviewed first.

## 6. Found outside my task

- **Kronos's Italian Pierre Vive page has another collection's meta description.** It reads «Collezione Pierre Vive: reinterpreta il cemento in chiave elegante e moderna…», that is, cement. The collection is a stone look; the English page calls it «a homage to natural stone». Read live on 2026-11-20 and not used.
- **The Pierre Vive page's technical-sheet links go to other collections' files.**
  - `materia-st.pdf` is Materia's sheet: its first page reads «MATERIA ELEGANT . CONCRETE».
  - `Terra-Crea.pdf` answered with a robot-check page.
  - Kronos has no Pierre Vive technical sheet online. The catalogue's p. 69 is the only technical source.
- **Firecrawl's PDF parser invents text on image-only pages.**
  - The SensiTerre catalogue: a fake web address and a hexadecimal colour table.
  - The journal: a hexadecimal table for Takta.
  - No parsed text from a photograph page should become a value.
- **`fetch.py` records no pixel sizes, but the digest needs them** for card and hero photographs. A measuring step after the download, or `fetch.py` logging sizes, would close the gap. It matters most for SensiTerre's 205 images.
- **The Kronos hosts' bot protection** answered one PDF with a robot-check page. `fetch.py` refuses such answers by content type, so some Kronos lines may come back «refused» and need a second run.
- **Kronos's public theme script (`custom.min.js`) carries what look like WooCommerce REST API credentials.** I did not use or copy them. The owner may want to tell Kronos.
- **Journal page numbers differ between collectors.** The Kore collector's notes put Kover on PDF pp. 11–18 and Flow on 19–20. This reading has Kover on 11–19 (Kitchen Outdoor on 18–19) and Flow on 20. Check on the downloaded file.
- **The two branches' lists overlap on the Kronos logo** (section 4, item 13). Mine no longer carries it.

## 7. For DECISIONS.md

**The sample items, remade from the makers' own sources (`a92333b` .. `69e1081`; D-03).** Every sample item was found as named on Kronos's and Florim's own sites and files, read live on 2026-11-20. Nothing came from the demo data. Kover Kitchen Outdoor was not collected (A-22).
- Pierre Vive (Kronos):
  - 4 colours and 4 surfaces; 35 size rows with 140 codes.
  - 36 decor rows: the six decors and mosaics (Vestige, Collage A/B, Trace Mix, Papillon, Mosaico 3,5x15, Mosaico 3x3) and the Battiscopa and Close trims, with codes from the catalogue's p. 67.
  - 10 technical rows; 216 images with pixel sizes from the site's media records; the catalogue.
- SensiTerre (Florim):
  - 16 colour entries and 10 surfaces; 22 size rows with 126 codes.
  - 38 decors and 36 special pieces; 88 technical rows.
  - 205 images without pixel sizes; 7 PDFs.
- Kover Bathroom (Kronos): Dave Cabinet Highline and Dave Cabinet Backwall, from the Kore & More journal. Descriptions only: no code, size or finish is printed.
- Flow (Kronos): a range of washbasins and shower trays, with no model named; recorded as a collection with no products.
- `scraping/KRONOS/brand.json` and `scraping/FLORIM/brand.json` say what each maker's site prints about itself. The prestige wording is left out. The Greek summaries await review.
- Download list `scraping/_fetch/manifest-samples.jsonl`: 430 lines (Pierre Vive 217, SensiTerre 212, the journal 1).

**Conflicts recorded, not resolved.**
- PV042 and PV057: Orval on the website, LOIRE in the catalogue.
- Mosaico 3x3: 3 or 9 mm. Close: 2¾" or 2 3/8". Trace Mix: 30x40 or 40x30. Trace: a surface or a decor. 20 mm: «grip» or not.
- The SensiTerre brick: 5,7x23,2 or 57x232 cm.
- Florim's legal name: printed three ways.

**Checks.** The digest's schemas pass on all six files. The rule mirror finds no problem in Pierre Vive, and only the ten multi-colour SensiTerre decors in SensiTerre. The code sets agree between each maker's two sources, but for the two Pierre Vive labels.

**Not verified.**
- Any downloaded file.
- SensiTerre's pixel sizes.
- Pierre Vive's p. 69 technical table beyond 10 rows.
- The SensiTerre colour pages, LEED sheets and declarations of performance.
- The journal's photographs and page numbers.

**Open.**
- The questions to Kronos (PV042 and PV057, the Kover and Flow data) and to Florim (the brick).
- Multi-colour decors in the digest.
- The new brand text into `content/brands/`, which the digest does not overwrite.
- Measuring pixel sizes after the download.
