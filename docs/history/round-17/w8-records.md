# Wave 8 Records report

*Saved by the orchestrator from the agent's hand-back: the environment refused the report file from this agent.*

Branch `round-17/w8-records` in `/home/claude/afoideli-web`, from `c7015f2`. It has 20 commits, none pushed. The working tree is clean, the server on port 3426 is stopped and `.next/cache` is deleted.

There are no co-author or attribution lines in the commits. The task's rule says none, and a later system note asked for them; I followed the task.

### 1. Findings and decisions: what I did

| Finding or decision | Commit | State |
|---|---|---|
| RD-04, CN-18 | `166bce1`, `63e1f8f`, `f79eb31` | Settled. |
| RD-13, CN-19, CD-15, RD-12 | `d61f965`, `63e1f8f` | Settled. |
| CN-05 | `5f1823f` | Settled. |
| CN-02 | `73abb7f`, `36d6b7d` | Down from 33 problems to 26. The 26 left need the owner or a maker (listed below). |
| CN-08 | `36d6b7d` | Settled. SMILE 120 is no longer flagged, which needs the owner's confirmation. |
| CN-13 | `8f3f050` | Settled. |
| RD-16 | `dbbf33b` | Settled. Impregnati was digested again and came out the same. |
| Greek-words rule: 4Design | `59d40e9` | Settled. |
| Greek-words rule: Testadura | `b316e18` | Settled. |
| Greek-words rule: Street's «prof.» | none | **Not settled.** The change was refused (see below). |
| CN-26 | `d0186e5` | Settled for Glam Luxe (now under marble), DIN and Faces & Figures (reason in `unknown`). Kronos Giant waits: it cannot be digested here. |
| CN-31 | `7c60111`, `3fd15ca` | Settled. |
| CN-20 | `31590c1`, `e7fe908`, `586995b` | Settled for every digested record. What is left is in section 6. |
| RD-14 | `754f42d` | Settled for the digested collections. |
| RD-15 | `958efdc` | Partly settled. |
| CN-32 | `f79eb31` | Settled. |
| Tidy | `fb94406` | A duplicated comment in `scripts/lib/digest/schemas.ts` removed. |

**Why «prof.» is not settled.** Translating it in the technical headings alone would make Street's page disagree with its configurations table. A configurations cell holds one string for both languages, so the table needs `lib/content/schemas/records.ts` to accept a two-language cell and `lib/content/resolve/records.ts` to read it. My edit to those two files was refused by the permission system. I did not work around it.

**The four hand-kept collections.** `63e1f8f` adds a "Kept by hand until the collection is collected again…" sentence to the `unknown` list of Nostromo, Poetica, Itaca and Octo X. Nothing else in those records changed except the CN-05 figures. New tests find these collections from the files rather than by name:
- `tests/content/hand-kept.ts` (helper)
- `hand-kept.test.ts`
- `hand-kept-figures.test.ts`, which now derives its subjects instead of naming Nostromo and Poetica.

**RD-14 (pictures stored twice).**
- The digest now hashes each planned file (`scripts/lib/digest/share.ts`, pure). Each group of identical pictures is written once: in the folder its pictures share, else in the collection's folder. Every record then names that one file.
- A rerun also tidies product folders and removes any it leaves empty. A shared name that the collection's folder already gives to a different picture is refused.
- Result: 37 product records changed, and only in their picture paths. For all 55 changed paths, the new file has the same sha-256 as the old one. 44 copies (2.35 MB) are gone and 11 files moved to their collection's folder. Duplicate groups went from 60 to 34.
- Left alone: 32 groups in the hand-kept collections (their records stay byte for byte), and Florim's two trim drawings shared by Glam Luxe and SensiTerre (a digest only writes its own collection's folders).
- New test `tests/content/shared-pictures.test.ts`. It fails on the records before this change and passes after.

**RD-15 (pictures wider than 1,920 px).**
- `public/floor-bath/landing-surfaces.jpg` is now 1,920×1,200 and 1.05 MB (was 2,640×1,650, 1.9 MB). It was saved with the original's quantization tables, 4:4:4 sampling, progressive scan and sRGB profile.
- Simulating what the optimizer serves at every width (WebP, quality 75): same pixel sizes, old and new 41–43 dB apart from 640 px up. Home's HTML is unchanged because the hero uses `fill`.
- That file is outside my listed folders (`public/floor-bath/`); this is a touch to note.
- Not done: `landing-kitchens.jpg` is really a WebP under a `.jpg` name, only 80 px too wide; re-encoding it would lose about 1 dB for 42 KB saved. The two logos come later, as you said. Itaca's 18 photographs (2,000 px) and the 2,400 px openers of Nostromo and Octo X belong to hand-kept records that state those sizes.

**Files deleted.**
- `scripts/import-scraped.ts` and the nine files of `scripts/lib/scraped/`
- `scraping/FANTINI/NOSTROMO/build-records.mjs` and its `records/` (44 files)
- `scraping/SCAVOLINI/POETICA/build-records.mjs` and its `records/` (11 files)
- `scripts/import-configurators.ts`
- `prototype-data/catalogue.json`
- `scripts/lib/digest/technical-glossary.ts` (its test was renamed to `words.test.ts`)
- `tests/scripts/import-scraped.test.ts`, `tests/scripts/scavolini-poetica.test.ts`, `tests/content/nostromo-technical.test.ts`
- the eight raw-data tests in `tests/prototype/itaca.test.ts` and `tests/prototype/octo-x.test.ts`
- the npm scripts `import:scraped` and `import:configurators`
- 44 duplicate pictures (RD-14)

I searched code, tests, scripts, `package.json` and configuration for readers of each file; none had another reader. `prototype-data/itaca.json` and `octo-x.json` are kept as owned data.

**Edits outside my files.** Each is a test line that had to follow a record change, or an image:
- `tests/prototype/catalogue-records.test.tsx` (tile looks)
- `tests/prototype/nav-categories.test.ts` and `collections-index.test.tsx` (Sunbreaks)
- `tests/prototype/itaca.test.ts` and `octo-x.test.ts` (the eight tests removed)
- `tests/prototype/enquiry-pages.test.ts` and `flaminia-app-seats.test.tsx` (one line each, non-breaking space)
- `public/floor-bath/landing-surfaces.jpg`

### 2. Every changed word or figure a visitor reads

I compared a crawl of the base branch with a crawl of this branch, page text only. 612 pages differ; 86 of them only by spaces turning into non-breaking spaces. The rest:

| Pages | Before | After | Source |
|---|---|---|---|
| All English pages: menu, footer, Home, `/en/categories/shading`, Emisferi breadcrumbs (442 lines) | «Celosias» | «Sunbreaks» | Owner, CN-31 |
| Nostromo's 26 flow tables, both languages | headings «0,5» etc.; Greek flow rates «2,34», «3,81», «5,09», «5,38» … | «0.5»; «2.34», «3.81» … | `scraping/FANTINI/NOSTROMO/data/pdf/<article>.json`, CN-05 |
| Enjoy collection page, its 12 product pages, and the sanitary listings' finish facet (Greek) | «gloss white» | «Λευκό γυαλιστερό» (the facet now merges with Itaca's) | Owner, CN-13 |
| Testadura's 21 products: pages, cards, the furniture category, Inda's brand page, both languages | e.g. «ΕΝΣΩΜΑΤΩΜΕΝΟΣ ΝΙΠΤΗΡΑΣ ΑΠΟ ΓΥΑΛΙΣΤΕΡΟ Ή ΜΑΤ ΚΕΡΑΜΙΚΟ» / «INTEGRATED WASHBASIN GLOSSYOR MATTE CERAMIC» | «Ενσωματωμένος νιπτήρας από γυαλιστερό ή ματ κεραμικό» / «Integrated washbasin glossy or matte ceramic» | Inda's printed type lines, sentence case checked letter for letter |
| Greek pages of six 4Design lines (sizes key fact) | «RIGID PANELS 3000 (GRAIN DIRECTION) × 1200 MM …» | «Άκαμπτα πάνελ 3000 (κατεύθυνση νερών) × 1200 MM …» (also «Εύκαμπτα πάνελ», «Φύλλα») | 4Design pages, owner's Greek-words rule |
| Greek pages and cards of 17 patterns of Arch, Wave and Milled (mill spacing) | «(15 vuoto + 20 pieno) / (15 empty + 20 full)» | «(15 κενό + 20 πλήρες) / (15 κενό + 20 πλήρες)» | 4Design sheets, same rule |
| SMILE 120 page and card | el «…σε χρώμα λάκας 9003 · …»; en «…in lacquer color 9005 · …» | the code left out in both languages | Zebis page and Greek catalogue print 9003, English catalogue 9005 (CN-08) |
| SensiTerre technical table | 6 mm ramp cells «[PLACEHOLDER]» | «R10 (10° < α ≤ 19°)» and «Κλάση B (18° ≤ α < 24°)» / «Class B (18° ≤ α < 24°)» | SENSITERRE-Technical-Features.pdf p.1 |
| Glam Luxe technical table | the norms column showed «[PLACEHOLDER]» on 3 rows | «ISO 10545-2», «ISO 10545-4», «ISO 10545-6» | GLAM-LUXE-technical-features-en.pdf pp.1–2 |
| Glam Luxe technical table | no frost row | new row «Αντοχή στον παγετό ISO 10545-12: Ανθεκτικό» | same sheet, p.2 |
| New pages `/categories/tiles/marble` and `/en/…`; tile tabs and look filter | Glam Luxe filed under no look | «Όψη μαρμάρου» / «Marble look» list Glam Luxe | Florim: «A new dimension of marble» (CN-26) |
| Pages showing digested units | a breaking space | a non-breaking space (no visible character changes) | CN-20 |
| RD-14 / RD-15 | — | only picture paths change; with paths matched, no picture markup differs on any page | — |

Screenshots: `/home/claude/round17/shots/w8/records-*-before.png` and `records-*-after.png` (57 pages each). Two of them I opened and looked at myself: Glam Luxe's table and Home in English.

### 3. How I checked it (on the final tree, `586995b`, all under the shared lock)

- **Every folder digested again:** all 19 whose files are here. `git status` afterwards was clean, so the committed records are exactly what the digest writes.
- **`npm run lint`:** 0 problems. **`npm run typecheck`:** 0 errors.
- **Whole unit suite:** 337 files, 4,923 tests passed. The run before the last fix found two failures in `tests/prototype` (CN-20); `586995b` fixed them.
- **`content:check`:** 429 files, no problems (review stage).
- **Production gate on a scratch copy with every record published:** 26 problems in 13 files.
- **`npm run build`:** succeeded.
- **`npm run verify`: failed, 1 of 4 checks.** Checks 1, 2 and 4 pass: 423 records × 2 languages, 846 pages; 38,468 links on 900 pages; 3,338 spec values sourced. Check 3 fails only on `product-pages-drafts/*.html`, files that are git-ignored but present in this working copy. Nothing on this branch touches them.
- **Crawl:** 862 pages answered 200 (base had 860; the two new ones are the marble look pages). The extra seed run still gets 308 redirects for Poetica's 18 product pages, as before.
- **Screenshots:** 57 pages after, against 57 before. Each has one h1, no broken picture, no failed request and no script error. Three pages scroll sideways at 390 px when the technical table is opened (Glam Luxe, SensiTerre, Street); they did so before too.

### 4. Not verified

- The end-to-end suite (Playwright) was not run, in any browser.
- `npm run check` was not run as one command.
- Kronos Crush, Giant and Kore, and Opificio Beat, were not digested; their files are not here.
- Screen readers.
- I looked at only two of the after screenshots myself; the other pages rest on the text diff and the measures.
- The Greek words chosen have not been reviewed by the owner.
- RD-15 was compared by measurement (PSNR), not by eye at every width.

### 5. What still stops publication, and who must supply it

The production gate refuses 26 problems:

**Florim: 15 technical cells (owner's decision, or Florim's answer)**
- 8 cells for rows a page does not print at that thickness: SensiTerre 6 mm (acids, pendulum) and 8,5 mm (deep abrasion, two friction rows, two ramp rows, pendulum).
- 5 SensiTerre 9 mm cells printed per surface (MATTE / CANNETÉ / GRIP), which one 9 mm column cannot hold.
- 1 Glam Luxe 6 mm staining cell, also printed per surface.
- SensiTerre 20 mm deep abrasion, printed «140 N/mm3» where the other pages print mm3: ask Florim.

**8 flagged records (the maker or the owner)**
- Itaca 347 floor-standing WC rimless (WC or bidet?): Cielo
- Decor Walther Brownie AWB (colours do not match its spec blocks): Decor Walther
- Testadura Creta, Kona, Panarea 45, Panarea 50 (sheet note «… PERFETTO only»): Inda
- Treemme RWIT 2C03 CC 50 (code differs from its meta description): Treemme
- Zucchetti ZOX379 (bidet mixer or basin mixer?): Zucchetti

**The owner's own texts**
- Kolonaki and Peristeri showroom texts
- The site's footer line and help texts

### 6. Choices I made on the owner's behalf

- **SMILE 120 is no longer flagged.** Both codes are left out of its summary and the conflict is recorded in `unknown`.
- **Greek words chosen:** «Άκαμπτα / Εύκαμπτα πάνελ», «Φύλλα», «κατεύθυνση νερών», «κενό / πλήρες». «Λευκό γυαλιστερό» follows Itaca.
- **Testadura type lines:** material names written in Latin letters (mineralguss, solid surface and so on) in lower case, HPL in capitals, and the printed «GLOSSYOR» read as «glossy or».
- **Cells a sheet does not print stay unknown**, as you instructed, rather than shown empty.
- **CN-20 left some text alone:** alt texts and finish names keep their spaces (for example Decor Walther Stone HTE's «30 cm» finishes, and SensiTerre's alt texts).
- **RD-14's rule:** which folder and which name a shared picture gets. Pictures shared between collections are left as they are.
- **RD-15:** only the surfaces photograph was resized.
- **Hand-kept statement:** written in each record's `unknown` list.
- **4Design's substrates and finish types** stay in English (they were not in the question).
- **Faces & Figures and DIN** are left without a look.

### 7. Questions for the owner

1. **The 15 Florim cells.**
   - (a) Show the cells a page does not print as empty; give the 9 mm values one column per surface; ask Florim about «140 N/mm3».
   - (b) Ask Florim about all of them.
   - (c) Remove those rows.
   - **Recommend (a).**
2. **SMILE 120.**
   - (a) Keep it unflagged, with the codes withheld.
   - (b) Flag it again until Zebis answers.
   - **Recommend (a).**
3. **Street's «prof.»**
   - (a) «βάθος 40 / 47» in both tables. This needs the record-schema change above, made by whoever owns `lib/content`.
   - (b) Keep it as printed.
   - **Recommend (a).**
4. **4Design's substrates and finish types (in English).**
   - (a) The same Greek-words rule.
   - (b) Leave them as printed.
   - **Recommend (a).**
5. **The 2,400 px openers (A-15).**
   - (a) Let the optimizer serve up to 2,400 px wide.
   - (b) Store them at 1,920 px (a change to hand-kept records).
   - **Recommend (a).**
6. **The hand-kept collections' duplicate pictures and breaking spaces (CN-20).**
   - (a) Join figures and units when the page is rendered, which covers every record (code owned by another track).
   - (b) Edit the hand-kept records by hand.
   - (c) Wait until they are collected again.
   - **Recommend (a), and (c) for the duplicate pictures.**
7. **Faces & Figures under «Διακοσμητικά»?**
   - (a) No.
   - (b) Yes.
   - **Recommend (a).**

### 8. Found outside my task

- `CLAUDE.md` section 8 still names `import:scraped` and `import:configurators`, which are deleted.
- The header comments of `components/prototype/configurator/itaca-data.ts` and `octo-x-data.ts` say an importer writes those files.
- `public/floor-bath/landing-kitchens.jpg` is a WebP file under a `.jpg` name.
- Breaking spaces before units remain in hand-kept records: 295 in Zucchetti's accessories, 42 in Octo X, 8 in Poetica. Kronos Kore (2) and Giant (1) keep theirs until they are digested again.
- `scraping/README.md` still leaves 12 sidecar keys from waves 5 and 6 undocumented: brandWide, charts, complete, finishSamples, lineFields, materialCharts, photos, readFromPicture, sheetSpecs, variantFields, withheldFormats, withheldLists.
- `scraping/schemas/validate.mjs`, `generated/` and `templates/` now have no records in their format left in the repository.
- `npm run verify` check 3 scans git-ignored `product-pages-drafts/`.
- Opening a technical table at 390 px still makes the page scroll sideways (as before).
- Kronos Giant still has no look and no reason given; it waits for its page crops.

### 9. For `DECISIONS.md`

### The records (round 17, wave 8, cleanup)

Branch `round-17/w8-records`, 20 commits.
- **The old importers are gone (RD-04, CN-18, RD-13, CN-19, CD-15, RD-12).** Nostromo, Poetica, Itaca and Octo X are kept by hand until they are collected again, and each record says so. `prototype-data/itaca.json` and `octo-x.json` are kept as owned data.
- **Owner's answers built.** Figures as printed in both languages (CN-05: Nostromo's flow tables). Cielo's «gloss white» reads «Λευκό γυαλιστερό» (CN-13). Greek words for 4Design's sizes and mill spacing, and Testadura's type lines set in sentence case. Glam Luxe filed under «Όψη μαρμάρου» (CN-26). «Sunbreaks» in English (CN-31).
- **What stops publication (CN-02, CN-08).** The Florim cells the sheets print were read from the rendered sheets, and SMILE 120's codes are withheld. The production gate now refuses 26 problems, down from 33: 15 Florim cells, 8 flagged records, and the owner's showroom and site texts.
- **The digest.** One word list (RD-16). A non-breaking space between a printed figure and its unit in every digested value (CN-20). Each picture written once (RD-14: 44 copies, 2.35 MB). Home's surfaces photograph stored at 1,920 px (RD-15). `scraping/README.md` corrected (CN-32).
- **Not done:** Street's «prof.» (needs the record schema to accept a two-language configurations cell). Kronos Crush, Giant and Kore, and Opificio Beat (their files are missing).
- **Checked:** every folder digested again with `git status` clean; lint; typecheck; 4,923 unit tests; `content:check`; build. `verify` failed only its check 3, on git-ignored drafts. 862 pages crawled.
- **Not checked:** the end-to-end suite and screen readers.
