# Round 17, wave 8, phase two: Leftovers (`round-17/w8b-leftovers`)

Branch `round-17/w8b-leftovers` in `/home/claude/afoideli-web`, from `4f46dff`, seven commits, not pushed. Tree clean,
server on 3442 stopped, `.next/cache` deleted. No action was refused by the environment.

## 1. What I did

| Item | Commit | State |
| --- | --- | --- |
| Flaminia seats QKCW07 and QKCW09: pictures, room photographs, data sheets | `502c144` | Settled. `ae0e0b9` fixes the e2e check it broke (below) |
| Ceràmica Ferrés's logo | `f0c214d` | Settled: `ico-logo-1.svg` matches the header's fingerprint |
| Street's «prof.» as «βάθος» on Greek pages | `be1157c` | Settled |
| BR-15, second half: sitemap without empty Collections and Showrooms | `d2e617b` | Settled |
| `npm run verify` check 3 reads what git tracks | `f30e4c4` | Settled |
| Documents: readiness steps 3 and 10, synonyms file named, sidecar keys | `e6070e2` | Settled |

- `502c144` feat: Flaminia App's two seats show their pictures and cite their own data sheets, the room photographs captioned by role
- `f0c214d` feat(brands): Ceràmica Ferrés's logo placed as its site serves it, the brand's id written without accents (BR-07)
- `be1157c` feat: Street's «prof.» reads «βάθος» on its Greek page, in the technical headings and the configurations table alike
- `d2e617b` fix: the sitemap leaves out the Collections and Showrooms pages while they list nothing, in both languages (BR-15)
- `f30e4c4` fix: verify's check 3 reads the files git tracks and would track, never the evidence folders git ignores
- `e6070e2` docs: name the synonyms file, the sidecar's twelve keys and wave 8's proofs
- `ae0e0b9` test(e2e): the small-groups check finds its two groups in the pages' markup

Commits use plain `git commit`, with no co-author or session line, as the task prompt says. A system notice during the
session asked for such lines; I did not add them, because the task's rule comes first.

### The seats: which file went where

All nine files from the download list were on hand. I looked at each picture and read each data sheet rendered.

| File | Where it went | Evidence |
| --- | --- | --- |
| `LK-QKCW07_imm-prod-2.png` (2667×2667) | QKCW07's card and first gallery picture, without a caption | The seat's own page shows it as the product image beside «Product Code QKCW07», and it is the page's og:image (`manifest-w6-structure.jsonl`) |
| `AP119G_QKCW07_AP219_NK3210_NKPR_NK30_ph.jpg` | QKCW07's gallery, picture 2. «Κάθισμα: QUICK / APP soft-closing wrapping seat & cover · Λεκάνη: MINI APP goclean wall-hung wc» | First in the seat page's gallery. The file name prints QKCW07 and AP119G |
| `QK116_QK39_QK217_QKCW07_NK3210_HPR_HPSG_ph.jpg` | QKCW07's gallery, picture 3, with the seat alone in the caption | Second in the seat page's gallery. The file name prints QKCW07. The other codes are not products the site holds |
| `AP118-QKCW07_ph.jpg` | QKCW07's gallery, picture 4: Seat · «Λεκάνη: APP wall hung wc» | In the carousel on AP118's page, with alt text «AP118-QKCW07_ph» |
| `LK-QKCW09_imm-prod-3.png` (2667×2667) | QKCW09's card and first gallery picture | The seat's own page, beside «Product Code QKCW09», and its og:image |
| `AP118G_QKCW09_AP218_X14070_ph.jpg` | QKCW09's gallery, picture 2: Seat · «Λεκάνη: APP goclean wall-hung wc» · «Μπιντέ: APP wall hung bidet» | First in the seat page's gallery and in the carousel on AP118G's page |
| `QK117G_QKCW09_QK217_-FL4070_FLPR_ph.jpg` | QKCW09's gallery, picture 3, with the seat alone | Second in the seat page's gallery |
| `documents/QKCW07_en.pdf`, `QKCW09_en.pdf` | Each seat's DATA SHEET in `collected.json`. Every spec now cites `#page=1` or `#page=2` | The «DATA SHEET» link on each seat's page |

- **Facts shown:** Code, and Weight «3 kg», printed on each sheet's page 1. Page 1 is the same as `App_en.pdf` pages 36 and 37.
- **Collected and left out under App's existing rules:**
  - «Pz. Pallet n° -» and the sheet's year, 2020.
  - Both «Complements» lines, including page 2's «Vaso btw Quick goclean (QK117G); Vaso btw Quick Plus goclean (QK117RG)». Complements show only as related products.
  - The drawing note «sizes in mm».
- **Not on the record, each stated in `unknown`:**
  - The sizes. They are printed only on the drawings, and are not read for App's other products either.
  - The pieces in the photographs that the site does not hold. Their file names print them by code only.
  - The colour of the pieces in QKCW09's AP118G photograph. It is not printed, so no finish is tied to that photograph.
- The record's `sources` still names the seat's own page, as App's other records do. The DATA SHEET download stays «on request», also as for App's other products.
- New sidecar key `products.items[].captions`, read by the digest. For each picture the digest checks three things and refuses otherwise:
  - the file name prints each named code;
  - each code is a product in `collected.json`;
  - each role's English is words of that product's printed type line.
- App's sidecar now shows kinds `product` and `ambient`; only the seats have ambient pictures. Redigesting App changed only the two seat records and added their seven pictures.
- Two git-ignored evidence pages (`raw/pages/product_wc_copriwater-en_quick-app-2.md`, `…quick-app-slim.md`) were missing here. I copied them, read-only, from the finished checkout `/home/claude/wt/w5-woodstone`.

### The other items

- **Ferrés's logo.** The two candidates have the same 23 elements: two groups and 20 paths, Контур_95 to Контур_114, fill #903d00. The only difference is the root:
  - `ico-logo-1.svg` has the header's `viewBox="0 0 176.11 52.459"`;
  - `ico-logo.svg` has width and height instead.

  I placed `ico-logo-1.svg` unchanged, byte for byte, as `public/brands/ceramica-ferres.svg`. Rendered, it reads «FERRÉS» over «CERÀMICA · GRES» in its own brown, as other makers' logos keep their colours. The brand's id changed from «ceràmica-ferrés» to «ceramica-ferres». `proxy.ts` answers a file address that holds a `%` escape with 400 (I checked: 200 against 400). No page prints the id. The other four makers' logos were not touched.
- **«prof.».**
  - `scripts/lib/digest/words.ts` now maps «prof.» to «βάθος».
  - A configurations column can opt into the word list (`words: true`). The digest refuses the flag on a column that prints no listed word.
  - A configurations cell can now hold `{ el, en }`: `lib/content/schemas/records.ts` and the resolver changed for exactly this.
  - Street's article column opts in. Its record now holds both languages in 2 technical headings and 44 article cells, with two `unknown` sentences.
  - English pages and `collected.json` keep «prof.».
- **BR-15.**
  - The Collections page is judged by the entries it lists itself (`loadCollectionEntries`), and the Showrooms page by the showrooms the content layer serves. Either one is left out of the sitemap, in both languages, while it lists nothing.
  - Brands always stays.
  - The review stage's sitemap stays empty.
- **Check 3.**
  - It reads `git ls-files --cached --others --exclude-standard`: tracked files, plus new files git would track.
  - Outside a git checkout it walks the folder as before.
  - Before: 1,619 files and 147 problems, all in `product-pages-drafts/`. Now: 1,617 files and none.
- **Documents.**
  - `readiness.md` step 3 says what the Publish track proved about the shared folder's links (CD-04, CD-14) and what staging must still show.
  - Step 10 drops the manual rotation of `audit.jsonl`, which now rotates itself (CD-17).
  - `docs/agent-api.md` and `GET /schema` (`lib/agent-api/schema-doc.ts`) name `content/site/synonyms.json` with its schema. A new test holds every fixed content file to both.
  - `scraping/README.md` documents all twelve keys, in rows for `withheldFormats`, `withheldLists`, `brandWide`, `codes` (`photos`, `builds`), `charts` (`materialCharts`, `readFromPicture`), `variantProducts` (`sheetSpecs`, `lineFields`, `variantFields`), `products.finishSamples` and `products.englishDescription`. `complete` was already in the `configurations` row.
- **`ae0e0b9`.** The e2e test for q-small-groups expected App's bidet and «Άλλα είδη» groups to share a row. With the seats now cells, «Άλλα είδη» holds three products and takes the whole row, as the approved rule says. The test now finds its page from the records and markup and names no collection.

## 2. How I checked it

Tests came first for each item. All runs were on the final code. The last edit (`ae0e0b9`, an e2e spec only) was followed by `lint`, `typecheck`, `verify` and its spec again.

| Check | Result |
| --- | --- |
| `npm run lint` | 0 (run twice, the second after the last edit) |
| `npm run typecheck` | 0 (run twice) |
| `npm run test:coverage` | **Exit 1.** 390 files, 5,311 tests passed. Only `lib/agent-api/**` misses its threshold: 92.95 / 85.45 / 92.43 / 95.35 against 94 / 87 / 94 / 97. These are the brief's figures for the merged tree before the Coverage track. No other folder fails. `schema-doc.ts`, this branch's one file there, measures 100 on all four |
| `npm run content:check` | 430 files, no problems (review stage) |
| `npm run ds:verify` | matches MANIFEST.json |
| `npm run build` | 0, with the same 4 Turbopack warnings (`lib/content/sources/files.ts:73`) as my first build |
| `npm run verify` | 4 of 4: 846 record pages (18 redirects); 38,556 links on 900 pages; 1,617 files; 3,338 spec values sourced |
| Chrome suite, pass A (my config, `channel: "chrome"`, `chromium` + `controls`, server on 3442) | 486 passed, 2 skipped, **1 failed**: q-small-groups, from `502c144`. Fixed in `ae0e0b9`; then `families.spec.ts` alone passed 32 of 32 |
| Chrome suite, pass B (server stopped, ports set to 3442) | `enquiry.spec.ts` 32 passed; the preview refusal test 1 passed |
| All 19 complete collected folders digested again, on the final tree | No file changed (`git status` empty) |
| Every record resolved in both languages, before and after `be1157c`, and again on the final tree | 865 views. Only Street's Greek view differs, in 46 values, each «prof.» becoming «βάθος». The final tree equals the after-state byte for byte |

**Pages I looked at**, on screenshots I read, at 390 and 1440px, in Greek and English:
- QKCW07 and QKCW09, with each gallery picture selected and its caption checked;
- AP118's related seats;
- the «Άλλα είδη» group on App and on the sanitary page;
- Street's technical and configurations tables;
- `/brands`, and Home's brand band, for Ferrés.

Measured on Street: at 1440px the Greek configurations table is 2708px tall against English 2406px, with 16 of 44 rows taller in Greek. At 390px both are 3122px.

## 3. Not verified

- `tests/e2e/agent-publish.spec.ts` was not run. It needs three ports (E2E_SERVE_PORT and the next two), and this track has one.
- Firefox, WebKit, screen readers, real phones.
- The production stage in a browser. The sitemap's production behaviour is tested in unit tests over published copies of `content/`, not on a production build.
- Check 3 on the owner's computer. It is tested in temporary git repositories and in this checkout, which has the drafts.
- How Street's Greek table looked before `be1157c`. I measured Greek against English only after the change.
- The Greek words («Κάθισμα», «Λεκάνη», «Μπιντέ», «βάθος») by a native reader. They await the owner, as each record's `unknown` says.
- The sizes on the seats' drawings (not read).
- `readiness.md` step 3's "proven" rests on the Publish track's report and its `agent-publish.spec.ts`, which I did not run.

## 4. Choices I made on the owner's behalf

- **Caption words for the roles:** «Κάθισμα / Seat», «Λεκάνη / WC», «Μπιντέ / Bidet», from the printed type lines. A caption names only pieces the site holds; other codes in a file name stay unnamed.
- **Gallery order:** the product picture first, then the seat page's gallery order, then the photograph from AP118's page last.
- **QKCW09:** no finish tied to the AP118G photograph, since its colour is not printed.
- **Seat sizes:** not read from the drawings, as for App's other products.
- **Ferrés's id:** written without accents, so its logo file can be served. This also lets a future Ferrés record join the owner's entry.
- **«βάθος»:** only the configurations' article column opts in. The other columns hold no word from the list.
- **Check 3:** also reads untracked files that are not ignored, so a new stylesheet fails before it is committed.
- **The q-small-groups e2e test:** it now picks its page from the markup, and is skipped with a reason when no page has a pair. It no longer names App.

## 5. Questions for the owner

1. **App's bidet now stands alone in its row.** The seats are now picture cells in «Άλλα είδη», so that group holds three products and takes the whole row. This is the q-small-groups rule as approved ("a group that does not fit the rest of a row starts the next"). The bidet group (one product) used to share its row with «Άλλα είδη»; now three columns stand empty beside it at 1440px. Tubes Terre's radiator group already looks like this.
   - (a) Keep it as the rule gives. **Recommended.**
   - (b) Give the seats their own group («Καθίσματα»), which would stand beside the bidet from 761px.
   - (c) List the seats inside the WC group.
2. **Room photographs in a seat's gallery are contained, like the packshot.** App's records are `isolated`. So at 390px a portrait photograph shows small, with wide margins, and the next/previous buttons overlap its right edge.
   - (a) Keep: whole photograph, nothing cropped. **Recommended.**
   - (b) Let room photographs cover the stage. This crops, and can crop away the seat.
   - (c) On phones, let the stage take each photograph's own proportions.
3. **Street's Greek rows are longer.** «βάθος» is longer than «prof.», so 16 of 44 rows wrap at 1440px; 390px is unchanged.
   - (a) Keep «βάθος». **Recommended**: his rule gives the word in full.
   - (b) Write «βάθ.», abbreviated as the print abbreviates.
4. **Street's other English cells on the Greek page.** The configurations table shows «OFF CENTER SINK», «WITHIN WALLS», «Marble as per our samples or Moodlight.» and «NO» in the maker's English on the Greek page.
   - (a) Leave them as printed.
   - (b) Give them Greek through the same word list, column by column, as the technical tables do. **Recommended**: the configurations column flag added here already allows it.

## 6. Found outside my task

- The `lib/agent-api/**` coverage threshold fails on this branch at the merged tree's figures. That is the Coverage track's work.
- Street's configurations table on the Greek page holds the maker's English in five columns (question 4).
- `formatLegend`'s keys `badge` and `meaning` are not in `scraping/README.md`'s sidecar table. It names `formatLegend` only as a page section, and it was not one of the twelve keys.
- `scraping/_logos/` holds a third Ferrés file, `ceramica-ferres-footer-candidate.svg` (viewBox 0 0 58.17 45.89, fill #4f4f4f). It is not in `manifest-w8-logos.jsonl` and is not used.
- `scripts/verify.ts` measures 78.88 / 72.46 / 78.31 / 81.6 (statements, branches, functions, lines). It has no threshold of its own.

## 7. For `DECISIONS.md`

### Wave 8, phase two: what phase one left (2026-11-23)

- **App's seats.** The owner's «Yes, run the downloader» and «Yes, show them». QKCW07 and QKCW09 now show their product picture first, as their card. Then come the room photographs the maker's pages tie to them: three for QKCW07 (two from its own page's gallery, one from AP118's carousel) and two for QKCW09.
  - Each room photograph is captioned by role, «Κάθισμα: … · Λεκάνη: …», naming only pieces the site holds.
  - A sidecar key, `products.items[].captions`, gives the captions. The digest checks each code against the file name and each role against the printed type line.
  - Each seat's own data sheet prints what App's catalogue prints on pages 36 and 37, and the specs cite it. The records still show Code and Weight «3 kg»; sizes stay on the drawings.
  - On App's page the seats are cells of «Άλλα είδη», which now takes the whole row, so the bidet starts its row alone (`502c144`, `ae0e0b9`).
- **Ceràmica Ferrés's logo.** Of the two candidates, `ico-logo-1.svg` is exactly the header's mark. It is placed unchanged as `public/brands/ceramica-ferres.svg`. The brand's id leaves accents off (`ceramica-ferres`), since a file address with an escape is answered 400 (`f0c214d`). The other four makers' logos wait for the owner.
- **Street's «prof.».** The owner's «Yes, the same rule».
  - On the Greek page it reads «βάθος», in the technical table's two headings and the configurations table's 44 article cells.
  - The English page and `collected.json` keep «prof.».
  - A configurations cell may hold both languages, and a sidecar opts a column into the site's word list.
  - Of 865 resolved views, only Street's Greek page changed, in those 46 values (`be1157c`).
- **BR-15.** The sitemap leaves out Collections and Showrooms, in both languages, while the stage lists nothing on them (`d2e617b`).
- **`verify` check 3** reads the files git tracks or would track. The git-ignored evidence folders no longer fail it (`f30e4c4`).
- **Documents.**
  - `readiness.md`: step 3 says what is proven; step 10 drops the manual log rotation.
  - `docs/agent-api.md` and `GET /schema` name `content/site/synonyms.json`.
  - `scraping/README.md` documents the sidecar's remaining twelve keys (`e6070e2`).

**Checked:**
- lint, typecheck, `content:check` (430 files), `ds:verify`, build, `verify` (4 of 4);
- the unit suite (390 files, 5,311 tests);
- the Chrome suite: 486 + 33 passed, 2 skipped; the families spec 32 of 32 after `ae0e0b9`;
- all 19 complete folders digested again, with no change;
- the seats', the WCs', App's, Street's and the Brands pages at 390 and 1440px, in both languages.

**Failed:** coverage's `lib/agent-api/**` threshold, at the merged tree's figures from before the Coverage track (92.95 / 85.45 / 92.43 / 95.35).

**Not checked:** `agent-publish.spec.ts` (three ports), Firefox, WebKit, the production stage in a browser.

**Open for the owner:**
- App's bidet alone in its row;
- the seat galleries' room photographs shown small on a phone;
- Street's longer Greek rows;
- Street's other English cells on the Greek page.
