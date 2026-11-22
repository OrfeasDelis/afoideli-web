# Round 17, wave 7 · Lens A: redundancy, files and code nobody needs (read-only)

Directory `/home/claude/wt/english`, a detached checkout of `round-17/finalize` at `88210ff`. Nothing in the repository was
changed: no commit, no branch, no stash; `git status --short` prints nothing. One production build was made in the
directory (under the lock), served on port 3411, crawled, and stopped by PID after matching `/proc/<pid>/cwd`;
`.next/cache` was deleted. Scratch, scripts and evidence: `/home/claude/round17/audit7/redundancy/`. The finding list is
`/home/claude/round17/audit7/redundancy/findings.json` (30 findings, `RD-01` to `RD-30`). No screenshots: no finding rests
on how a page looks.

## The ten findings that matter most

1. **RD-01 · The supplier files behind every collection are in no repository and have no backup.**
   1.38 GB of makers' photographs and PDFs sit on one computer; a fresh copy of the site cannot rebuild any collection, and
   Kronos's three cannot be rebuilt here today (their page crops are missing). About 50 MB more per collection.
2. **RD-04 · Records are made three ways, and only one of them can be rerun safely.**
   30 collections come from the digest; Nostromo and Poetica from an older importer that, rerun, puts their photographs
   back under review; Octo X and Itaca from scripts that are not in the repository. That is 150 of 371 products.
3. **RD-03 · Pictures are kept in git and only grow.**
   87 MB today, about 2.4 MB per collection; around 400 collections the repository passes 1 GB, and git keeps every
   picture ever committed for good. Decide where pictures live before the next big import.
4. **RD-02 · Every page carries the whole search list again.**
   Each page view downloads 150 KB of search entries (half of a small page), one more entry per product; at 300
   collections that is over 1 MB per page. It can be sent once and cached instead.
5. **RD-05 · Tests list every collection and brand by hand.**
   Each new collection means editing tests, and agents working at once collide on the same lines. The tests can check
   the rule instead of the list.
6. **RD-06 · The design system's sample data still feeds the review site.**
   Highline, Backwall and Flow, and the Kronos and Florim brand pages you review, are not what launches; about 1,000 lines
   of code serve pages you decided to drop.
7. **RD-13 (with RD-12) · The two configurators run on data nobody can regenerate here.**
   Itaca's and Octo X's data comes from a staging folder that is not in the repository; its 8 checks are the suite's 8
   skipped tests. A third file beside them (160 KB) is read by nothing.
8. **RD-07 · About 600 lines of code run for nothing.**
   A demo view that can never return a page, an Octo X product view that is always redirected, four unused components,
   four unused functions and more. Deleting them changes no page.
9. **RD-10 · 31 old branches and a hidden backup hold nothing main lacks.**
   Each was checked by its contents, not its name: every one is an exact copy of a commit on main from before your name
   went on the commits. They can go; one can stay so old references still open.
10. **RD-18 · The server's own start script uses a package the project does not list.**
    `npm run serve` and the `agent:*` commands rely on `@next/env` arriving with Next.js by luck of installation. One
    line in `package.json` makes it certain.

**By class:** FIX 13, OWNER 12, KEEP 4, LATER 1. **By severity:** breaks 0, risk 8, tidy 22.

| Id | Title | Class | Severity | Size |
| --- | --- | --- | --- | --- |
| RD-01 | Supplier files every digest needs are in no repository, no backup | OWNER | risk | S |
| RD-02 | Every page carries the whole search index again (150 KB) | OWNER | risk | M |
| RD-03 | Pictures in git: 87 MB, ~2.4 MB per collection, kept for good | OWNER | risk | M |
| RD-04 | Records made three ways; 150 of 371 products outside the digest | OWNER | risk | L |
| RD-05 | Tests list every collection and brand by hand | FIX | risk | S |
| RD-06 | Sample data still feeds the review site | OWNER | risk | M |
| RD-07 | Dead code, ~600 lines, no visible change | FIX | tidy | S |
| RD-08 | 56 dead style rules, 16 unread message keys per language | FIX | tidy | S |
| RD-09 | 81% of the generated Floor + Bath sheet styles no page | FIX | tidy | M |
| RD-10 | 31 superseded branches, a hidden backup ref, finished worktrees | OWNER | tidy | S |
| RD-11 | The preview route and what only it uses | OWNER | tidy | M |
| RD-12 | `prototype-data/catalogue.json` read by nothing | FIX | tidy | S |
| RD-13 | Configurator data from an importer whose input is absent; 8 skipped tests | OWNER | tidy | M |
| RD-14 | 88 duplicate pictures, 5.1 MB | FIX | tidy | S |
| RD-15 | 24 pictures wider than any width served | FIX | tidy | S |
| RD-16 | One rule, two glossaries; one helper written four times | FIX | tidy | S |
| RD-17 | Breakpoints written out in ~60 places | FIX | tidy | M |
| RD-18 | `@next/env` used by the server scripts, not listed | FIX | risk | S |
| RD-19 | `tests/crawl/crawl-links.mjs` checks a site that no longer exists | FIX | tidy | S |
| RD-20 | `docs/round-17`: 42 files, needs an index | OWNER | tidy | S |
| RD-21 | 23 pinned agent skills; dead ignore lines | OWNER | tidy | S |
| RD-22 | `prompts/aesthetic-review.md`, a one-off prompt | OWNER | tidy | S |
| RD-23 | A data file among the public pictures | FIX | tidy | S |
| RD-24 | `content/site/navigation.json` shown by no page | LATER (R-17) | tidy | S |
| RD-25 | 1.4 GB of transfer archives in the project folder (not verified there) | OWNER | tidy | S |
| RD-26 | The owner's reference pages are not git-ignored | FIX | risk | S |
| RD-27 | KEEP: the standard collection layout (no page today) | KEEP | tidy | S |
| RD-28 | KEEP: nine dictionary keys no code reads | KEEP | tidy | S |
| RD-29 | KEEP: the vendored systems, unused tokens, design source pages | KEEP | tidy | S |
| RD-30 | KEEP: SITE_PLAN.md, the brief, DECISIONS.md, the download lists | KEEP | tidy | S |

Each finding's where, evidence, why, fix, size, risk, options and recommendation are in `findings.json`.

## 1. What I examined

### Every tracked item at the top level and one level below

3,811 tracked files, 128.2 MB (decimal megabytes throughout; `du` shows 88 MB for the pictures because of disk blocks).

| Item | Files, size | Who reads it | Verdict |
| --- | --- | --- | --- |
| `.env.example`, `.gitattributes`, `.gitignore` | 3 | the owner's server setup; git | keep; dead ignore lines: RD-21, missing ones: RD-26 |
| `AFOI-DELI-First-Iteration-Brief.md` | 2 KB | `CLAUDE.md` source 4, `SITE_PLAN.md` | KEEP, RD-30 |
| `CLAUDE.md` | 25 KB | every agent | keep (stale: lens B) |
| `DECISIONS.md` | 320 KB | the log; 64 code and test files cite it | KEEP, RD-30 |
| `SITE_PLAN.md` | 120 KB | 237 code and test files cite its sections | KEEP, RD-30 |
| `app/` | 30 | Next.js routes; `ds-preview/` is RD-11 | keep |
| `components/ds` | 177 | the site and the preview; six components only the preview renders | RD-11 |
| `components/ds-preview` | 65 | the preview route; the site takes two helpers and the demo from it | RD-06, RD-11 |
| `components/floor-bath` | 102 | the templates; `detail/` half dead | RD-07 |
| `components/prototype` | 75 | page wiring; the demo adapters, Octo X view, wrappers | RD-06, RD-07 |
| `components/site` | 7 | `Rhythm` partly dead | RD-07 |
| `content/` | 429 files, 3.4 MB | `lib/content` | keep; `site/navigation.json`: RD-24 |
| `design-system/vendor` | 198, 18.6 MB | `ds:verify`, the preview route, parity tests | KEEP, RD-29 |
| `design-system/floor-bath` | 37, 0.76 MB | `floor-bath:build`; `source/` cited by comments | KEEP, RD-29; generated sheet RD-09 |
| `design-system/generated`, `design-system/site` | 4 | the layouts; the preview | keep |
| `docs/` | 44, 1.0 MB | people; no code | RD-20 |
| `eslint.site.config.mjs`, `stylelint.config.mjs`, `playwright.config.ts`, `vitest.config.ts`, `tsconfig.json`, `next.config.ts`, `proxy.ts`, `instrumentation.ts` | 8 | the tools | keep |
| `i18n/` | 3 | `routing.ts` (proxy, components), `request.ts` (next-intl plugin); `navigation.ts` by nothing | RD-07 |
| `lib/` | 102 | every module reached from `app/` or the scripts | keep |
| `messages/` | 3 | `el.json`, `en.json` (517 keys each, the same); `register.json` (preview words, parity tests) | RD-08, RD-28 |
| `package.json`, `package-lock.json` | 2 | npm | RD-18 |
| `prompts/` | 1 | nothing; used once | RD-22 |
| `prototype-data/` | 3, 0.57 MB | the two configurators; `catalogue.json` nothing | RD-12, RD-13 |
| `public/media` | 1,655, 86.7 MB | records (every file is named; all but four are shown) | RD-03, RD-14, RD-15 |
| `public/brands`, `public/showrooms` | 17, 2 | found by slug or id (`lib/brand-logos.ts`, `lib/showroom-photos.ts`) | keep |
| `public/categories` | 7, 1.1 MB | `categories.ts` through `credits.json` | RD-23 |
| `public/floor-bath` | 6, 2.6 MB | Home and the wordmark | RD-15 |
| `push-to-github.bat`, `review-site.bat` | 2 | the owner | keep |
| `scraping/` | 307, 6.6 MB | the digest, `fetch.py`, the older importer | RD-01, RD-04, RD-30 |
| `scripts/` | 15 + `lib/` 38 | npm scripts; `clear-image-rights.ts` has none | RD-04, RD-13 |
| `skills-lock.json` | 6 KB | nothing in the repository | RD-21 |
| `styles/` | 17 | the layouts | RD-08 |
| `tests/` | 447, 2.9 MB | Vitest, Playwright; `crawl/` by nothing | RD-05, RD-19 |

Named by the brief and not tracked:

| Item | State | Who reads it | Verdict |
| --- | --- | --- | --- |
| `product configurators/` | git-ignored; absent here and from the files transferred from the owner's computer | `import-configurators.ts`, the 8 skipped tests | RD-13 |
| `reference/` | ignored; in the main checkout (53 files, 27 MB) | people; `CLAUDE.md` section 1 | keep outside git |
| `product-pages-drafts/` | **not ignored**, untracked in the main checkout | people; cited by 5 code files | RD-26 |
| `screenshots/`, `.playwright-mcp/`, `.firecrawl/` | ignored, absent | nothing | RD-21 |
| `test-results/` | ignored; Playwright's output folder | Playwright | keep the ignore; RD-25 |
| `.agents/`, `.claude/` | ignored, absent here | the owner's AI tools | RD-21 |
| `tsconfig.tsbuildinfo` | ignored (`*.tsbuildinfo`); TypeScript's incremental cache, 330 KB here | `tsc` | nothing to do |

### The two older content sources

**The design system's demo dataset** (`design-system/vendor/data/catalogue-demo.json` through
`components/ds-preview/demo/*` and the adapters `components/prototype/demo-*.ts`, `cards.ts`, `shown-links.ts`,
`BrandViews.tsx`).
- *What reads it, which pages, which stage.* One gate, `demo-catalogue.ts` (`demoShown()`: review stage only). In review,
  on the build served at :3411: the pages `/products/dave-cabinet-highline`, `-backwall` and `/products/flow` (both
  languages); `/brands/kronos` and `/brands/florim` as the demo's pages (production serves the records' pages); the cards
  of Highline, Backwall and Flow on `/categories/furniture` and `/categories/sanitary`; the tiles' and furniture's
  photographs in the category lists; six demo entries, with pictures from `design-system/vendor/assets/Proof`, in every
  page's search index. The demo collections and decors are gone already (`COLLECTION_IDS = []`), so
  `demo-collection-view.ts` can return nothing (RD-07). At every stage the site also uses two helpers that live in the
  demo folder: `emailLink`/`phoneLink` (Contact, the showroom pages, the enquiry) and `enquiryFormProps` (every form).
  The preview route reads the dataset too (review stage, unless `DS_PREVIEW=off`).
- *What a visitor would lose.* At launch, nothing: production shows none of it. In review, the three sample pages; the
  Kronos and Florim pages and the two category photographs become the records' own.
- *What a retirement takes.* The steps `demo-catalogue.ts:8-12` lists: delete it, `demo-addresses.ts`,
  `demo-collection-view.ts`, `demo-product-view.ts`, `cards.ts`, `shown-links.ts`, `BrandViews.tsx`'s `BrandView`, and
  their calls in seven files; move the two helpers into the site; adjust 14 test files. The dataset stays for the preview
  route (RD-11). Two collected folders made to replace the samples, `scraping/KRONOS/FLOW` and `KOVER-BATHROOM`, have no
  sidecar and feed nothing. RD-06.

**`prototype-data/*.json`.**
- `catalogue.json` (160 KB): read by nothing since the listings came from records (R-11). RD-12.
- `itaca.json` (207 KB), `octo-x.json` (199 KB): the configurators on `/collections/ceramica-cielo-itaca` and
  `/collections/zucchetti-octo-x`, both languages, at every stage where the record is served. `octo-x.json` also feeds a
  product view nobody sees (RD-07).
- *What a visitor would lose.* The two configurators, if the files went without a replacement.
- *What a retirement takes.* Keep the two files as data the repository owns (or as fields of the two records), delete
  `scripts/import-configurators.ts`, its npm script and its 8 checks against `product configurators/`, which never run
  here. RD-13.

### Dead code, styles, tokens, words, fixtures, tests, scripts

- **Code:** RD-07 (lists every item), RD-16 (two glossaries; the regex escape written four times, twice in
  `scripts/lib/digest/range.ts`), RD-17 (breakpoints). Smaller duplicates, not separate findings: `sleep` six times,
  `readJson` four, `unique` four, `isRecord` three, `deepFreeze` two. No hook is dead: each of the 12 hook modules has a
  caller. knip also counts 91 exports and 306 types used only in their own file.
- **Styles:** RD-08 (56 rules in the hand-written sheets, `dead-rules.txt`), RD-09 (the generated sheet), RD-27 (the
  standard layout's classes, kept).
- **Tokens:** every token of `design-system/site/*.css` is read. Eleven of the first system's generated tokens and 19 of
  Floor + Bath's custom properties are read by nothing; they are generated from the vendored systems (RD-29).
- **Message keys:** 517 in each language, the same keys. 16 `site.*` keys are read by no code (RD-08); 9 `ds.*`/`tpl.*`
  keys are read by no code but required by the parity register (RD-28).
- **Fixtures:** every file under `tests/fixtures` has a reader (`send-mail-child.ts`, which knip listed, is started by
  `tests/mail/smtp-tls.test.ts:14`).
- **Tests of things gone:** `tests/prototype/demo-collection-view.test.ts` (asserts null everywhere) and
  `tests/prototype/octo-x-view.test.ts` go with RD-07; `tests/crawl/crawl-links.mjs` is obsolete (RD-19); the 8 skipped
  tests are RD-13.
- **npm scripts:** `import:configurators` cannot run here (RD-13); `import:scraped` is the only producer of Nostromo and
  Poetica (RD-04); `fetch:category-photos` and `ds:sync` are one-off tools with no caller, still the only way to redo
  what they did (kept); `proto` repeats what `review-site.bat` does (kept, documented); `test:coverage` serves the 80%
  rule (kept); `scripts/clear-image-rights.ts` has no npm script (RD-04).

### Pictures

- **Unnamed files:** none. Every file under `public/` is named by a record, a data file or the code, counting the logos
  and showroom photographs the code finds by slug or id; 1,682 of the 1,687 are named by a served page. The other five
  are `credits.json` (read at build) and four Poetica finish swatches its records name and the kitchen layout does not
  draw (56 KB).
- **Duplicates:** 60 groups, 88 extra copies, 5.1 MB (RD-14).
- **Too large:** 24 files wider than 1,920 px, the widest the optimizer serves (RD-15).
- **What else is in `public/`:** brand logos (17), category photographs and `credits.json` (RD-23), the Floor + Bath
  landing photographs and wordmark (6), showroom photographs (2).

### `scraping/`

- **Tracked:** 307 files, 6.6 MB: for each collected folder its page list, `data/collected.json` and sidecar(s), per
  brand `brand.json` (median 88 KB per folder; Nostromo 1.4 MB with its old-format `records/`); `schemas/` (38 files);
  `_fetch/` (13 files, 1.1 MB: `fetch.py`, 7 download lists with 1,136 distinct lines, the held-back list, 4 picture maps).
- **What a digest needs to run again:** the tracked files plus the git-ignored `images/` and `documents/` (the digest
  stops at a missing planned picture, `scripts/digest-collected.ts:97`). In the main checkout the files the digest uses
  exist for 19 folders (`redigest-inputs.txt`; Antonio Lupi's held-back photographs are not among the pictures its records
  use), as wave 6 found when it re-ran them. **Missing:** Kronos Crush, Giant and Kore (page crops,
  two PDFs, three texts), Opificio Ceramico Beat (all files), Antonio Lupi's held-back photographs; Kronos Flow and Kover
  Bathroom have no sidecar. In a clean checkout, everything is missing (RD-01).
- **The older route:** Nostromo and Poetica still go through `build-records.mjs` and `records/` (RD-04).

### Dependencies

7 dependencies, 18 development ones. knip found none unused, and a search for each confirmed it
(`@testing-library/dom` is `@testing-library/react`'s peer; the `@types/*` serve TypeScript; `@vitest/coverage-v8`,
`stylelint` and `vite` serve their tools). None is misplaced: `sharp`, `server-only`, `zod`, `next-intl` and
`react-dom` are needed at run time. One is unlisted: `@next/env` (RD-18). 39 package names are locked at two or three
versions, all pulled in by other packages (eslint, stylelint and vite tooling; next-intl's ICU parser at 3.5.18 and
3.5.20, pinned by `intl-messageformat`): none the site can deduplicate itself.

### Git

41 local branches, `github/main`, `origin/master`, four tags and one hidden ref (RD-10): 9 local branches and both remote
ones are merged into `round-17/finalize`; 31 are pre-re-authoring copies whose every non-merge patch is on `finalize` (`git cherry` "+" = 0)
and whose tip tree is identical to a `finalize` commit, matching `docs/round-17/commit-map.md`; none holds work main
lacks. `refs/original/refs/heads/round-17/finalize` is the filter-branch backup. 16 worktrees are registered. The pack is
105 MiB; branch deletion would not shrink it (the trees and files are shared).

### Weight, and how it grows per collection

| Folder | Size today |
| --- | --- |
| `public/media` | 86.7 MB (1,655 files) |
| `design-system/vendor` | 18.6 MB (fixed) |
| `scraping` (tracked) | 6.6 MB |
| `content` | 3.4 MB |
| `tests` | 2.9 MB |
| `public/floor-bath`, `public/categories`, `components`, `docs` | 2.6, 1.1, 1.3, 1.0 MB |
| `.git` pack | 105 MiB; 80.6 MB of it pictures |
| Outside git, main checkout: supplier originals in `scraping` | 1,380 MB |
| Outside git: `node_modules`, `.next` after a build | 751 MB, 192 MB (135 MB of it cache) |

| What grows | Per collection: median / mean / largest | At 300 collections (by the mean) | Where |
| --- | --- | --- | --- |
| Pictures | 1.0 / 2.4 / 12.7 MB | about 730 MB | git, for good |
| Records | 48 / 80 / 413 KB | about 24 MB | git |
| Collected data and sidecars | 88 / 176 / 1,399 KB | about 50 MB | git |
| Supplier originals | 49 / 66 / 250 MB | about 20 GB | one computer |
| Search index in each page | about 12 entries, 4.2 KB (0.6 KB gzip) per page | about 1.3 MB (175 KB gzip) per page view | every page |
| Duplicate pictures | about 6% of the pictures | about 45 MB | git |
| Test lines naming it | one row in `collections-index.test.tsx`, more in others | 300 rows | git |

Fixed costs that do not grow with collections: the vendored systems (18.6 MB), the stylesheets (44 KB gzip per page,
RD-09), `DECISIONS.md` (grows per round, not per collection). Per family, not per collection: a new family touches
`content/taxonomy/categories.json`, `scraping/schemas/categories.json` (the 14 ids and their labels in both languages are
written in both; `tests/scripts/family-schemas.test.ts` keeps the ids in step, nothing compares the labels, equal
today), `FAMILIES`, `nav.ts` and `category-brands.ts`.

### Left unexamined

The owner's computer and GitHub (what branches and local folders they hold); the contents of `reference/` and
`product-pages-drafts/` beyond their names and sizes; whether the 23 pinned skills are used anywhere; `depcheck` and
`madge` (knip and the reachability walk stood in); the client-only states of every class in the generated Floor + Bath
sheet (RD-09's 81% counts classes absent from served HTML, some of which a script sets later); the production stage
build (my build was the review stage).

## 2. How I checked it

- `flock -w 3000 /tmp/r17-heavy.lock npx -y knip@5 --reporter json` → 17 unused files (verified: 2 dead,
  `i18n/navigation.ts` and the old crawler; 6 hand-run tools of the older route, RD-04; 8 vendored or design-source files;
  `tests/fixtures/send-mail-child.ts`, which a test starts), 129 unused exports, 424 unused types, and unlisted packages
  (`@next/env` in two scripts, real; `vitest-environment-jsdom`, a misread comment). Each lead verified with `git grep -w`.
- An import-graph walk from `app/`, `proxy.ts`, `instrumentation.ts` and the top-level scripts: 8 files unreached
  (`TapsListing.tsx`, `SanitaryListing.tsx`, `i18n/navigation.ts`, two `.d.ts`, a test source, a preview prop builder,
  `i18n/request.ts`).
- `flock … npm run build` (pass, 3 min 15 s with the wait; 4 known warnings), `npx next start -p 3411`, my crawler
  (`crawl.mjs`, two requests at a time): 988 addresses, 970 answer 200, 18 answer 308, in 159 s; per page the classes,
  pictures and links of the HTML and its payload (`crawl.json.gz`). Then `css_classes.py` and the class comparison
  (`css-vs-html.json`, `dead-rules.txt`), `message_keys.py` (`message-keys.json`), `pictures.py` (`pictures.json`:
  references, SHA-256, pixel sizes with Pillow), the per-collection weights (`per-collection.txt`), the digest inputs
  (`redigest-inputs.txt`), every blob of the history (`all-blobs.txt`).
- `curl` on the build: `/products/zucchetti-octo-x` 308 to the collection; `/soon` 404; `/categories/credits.json` 200;
  `/brands/kronos` names «Dave Cabinet» 10 times; `/credits` 237,952 bytes, its search entries 150,588 (20,889 gzip);
  `Cache-Control: private, no-cache, no-store`.
- `npx vitest run tests/prototype/itaca.test.ts tests/prototype/octo-x.test.ts`: 2 files, 60 passed, 8 skipped.
- Git: `git merge-base --is-ancestor`, `git cherry round-17/finalize <branch>` and tip-tree matching for all 43 branch
  refs and the hidden backup; `git for-each-ref` for hidden refs; `git count-objects -vH`; `git check-ignore`.
- `git status --short` after every step that could write: clean. One stray output (`css-classes.json`, written into the
  checkout by my first script run) was moved to the scratch folder at once.

## 3. Not verified

- **A digest run.** I tried `node scripts/digest-collected.ts scraping/TUBES/TERRE` in my checkout to show that a clean
  copy cannot digest; the permission classifier denied it (a possible write to tracked files). I did not work around it.
  RD-01's claim rests on the code (`scripts/digest-collected.ts:97`), the absence of every `images/` and `documents/`
  folder in this checkout, and wave 6's own note that Kronos's three could not be digested.
- **A rerun of `import:scraped`** (RD-04): not run; the rights reset is read from `scripts/lib/scraped/map-record.ts`.
- The owner's computer: whether `product configurators/`, the 1.4 GB of transfer archives, `.agents/` or
  `product-pages-drafts/` are there as here. GitHub's branches beyond `main`, `round-17/finalize` and the tags.
- RD-09: which of the generated sheet's unused classes a script sets at run time; the 81% is an upper bound.
- RD-02 and RD-14 at 300 collections: projections from today's means, not measured.
- Firefox, WebKit, the production stage, a real host: not run by this lens.

## 4. Choices I made on the owner's behalf

- A class counts as dead only when no code outside a dead component sets it and none of 988 crawled pages carries it.
- A file found by name at run time (logos by brand slug, showroom photographs by id, category photographs through
  `credits.json`) counts as used.
- The `ds.*` and `tpl.*` keys and the standard layout are KEEP: a test or a future family needs them.
- The demo finding is `risk`, not `tidy`, because the review copy differs from the launch copy.
- The main checkout's `scraping/` stood in for the owner's folder, which I could not see.
- Per-collection figures use the mean for projections; the median is beside it.

## 5. Questions for the owner

1. **The supplier files (RD-01).** A: back them up with the server's backups, and a check that lists what each collection
   lacks. B: put photographs and PDFs in a large-file store so any copy can rebuild. C: keep as is. **Recommended: A
   now, B past about 100 collections.**
2. **The old ways of making records (RD-04).** A: move Nostromo and Poetica onto the digest and delete the old importer;
   Octo X and Itaca when collected again. B: freeze the four as hand-kept records and delete the importer now. C: keep
   both. **Recommended: A for Nostromo and Poetica, B for Octo X and Itaca.**
3. **Where pictures live (RD-03).** A: outside git, in the backed-up media folder (R-44), git keeping a list. B: a
   large-file store from the next import. C: in git until about 1 GB. **Recommended: A or B before the next big import.**
4. **The search list in every page (RD-02).** A: one cached file. B: search on the server. C: as is. **Recommended: A
   now, B later.**
5. **The sample data (RD-06).** A: retire it now. B: at launch, as decided. C: remake as records. **Recommended: A.**
6. **The old branches (RD-10).** A: delete them, keep `round-17/_before-reauthor`. B: delete that one too. C: keep all.
   **Recommended: A.**
7. **The preview route (RD-11).** A: keep. B: retire it now. C: retire it with the first system. **Recommended: A, then C.**
8. **The configurators' data (RD-13).** A: keep the data, delete its importer and the 8 checks. B: keep the importer. C:
   re-collect through the digest. **Recommended: A, then C.**
9. **The round reports (RD-20).** A: keep in place with an index. B: move the 35 agent reports. C: remove them from the
   tree. **Recommended: A.**
10. **The pinned agent skills (RD-21).** A: keep. B: remove. **Recommended: B, if you do not use them elsewhere.**
11. **The review prompt (RD-22).** A: keep. B: move to `docs/`. C: delete. **Recommended: B.**
12. **The transfer archives (RD-25).** A: delete once the scraping folders are backed up. B: keep them as that backup.
    **Recommended: A.**
13. **The 2,400 px openers (RD-15).** A-15 made Nostromo's and Octo X's openers 2,400 px wide, but the site never sends
    more than 1,920. A: let the optimizer serve 2,400 for openers. B: keep the 1,920 limit and store openers at 1,920.
    **Recommended: B** (each extra width is more work any visitor can make the server do).

## 6. Found outside my task (left alone)

- `components/ds-preview/demo/data.ts:1-4` says no page of the site reads the demo; twelve site modules do.
  `scripts/digest-collected.ts:11` says every record holds rights «review»; brand files clear them now.
  `components/floor-bath/detail/LabHead.tsx:4` says the kitchen page uses it; nothing does. (Lens B or D.)
- Inda Testadura: Raffaello's matt and glossy grey-stone swatches are the same file
  (`swatch-1617963706-matt-gres-pietra-grigia.webp` = `swatch-1663847539-glossy-gres-pietra-grigia.webp`), and Ghibli's
  `ghibli-03` is byte-identical to Kona's `kona-04`. The maker may reuse them; the records track should check.
- The six category photographs in `public/categories` carry `"rights": "review"` in `credits.json`, and five of their
  categories now have a collection record with cleared photographs; `categories.ts` still shows the web photograph first.
- `collected.json` files keep a collector's absolute Windows paths (`C:/Users/user/Desktop/afoideli-web/...`, e.g.
  `scraping/CERAMICA-CIELO/ENJOY/data/collected.json`); the digest reads the part after the folder.
- In review, the search's demo entries for Kore, Giant and Crush show the demo's pictures, not the records'.
- `refs/original` also makes a future `git filter-branch` refuse to run until it is removed (RD-10).
- During the audit the session's working directory was switched to `/home/claude/wt/review-enquiries`, lens B's
  directory. I did not work there; every command used absolute paths into my own directory.

## 7. For DECISIONS.md

### The audit before a cleanup, lens A: redundancy (wave 7, 2026-11-22)

**The owner's words (16:30).** "should we now do a full cleanup of redundant files, inconsistencies and bugs in our
repo?" This wave lists; a later one fixes. He plans "hundreds and hundreds of collections".

**What was examined, read-only, at `88210ff`.** Every tracked item at the top level and one below; the demo dataset and
`prototype-data/`; dead code, styles, tokens, message keys, fixtures, tests and npm scripts (knip as a lead, every lead
checked by search and by a crawl of 988 addresses of a review build); every picture by reference, hash and size;
`scraping/` and what each digest needs; dependencies; every branch, tag and ref by patch and by tree; the weight per
collection. 30 findings, `RD-01` to `RD-30`: 13 FIX, 12 OWNER, 4 KEEP, 1 LATER; 8 risks, 22 tidy, none broken today.
Report: `docs/round-17/w7-redundancy.md` once saved; list: `findings.json`.

- **Growth.** Per collection the site adds about 2.4 MB of pictures to git for good (87 MB today), 80 KB of records,
  about 50 MB of supplier originals that live on one computer only, and about 12 entries to a search list every page
  carries (150 KB per page view today). Tests list every collection and brand by hand.
- **Reproducibility.** Only the digest can be rerun safely, and only where the supplier files are on hand; Kronos's three
  collections can no longer be digested here. 150 of 371 products come from an older importer (Nostromo, Poetica) or from
  scripts outside the repository (Octo X, Itaca).
- **Leftovers.** The sample data still shapes the review copy; about 600 lines of code, 56 style rules and 16 message keys
  in each language serve nothing; 31 branches are exact copies of commits on main from before the re-authoring.
- **Kept on purpose.** The standard collection layout (where a new family lands), the first system's dictionary keys
  (the parity register), the vendored systems, `SITE_PLAN.md` and the download lists.

**Not checked.** A digest run (refused to this lens by the permission system), a rerun of the older importer, the
owner's computer and GitHub's branches.

**Open.** The thirteen owner questions of the report, in its order.
