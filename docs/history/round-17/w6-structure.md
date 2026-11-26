# Round 17, wave 6: Structure

*The agent's environment refused its report file, so it gave the report in its hand-back, as the brief allows. The orchestrator saved that text here, word for word.*

## Status
- **Committed:** five commits, one per item, on `round-17/w6-structure` in `/home/claude/wt/w5-woodstone`, based on `0dcab98`. Each was made with a plain `git commit` and the repository's own identity, with no co-author, attribution or session line. Nothing was pushed and no history was rewritten. The work tree is clean.
- **Passed** (final run, one flock job, at HEAD `855e6de`):
  - lint: exit 0
  - typecheck: exit 0
  - content:check: "429 files, no problems (stage: review)", exit 0
  - whole unit suite: 310 files, 4654 tests passed, 8 skipped, exit 0
  - production build: exit 0, 1026 pages
  - Chrome: `tests/e2e/enquiry.spec.ts` alone, with my own config on port 3405: 32 passed
- **Failed:** nothing.
- **Open, my item touches it:** on the Είδη υγιεινής listing (`/categories/sanitary`, both languages) the two new seats are cards with the system's «Εικόνα σε αναμονή» frame, not lines of their name. The listing's filter grid has no line form, and changing that is layout, which is not mine. They become ordinary cards once their pictures are downloaded. Details under "Not done / open".
- **Not verified:** see section 3.
- My servers on 3401 and 3402 are stopped. I matched each process's folder (`/tmp/w6s/base`, `/home/claude/wt/w5-woodstone`) before stopping it by PID.

| Commit | Item | Subject |
| --- | --- | --- |
| `7cbfbcf` | 5 | fix: npm run verify, check 3, skips the makers' collected data under scraping/ |
| `b807007` | 3 | feat: drawings cut from the makers' data sheets name the owner's answer of 22 November, which covers them |
| `6ba0600` | 4 | test: the three sample pages are served in the review stage only, so they come off at launch |
| `beb6bf7` | 1 | feat: terrazzo moves under Natural materials, and «Όψη terrazzo» stays a tile look for tiles that imitate it |
| `855e6de` | 2 | feat: Flaminia App's two WC seats become products, and the WCs they fit point to them |

## 1. What I did

### Item 1: Terrazzo under Natural materials (`beb6bf7`)

**Which collections are which, read from the records:**
- **Real terrazzo:** Euval Matheria, filed under `natural-materials` / `natural-terrazzo`. Euval prints «EUVAL® is a terrazzo produced with marble grits and white cement».
- **Tiles that imitate terrazzo:** none. I read all eight tile records (Kronos Kore, Giant, Crush, Pierre Vive; Florim Glam Luxe, SensiTerre; Mutina DIN, Faces & Figures) and none says terrazzo.
  - Kronos Crush "evokes the character of Palladiana" (Kronos's journal, p. 10). Palladiana is a terrazzo technique, but Kronos never calls Crush terrazzo, so I left it unfiled (question 1).
  - So «Όψη terrazzo» / "Terrazzo look" holds nothing today. By D-07 it has no menu link, tab, filter option or page until a tile record is filed under it.

**Changes, the same in Greek and English:**
- **Taxonomy:** not changed. «Όψη terrazzo» stays a tile look; «Φυσικό terrazzo» and «Επιφάνειες» stay under «Φυσικά υλικά».
- **Menu:**
  - Still 14 categories. Terrazzo was already hidden there because it was empty.
  - I removed the code that made Terrazzo a separate entry: in `nav.ts` `TERRAZZO`, `isPromotedSub`, `promotedSubOf`, `entryShown`, `SUB_PREVIEWS`; in `catalogue-records.ts` `entryHolds` became `categoryHolds`; plus `categories.ts`, `enquiry-category.ts`, `CreditsView`.
  - In the open menu «Φυσικά υλικά» now lists «Φυσικό terrazzo» under it, linking to `/categories/natural-materials/natural-terrazzo`.
  - Order: Πλακάκια, Φυσικά υλικά, Είδη υγιεινής…
- **Category pages:**
  - Natural materials' sub-categories get their own pages, as the tile looks do: new route `app/[locale]/(site)/categories/natural-materials/[sub]/page.tsx`, plus `hasSubPages` and a generic `subCategoryHref`.
  - `/categories/natural-materials` opens on tabs «Όλα | Φυσικό terrazzo».
  - The sub page lists Matheria and is titled «Φυσικό terrazzo · Φυσικά υλικά».
  - `/categories/natural-materials/surfaces` answers Not found while it is empty.
  - Matheria's trail and kicker now read Φυσικά υλικά › Φυσικό terrazzo («Euval · Φυσικό terrazzo»).
- **Filters:** the tile listing's look filter offers «Όψη terrazzo» only for tiles filed under it (none today), never for Matheria. Matheria is not in the tile listing.
- **Home and spaces:**
  - Terrazzo's entry is gone: 15 entries become 14. It was an enquiry tile, «Terrazzo · Euval», with Matheria's photograph.
  - «Δάπεδα και τοίχοι» now reads Πλακάκια · Φυσικά υλικά · Παρκέ; the space holds tiles, natural materials, parquet and wall panels.
  - The empty Καμπίνες page's "see also" tiles follow the same change.
- **Brands:** Euval stands under «Φυσικά υλικά» / "Natural materials" (`category-brands.ts`).
- **Search:** a collection is also found by the taxonomy labels of where it is filed. These words are used for matching and never shown (`site-search.ts`, new; `withPlaces` in `search-index.ts`; `collectionPlaces` in `catalogue-records.ts`).
  - «terrazzo», «φυσικό terrazzo», «Φυσικά υλικά» and "natural terrazzo" find Matheria.
  - «όψη terrazzo» and "terrazzo look" find nothing today.
  - «όψη πέτρας» and "stone look" find Pierre Vive.
- **Sitemap:** `servedPagePaths` adds the Natural materials sub pages that hold something, and never the empty tile look.
- **Credits:** `public/categories/terrazzo-matheria.jpg` was shown only by the Terrazzo entry. It left `credits.json`, `public/categories/` and the fetch script's list, so the credits page lists 6 photographs instead of 7. An enquiry preset `?category=terrazzo` now names nothing.
- **Redirects:** none, because no address that answered a page changed. `/categories/tiles/terrazzo` answered Not found before and after, and it stays the look's address for the tiles that will imitate terrazzo. A test proves `redirects.json` names no terrazzo address.
- **Tests:** new `tests/prototype/terrazzo-natural-materials.test.tsx` (14 tests). Updated: nav-categories, empty-categories, spaces, contact-preset, credits-view, category-photos, brands, the taxonomy test (a comment only), and `tests/e2e/enquiry.spec.ts` (its terrazzo preset became enclosures; a test checks that "terrazzo" presets nothing).

### Item 2: Flaminia App's two WC seats (`855e6de`)

**Reading Flaminia's pages:**
- Pages read on 2026-11-22 at about 12:49 with the page reader's basic proxy, never stealth: `…/copriwater-en/quick-app-2/` (QKCW07) and `…/quick-app-slim/` (QKCW09).
- One call at 12:48:16 was refused for credits, before the allowance returned at 12:48:54. I retried it afterwards with the same settings.
- I checked the copy of robots.txt on file, then read it again. It is unchanged: product pages and `/wp-content/uploads/` are allowed.
- The raw markdown is kept, git-ignored, in `scraping/FLAMINIA/APP/raw/pages/product_wc_copriwater-en_quick-app-2.md` and `…_quick-app-slim.md`. `APP.txt` lists both pages.
- I rendered and looked at the seat sheets (App_en.pdf pp. 36–37) and each WC's own sheet.

**What the records hold, as printed:**
- Names, joining the two heading lines as the collector named every App product: «QUICK / APP soft-closing wrapping seat & cover» and «QUICK / APP soft-closing SLIM seat & cover».
- Code, type line, and the description line as the summary.
- Colours with their printed codes:
  - QKCW07: White - glossy «QKCW07.» alone.
  - QKCW09: Argilla, White, Carbone, Cenere, Black and Fango, coded QKCW09ARG / «QKCW09.» / CAR / CEN / NER / FAN.
- Code and Weight «3 kg», from the seat sheet.
- Downloads offered on request: DATA SHEET, 2D FILE (the shared CW03-05-07-09_2D.zip) and 3D FILE (AP118G_3D.zip, as the seat page links it).
- Left out, for the reasons the sidecar already gives: the pallet line, the year, the complements and the drawing note.
- Sizes are on drawings only and were not read, as for every App product.
- No picture is on file. Each record's unknown list says so.

**Ties, both ways, with the proof in `site.json`:**
- Each seat ↔ AP118, AP118G, AP118S, AP119G and AP117RG.
- Proof: the seat's sheet («Wall hung wc App (AP118 - AP118G - AP118S)», «Wall hung wc MiniApp (AP119 - AP119G)», «App back to wall wc (AP117G - AP117RG)»), each WC's own sheet, and the seat page's "Matching products".
- AP117G and AP119 have no records.
- KITAP116G is not tied: its kit includes its own seat, APCW07.

**Pages:**
- A WC's page lists both seats under «Από τη συλλογή APP - APPLIGHT» as lines of their names, with no picture.
- A seat's page shows the system's pending frame, as the photo-less Tubes and Kronos pages already do, and the five WCs as cards.
- App's page shows 13 products. The seats are lines under «Άλλα είδη», beside the urinal cover.
- Search shows the system's grid icon for them.

**Download list:** `scraping/_fetch/manifest-w6-structure.jsonl`, 9 lines in the brief's format, all on `https://www.ceramicaflaminia.it/wp-content/uploads/…` and saved under `scraping/FLAMINIA/APP/images|documents/`:
- 2 product pictures (`LK-QKCW07_imm-prod-2.png`, `LK-QKCW09_imm-prod-3.png`)
- 5 room photographs whose alt text and file name name the seat
- the 2 seats' own data sheets

**Collected data corrected:** the Complements of AP118S, AP118G, AP117RG and AP119G had dropped the SLIM seat's line. I completed them as the rendered sheets print them, with a note.

**Digest change (shared, opt-in):** a collected product may carry `retrieved`, the day its own page was read, and its website source names that day. This touches `schemas.ts`, `products.ts` and `leftout.ts`. No other record changes.

**Out, as asked:** the urinal AP28G and the TWO, HOOP and FOLD accessories. The seats APCW10 and APCW07 are also out.

**Records** changed only through `npm run digest -- scraping/FLAMINIA/APP`.

**Tests:** new `tests/prototype/flaminia-app-seats.test.tsx` (11 tests), plus 2 digest tests.

### Item 3: drawings under the rights statement (`b807007`)

- `scripts/lib/rights.ts` adds `OWNER_DRAWINGS_STATEMENT`: «The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01), as he extended it on 2026-11-22 (… he answered that they are covered by it)…».
- Brand files can state a `rights.drawings` line (schema in `scripts/lib/digest/schemas.ts`). In the digest, `media.ts` gains `isSheetDrawing` and `imageRights(ctx, image)`, used from `products.ts` and `decor-products.ts`:
  - A picture of kind «drawing» read from a PDF is cleared under the `drawings` line.
  - Without that line, such a drawing stays under review.
  - Photographs keep the statement, as before.
- `scraping/TREEMME/brand.json` states the line. Treemme's are the only records that show drawings cut from sheets. `scraping/README.md` documents the line.
- **What it clears:** Aurelia's 12 drawings, each the card and the only picture of its product. That is 24 picture entries in 12 product records.
  - Nothing on any page changes. These drawings were already shown, cleared under the statement of 2026-11-20, which spoke of photographs and logos. They now name the answer that covers them.
  - Aurelia was redigested using Treemme's git-ignored images and documents, copied from `/home/claude/afoideli-web/scraping/TREEMME/AURELIA`. Its `collected.json` is identical. Only `rightsSource` changed; no media file changed.
- Flaminia App's and Tubes TERRE's sheet "drawings" are whole-page renders that their sidecars keep off the pages. They get no drawings line and are not cleared.
- **Tests:**
  - digest: 4 cases
  - `tests/scripts/clear-image-rights.test.ts`: the answer's text; the drawings line in the brand files where a record shows such a drawing and nowhere else; the 24 pictures; every other picture still under the statement or the confirmation

### Item 4: the sample pages at launch (`6ba0600`): it already held; tests added

- Highline, Backwall and Flow are the design system's demo models (`/products/dave-cabinet-highline`, `/products/dave-cabinet-backwall`, `/products/flow`). The demo goes only through `components/prototype/demo-catalogue.ts`, which serves it only while `getStage() === "review"` (`demoShown`). Production already served none of them; no code changed.
- `tests/prototype/sample-pages-production.test.tsx` (7 tests) runs the production stage over a copy that publishes Flaminia App, Zebis Smile and Kronos. It checks:
  - no sample page in either language
  - no sample card on the furniture or sanitary listings
  - no link from Home, Kronos's page, the bathroom space or the Collections index
  - no sample photograph on Home
  - no search result
  - no sitemap line
- Mutation check: with `demoShown()` forced true at production, all 7 fail.
- `tests/prototype/sample-pages.test.tsx` (6 tests): in review the samples keep their pages, cards, search results, Home photograph and served paths.

### Item 5: verify check 3 (`7cbfbcf`)

`scripts/verify.ts` now skips `scraping/`, as it already skipped `docs/` and `public/brands/`. Check 3 on this checkout scans 1488 files and lists only the four stylesheets: 36 lines in `styles/floor-bath/` (bridge.css, home.css, restyle-catalogue.css, restyle-forms.css). A new test in `tests/scripts/verify.test.ts` covers it.

## 2. How I checked

- **Final checks:** the results are in the Status section above. Each log ends with "exit 0", in `/tmp/w6s/final-{lint,typecheck,content,vitest,build}.log`.
  - The build's 4 Turbopack warnings are all in `lib/content/sources/files.ts`, which I did not touch.
  - The unit suite prints jsdom's "Not implemented: navigation to another Document" once. It does not come from my files: my 7 new and changed test files run alone print nothing of it (95 passed).
- **Chrome:** only `tests/e2e/enquiry.spec.ts`, which I changed, with `/home/claude/round17/tools-w6-structure/pw.enquiry.config.mjs`. 32 passed. The whole Chrome suite was not run, as instructed.
- **Crawl:** the base `0dcab98` was built in `/tmp/w6s/base` and served on 3401; HEAD `855e6de` was served on 3402. The crawl stores normalised HTML.
  - Tools are in `/home/claude/round17/tools-w6-structure/`: `crawl.mjs`, `htmldiff.py`; the crawls are `html-before`, `html-after1` (after item 1) and `html-after2` (HEAD).
  - Addresses: 915 before (892 answered 200, 18 redirects 308, 5 Not found 404) and 919 after (898, 18 and 3).
  - Status changes: `natural-terrazzo` 404 → 200 in both languages, and the 4 seat pages are new.
  - The 3 remaining Not found answers are `tiles/terrazzo` in both languages and `natural-materials/surfaces`, all on purpose.
  - **44 pages differ, all accounted for.** Items 3, 4 and 5 change no page: Aurelia's 24 pages are identical, because `rightsSource` is not rendered.
  - Item 1, 18 pages (9 in each language):
    - Brands index: Euval's line.
    - Euval's brand page: its category line.
    - Empty Καμπίνες page: its "see also" tiles.
    - Natural materials page: the tabs.
    - New natural-terrazzo page.
    - Matheria: trail and kicker.
    - Credits: 7 → 6 photographs.
    - Home: entries 15 → 14, and the floors line.
    - Floors and walls space: 5 → 4 categories.
  - Item 2, 26 pages:
    - The 4 new seat pages.
    - App's page in both languages: 11 → 13 products; «Άλλα είδη» 1 → 3, with two lines.
    - 10 WC pages (AP117RG, AP118, AP118G, AP118S, AP119G, both languages): a new «Από τη συλλογή APP - APPLIGHT» section with two seat lines.
    - `/categories/sanitary` in both languages: 38 → 40 products. The filter counts change: Ceramica Flaminia and APP 11 → 13, Άλλα είδη 1 → 3, White - glossy 11 → 13, Argilla 9 → 10, Carbone and Cenere 10 → 11, Black and Fango 6 → 7. Two seat cards with pending frames appear.
    - App's collection card reads «13 προϊόντα» instead of 11 on `sanitary/wc`, `sanitary/washbasins`, the Collections index and the bathroom space, in both languages (8 pages).
- **Screenshots:** 53 in `/home/claude/round17/shots/w6/structure/`, indexed in `views.json`. I looked at every one.
  - Before and after: the open menu; Home's entries; the Natural materials page; the Tiles page; App's page; AP118 with its seats; Matheria's head; the sanitary listing's «Άλλα είδη» group.
  - After only (new pages): natural-terrazzo, QKCW07 and QKCW09.
  - Sizes: Greek 1440 and 390, English 1440.
  - Every shot: one h1, no horizontal overflow, no broken image, no failed request, no page error.

## 3. Not verified

- `npm run verify` as a whole was not run, because it starts its own server. Check 3 was run on this checkout and is covered by its test.
- The whole Chrome suite, Firefox and WebKit were not run.
- The production stage was never built or crawled. It is proved only by unit tests at the production stage over published copy.
- **The seats:**
  - Their own data sheets (QKCW07_en.pdf, QKCW09_en.pdf) are not on file and not read. Their facts come from the seat pages and App_en.pdf pp. 36–37.
  - Their pictures and room photographs are not downloaded, and the per-colour pictures on their pages were not read.
  - Their sizes were not read.
- Aurelia's redigest used Treemme files copied from the main checkout (`/home/claude/afoideli-web`), not files downloaded for this branch.
- Screens were checked only in Chrome, at 1440 and 390. The search popover was not shot.

## 4. Not done / open

**The seats on the sanitary listing.** `ProductListing` gives every product to the filter grid as a card (FilterBar has no line form). So on `/categories/sanitary` both seats are cards with the system's «Εικόνα σε αναμονή» frame. This breaks the round-17 rule "never an empty frame / a product without a photograph is a line of its name" on that one listing. It is the first category listing to hold a product without a photograph: furniture, taps and sanitary had none before.

I did not change it because it is layout (not mine). Ways out (question 2):
- Download the two product pictures in my list and redigest. The seats then become normal cards.
- Or have a layout agent give the category listings the line form.

## 5. Choices made on the owner's behalf

1. Kronos Crush is not filed under «Όψη terrazzo».
2. No redirect. `/categories/tiles/terrazzo` stays reserved for the look.
3. «Φυσικό terrazzo» gets its own page and tab, as the tile looks do, and Matheria's trail names it.
4. Terrazzo's Home photograph is removed with its entry.
5. Search matches a collection by the labels of where it is filed.
6. **The seats:**
   - Names follow the collector's rule for App (the two heading lines joined).
   - AP118S is tied even though both seat pages leave it out of "Matching products", because both seat sheets and AP118S's own sheet name it.
   - KITAP116G is not tied.
   - The seats are grouped under «Άλλα είδη».
   - Room photographs are listed for download, but nothing about them is recorded yet.
7. Only Treemme's brand file gets the drawings line.
8. The digest dates a product by its own page's reading day when `collected.json` gives one.

## 6. Questions for the owner

1. **Kronos Crush** recalls Palladiana, a terrazzo technique, but Kronos never calls it terrazzo. Should it go under «Όψη terrazzo»?
   - (a) Leave it unfiled. **Recommended**, because the maker does not say terrazzo.
   - (b) File it under «Όψη terrazzo». The look then appears in the menu, a tab, a filter and a page.
   - (c) Ask Kronos first.
2. **The seats on the Είδη υγιεινής listing until their pictures arrive** (section 4):
   - (a) Run the downloader on `manifest-w6-structure.jsonl` and have the pictures added. **Recommended.**
   - (b) Accept the «Εικόνα σε αναμονή» frame until then.
   - (c) Have category listings show a product without a photograph as a line of its name, as collection pages do. This is a layout change.
3. **Room photographs that show a seat among other products** (one shows Flaminia's Quick QK116 WC):
   - (a) Show them in the seat's gallery after its product picture, captioned by role. **Recommended.**
   - (b) Use product pictures only.
4. **Flaminia's other App seats**, APCW10 and APCW07 (APCW07 comes in KITAP116G's kit):
   - (a) Leave them out until you ask. **Recommended.**
   - (b) Add them the same way.

## 7. Found outside the task

- **App's «Άλλα είδη» at 390 px.** The group keeps half width, as the owner's answer "a small group keeps its own width" says, so the long seat names wrap word by word.
- **Greek in capitals by CSS.** Brand lines, counts and tabs are set in capitals by CSS («1 ΠΡΟΪΟΝ», «CERAMICA FLAMINIA · APP - APPLIGHT»). CLAUDE.md forbids `text-transform: uppercase`. This was already there (D-13).
- **The «Τύπος» fact.** A seat's page lists «Τύπος» among its facts, as the urinal cover's page does; the template does this for products with few facts.
- **AP118S on the seat pages.** Flaminia's seat pages leave AP118S out of "Matching products", although the sheets name it.
- **Old terrazzo fixture.** `tests/mail/enquiry.test.ts` still uses the fixture string «Πλακάκια · Όψη terrazzo». It is harmless; I left it.
- **Taxonomy flags.** The taxonomy still marks natural-materials, its two sub-categories and wall-panels as `proposed: true`. I left the flags.

## 8. For DECISIONS.md (proposed text; I did not edit the file)

- **2026-11-22, terrazzo:** Terrazzo is a natural material. Real terrazzo is «Φυσικό terrazzo» under «Φυσικά υλικά» (Euval Matheria), with its own page. «Όψη terrazzo» stays a tile look for tiles that imitate it; it is empty until a tile record says so, and hidden by D-07. Terrazzo has no entry of its own. `/categories/tiles/terrazzo` is kept and nothing redirects.
- **2026-11-22, App seats:** Flaminia App's seats QKCW07 and QKCW09 are products. Both are tied, both ways, to AP118, AP118G, AP118S, AP119G and AP117RG, as the sheets print. APCW07 and APCW10 are out.
- **2026-11-22, D-02 / I-01 extended:** the owner's statement of 2026-11-20 covers drawings cut from the makers' data sheets. A brand file states this in `rights.drawings`; without that line such drawings stay under review. Treemme's file states it, which covers Aurelia's 12 drawings.
- **Sample pages:** Highline, Backwall and Flow exist only in the review stage (`demoShown`); production serves none of them. Tested.
- **verify check 3:** it skips `scraping/`.

## 9. Owner answers built, and how to see them

Build and start the branch (`npm run build`, then `npx next start -p <port>` in `/home/claude/wt/w5-woodstone`). English pages are under `/en`. Or see the screenshots in `/home/claude/round17/shots/w6/structure/`.

- **"Move Terrazzo under Natural materials, and keep «Όψη terrazzo» for tiles that imitate it":**
  - the open menu
  - `/categories/natural-materials`
  - `/categories/natural-materials/natural-terrazzo`
  - `/collections/euval-matheria`
  - Home
  - `/brands`
  - a search for «terrazzo»
- **"Add them as products, so that App's WCs can point to them":**
  - `/products/ceramica-flaminia-app-qkcw07`
  - `/products/ceramica-flaminia-app-qkcw09`
  - `/products/ceramica-flaminia-app-ap118`
  - `/collections/ceramica-flaminia-app`
  - `/categories/sanitary`
- **"Take them off at launch":** in review the three sample pages answer; at production they answer Not found (`tests/prototype/sample-pages-production.test.tsx`).
- **Drawings covered by the statement:** `rightsSource` in `content/products/treemme-aurelia-*.json`. Nothing visible changes.

## 10. Shared files changed

- **Digest** (shared by every records agent): `scripts/lib/digest/schemas.ts`, `media.ts`, `products.ts`, `decor-products.ts`, `leftout.ts`.
- **Scripts:** `scripts/lib/rights.ts`, `scripts/verify.ts`, `scripts/fetch-category-photos.ts`.
- **Scraping:** `scraping/README.md`, `scraping/TREEMME/brand.json`.
- **Site:**
  - `components/prototype/`: `nav.ts`, `catalogue-records.ts`, `categories.ts`, `CategoryViews.tsx`, `CreditsView.tsx`, `Shell.tsx`, `search-index.ts`, `site-search.ts` (new), `site-pages.ts`, `page-titles.ts`, `spaces.ts`, `category-brands.ts`, `enquiry-category.ts`
  - `app/[locale]/(site)/credits/page.tsx`
  - the new route `app/[locale]/(site)/categories/natural-materials/[sub]/page.tsx`
  - `public/categories/credits.json`; `public/categories/terrazzo-matheria.jpg` deleted
- **Shared list tests:**
  - `tests/prototype/brands.test.ts`: two existing lines changed. Euval's category line went from 'Terrazzo' to «Φυσικά υλικά» / "Natural materials" in both languages, because the owner's answer changes that fact. Every other line is kept.
  - `collections-index.test.tsx` and `brand-list.test.tsx`: not touched.
- **Other tests:** nav-categories, empty-categories, spaces, contact-preset, credits-view, category-photos, taxonomy (comment only), `tests/e2e/enquiry.spec.ts`, digest-products, clear-image-rights, verify, and my 4 new test files.
- **Records**, changed only through the digest:
  - `content/products/treemme-aurelia-*.json` (12 records, `rightsSource` only)
  - `content/collections/ceramica-flaminia-app.json`
  - the 5 WC records
  - 2 new seat records
- **Scraping data:** `scraping/FLAMINIA/APP/{APP.txt, data/collected.json, data/site.json}` and the new `scraping/_fetch/manifest-w6-structure.jsonl`.

## 11. Message keys added

None.

## 12. What a later agent must still do

1. **After the owner runs the downloader** on `manifest-w6-structure.jsonl`:
   - add the seats' pictures to `scraping/FLAMINIA/APP/data/collected.json`, product picture first, room photographs captioned by role
   - run `npm run digest -- scraping/FLAMINIA/APP`
   - read the seats' own sheets and compare them with App_en.pdf pp. 36–37
2. **Merge order for the drawings.** The new digest rule and Treemme's `rights.drawings` line must land together, before any redigest of Aurelia; the Technical agent may redigest it. A redigest with this digest but without Treemme's line puts Aurelia's 12 drawings under review, which takes them off production. After the merge, `tests/scripts/clear-image-rights.test.ts` checks that the 24 entries name the answer.
3. **API changes another branch may need to adapt to.**
   - `nav.ts` no longer exports `TERRAZZO`, `isPromotedSub`, `promotedSubOf`, `entryShown` or `SUB_PREVIEWS`.
   - `categoryNavLinks(locale)` and `photoSources(locale)` lost their `shown` argument.
   - `CreditsView` lost its `shown` prop.
   - `Shell` uses `siteSearchIndex(locale)`.
4. **Pages that appear later on their own.** Beat (Επιφάνειες) gets the `natural-materials/surfaces` page once its records are filed there. A tile collection filed under «Όψη terrazzo» brings the look back in the menu, tabs, filter and page.
5. **The sanitary listing's line form**, if the owner chooses option (c) in question 2.
