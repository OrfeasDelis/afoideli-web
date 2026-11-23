# Wave 9 · Search: the owner's four answers on the search, built

Branch `round-17/w9-search` in `/home/claude/wt/w2-catalogue`, from `d3a79fd`, four commits, nothing pushed. Port 3451
(stopped). `.next/cache` deleted. Screenshots `/home/claude/round17/shots/w9/search-{before,t1,t2,t3,after,final}-*.png`;
scratch scripts, saved documents, counts and logs in `/home/claude/round17/w9-search/` (`scripts/`, `data/`, `logs/`, my
Chrome config in `e2e/`).

## 1. What I did

| The owner's answer (`w8-search.md` question) | Commit | Settled |
| --- | --- | --- |
| «Open the results page» (3) | `9edb129` | Yes. Enter in the header's field and in the menu's, with no pick chosen, opens `/search?q=<what was typed>` or `/en/search?q=…` (the address the frame already gives in the page's language). A pick chosen with the arrows is still what Enter opens. Arrows, Escape and the polite count are unchanged. One pure function decides (`enterHref` in `components/floor-bath/SearchPicks/search-picks.ts`). |
| «Put them under the field» (7) | `448da4f` | Yes. One rule in `styles/floor-bath/search.css`, inside `@media (max-width: 1050px)`: `.menu-search .header-search-field { flex-direction: column; align-items: stretch; }`. The field takes its own line and the picks, or the no-results line, stand under it across its width. No new size or colour. |
| «Show the word «Brand» alone» (8) | `0081d5d` | Yes. A brand's line under its name is the interface's existing word `site.shell.kindBrand`, «Brand» in Greek and "Brand" in English, not the brand's summary (`pickLine` in `search-picks.ts`). The summary still finds the brand; it is not shown. |
| «Yes: the finish names the makers print, and each product's category» (5) | `4db398d` | Yes. A product record is also found by the names of the finishes its record documents and by its category's label, in each language's own document, through the matching the search already has. The words come from the data layer (`listProducts(locale, { finishes: true })`, which carries only finishes of status «documented», and the taxonomy's label for the record's `category`). Each word is written once per product (`lib/search/words.ts`), which gives exactly the answers the full names would give, in fewer bytes. Measurements and a question below. |

Files: `components/floor-bath/SearchPicks/{SearchPicks.tsx,search-picks.ts,index.ts}`, `styles/floor-bath/search.css`,
`lib/search/words.ts` (new), `lib/search/document.ts` (a comment), `components/prototype/{site-search.ts,search-index.ts}`.
Tests: `tests/floor-bath/{search-picks,header,menu-panel}.test.tsx`, `tests/search/words.test.ts` (new),
`tests/prototype/search-finishes.test.ts` (new), and `tests/e2e/search.spec.ts`. Nothing of another track was touched. The
Header and MenuPanel components did not change; only their tests did. In `menu-panel.test.tsx` the router mock is now one
shared object, so that the test can see where Enter navigates. `messages/*.json` did not change.

## 2. How I checked it

**Tests first.** Every new test was run against the code before its change and failed for the expected reason, then passed:
- Enter: 5 unit tests failed (the first pick opened, and `enterHref` did not exist). The 4 new Chrome tests failed on the old
  build (Enter led to `/brands/4design`).
- The menu layout: 2 Chrome tests failed. At 390px the picks' box began at y 92, above the field's bottom at y 370; at 1024px
  at y 103, above y 332.
- The brand line: 2 unit tests and 2 Chrome tests failed («Brand · Διακοσμητικές επιφάνειες…»). A first version of the
  Chrome test passed before the change, because it picked a demo brand whose line is already «Brand». I corrected it to pick a
  brand whose line holds more than the word, and it then failed as it should.
- Finishes and categories: 10 unit tests on the real documents failed with the change set aside, and `words.test.ts` failed
  because the module did not exist.

**Final runs**, after the last commit, with the heavy ones under `flock -w 3000 /tmp/r17-heavy.lock`:
- `npm run lint` passes (ESLint and Stylelint).
- `npm run typecheck` passes.
- `npx vitest run tests/search tests/prototype tests/components tests/floor-bath tests/app tests/site tests/lint`: 169 files,
  1,888 tests, all passed.
- `npm run build` passes.
- Chrome (my own config, `channel: "chrome"`, project `chromium`, against the final build):
  `tests/e2e/search.spec.ts` and `tests/e2e/floor-bath-rules.spec.ts` (the two specs that open the search or the menu):
  17 passed.

**Coverage of `lib/search/**`.** With every test that exercises the folder (`tests/search`, `tests/app/search-index-route`,
`tests/prototype/search-{greek,finishes,results}`, `production-search`, `tests/floor-bath/search-{picks,loader}`), it
measures 98.62% statements, 95.6% branches, 100% functions and 100% lines. The thresholds are 98 / 94 / 100 / 100. Before
this change the same set measured 98.48 / 94.25 / 100 / 100. `words.ts` is fully covered.

The exact command in the brief, `npx vitest run tests/search --coverage --coverage.include='lib/search/**'`, gives
88.27 / 82.41 / 92.72 / 88.34 and misses the thresholds. The reason is `response.ts`, which only
`tests/app/search-index-route.test.ts` tests: run from `tests/search` alone it shows 0%. That file is unchanged, so the same
holds before this branch. The gate's `test:coverage` runs every test and is not affected.

**Pages looked at** in Chrome (Playwright, `channel: "chrome"`), on the production build at port 3451:
- **Before:** the header's picks at 1440px in Greek and English (a brand's long summary as its line); the menu at 390px in
  Greek and English (the field squeezed to 86–117px with the picks beside it, and «Δεν βρέθηκαν αποτελέσματα» beside the
  field); Enter in the header opened the first pick; Enter in the menu with nothing found did nothing.
- **After Enter (t1):**
  - The header at 1440px, in Greek and English: Enter opens `/search?q=νιπτήρας`, showing «132 αποτελέσματα για
    «νιπτήρας»» with the page's own field holding the query, and `/en/search?q=basin`, showing "133 results for «basin»".
  - Two arrows and Enter open the second pick.
  - On the results page itself, a new query in the header and Enter update both the page's field and its count.
  - The menu at 390px with nothing found: Enter opens `/search?q=zqxjw`, which shows the first system's nothing-found words.
- **After the rule (t2):** the menu at 390px in Greek and English, and at 1024px in Greek and English. The field is 354px
  wide at 390px. The picks' box starts 18px under the field and the no-results line 10px under it, both across the field's
  width, with no sideways scroll.
- **After the brand line (t3):** the header at 1440px and the menu at 390px, in Greek and English, show «Brand» alone.
- **After the finishes (after, final):**
  - In the header at 1440px: «χρώμιο», «καλοριφέρ», «μαύρο» and "chrome" on Greek pages, and "chrome", "black" and "white" on
    English pages.
  - Each one's results page, reached by Enter, at 1440px and 390px, with no sideways scroll.
- **Without scripts,** at 1440px in Greek and 390px in English: the header's «Αναζήτηση» button and the menu toggle open
  nothing, as before. The fields exist only with scripts, so the brief's "as far as each works today" leaves nothing to do
  there. Enter in the results page's own field works, as before (GET).

### What I measured (the fourth answer)

**The index document.** These are the saved answers of `/search/index/<version>`. `gzip -9 -c` is applied to the saved
JSON; "on the wire" is what the server sent with `Accept-Encoding: gzip`.

| Language | Bytes before → after | gzip -9 before → after | On the wire before → after |
| --- | --- | --- | --- |
| Greek | 110,944 → 139,418 (+28,474, +25.7%) | 15,911 → 18,477 (+2,566, +16.1%) | 16,164 → 18,731 |
| English | 85,610 → 106,928 (+21,318, +24.9%) | 13,242 → 15,357 (+2,115, +16.0%) | 13,433 → 15,529 |

- The document still has 426 entries (18 brands, 34 collections, 374 products). 351 of the 374 products gained words: on
  average +76 bytes in Greek and +57 in English, at most +301.
- With every name written out in full instead of each word once, the documents would be 158,211 B (Greek) and 124,199 B
  (English). With Python's gzip, the full names give 19,482 and 16,336 against 18,416 and 15,438 merged.
- Preparing the document, on this machine's CPU, takes 5.8 → 6.9 ms in Greek and 2.4 → 3.6 ms in English. One query takes
  0.07–0.09 ms.
- At ten times the catalogue (estimated, not measured), the Greek document would grow by about 285 KB raw and about 26 KB
  gzipped.

**Matches** (the worktree's own `findAll` on the saved documents; all kinds; `data/counts-*.jsonl`):

| Greek page | before → after | | English page | before → after |
| --- | --- | --- | --- | --- |
| «χρώμιο» | 0 → 8 | | "chrome" | 0 → 53 |
| «καλοριφέρ» | 8 → 13 | | "white" | 12 → 102 |
| «μαύρο» | 5 → 30 | | "black" | 9 → 162 |
| «λευκό» | 9 → 34 | | "gold" | 1 → 123 |
| «χρυσό» | 0 → 0 | | "matt" | 18 → 134 |
| «ματ» | 83 → 114 | | "brushed" | 0 → 121 |
| «μπαταρία» | 73 → 127 | | "radiator" | 9 → 14 |
| «πλακάκια» | 8 → 37 | | "tiles" | 9 → 38 |
| «αξεσουάρ» | 10 → 39 | | "tap" | 83 → 129 |
| «νιπτήρας» | 132 → 132 | | "basin" | 133 → 133 |

**Latin words typed on Greek pages,** where most finishes are printed in English or Italian and shown as printed: "chrome"
0 → 45, "white" 3 → 70, "black" 5 → 141, "gold" 1 → 123, "matt" 3 → 111.

**Two words:**
- Greek: «μαύρο νιπτήρας» 5 → 15, «λευκό νιπτήρας» 9 → 24, «χρώμιο ντους» 0 → 6.
- English: "black tap" 0 → 102, "white basin" 9 → 69, "chrome shower" 0 → 7, "matt black" 3 → 89, "brushed gold" 0 → 117,
  "gold tap" 0 → 101.

**The existing matching reads the new words:**
- the wrong keyboard: «xrvmio» 0 → 8 and «ψηρομε» 0 → 45 (Greek) / 53 (English);
- word forms: «μαύρα» 5 → 30 and «λευκή» 9 → 34;
- capitals: «ΧΡΩΜΙΟ» 0 → 8;
- synonyms: «θερμαντικό» 8 → 13, "heater" → 14, "faucet" → 129.

**Where a word stops being useful.** A single finish word now finds between a quarter and almost half of the 374 products:

| Word | Greek pages | English pages |
| --- | --- | --- |
| "black" | 141 | 162 |
| "gold" | 123 | 123 |
| "matt" | 111 | 134 |
| "brushed" | — | 121 |
| "white" | — | 102 |
| «ματ» | 114 | — |

- A second word often does not narrow it: "black tap" finds 102, "brushed gold" 117 and "gold tap" 101. The reason: 101 of
  the 116 taps document a black finish, and 101 a PVD finish (a tap lists up to 12 finishes), so a colour word finds almost
  every tap.
- The eight picks are then simply the first taps in catalogue order. For "white" in English, the first eight picks are taps
  that come in a white finish, not white washbasins.
- A card on the results page shows one photograph, often in chrome, for the query "black".
- "white basin" finds washbasin mixers that come in Matt White, beside the white washbasins.
- I would not call these words useful alone. I changed nothing about it: it is question 1.
- «ματ» was already noisy before (83), because it is found inside words such as «ενσωματωμένος», «φινιρίσματα» and
  «χρώματα».
- Category words now act as a whole category: «μπαταρία» finds 127 and "tap" 129.
- «χρώμιο» finds only the 8 products whose record writes «Χρώμιο» in Greek, while 45 on the same Greek pages print "Chrome".
  «χρυσό» finds nothing, because no record writes it. That is question 2.

## 3. Not verified

- Firefox and WebKit: they do not exist here, so not run.
- Real phones, in particular that the phone keyboard's return or «Μετάβαση» key sends Enter.
- Screen readers. The combobox is unchanged; that Enter now navigates to the results page was checked only by the URL and
  the page.
- The whole unit suite with coverage and the whole Chrome suite: not run, by the brief; the orchestrator runs them on the
  merged tree.
- `npm run verify` and `content:check`: not run. No content changed.
- The ten-times catalogue: the document's growth there is the estimate above.
- The production stage in a browser. `production-search.test.ts` still passes, and the new words come from the same
  stage-aware data layer.
- Timings: measured on a shared machine at load 2.6–4.0, on the server's CPU, not a phone's.

## 4. Choices I made on the owner's behalf

1. **Enter needs a searchable query.** Enter opens the results page from two characters on, which is where the field starts
   to search. It also does so when nothing is found: the results page then says so, with its help line and its link to a visit.
   In an empty field or with one character, Enter does nothing, as before.
2. **Enter before the list arrives.** Enter opens the results page while the list is loading or has failed, as the loading
   state already did.
3. **The menu's spacing.** The design's own spacing is kept: its 10px gap and the picks' own 8px margin. So the picks' box
   stands 18px under the field and the no-results line 10px under it; wave 8's rule took that line's margin away for the
   header. One rule, no new value. Question 3 asks whether he wants both at 8px.
4. **Where the rule lives.** It is in `styles/floor-bath/search.css`, the search's own sheet, inside
   `@media (max-width: 1050px)`, the design's collapse width (`COLLAPSE_MAX`).
5. **Which brands show «Brand» alone.** Every brand among the picks, records and the demo's alike.
6. **The finishes, the language and the category:**
   - Only finishes of status «documented», as the data layer defines it.
   - Their names in the page's language: the record's Greek word where it has one, otherwise as printed.
   - The label of the product record's own `category`, not the sub-category and not the collection's.
   - Products only; collections already had their places. The demo's three sample products are unchanged.
7. **Each word once per product.** It is compared as the search folds words. The answers are proved to be the same as with
   the names in full (`tests/search/words.test.ts`), for about 12% fewer bytes in Greek.
8. **The order stays the document's:** brands, then collections, then products in catalogue order.

## 5. Questions for the owner

**1. Single finish words that find a quarter to half of the products.** "black" finds 162 of 374 products on English pages and
141 on Greek pages. "gold" finds 123, "matt" 134, "brushed" 121, "white" 102. Even "black tap" finds 102.
- A. Keep as built: every product that documents the finish, and the visitor adds words.
- B. Order the matches: products whose name or line holds the words come first, then those found only by a finish or their
  category. Nothing is hidden and the count stays true; the eight picks become the closest matches.
- C. A finish word counts only together with another word: "black" alone finds what names and lines say; "black tap" finds the
  taps in black.
- D. On the results page, group finish-only matches by collection with a count. This is a new piece of design and needs his
  approval.
- **Recommend B,** decided together with "Very long result lists" before the catalogue passes about 100 collections.

**2. Greek words for finishes printed in English or Italian.** On Greek pages «χρώμιο» finds 8 where "chrome" finds 45;
«μαύρο» 30 against "black" 141; «χρυσό» 0 against "gold" 123.
- A. He adds pairs to his synonyms list: χρώμιο/chrome, μαύρο/black, λευκό/white, χρυσό/gold, ματ/matt and
  βουρτσισμένο/brushed. One catch: `content:check` counts as "what the records write" only names, types, summaries and
  category labels, not finish names, so it would refuse χρώμιο/chrome and βουρτσισμένο/brushed today. Its rule
  (`lib/content/integrity/synonyms.ts`, the Records track's) would first have to read the finish names, which the search now
  reads.
- B. Leave it: Greek visitors type the printed name.
- C. Give printed finish names Greek descriptive words in the records, as was done for Cielo and Itaca (CN-13). The pages
  change too.
- **Recommend A,** with that one change to the rule.

**3. The menu's two spacings.** The picks stand 18px under the field and the no-results line 10px under it.
- A. Keep.
- B. Both at the design's 8px: a declaration more in this rule and one in wave 8's no-results rule. No new value.
- **Recommend A:** both read as under the field.

## 6. Found outside my task

- `CLAUDE.md` section 3 says of the results page "its look is still the owner's to confirm". His answer «Keep the cards, as
  built» settles that; this is his word, not my work, for the orchestrator to take to him.
- **Products filed under radiators include Tubes's shelves** («Ράφι»): «καλοριφέρ» now lists three of them among its first eight
  picks, because their records' `category` is radiators (Records).
- **The synonyms rule does not read finish names.** It does not count finish names as words the records write (question 2;
  Records).
- **The language switch drops the query** (wave 8's finding): `/search?q=…` switches to `/en/search` empty. Not checked again.

### `CLAUDE.md` lines this makes untrue

None. Line 154 ("Search is a combobox: up and down arrows move through results,
Enter opens, Escape clears, and the result count is announced politely") stays true: Enter opens the result the arrows chose,
and with none chosen the results page.

### New or changed words a visitor reads

None. No message key was added or changed. Two existing words are newly shown:
- «Brand» / "Brand" (`site.shell.kindBrand`) now stands alone as a brand's line; it already began that line.
- The results page's nothing-found words (wave 8, confirmed "As written") are now also reached by Enter.

## 7. For `DECISIONS.md`

**Wave 9, search (`w8-search.md` questions 3, 5, 7, 8; the owner's answers of 2026-11-23).**

- **«Open the results page»** (`9edb129`): Enter in the header's search field and in the menu's, with no pick chosen, opens
  `/search?q=` with what was typed, in the page's language, as the design's own header does. A pick chosen with the arrows is
  still what Enter opens. In an empty field or with one character, Enter does nothing, as the field does not search them.
- **«Put them under the field»** (`448da4f`): below 1050px the menu's field has a line of its own, and its picks or its
  no-results line stand under it across its width. One rule in `styles/floor-bath/search.css` turns the design's row into a
  column, with no new value.
- **«Show the word «Brand» alone»** (`0081d5d`): a brand among the picks shows «Brand» as its line, the interface's existing
  word, in both languages. Its summary still finds it.
- **«Yes: the finish names the makers print, and each product's category»** (`4db398d`):
  - A product is also found by the names of the finishes its record documents and by its category's label, in Greek and in
    English, through the search's existing word forms, look-alike letters, wrong keyboard and synonyms. Each word is written
    once per product, with the same answers.
  - The Greek document grew from 110,944 to 139,418 bytes (15,911 to 18,477 gzipped); the English from 85,610 to 106,928
    (13,242 to 15,357).
  - «χρώμιο» now finds 8 instead of 0, «καλοριφέρ» 13 instead of 8, «μαύρο» 30 instead of 5; "chrome" 53 instead of 0,
    "white" 102 instead of 12.
  - "black" (162 of 374 products), "matt", "gold", "brushed" and "white" find too many to be useful alone. That is a question
    for him, as is the Greek word for a finish printed in English.

New words: none.

Checked:
- Tests first for each answer.
- Lint and type check pass.
- The unit tests of the touched folders pass: 169 files, 1,888 tests.
- `lib/search` coverage stays above its bar: 98.62 / 95.6 / 100 / 100.
- The build passes.
- The two Chrome specs that open the search pass (17 tests).
- The pages were looked at in Greek and English at 390, 1024 and 1440px.

Not run: Firefox, WebKit, phones, screen readers, the whole suites (the orchestrator's).

**Open:**
- Ordering or narrowing the matches of a single finish word (with paging, before about 100 collections).
- Greek synonyms for finishes printed in English, and the synonyms rule reading finish names.
- The menu's 18px and 10px spacings.
- Tubes's shelves filed under radiators.

---

Memory: nothing new about the owner came up in this task. That commits carry no co-author or attribution line came from the
brief (`DECISIONS.md` S3).
