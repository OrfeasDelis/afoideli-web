# Round 17, wave 5: collector «w5-mutina». Mutina Emisferi and Faces & Figures

Branch `round-17/w5-collect-mutina`, worktree `/home/claude/wt/collect-c`, one commit on `55d637d`. Every page, data address
and PDF was read live (`maxAge: 0`) on 2026-11-21 with Firecrawl: markdown, links, images and raw HTML for pages, the PDF
parser for documents. Nothing was pushed. Only files under `scraping/` changed.

## In short: what Mutina calls each collection, and whether «Σκίαστρα» fits

**Emisferi by Note (design studio): yes, it fits, read as celosías.**
- What Mutina calls it:
  - Page title «… | Bricks | Mutina»; back link «All Bricks».
  - «the new three-dimensional element», «the module», «the system» (the page).
  - «Handcrafted 3D element» (the site's data).
  - «Non structural artisanal partition elements», and «the brick» (technical sheet, EN).
  - «conceived both as a partition wall and as a multifunctional architectural element» (Mutina's launch press release).
  - The Bricks index describes the whole family as «innovative 3D elements, designed to build decorative partition walls,
    architectural elements and exclusive pieces of furniture».
- Use: «Wall – indoor, outdoor.» (sheet and catalogue). The sheet adds «suitable for indoor and outdoor areas» («F2
  extreme exposure») and «residential and commercial areas».
- Mounting: inside painted wooden profiles («Linear profile 300», «Top profile 300», the top one «with removable sides …
  for ceiling fixing»).
  - The profiles are anchored on 4, 3 or 2 sides with «Fisher long shaft fixing SXR 8x80».
  - The largest wall is «MAX h300x200 cm», one scheme «MAX h250x100 cm». The sheet also says «maximum surfaces of 2mt x
    3mt or 3mt x 2mt».
  - The bricks are bonded with Mutina's adhesive, sold separately.
- The fit: Mutina's words describe a permeable partition wall of ceramic bricks, indoors and outdoors. That is the
  celosía sense of «Σκίαστρα / Celosias». Mutina never writes sun, shade, shading, louvre, slat or screen. The element has
  no slats and nothing to operate.

**Faces & Figures by Faye Toogood: no, it does not fit.**
- What Mutina calls it: a tile collection. Page title «… | Design Tiles | Mutina»; back link «All tiles».
- Its parts:
  - «field tiles» (Plain Tiles);
  - two «Figure» shapes that «create floor and wall coverings»;
  - «five high-relief figurative elements»;
  - «Face», «a special composition»;
  - the terracotta «Body Brick», which also has its own page in Mutina's Bricks index.
- Uses: floor and wall, indoor and outdoor. Glossy floors are «indoor residential use only». The figurative elements, Face
  and Body are walls only. Body is laid «exclusively in a linear, non-staggered arrangement» with adhesive.
- Nothing Mutina prints calls any piece a screen, a partition or a shading element. It belongs with Πλακάκια.

## 1. What I did

**The commit.**
- `c88cd94` feat: Mutina Emisferi and Faces & Figures, collected as printed from the maker's pages, its site data and nine
  PDFs, with 68 files on the download list.
- **Error in that message:** eight PDFs were read and listed, not nine. I did not amend it: the brief forbids rewriting
  history.

**Files, under `/home/claude/wt/collect-c/`:**
- `scraping/MUTINA/EMISFERI/EMISFERI.txt`: 12 addresses read, the owner's page first.
- `scraping/MUTINA/EMISFERI/data/collected.json`
- `scraping/MUTINA/FACES-FIGURES/FACES-FIGURES.txt`: 17 addresses.
- `scraping/MUTINA/FACES-FIGURES/data/collected.json`
- `scraping/_fetch/manifest-w5-mutina.jsonl`: 68 lines.
- `scraping/_fetch/images-map-w5-mutina.md`
- `raw/` in each folder, git-ignored: the pages as read (markdown, raw HTML, links, images, metadata), the site's data as
  JSON, robots.txt, the sitemap, and each PDF's reading as markdown.

`scraping/MUTINA/brand.json` exists and was not changed. No `content/`, component, script, `CLAUDE.md` or `DECISIONS.md`
file was touched.

**How the files were made.** The build scripts live outside the repository, in `/home/claude/w5-mutina-tools/`:
- Page strings are taken from the saved HTML and JSON by code, not retyped.
- Every value from a PDF is checked to occur, white space aside, in the saved reading of that PDF. A value that is not
  found stops the build.
- The manifest and the images map are generated from the two `collected.json` files, so all three agree line for line.

### Emisferi (`scraping/MUTINA/EMISFERI/`)

**Read.**
- robots.txt.
- The English page; the Italian page (the same pictures and PDFs; only the 3D archive has another address).
- The site's data `/api/collection/16854/compositions`, English and Italian: identical.
- The technical sheet (20 PDF pages, IT, EN, ES, FR) and the catalogue (12 pages).
- The Bricks index, the English sitemap, and the 3daysofdesign press page with its English press release (5 pages).

**Found.**
- One element, «33·33·10 cm (13’’·13’’·4’’)». Thickness «10 cm». Real size «33x33x10 cm with a tolerance of 5 mm
  (artisanal product)». «Artisanal», «Glazed ceramic produced by slip casting».
- One finish, described as «a matte and velvety finish». It is not an option.
- 3 colours: Beige, Light Blue, Brown. The site's data prints every colour in that one size, so the combinations are
  proved.
- 0 article codes. The data's item numbers (16883, 16955, 16956) are kept as `siteItem` (see section 4).
- 2 complementary profiles: names, the Italian descriptions, and one size printed near the linear profile («12,5·300·4
  cm»). Also the adhesive.
- A technical table of 11 rows:
  - UNI EN 772-16 «T2 – R2»; UNI EN 772-21:2011 «1%»; UNI EN 772-5:2016 «SO»/«S0»; UNI EN CEN/TS 772-22:2006 «F2»;
    D.M. 1401/2008 «C2»;
  - LEED 4.1 «5% recycled material»;
  - five rows «available upon request».
- 8 laying rows, 5 anchoring schemes and a packing row (9,18 pieces per m², one piece and 5,60 kg per box).
- 3 PDFs, 6 photographs, 3 colour pictures from the data (880) and 3 from the page's slider (440).
- 1 product («Emisferi») for a product page, besides the range.

**Not printed.**
- Article or colour codes.
- A second finish.
- A weight as a value; only the packing's kg per box.
- The profiles' codes and pictures, and the top profile's size.
- The installation video the sheet points to: it is not on the page.
- Pixel sizes, and any photograph's credit.

**Contradictions.** Recorded, not resolved:
- «SO» (EN, ES) against «S0» (IT, FR) in the soluble-salts row.
- «UNI EN 772-22» (EN) against «UNI EN 722-22» (IT, ES, FR).
- «tape casting» once against slip casting elsewhere.
- «Fisher» against «Fischer» (ES).
- The page's slider beige (photo 5862) is not the data's beige (photo 5848).
- The page's designer button links the Bouroullec designer page. The sitemap has `/en/designers/note-design-studio`.

### Faces & Figures (`scraping/MUTINA/FACES-FIGURES/`)

**Read.**
- The English and Italian collection pages.
- The site's data `/api/collection/17051/compositions`, English and Italian. Only two group names differ: «Fondi»,
  «Elementi Decorativi».
- Body's own pages, English and Italian, and its data `/api/collection/17083`: the same two items.
- The collection's technical sheet (60 pages) and catalogue (44).
- Body's technical sheet (20) and catalogue (12).
- The press page with its English press release (2).
- The Bricks index and the sitemap.

**Found.**
- Plain tiles:
  - 8 colour-finish items: Chalk, Sand, Clay and Mud, each Matt and Glossy.
  - 3 sizes, 15·15, 15·30 and 30·30 cm, 10 mm thick.
  - Real sizes 147x147, 298x147 and 298x298 mm, «+2mm tolerance».
  - Matt is «Unglazed and not rectified porcelain stoneware», glossy «Glazed …».
- Figure: 2 shapes, 20·30 cm, real «219x302 - 192x302 with ± 2mm tolerance.». 4 colours, matt only.
- Five figurative elements, Eyes, Ears, Mouths, Noses, Nipples: Chalk, Matt and Glossy, 15·15 and 15·30 cm, «3 designs»
  each, sold in sets of 6.
- Face: 8 elements, Chalk Matt or Glossy, sets of 8, three layout suggestions.
- Body: 3 shapes as one item, Chalk and Cotto, sets of 6. «Unglazed Terracotta produced by wet pressing», «Artisanal»,
  thickness «9 cm». Its sizes conflict (below).
- 26 data items. 0 article codes.
- Two technical tables, 17 and 8 rows:
  - ISO 10545/3 «0,1%»; R11 and C, matt; DCOF «0,78 matt»; pendulum «65 dry – matt 60 wet – matt».
  - Body: «>10%» water absorption, «F2 - extreme exposure».
- Laying for 4 parts, 6 plain-tile layouts, and 8 packing rows.
- 5 PDFs, 21 photographs, 27 data pictures.
- 8 products: Figure, Eyes, Ears, Mouths, Noses, Nipples, Face, Body.

**Not printed.**
- Article codes.
- Any table that ties a colour or finish to a size.
- Which designs of the elements come in 15·15 and which in 15·30.
- Whether a Figure box mixes both shapes.
- Slip-resistance values for glossy.
- Pixel sizes and photograph credits.
- An installation video on either page.

**Contradictions.**
- The page prints «15·15 cm (7”·7”)» and «15·30 cm (7”·12”)». The sheet and the catalogue print 6”.
- Body's size, five ways:
  - collection page «9,5·18·9 cm»;
  - Body page «9,5·18,5·9 cm (3,8’’·17,3’’·43,5’)»;
  - catalogues «9,5·18,5 cm», thickness «9 cm»;
  - sheet «9.5 x 18.5 x 9 cm», «± 5mm» (IT and ES «+5mm»);
  - site data Chalk «9,5 x 19,5cm x 9cm», Cotto «9,5 x 18,5cm x 9cm».
- The page's single «Thickness 10 mm» cannot be Body's 9 cm. This one is in this report only, not in the notes.
- Body's production: the page says «Production: Industrial» for the whole collection. Body's page, sheet and catalogues
  say «Artisanal».
- The English page prints the glossy material line in Italian.
- The press release says all parts are «glazed porcelain stoneware with coloured bodies». The sheet says matt is
  unglazed and Body is terracotta.
- The data's «Noses Glossy» large picture is named «Nipples_glossy». Both its versions are listed.
- The data gives «Nipples Matt» the size «36cm x 20cm».
- The Italian texts print «Chalk, and, Clay, Mud».

### robots.txt

`https://www.mutina.it/robots.txt`, read live first: `User-agent: *`, an empty `Disallow:` (everything allowed), and two
sitemaps. Every address read or listed is on www.mutina.it.

### The download list

68 lines:

| | Photographs | Pictures from the site's data or slider | PDFs | Total |
|---|---|---|---|---|
| Emisferi | 6 | 6 (3 × 880, 3 × 440) | 3: catalogue, technical sheet, press release | 15 |
| Faces & Figures | 21: 9 page photographs (one from Body's page), 12 gallery | 27 (26 × 880, 1 × 440) | 5: 2 catalogues, 2 technical sheets, press release | 53 |
| **All** | **27** | **33** | **8** | **68** |

- The openers and every photograph are the largest file the page links (`data-fancy-img`, names ending `_2640`).
- No logo line: Mutina's logo is already on disk, as `scraping/_logos/mutina.svg` from `manifest-images.jsonl` (fill
  `#1d1d1b`, dark on light).
- **Not listed**, each named in `collected.json` `notInManifest` and in the map:
  - The ZIP archives (fetch.py takes images, SVGs and PDFs only):
    - Emisferi: 3D CAD 75.47 KB, high-resolution images 56.98 MB, press images 19.77 MB.
    - Faces & Figures: textures 71.52 MB, Body 3D 2.79 MB, press images 75.73 MB.
  - The Italian press releases.
  - The designer portraits.
  - The 440 px slider pictures of Faces & Figures and Body: smaller copies, by name, of the data's 880 px ones.
  - Two photographs whose served file names duplicate listed ones.

## 2. How I checked it

- **Printed-value checks.** Both builds ran to the end. Every PDF-derived value was found verbatim in its saved reading,
  and the site data's items were cross-checked against their Italian versions.
- **The digest's own schema.** `parseCollected` and `parseBrandSidecar` from `scripts/lib/digest/schemas.ts` ran on both
  new files: OK.
  - This worktree has no `node_modules`, so a resolve hook outside the repository points `zod` at the main checkout's copy
    (4.6.7).
  - Controls: DIN's `collected.json` and `scraping/MUTINA/brand.json` also pass.
- **Manifest checks.** All 68 lines passed:
  - exactly `url`, `to`, `page` and `what`;
  - https on www.mutina.it, and no character `urllib` would refuse;
  - a target under `scraping/` with an image or PDF extension;
  - no duplicate within the list or with the other two manifests, and no file already at any target in either checkout;
  - `fetch.py`'s own `target_of` accepts every line;
  - robots.txt, as read, allows every address for `fetch.py`'s user agent;
  - every image and document in `collected.json` has exactly one line, with the same address.
- **Addresses checked live.** Two percent-encoded thumbnail addresses answered 200 `image/jpeg`: one with «ò», which the
  page writes as «o» plus a combining accent (`Nicolo%CC%80`), and one with spaces and brackets.
- **Scope.** `git show --stat HEAD` lists the six files above only. No co-author or attribution line. `raw/` is ignored.
- **Not run:** vitest, lint, type check, the digest, the build, `content:check`. No code or content changed, and the
  worktree has no dependencies. No page was looked at in a browser.

## 3. Not verified

- **No listed file has been seen.** Picture kinds come from where the page places each file, not from viewing. Pixel
  sizes are unknown: width and height are null everywhere, and someone must measure them after the download.
- **Only two addresses were requested,** and those were thumbnails. The other 66 listed addresses are the pages' and the
  data's own, not requested.
- **The PDF readings have these limits:**
  - Page numbers are not reliable, so values cite each PDF's language part and section instead.
  - Drawings are graphics.
  - On picture-only pages the parser invented text, and none of it is used. Examples: «MARK HARRISON / JOHN BURTON / AND
    MICHAEL WILSON» under Note's name, «MATTHEW HARRIS», «MADRID, ESPAÑA», a table in Chinese, and «Brown» among Body's
    colours.
- **To check on the rendered PDF pages:**
  - the pairing of each Emisferi anchoring scheme with its maximum;
  - the tie of «12,5·300·4 cm» to the linear profile;
  - «SO» or «S0»;
  - the labels of the six plain-tile layouts;
  - the sheets' «nominal sizes» cells (garbled, not recorded).
- **Not read:**
  - the installation videos;
  - Body's Italian data (lg=1);
  - the journal page about Faces & Figures and Otto;
  - the designer pages;
  - the Italian press releases;
  - the ZIP archives, including whether the high-resolution ones hold isolated pictures.
- **Read but cited only where they differ:** the sheets' Spanish and French parts.

## 4. Choices I made on the owner's behalf

1. **Categories.** `collection.category` is «shading» for Emisferi (the owner's filing) and «tiles» for Faces & Figures
   (Mutina's). The digest reads only the sidecar's category, so the Records track decides.
2. **No codes.** The site data's item numbers are recorded as `siteItem`, not as `code`.
   - They run in sequence with the pages' component numbers, and no document prints them.
   - DIN's file stores the same kind of number as `code`; the DIN record uses them only in file names.
3. **Plain-tile sizes carry no colours or surfaces.** Only a sentence ties them, so it is kept as `statement`: separate
   lists do not prove a combination. Emisferi's one size does carry its three colours: each data item prints that size.
4. **Body is one product of Faces & Figures,** as the collection page and its sheet present it. It also has its own
   Mutina page, catalogue and sheet; all three are read and listed.
5. **Product records alongside the ranges.** Emisferi has one product next to its range, for a product page. Faces &
   Figures has eight products.
   - Conflicting values carry source-named labels, as TERRE's weights did: «Nominal Sizes» (page) beside «SIZES»
     (catalogue), and «Nominal Sizes (Body page)».
6. **Extra keys**, so nothing printed is lost: `packing`, `laying`, `mounting`, `complementaryPieces`, `adhesive`,
   `layoutSuggestions`, `mutinaCalls`, `designerText` and `pageSpecs`.
   - Packing was recorded although DIN's collector did not. It is printed cleanly and gives the sets of 6 and 8 pieces.
   - The cleaning rows of the porcelain parts were left in the sheet.
   - The Records track must name the extra keys in `leftOut`, or give them a place.
7. **Invented parser text is not recorded,** including the three names under Note's studio and «Brown» under Body.
8. **Pictures:**
   - Emisferi's 440 px slider pictures are listed because its beige is a different photograph. The Faces & Figures slider
     pictures are not listed.
   - Body's photograph is taken from Body's page, where it is captioned «Body Chalk», not from the uncaptioned copy on the
     collection page.
9. **Addresses** are percent-encoded as a browser sends them. Target names drop accents, spaces and brackets. In page
   texts, non-breaking spaces became plain spaces.
10. **Press releases.** The English press releases are listed, because they are cited. The Italian ones are not.

## 5. Questions for the owner

1. **Emisferi's family.**
   - (a) «Σκίαστρα / Celosias», as you filed it.
   - (b) A new «Bricks» family for Mutina's 3D elements.
   - (c) Tiles.

   **Recommendation: (a).** Mutina's own words describe a partition wall of permeable bricks for indoors and outdoors.
   The proposed shading fields «slat» and «operation» do not apply. «material», «dimensions» and «mounting» do, and this
   first record should reshape the list.
2. **Faces & Figures' family.**
   - (a) Πλακάκια, with Body among its products.
   - (b) Πλακάκια, with Body as a record of its own, as Mutina's Bricks page has it.
   - (c) «Σκίαστρα», as you filed it.

   **Recommendation: (a).** Nothing Mutina prints makes any piece a screen or a partition.
3. **Plain tiles in each size.** Mutina's sentence says every size comes in every colour and finish, but no table proves it.
   - (a) Accept the sentence and show every combination as documented.
   - (b) Show sizes and colours, and each combination as «Κατόπιν ερωτήματος».
   - (c) Ask Mutina for the availability table.

   **Recommendation: (b) now, with (c).**
4. **The conflicting values:** Body's size, the 6”/7” inch values, the «Noses Glossy» picture, «Nipples Matt 36cm x 20cm»
   and Body's production.
   - (a) Ask Mutina, and publish them after the answer.
   - (b) Publish only what agrees (cm values, the sheet's real sizes), leaving the rest off meanwhile.
   - (c) Follow the technical sheet.

   **Recommendation: (b) with (a).** A record with flags is not published, so this lets the rest go ahead.
5. **Emisferi's profiles and adhesive.**
   - (a) Related products under your «q-companions» answer, with names and the sheet's text only.
   - (b) One line on the collection page.
   - (c) Leave them out.

   **Recommendation: (a),** with the profile's size withheld until the drawing is checked on the downloaded sheet.
6. **The high-resolution ZIPs**, which hold possibly isolated pictures (Emisferi 56.98 MB).
   - (a) Download Emisferi's by hand if its 880 px colour pictures prove unsuitable.
   - (b) Extend `fetch.py` to take ZIPs.
   - (c) Skip them.

   **Recommendation: (a)** only if needed; otherwise (c).

## 6. Found outside my task

- **Mutina's Emisferi page** sends its designer button to the Bouroullec page.
- **DIN's `collected.json` calls the site data's item numbers `code`;** these two files call them `siteItem`. The Records
  track should treat them alike.
- **`fetch.py` sends an address exactly as written.** Any manifest address with a space or a non-ASCII character fails.
  None of the three manifests has one now.
- **The digest takes thicknesses in mm only.** Emisferi («10 cm») and Body («9 cm») print cm, so their size rows will be
  refused as they stand.
- **Firecrawl's PDF parser invents people's and places' names** on picture pages. Future collectors should trust no name
  that appears only there.
- **`scraping/MUTINA/brand.json`'s summary** says «Ceramic tiles by Mutina S.p.a.», which no longer covers Bricks. Mutina's
  catalogues and press releases print a company text («For over twenty years, Mutina has shaped the essence of ceramics…»)
  that contains «leading designers» and «to shape beauty». I left the file unchanged.
- **My primary working directory was switched to `/home/claude/wt/collect-b`** during the task. I did not touch that
  directory.

## 7. For DECISIONS.md

**Mutina Emisferi and Faces & Figures, collected for the «Sunbreaks» request (round 17, wave 5, `c88cd94`).** Both pages
the owner filed under «Sunbreaks» were read live on 2026-11-21, with the site's own data, their Italian versions, Body's
own page and eight PDFs. The commit message says nine; it is eight.

- **Emisferi** is a three-dimensional element of Mutina's Bricks line: «Non structural artisanal partition elements»,
  «conceived both as a partition wall». Use: «Wall – indoor, outdoor.»
  - Mounted in painted wooden profiles anchored on 2 to 4 sides, up to h300x200 cm.
  - One 33·33·10 cm element in three colours, with no codes.
  - An 11-row UNI EN 772 table.
  - It fits «Σκίαστρα» read as celosías.
- **Faces & Figures** is a tile collection, and «Σκίαστρα» does not fit it:
  - plain tiles in four colours, matt and glossy, in three sizes;
  - Figure, matt only;
  - five figurative elements and Face, in Chalk;
  - the terracotta Body brick, also on Mutina's Bricks index;
  - two technical tables.
- Download list `scraping/_fetch/manifest-w5-mutina.jsonl`: 68 lines (27 photographs, 33 pictures from the site's data,
  8 PDFs). The images map is `scraping/_fetch/images-map-w5-mutina.md`.
- **Conflicts recorded, not resolved:**
  - Body's size (18, 18,5 or 19,5 cm);
  - 6” or 7” for 15 cm;
  - Body's production (Industrial or Artisanal);
  - the press release's «glazed … coloured bodies»;
  - the «Noses Glossy» picture named Nipples;
  - «Nipples Matt 36cm x 20cm»;
  - «SO» or «S0»;
  - 772-22 or 722-22.
- **Mine:** categories shading and tiles; item numbers as `siteItem`; plain-tile sizes without combinations; Body as a
  product; packing kept; invented parser text dropped.
- **Checks:** the digest's `parseCollected` passes on both files. Every PDF value was found in its reading. All 68 lines
  pass `fetch.py`'s `target_of` and robots.txt. Two encoded addresses answered 200.
- **Not verified:** no file seen; pixel sizes; PDF page numbers and drawings; the installation videos.
- **Open:** the owner's answers on the two families, the plain-tile combinations, the conflicts, the profiles and the
  ZIPs; measuring pixel sizes after the download; thickness in cm for the digest.
