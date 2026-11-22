# Round 17, wave 6 · GitHub's `main` merged into round 17

Branch `round-17/merge-github-main` in `/home/claude/wt/w6-github`, from `round-17/finalize` at `8e013c7`. Nothing pushed, no
history rewritten, no attribution line (`DECISIONS.md` S3). `CLAUDE.md` not edited; `DECISIONS.md` touched only to place
the two texts one after the other. Every server of mine is stopped (ports 3700 to 3702 free). Tools, logs and the
end-to-end config, outside the repository: `/home/claude/round17/tools-w6-github/`. Screenshots:
`/home/claude/round17/shots/w6/github-merge/`.

## 1. What I did

One commit:

| Commit | Parents | First line |
| --- | --- | --- |
| `4e621ae` | `8e013c7` (round 17), `6946a5e` (GitHub's `main`) | merge: GitHub's main, gates that report what is open and records everywhere, into round 17 |

It is a true merge commit: `6946a5e` and `8e013c7` are both its ancestors, so GitHub's `main` moves forward to it without
force. No commit after it was needed: GitHub's Stylelint rules pass on all 17 hand-written stylesheets of round 17 as they
stand, and after the merge `verify`'s check 3 finds no colour literal in any stylesheet (section 2).

The trial merge's 24 conflicts were resolved as the task's order of authority says: round 17's code wherever both lines
built the same thing; GitHub's where round 17 lacked it; both lines' tests where both hold.

### The fourteen commits of GitHub's `main` (rule 1)

Round 17's hashes are given as they are on `main` now (`docs/round-17/commit-map.md`): R-11/R-12 `7ef4f74` (was `2e1c84f`),
S-02 `1a96ffd` (`a45592c`), R-51 `7155d99` (`558c550`), R-50 `f7e6eae` (`001f261`), the import's record reach `1650d56`
(`7dea696`).

| # | GitHub's commit | In the merge |
| --- | --- | --- |
| 1 | `4cd060e` fix: npm run verify lists what is open, not what was decided | **Adapted, in parts superseded.** (a) Check 1 asking only for the languages a build serves is **not taken**: the owner decided on 2026-11-20 that the site launches in Greek and English, round 17 serves `/en`, and the rule would let a build that lost English pass check 1 (its two tests went, section 6). (b) A redirect named in its line: GitHub's own `ada8a14` replaced it; see 10. (c) Check 3 leaving `public/brands/` alone: superseded by round 17's R-51 (`7155d99`), which skips `public/brands/` and `docs/`; round 17's lines kept, since the Structure agent's commit edits them. (d) The Floor + Bath build test's samples from fragments: round 17's R-51 did the same in the same test (and also builds the font stack from fragments); round 17's test kept. GitHub's test changes that hold are kept: check 1's summary assertion, and «check 3: what is scanned». |
| 2 | `d655b19` chore: stylelint checks the hand-written stylesheets for mistakes | **Landed as it was** (`stylelint.config.mjs`). All 17 stylesheets of round 17 pass its 27 rules, 0 problems, unchanged. |
| 3 | `3135f38` test: read the design system's shell where it still stands | **Adapted.** Round 17's R-50 (`f7e6eae`) had already moved the container-rules and overlay tests to `/ds-preview`; those two now take GitHub's skip on a build made without the preview route. The shell test keeps reading Home in Greek and English (`/`, `/en`), the site's own pages: GitHub moved it to `/ds-preview` only because `/en` answered Not found on its line. |
| 4 | `988d670` docs: round 17, gates that report what is open | **Landed as it was**: its `DECISIONS.md` entry word for word, before round 17's entries. |
| 5 | `16deb66` merge: gates that report what is open (#1) | In history, on the merge's second parent line; its content is 1 to 4. |
| 6 | `19eb791` feat: every category page lists the collection records of its category | **Superseded** by round 17's R-11/R-12 (`7ef4f74`) and `1650d56`: `catalogue-records.ts`, `RecordsCategoryView` and `ProductListing` list every category's collection records (and the taps and sanitary product records) at each stage, in both languages. `components/prototype/category-collections.ts` is not kept (nothing in round 17 calls it). Its test file is kept, adapted to round 17's functions: 6 tests hold; «lets a listing lead with a collection» went (section 6). GitHub's Kitchens view, which kept Kover Kitchen Outdoor's card first, is superseded by A-22 (Kover retired). |
| 7 | `ea1ca6d` feat: every brand record has its page, its links and its place in the Brands index | **Superseded** by round 17's brand pages (R-11: `brand-pages.ts`, `BrandRecordView` in both languages) and S-02 (`1a96ffd`: `brands.ts`, `linkedBrands`, every served brand record after the owner's seventeen). The kicker change was made by both lines alike; round 17's (`isSoon`, both languages) stands. `components/prototype/brand-directory.ts` is not kept; `RECORD_BRAND_IDS`, whose comment GitHub rewrote, no longer exists in round 17. Tests: `brand-routing.test.tsx` kept, 7 of 8 hold (its `next/navigation` mock gains `usePathname`, as round 17's routing tests have); one went (section 6). `product-sheet.test.tsx`'s new test «names a brand that has no page» landed as it was. |
| 8 | `6a7fdc0` feat: the header search finds the records | **Superseded** by round 17's search (`1650d56`, R-12): both lines created `components/prototype/search-index.ts`; round 17's stands, composed in `Shell.tsx` with the review stage's demo entries, in the page's language. Test file kept, adapted: 3 tests hold; two tests and one assertion went (section 6). |
| 9 | `bb5ba3f` refactor: pages no longer export dynamicParams, which decided nothing | **Landed as it was**, on all nine pages (the brand page's from `ea1ca6d`) and the locale layout's comment. With `force-dynamic` it changes nothing served (section 2). |
| 10 | `ada8a14` fix: verify accepts a record whose address leads to its page for good | **Adapted (a combination).** Round 17's R-51 already passed a permanent redirect, and only when the page it leads to answers 200; that rule stays. GitHub's report of it is added: the summary counts those records («…, 18 of them permanent redirects to their pages»), and a record whose address answers a temporary redirect is listed with «(it answers 307, a temporary redirect)». Its test is kept, adapted to both languages and to the redirect's target. |
| 11 | `7c9f533` refactor: the hand-written stylesheets hold no colour literal | **Landed as it was**: `design-system/site/floor-bath-tokens.css` (21 `--site-fb-*` tokens), its import in the site layout, and the 32 declarations of `bridge.css`, `home.css`, `restyle-catalogue.css` and `restyle-forms.css` that read them (or `--ink`, `--ink-panel-hover`). Round 17's own additions to those files hold no literal. Each token resolves to the literal it replaced (section 2). |
| 12 | `7af5cd0` chore: npm run check ends with npm run verify | **Landed as it was** (`package.json`). |
| 13 | `5a3dfa6` docs: round 18, the rules rewritten to the site as it is | `CLAUDE.md` and `SITE_PLAN.md` **landed as they were** (round 17 never touched them; stale places in section 8). Its `DECISIONS.md` entry word for word. `scraping/README.md` **adapted**: its paragraph lands, but its two clauses on the Brands index («the brand joins the Brands index once one of its collections names a category»; «and its brand joins the Brands index») now name the rule that stands, S-02. |
| 14 | `6946a5e` merge: records everywhere, colour tokens, and the rules rewritten (#2) | The merge's second parent. |

### Files where GitHub's version or a combination stands (for the five wave 6 branches)

- **GitHub's version:** `CLAUDE.md`, `SITE_PLAN.md`, `stylelint.config.mjs`, `package.json` (the `check` line),
  `design-system/site/floor-bath-tokens.css` (new), `app/[locale]/(site)/layout.tsx` (one import), `app/[locale]/layout.tsx`
  (comment), `styles/floor-bath/bridge.css`, and GitHub's token lines in `home.css`, `restyle-catalogue.css` and
  `restyle-forms.css` (git merged them with round 17's additions without conflict).
- **Round 17's text less one line** (`export const dynamicParams = false;`): the nine pages under `app/[locale]/(site)/`
  (brands, categories, sanitary and tiles sub-categories, collections, kitchens, products, showrooms, spaces).
- **Combinations I wrote:** `scripts/verify.ts` (check 1 only; check 3 is round 17's, byte for byte),
  `tests/scripts/verify.test.ts`, `tests/e2e/global-styles.spec.ts`, `scraping/README.md`, `DECISIONS.md`.
- **GitHub's test files, adapted to round 17's functions:** `tests/prototype/search-index.test.ts`,
  `tests/prototype/brand-routing.test.tsx`, `tests/prototype/category-collections.test.tsx`.
- **Round 17's version whole, GitHub's superseded:** `components/prototype/{BrandRecordView,BrandViews,CategoryViews,
  SanitaryListing,TapsListing,Shell}.tsx`, `nav.ts`, `search-index.ts`, `components/floor-bath/collection/HeadParts.tsx`,
  `components/floor-bath/product/SheetTitle.tsx`, `tests/floor-bath/collection-tile.test.tsx`,
  `tests/prototype/taps-listing.test.tsx`, `tests/scripts/build-floor-bath.test.ts`.
- **GitHub's, not kept (superseded):** `components/prototype/brand-directory.ts`, `components/prototype/category-collections.ts`.

**The five wave 6 branches, as they stood at 14:05:** `git merge-tree` merges each onto `4e621ae` with no conflict
(`w6-structure` `855e6de`, `w6-technical` `9b99a68`, `w6-sizes` `70efeaa`, `w6-furniture` `7e434c2`, `w6-phones` at
`0dcab98`). Files they share with this merge: `scraping/README.md` (Structure, Technical, Sizes), `scripts/verify.ts` and
`tests/scripts/verify.test.ts` (Structure). The Structure agent's verify commit (`7cbfbcf`) also applies with `git apply
--check` to the resolved files.

## 2. How I checked it

Heavy jobs ran under `flock -w 3000 /tmp/r17-heavy.lock` (the unit suites, both builds, `verify`, the e2e spec).

**At `4e621ae`, the merge:**

| Check | Result |
| --- | --- |
| `npm run lint` (ESLint, then Stylelint with GitHub's 27 rules over 17 stylesheets) | pass, 0 problems |
| `npm run typecheck` | pass |
| `npm run content:check` | 427 files, no problems (stage: review) |
| Whole unit suite, first run (12:38, load average 9 to 10: four other agents' suites ran beside it) | 308 of 309 files; 4,619 passed, **1 failed**, 8 skipped. The failure: `tests/agent-api/media.test.ts` «refuses a photograph of more pixels than the optimizer is asked to decode», timed out at its 5 s limit (9.1 s). It fails the same way on `8e013c7` itself at that load (6.8 s), passes alone at load 3, and the merge changes nothing under `lib/agent-api` or `tests/agent-api`. |
| Whole unit suite, second run (13:52, under the lock) | **309 files passed; 4,620 passed, 8 skipped (4,628); exit 0; 416 s** |
| `npm run build` | pass; 4 warnings, the same 4 as round 17's build («Dynamic filesystem access causes tracing of the whole project») |
| `npm run verify` | **1 of 4 checks failed, exit 1** (exactly below) |
| `npm run ds:verify` | `design-system/vendor matches MANIFEST.json.` |
| `npm run audit` | found 0 vulnerabilities |
| `tests/e2e/global-styles.spec.ts` in Chrome (config `tools-w6-github/pw.config.mjs`, port 3702) | 5 of 5 passed |
| `npm run check` as one command | **not run** (section 3) |

`npm run verify`, word for word:

```
verify: build of 2026-11-22T11:00:50.184Z, 892 pages served
ok   1. Every brand, collection and product in content/ has a page: 421 records × 2 languages (el, en) = 842 pages, 18 of them permanent redirects to their pages
ok   2. Every internal link points to an existing route: 38088 links on 892 served pages
FAIL 3. No colour value or font family is hardcoded outside the design-system token files: 1750 source files scanned outside design-system/
       - scraping/MUTINA/EMISFERI/data/collected.json:836 #1d1d1b
       - scraping/MUTINA/FACES-FIGURES/data/collected.json:3305 #1d1d1b
ok   4. Every spec value in content/ is [PLACEHOLDER] or has a source: 3323 spec values: 0 [PLACEHOLDER] (null renders as [PLACEHOLDER]), 3323 in sourced records
verify: 1 of 4 checks failed
```

Check 3 lists no stylesheet any more: on `8e013c7` it listed 36 lines in the four stylesheets and the same two lines of
Mutina's collected data (38 in all, run on the same code with `tools-w6-github/check3.mts`). The two left are the maker's
data under `scraping/`, which `round-17/w6-structure`'s `7cbfbcf` stops scanning («`verify` check 3» is that agent's item).
With that commit's change applied to a scratch copy of `scripts/` (not committed), check 3 on the merge's tree: «1491
source files scanned outside design-system/», PASS. So once wave 6 is merged, `verify` should pass its four checks; that
was not run on a merged branch.

**Rule 2, every page against round 17's. Pages that differ: none.** I built `8e013c7` in a separate checkout of my own (`/tmp/w6g/base`, since
removed) and `4e621ae` in my worktree, served them on 3700 and 3701, and crawled both from `/`, `/en`, every brand,
collection and product record's address in both languages, and `/ds-preview` in both
(`tools-w5-layouts-tile/crawl.mjs`):
- **962 addresses in each build, with the same statuses: 944 answer 200, 18 answer 308** (the nine Poetica compositions in
  two languages). The same list of addresses.
- **0 pages differ** by `htmldiff.py` (normalized HTML: scripts, nonces, asset names and generated ids removed).
- **944 of 944 pages are the same with their scripts' payload included** (`tools-w6-github/rawdiff.mjs`: the header's
  search index and every client component's data compared; only nonces, the build id, hashed asset names, server action
  ids and the enquiry form's per-request signed token removed).
- The stylesheets differ, which the HTML cannot show, so: **every token resolves to the literal it replaced**
  (`tools-w6-github/tokens-equal.py`: 32 declaration lines of the four stylesheets compared, each `var()` resolved through
  `floor-bath-tokens.css` and Floor + Bath's generated `:root`; 0 differ; hover rules included); **every element's computed
  colours are the same** (`tools-w6-github/colours.mjs`: colour, grounds, gradients, borders, outline, shadows, decoration,
  fill, stroke, opacity, `::before` and `::after`) on 12 pages at 390 and 1440: Home and `/en`, Brands, a brand record,
  Kore, Nostromo, Testadura, a Nostromo product, the taps listing, Contact, Peristeri, Matheria in English (24 runs,
  0 elements differ); and **six full-page screenshots are equal pixel for pixel** (Home el at 1440 and 390, Home en at 1440,
  Kore at 1440, Nostromo at 390, Contact at 1440; reduced motion). I looked at Home at 1440 and 390 and Contact at 1440 on
  the merge: the opener's dark ground, the faded and full paper tones of the world list, the hairlines and the forms are as
  round 17 draws them. Screenshots, `-r17` for round 17's: `/home/claude/round17/shots/w6/github-merge/`.

**Which side each file comes from**, by `git diff`: at `4e621ae`, `components/`, `lib/`, `content/`, `messages/` and
`public/` are byte for byte round 17's (`8e013c7`); `CLAUDE.md`, `SITE_PLAN.md`, `stylelint.config.mjs`,
`design-system/site/floor-bath-tokens.css` and `styles/floor-bath/bridge.css` are byte for byte GitHub's (`6946a5e`).
`DECISIONS.md` is `bbebb23`'s text, then GitHub's 51 added lines, then round 17's 638 (both lines only appended to it, so
the file is the three texts joined; every line of each side was checked present).

**The five wave 6 branches** merge onto `4e621ae` with no conflict (`git merge-tree`, section 1).

## 3. Not verified

- **`npm run check` as one command: not run.** Its `e2e` step is the whole Playwright suite in Chromium, Firefox and WebKit
  (`playwright.config.ts`, Playwright's own browsers): the task leaves the whole suite to the orchestrator, and Firefox and
  WebKit do not exist on this machine. Its other steps were run one by one (section 2): `audit`, `lint`, `typecheck`,
  `test`, `content:check`, `ds:verify` and `build` pass; `verify` fails check 3 as quoted, so `check` would stop there
  until `w6-structure` is merged.
- **`verify` passing its four checks** on a branch with `w6-structure` merged: shown for check 3 only, on a scratch copy.
- **The whole Chrome suite, Firefox and WebKit:** not run. Of the e2e specs, only `global-styles.spec.ts` (the one in
  conflict) was run, in Chrome, on a build with the preview route on; **its skip on a build made with `DS_PREVIEW` off was
  not exercised** (that needs a second build).
- **Hover, focus and open states** were not compared in a browser; the stylesheet values behind them were compared
  (`tokens-equal.py`, all 32 changed declarations, hover rules among them).
- **Screenshots** compared for six pages; the other pages by HTML, payload and, for twelve, computed colours.
- **The production stage** (`SITE_STAGE=production`): not built. The merge changes no code that reads the stage.
- **A push to GitHub:** none (no remote here). That `6946a5e` is an ancestor of `4e621ae` was checked with
  `git merge-base --is-ancestor`; GitHub's own fast-forward was not.
- **The wave 6 branches** were trial-merged as they stood at 14:05; later commits of theirs were not.

## 4. Choices I made on the owner's behalf

- **Round 17's code stands wherever both lines built the same thing** (the task's rule 2), and GitHub's two modules that
  round 17 supersedes (`brand-directory.ts`, `category-collections.ts`) are left out of the merge rather than kept unused
  beside round 17's: nothing called them, and two ways of listing a category's or a brand's records would mislead the next
  change. Their text stays in GitHub's history.
- **verify's check 1 keeps round 17's rule and takes GitHub's report.** Both languages are always asked for (the owner's
  decision of 2026-11-20), a permanent redirect counts only when the page it leads to answers 200 (round 17, stricter than
  GitHub's status-only rule), the summary counts the redirects and names the languages, and a temporary redirect is named
  in its line (GitHub's).
- **The global-styles shell test reads the site's Home in both languages**, as round 17 had it; only the two tests that
  read the preview route take GitHub's skip for a build without that route.
- **`scraping/README.md`:** GitHub's new paragraph lands, with its Brands-index clause rewritten to the rule that stands
  (S-02). Everything else of GitHub's text, in every file, is as GitHub wrote it.
- **GitHub's tests adapted to round 17's functions** where the behaviour they test holds: the content-layer composition
  of the search index in place of `siteSearchIndex()`, `categoryCollections` and `RecordsCategoryView` in place of
  `categoryCollectionCards` and `EmptyCategoryView`, the listings called with a language, `usePathname` added to one mock,
  Pierre Vive's address as round 17's record (`/collections/kronos-pierre-vive`, D-03).

## 5. Questions for the owner

1. **`CLAUDE.md`.** GitHub's rewrite (20 November) describes the site before round 17: Greek only, English and sending
   enquiries deferred, supplier photographs not cleared, no family layouts (section 8 lists 21 places). D-13 asked for
   one rewrite to the site as built, then a freeze.
   - A: one more rewrite now, to the site after round 17 and wave 6, then freeze it (D-13 as he worded it, "after the
     punch list is settled").
   - B: freeze GitHub's text as it is; `DECISIONS.md` stays the record of what changed since.
   - C: correct only the 21 places listed, keep the rest of the rewrite.

   **Recommended: A**, before deployment work resumes: today the rules file tells the next agent that English is not
   served and that enquiries are not sent.
2. **Two "round 17"s and a "round 18" in `DECISIONS.md`.** GitHub's line named its entries «round 17» (gates) and
   «round 18» (records everywhere), both of 20 November; this round, started the same day, is also «Round 17», and its
   waves 2 to 6 come after the entry named «round 18». Nothing was renamed.
   - A: leave every heading as written and say so once in the merge's entry (the text in section 9 does).
   - B: also add a line under GitHub's two headings naming them «GitHub's line, merged into round 17 on 2026-11-22».
   - C: rename this round's waves.

   **Recommended: A.** The entries are a log; the merge's entry explains the names, and B or C would edit entries
   already merged on GitHub.
3. **The order of the collections on Μπαταρίες.** Before round 17, and on GitHub's line, Octo X led the row («as the
   listing asks»); round 17 lists the taps records in the content layer's recommended order (a record's `order`, then its
   name): Treemme Aurelia, Fantini Nostromo, Zucchetti Octo X (the sanitary row likewise: Flaminia App, Cielo Enjoy,
   Itaca). The merge keeps round 17's page.
   - A: as round 17 built it and the merge keeps it.
   - B: Octo X first, by an `order` in its record (a content change, no code).
   - C: an order he gives for every category, by `order` in the records.

   **Recommended: A** until he asks otherwise: it is the page he reviewed; B or C need no code.

## 6. Tests that went, and why (rule 6)

Every one asserted, about the same behaviour, the opposite of what round 17 does on an approved page or by the owner's
decision. Kept: 19 of GitHub's test cases, adapted where the functions they called are superseded, and its summary
assertion in an existing verify test (the unit suite has 309 files and 4,628 tests, against round 17's 306 and 4,609).

| Test (GitHub's line) | Why it went |
| --- | --- |
| `tests/scripts/verify.test.ts` «asks for pages only in the languages the build serves, and says which it left out» | The site launches in Greek and English (owner, 2026-11-20); check 1 asks for both. |
| `tests/scripts/verify.test.ts` «names the languages the build serves by their home pages, Greek always» | Tests `servedLocales`, which goes with that rule. |
| `tests/prototype/search-index.test.ts` «keeps the kinds together, collections then products then brands, the demo's entries first in each» | Round 17's index keeps the demo's entries first, then the records, each page once (`1650d56`); the header's index is in every page, and 944 of 944 pages are the same as round 17's, payload included. |
| `tests/prototype/search-index.test.ts` «lets a record stand for the demo entry of the same kind and name» | Round 17's demo entries already lead to the records' pages (`demo-addresses.ts`); its merge keeps one entry per address. |
| `tests/prototype/search-index.test.ts` the assertion that a placeholder sentence is cut from a record's words (the test's first assertion, that a placeholder record is no result, is kept) | Round 17 keeps the markers in the review stage and blanks placeholder copy at the production stage, search index included (A-01, `lib/content/api.ts`). No record holds a placeholder summary today. |
| `tests/prototype/category-collections.test.tsx` «lets a listing lead with a collection and draw that collection's card itself» | Round 17's listings have no lead: a category's collections stand in the content layer's order. |
| `tests/prototype/taps-listing.test.tsx` GitHub's added assertion that the row is Octo X then Nostromo | Round 17's taps row holds three collections, Aurelia, Nostromo, Octo X (round 17's own assertions of that row are kept). See question 3. |
| `tests/prototype/brand-routing.test.tsx` «adds a brand record that the hand-kept list does not name once one of its collections is listed» | Its fixture brand is a placeholder seed, which round 17's Brands index never lists; round 17's rule (S-02) is tested in `record-reach.test.tsx`, «the brand list's links». |

## 7. Found outside my task

- **`tests/agent-api/media.test.ts`**, «refuses a photograph of more pixels than the optimizer is asked to decode», needs
  more than its 5 s on this machine whenever other suites run beside it (6.8 s on `8e013c7`, 9 to 12 s on the merge at load
  8 to 10; it passes alone at load 3). A whole-suite run can fail on it with nothing wrong. Left alone (a per-test timeout
  would fix it).
- **`npm run check` cannot pass on this machine as written**, whatever the code: its `e2e` step asks for Playwright's own
  Chromium, Firefox and WebKit, which are not installed here.
- **`SITE_PLAN.md`**: GitHub's note at the head of section 4 is stale after round 17 (end of section 8). Not edited.
- **Contact** shows the consent line «[PLACEHOLDER] Συμφωνώ …» in the review stage: the site record's sentence awaits the
  owner (known, I-11).

## 8. `CLAUDE.md`: where GitHub's rewrite no longer matches the site after round 17

The merge takes GitHub's text unchanged (round 17 never touched the file). Line numbers are those of `CLAUDE.md` at
`4e621ae`. For the owner: the rewrite was to be made once and then frozen (D-13); it was made before round 17's waves.

1. **L5, the stage.** «built and browsable in Greek»: the site serves every page in English under `/en` too (round 17,
   wave 1). «supplier imagery is review material»: the owner stated every maker's permission (2026-11-20, D-02 and I-01;
   Zebis, Opificio Ceramico and 4Design on 2026-11-21) and the records carry `rights: "cleared"` with their source. «the
   demo runs on the owner's machine»: hosting is decided, his own server (2026-11-20); launch is behind the password first
   (D-01). (Still true: no record is `published`.)
2. **L10.** Floor + Bath as the authority «to be confirmed»: confirmed in round 14 («this is the layout») and by his
   approval of fourteen family layouts on it in round 17 (waves 4 and 6).
3. **L63, catalogue grids** three, two and one across: four across with the first eight then «Εμφάνιση όλων» (A-07),
   horizontal cards for one or two similar collections (A-21), small groups side by side (wave 4), and, by his answer of
   22 November (being built in wave 6), similar collections two across on phones. None is in the list of departures.
4. **L70, isolated products** contained on `card-media-bg` with an 8% inset: packshots are multiplied onto the ground
   (A-04), a large light object keeps its own white ground (wave 3 and 4), slab cut-outs lie on the colours band (D-14),
   Testadura's renders stand trimmed in the wide frame (wave 5). Not in the departures.
5. **L73, a missing image** shows the placeholder: since wave 3 a product without a photograph is a line of its name,
   never an empty frame (kitchens' compositions keep the placeholder). Not in the departures.
6. **L75 and L172, photographs not cleared** «until their publication rights are confirmed», «the demo stays local ...
   not cleared for publication»: see 1.
7. **L91 to L101, the departures in use**: none of round 17's is listed: the family layouts he approved (sanitary ware,
   accessories, bathroom furniture and mirrors on the fittings layout; radiators, wellness, natural materials, parquet,
   «Σκίαστρα» and wall panels on the tile layout; kitchens on their own), the punch list's (A-05 actions under the facts,
   A-06 the compact request band, A-07, A-21), the language switch in the footer.
8. **L99, «↗» and «+»**: since A-23 one mark for «leads elsewhere», drawn from `--fb-go-mark` through one component, «+»
   only on buttons that open in place; his pick of a tile or tap mark is open.
9. **L103,** «Kept against Floor + Bath: Greek only for now»: English is served.
10. **L107,** «The site itself serves Greek only for now: the site layout answers Not found under `/en`, and the interface
    copy of the prototype's pages is written in Greek in the views»: `/en` serves every page; the interface's words are
    in `messages/el.json` and `messages/en.json`, with the same keys (a test fails otherwise), not in the views.
11. **L117,** «The demonstration form says that nothing was sent»: every form sends one email when the mail settings are
    present (D-04); without `SMTP_HOST` it says that nothing is sent.
12. **L129, the older sources**: Pierre Vive and SensiTerre are their makers' records (D-03, wave 3); Kover Kitchen Outdoor
    is retired (A-22); the demo is served in the review stage only (`demo-catalogue.ts`), and Highline, Backwall and Flow
    come off at launch (owner, 2026-11-22). The taps and sanitary product listings read the records (R-11);
    `prototype-data/` stands behind the two configurators only.
13. **L130,** «(round 18)»: the behaviour it states is round 17's in the merge (R-11, R-12, S-02), in both languages; a
    brand record joins the Brands index after the seventeen whether or not its collections name a category (S-02).
14. **L134, files under `app/`**: the exceptions now also include `app/robots.ts` and `app/sitemap.ts` (each with
    `dynamic`), the error and not-found files (`app/[locale]/error.tsx`, `app/[locale]/(site)/error.tsx`,
    `app/[locale]/(site)/not-found.tsx`, `app/global-error.tsx`) and the catch-all `app/[locale]/(site)/[...rest]/page.tsx`.
15. **L138,** «English under `/en` is deferred»: served.
16. **L163, navigation as typed** includes Moodboard: its link was removed (D-06, build later); the later list does not
    say so.
17. **L181,** «About is linked from the footer only» (awaiting): D-08 decided to build About now; it waits for his text
    and photographs.
18. **L183,** the Octo X configurator's place and the tile colours band's ground «await the client's confirmation»:
    decided, D-09 (inside the collection page, as Itaca's) and D-14 (light, cut-outs on the page's ground).
19. **L184,** where the site is hosted: decided, his own server (2026-11-20).
20. **L186, the deferred list**: English, sending enquiries, the sitemap and structured data (a showroom's `Store` data at
    the production stage, D-11) are built; «the cookie banner» is not deferred but not needed (D-10: no statistics in the
    pages); the Privacy page's route is built and shows once his notice exists; «a link to a page not yet built leads to
    `/soon`»: there is no `/soon` page since D-06, and a brand or page without a page is named without a link.
21. **Sections 5 and 8, missing**: the review and production stages and the rule that a server's stage must be its
    build's (R-40, `lib/stage-guard.ts`, `instrumentation.ts`); the publish gate (`content:check --stage=production`);
    indexing (`lib/indexing.ts`); `content/site/redirects.json` applied by `proxy.ts`; enquiries by email (`lib/mail`);
    `npm run digest -- --brand`, `review-site.bat` and `push-to-github.bat`.

Also stale, though not `CLAUDE.md`: GitHub's note at the head of `SITE_PLAN.md` section 4 (dated «2026-11-20 (round 18)»)
says `app/sitemap.ts` and `error.tsx` «were never written» and that English, sending enquiries and the sitemap are open;
round 17 built all four. Merged as GitHub wrote it.

## 9. For `DECISIONS.md`

> ### GitHub's `main` merged into round 17 (wave 6, 2026-11-22)
>
> When the owner's `main` was pushed on 22 November, GitHub refused it: GitHub's `main` held fourteen commits past
> `bbebb23`, the two pull requests he merged there on the night of 19 to 20 November, entered above as «Gates that report
> what is open (round 17, 2026-11-20)» and «Records everywhere, colour tokens, and the rules rewritten (round 18,
> 2026-11-20)». That line's «round 17» is not this round, and its «round 18» came before this round's waves 2 to 6; no
> heading is renamed. Merge commit `4e621ae` (parents `8e013c7` and `6946a5e`), so GitHub's `main` moves forward to it
> without force.
>
> - **Round 17 stands** where both lines built the same thing, as the owner approved its pages family by family: category
>   listings, brand pages, the Brands index (S-02), the header search. GitHub's `category-collections.ts`,
>   `brand-directory.ts` and search index are not kept.
> - **From GitHub's line:** the colour literals of `styles/floor-bath/` as 21 `--site-fb-*` tokens
>   (`design-system/site/floor-bath-tokens.css`), each the value it replaced; Stylelint's 27 rules over every
>   hand-written stylesheet; `npm run check` ending with `npm run verify`; no `dynamicParams`; its `CLAUDE.md` and
>   `SITE_PLAN.md` texts, unedited; its two entries above, word for word. `verify`'s check 1 keeps round 17's rule (both
>   languages; a redirect counts when its page answers 200) and GitHub's report (redirects counted, a temporary one named).
> - **Not taken:** check 1 asking only for the languages a build serves; search results by kind; a brand in the Brands
>   index through a collection's category; Octo X leading the taps row. Eight tests or assertions went; nineteen of
>   GitHub's tests are kept, adapted to round 17's functions.
> - **Checks at `4e621ae`:** lint, tsc, `content:check` (427 files), vitest (309 files, 4,620 passed, 8 skipped), build,
>   `ds:verify`, audit (0), `global-styles.spec.ts` in Chrome (5 of 5). `verify` 3 of 4: check 3 lists only two colour
>   values in Mutina's collected data under `scraping/`, which `round-17/w6-structure` stops scanning. Against a build of
>   `8e013c7`, 962 addresses answer alike and all 944 pages are the same, payload included; computed colours and six
>   screenshots the same. Not run: `npm run check` as one command, the rest of the Chrome suite, Firefox, WebKit.
> - **Open:** `CLAUDE.md` describes the site before round 17 in 21 places (the merge's report lists them); the one rewrite
>   D-13 asked for is still to be made, then frozen. Whether Octo X leads the taps row.
