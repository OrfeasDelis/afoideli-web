# Wave 7 · Lens B · Consistency: where two places say different things

Read-only audit of `round-17/finalize` at `88210ff`, in `/home/claude/wt/review-enquiries` (detached). No commit, branch or
stash; `git status --short` prints nothing; my server on port 3412 is stopped; `.next/cache` is deleted. Scratch, scripts
and evidence: `/home/claude/round17/audit7/consistency/`. Screenshots: `/home/claude/round17/shots/w7/cn-*.png`.

Deliverables:
- this report, and `findings.json` (32 findings, ids CN-01 to CN-32) in the scratch folder;
- `CLAUDE.proposed.md`: the rules file with only its untrue sentences corrected;
- `launch-list.md` and `launch-list.json`: one current launch list.

## The ten findings that matter most

1. **The rules file is wrong in 21 places (CN-01).** `CLAUDE.md`, which every agent obeys before anything else, still says
   English is not served, enquiries are not sent and hosting is undecided, and it leaves out every layout you approved in
   round 17. A corrected copy that changes only the untrue sentences is ready for your approval (`CLAUDE.proposed.md`).
2. **33 things stand between your content and the live site, and one of them is on nobody's list (CN-02).** I marked
   every record "published" in a scratch copy and ran the live-site check: your texts (site, showrooms, consent line), nine
   records with contradictions, and two Florim technical tables. Florim SensiTerre's 16 empty cells appear on no list.
3. **On a few pages, what you are reviewing is not what will launch (CN-07).** The Kronos and Florim brand pages and two of
   Home's category tiles still come from the old sample data in the review copy; the live site will show the real records
   instead, which you have not seen.
4. **Five of Home's category tiles use photographs whose rights are still marked unconfirmed (CN-04).** Mirrors, wellness,
   radiators, parquet and sunbreaks show the web photographs chosen in round 12, though each category now has its own
   cleared product photographs; the mirrors tile shows an Antonio Lupi mirror the site does not carry.
5. **The Credits page contradicts the rest of the site (CN-03).** It tells visitors the product photographs' rights are
   not confirmed, and lists six photographs "for categories with no products", while five of those categories now have
   products. Its rewrite is already on the launch list (R-15).
6. **Numbers are written two ways (CN-05).** English pages show the makers' European number marks, so «2.600 kg/m³» (two
   thousand six hundred) can be read as 2.6, and Nostromo's English tables mix «0,5» and «2.34». This was asked on
   20 November and never answered.
7. **Your choice to save every approved change to the private repository is not built (CN-27).** After launch, a change
   you approve through the agent would exist only on the server's disk until this is built with the deployment kit.
8. **The one command meant to prove the whole site is sound has never passed (CN-28).** `npm run check` needs three
   browsers, and only Chrome exists where the work is done, so its steps have only ever been run one by one. Someone must
   run it whole once, or you accept a Chrome-only gate.
9. **The agent's manual tells it to do something the site's own tests refuse (CN-09).** An agent following
   `docs/agent-api.md` would upload a "placeholder" collection. The site accepts it and shows it, and then the test suite
   fails.
10. **Special cases are written into the code, which will not scale to hundreds of collections (CN-11).** Eleven code
    files name particular collections or products (which photograph a category shows, which collection counts as a
    kitchen). A second kitchen collection, for example, would be only half handled.

## The launch list in one paragraph

`launch-list.md` holds 113 items: every R- item (54), every A- item (30), every wave's open point that is not one of
those (22, ids N-), the entry of 22 November 16:25 (5, ids L-, plus L-06 for the tag ids) and one staging item (H-04).
**48 are done, each with its commit or the check that shows it; 7 were replaced by a later decision; 58 are open, and 29
of the open ones block launch.** The 29 by who moves first: your inputs 9 (R-02 to R-06, R-25, R-34, R-43, L-06); your
decisions 1 (N-03, the category photographs); build 13 (R-07, R-15, R-30, R-31, R-33, R-35, R-36, R-37, R-45, R-50,
N-01, N-05, L-01); hosting 6 (R-46 to R-49, L-04, H-04). Most of the build waits on your inputs, and the hosting items
wait on the server and domain facts (R-43).

## 1. What I examined

All of `BRIEF.md`; `CLAUDE.md`; `DECISIONS.md` from round 11 to the end, plus the Standing rules; `readiness.md` and
`readiness.json`, `punch-list.json`, `w6-github-merge.md` and the three owner-answers files; `scraping/README.md`;
`docs/agent-api.md`; `.env.example`; the three `.bat` files; every `package.json` script; `content/` whole; both message
files; `app/`, `components/prototype`, `components/floor-bath`, `lib/content`, `lib/agent-api`, `proxy.ts`, `styles/`,
`vitest.config.ts`, `playwright.config.ts`. I also examined the built site: 938 addresses crawled in both languages.

### 1.1 `CLAUDE.md` against the site as built

Line numbers are `CLAUDE.md`'s at `88210ff`. Each row is corrected in `CLAUDE.proposed.md`; nothing else is changed.

| Line | It says | What is true now | Where decided / evidence |
| --- | --- | --- | --- |
| 5 | «The site is built and browsable in Greek» | Greek and English; every page answers under `/en` | round 17 wave 1; crawl: 459 English pages answer 200 and 9 answer 308, as in Greek |
| 5 | «Nothing is published: supplier imagery is review material» | No record is published (true). The makers' photographs in the records are cleared; the category, Home and showroom photographs are still review material | D-02, I-01; 1,796 image references `cleared` with a `rightsSource` |
| 10 | Floor + Bath as authority: «round 18's reading …, to be confirmed» | You chose its product sheet («this is the layout», round 14) and approved 14 family layouts on it; no round asked the question in those words | DECISIONS rounds 14, 17 |
| 101 | The list of departures in use ends at round 15 | Missing: the family layouts, the punch list's departures, two across on phones, the footer's language switch. This list is also what makes the grid, isolated-product and missing-image rules (L63, L70, L73) untrue on approved pages | owner-answers*.md; DECISIONS waves 2 to 6 |
| 103 | «Kept against Floor + Bath: Greek only for now» | English is served | wave 1 |
| 107 | «serves Greek only … Not found under `/en`, … interface copy … in Greek in the views» | `/en` is served; the words are in `messages/el.json` and `en.json`, 517 keys each | wave 1; key comparison |
| 116 | «Greek uses the decimal comma, English the decimal point» | True for the site's own numbers; the makers' printed values keep their own mark (choice still awaiting you) | wave 1 orchestrator's choices; CN-05 |
| 117 | «The demonstration form says that nothing was sent» | Every form sends an email when the mail settings exist; it says nothing was sent only without `SMTP_HOST` | D-04; `lib/mail` |
| 129 | Older sources: Pierre Vive, SensiTerre, Kover; `prototype-data` «behind the taps and sanitary product listings» | Pierre Vive and SensiTerre are records (wave 3); Kover is retired (A-22); the listings read records (R-11); `catalogue.json` is read by nothing; only `itaca.json` and `octo-x.json` are read | grep of `components lib app scripts tests` |
| 130 | Record reach «(round 18)» | The code that runs is round 17's (R-11, R-12, S-02); GitHub's line was superseded at the merge | DECISIONS line 1262 |
| 132 | «the kitchen programme» page | No such page; `/kitchens/<slug>` only redirects | `app/[locale]/(site)/kitchens/[kitchen]/page.tsx` |
| 132 | «No other file assembles a path» | Five do: `demo-addresses.ts`, `site-pages.ts`, `configurator/itaca.ts`, `configurator/octo-x.ts`, `lib/content/integrity/redirects.ts` | grep |
| 134 | The exceptions are the layout's `dynamic` and the API route handler | Also `robots.ts` and `sitemap.ts` (`dynamic`), four error and Not found files, `app/fonts.ts`, and one `dynamicParams` | export listing of every `app/` file; CN-10 |
| 138 | «English under `/en` is deferred» | It is served | wave 1 |
| 172 | «The demo stays local … not cleared for publication» | Hosting on your own server, behind the password first; you stated every maker's permission | wave 1; D-01; D-02 |
| 181 | «About is linked from the footer only» | No page links an About page; D-08 says build it once your text arrives | crawl |
| 183 | The Octo X configurator's place and the colours band's ground await you | Decided: D-09 (inside the collection page) and D-14 (light) | owner-answers.md |
| 184 | «Where the site is hosted (round 16)» awaits you | Decided: your own server | DECISIONS wave 1 |
| 186 | Deferred: English, sending, structured data, the sitemap, Privacy, the cookie banner, About | The first four are built; the Privacy route is built; the banner is on the launch list (16:25); About is decided (D-08) | waves 1 and 2; 16:25 entry |
| 186 | «a link to a page not yet built leads to `/soon`» | No link leads there (`isSoon` filters them out); `/soon` answers 404 | crawl; `nav.ts` |
| 192 | Check 3 scans everything «outside `design-system/`» | `docs/`, `public/brands/` and `scraping/` are not scanned | `scripts/verify.ts:313` |

One addition is made in "Decided since": a round 17 line. That list presents itself as the decisions in force, and
without that line it would present the replaced ones as current. **Missing from the file but not untrue** (so not added;
it would be option B of CN-01): the review and production stages and their guard, the publish gate, indexing,
`redirects.json`, `lib/mail`, `digest -- --brand`, `clear-image-rights.ts`, the three `.bat` files, and the fact that
`next dev` does not hydrate.

### 1.2 `DECISIONS.md` against itself and the code

- **Rules ended but still standing at the top:** S3 (commit form), S4 («`CLAUDE.md` is never edited», ended by round 18
  and replaced by D-13) and S5. Two entries are called round 17 (lines 557, 608), and GitHub's «round 18» (line 572) comes
  before round 17's waves 2 to 6 (CN-06).
- **Replaced in silence:** D-03's "remake all", for Highline, Backwall and Flow, became "off at launch" (22 November)
  without naming D-03. Round 12's rule that categories with records show their records' photographs stopped being
  followed when five categories gained records; no entry says so (CN-04). Round 11's "local only" became your own server
  (wave 1), and the round 11 entry was not referred to.
- **Said done, not as said:** wave 5's «Kept off the pages … Smile 120's lacquer»; both language versions of that page
  show it (CN-08).
- **Built, recorded nowhere:** the English label «Celosias» (CN-31); round 12's photographs kept over the records' ones
  (CN-04); the `dynamicParams` on the natural-materials page (CN-10); SensiTerre's 16 null technical cells (CN-02).
- **Open, never closed or reopened:** continuous integration (round 18), the saved colour chip's repeated words (wave 3),
  a kind on each gallery picture and Street's row ids (wave 5). They are N-20 to N-22 on the launch list. Every other open
  point now has its status on the launch list.
- **Hashes:** 36 of the round 17 hashes cited resolve only through `docs/round-17/commit-map.md` (CN-23, KEEP).

### 1.3 Documents against scripts

- `scraping/README.md` contradicts itself and the digest in five places (CN-32). The generated schema files it describes
  are current: I regenerated them in a scratch copy and every file was identical.
- `docs/agent-api.md`: the placeholder instruction and the "eight pages files" (CN-09). Two smaller figures are out of
  date: «all of `content/` is 1.8 MB», now 3.4 MB of JSON; the largest record's sizes are now 155, 26, 7 and 1,338,
  still far inside the caps.
- `.env.example` matches `lib/env.ts` variable for variable. The one omission, `SITE_ACCESS_SUPERVISOR_SHA256`, is
  deliberate and documented.
- `review-site.bat`, `push-to-github.bat` and `scraping/_fetch/run-fetch.bat` do what their comments say.
  `push-to-github.bat` pushes `master:main`; I cannot see your computer's `master` (Not verified).
- `package.json`:
  - `dev` gives pages that do not hydrate (CN-17);
  - `import:configurators` needs a folder that exists nowhere here (CN-19);
  - `import:scraped` would undo later changes (CN-18);
  - `check` has never passed whole (CN-28), and it does not run coverage (CN-29).

### 1.4 Records against the rules and each other

- **Names:** every digest collection's name matches its `collected.json` (or the sidecar's printed `name.use`), and every
  brand record matches its `brand.json`. The only file with no record is Beat, as known.
- **Slugs:** every slug equals its file's id and starts with its brand's slug. Product slugs follow three patterns
  (`<collection>-<code or name>`, `<brand>-<code>` for Zucchetti and Zebis's other series, and the split collection's old
  prefix for Decor Walther, which the README documents). Keep them: addresses are meant to be permanent.
- **Greek against English:** of 9,240 copy pairs, one differs in a fact (Smile 120's lacquer, CN-08). Poetica's 20
  «Στη φωτογραφία» roles are Greek only (N-16).
- **The same fact two ways:** Cielo's finish names (CN-13), decimal marks (CN-05), unit spacing (CN-20).
- **Placeholders, counted by page:** 910 of 918 served pages (CN-21).
- **A field used in some collections of a family:** tile `sub` 3 of 8 (CN-26). The others follow family needs
  (furniture's charts and configurations).
- **Rights:** every image with a file is `cleared` with a source; 46 references have no file. The six category
  photographs are `review` (CN-04).
- **Taxonomy, navigation and pages:** 14 categories, 14 pages, 14 Home entries. Empty sub-categories are hidden (D-07).
  The taps sub-categories (seven brand names, three kinds) have no pages, by design.
- **Redirects:** all 14 entries of `redirects.json` and every redirect in code lead to a page that answers 200. They live
  in two places (CN-25).

### 1.5 Interface words

The message files have the same 517 keys, no empty value, and 21 values identical in both languages, all deliberate
(«Brands», «Showroom», «Email»). One action carries several names (CN-15). Greek buttons are nouns, against the rule's
"verb" (CN-16). The two empty-list messages for the saved list are by design: the site's says «+», the preview's says
"bookmark icon".

### 1.6 Code conventions

- **Class prefixes hold:** the hand-written stylesheets define 255 `fb-`, 60 `site-`, 157 first-system and 39 vendored
  Floor + Bath classes. The only exceptions are `hbtn--search` and `logo--latin`, modifiers of vendored classes.
- **Templates importing `components/prototype`:** 21 files, 7 of them new in round 17 (CN-12).
- **Paths built outside the two builders:** see 1.1, line 132.
- **Record slugs in code:** 11 files (CN-11).
- **Type values no gate checks:** CN-24. Colours are fully covered by check 3.
- **Test titles:** they read as current. One, «know the shared «not built» page», now tests a sentinel address rather
  than a page.
- **The 8 skipped tests:** CN-19.
- **Stale code comments:** three module headers say the opposite of their code (CN-30).

### Left unexamined

- The look of pages beyond two screenshots (lens C's).
- The production stage served for real; I only simulated its content gate.
- Search results typed in a browser.
- Coverage by file (lens D's).
- Files in `docs/round-17/` other than those listed above.
- `SITE_PLAN.md` beyond its section 4 note.
- `scraping/schemas/FIELDS.md` line by line (I checked only that it regenerates identically).

## 2. How I checked it

- **Build:** `flock -w 3000 /tmp/r17-heavy.lock npm run build`: exit 0; every route dynamic but Next's own
  `/_not-found`. Served with `npx next start -p 3412`.
- **Crawl** (`crawl.py`, two requests at a time): seeded with Home in both languages and every record's address, then
  following links. 938 addresses: 918 answer 200, 18 answer 308 (the Poetica compositions, both languages), and 2 answer
  404 (`/privacy` in both languages, my own seeds; nothing links them). Page text extracted by `extract.py`; placeholder,
  unit, decimal, button and link counts by small scripts whose outputs are in the scratch folder.
- **Production gate:** `node scripts/content-check.ts --stage=production` gives «1 problem in 1 file» (the site record).
  Then, on a scratch copy with all 426 statused records published: «33 problems in 14 files» (`prod-sim/result.txt`).
- **Schemas:** `node scraping/schemas/build.mjs` run on a `git archive` copy: all 36 generated files identical.
- **Interface and environment:** key comparison of the two message files; environment variables compared between
  `.env.example` and `lib/env.ts`.
- **Code:** export listing of every `app/` file; the redirects followed with `curl`; `git grep` at `bbebb23`, `6946a5e`
  and `HEAD` for the template imports; `git merge-base --is-ancestor` for each hash cited in DECISIONS.
- **Proxy:** `curl -sI` for the static 404's headers and for the escaped chunk path (400).
- **Screenshots, Chrome at 1440, looked at:** `cn-credits-main-1440.png` (CN-03) and `cn-home-categories-1440.png`
  (CN-04, CN-07).

## 3. Not verified

- Firefox, WebKit, a screen reader: not run, as for every lens.
- `npm run verify`, the unit suite and the end-to-end suite: not run by me. I cite DECISIONS wave 6 and the brief for
  their results at `495ae08` and `88210ff`.
- `next dev`: not run. CN-17 rests on the proxy's 400 to escaped paths and on DECISIONS wave 2.
- The production stage serving real pages. Only the content gate was simulated.
- How Ceramica Cielo itself prints Itaca's finish names (no network; `product configurators/` is absent).
- The state of your computer's `master` and of GitHub (old hashes, the push script's effect).
- R-36's two remaining points (the 17px caption links, sticky links over a focused cell); N-21 and N-22.
- Whether the demo chunk and the font preloads of R-38 are still there. I saw only the wordmark requested at `w=1920`.

## 4. Choices I made on your behalf

- **In `CLAUDE.proposed.md` I changed only untrue sentences.** I extended two lists that present themselves as complete
  (the departures in use; "Decided since"), each change with its round. Omissions were left for you (CN-01 option B).
- **R-01 is marked "replaced"** by your statement on permissions. What it does not cover (category, Home and showroom
  photographs) stays open as N-03 and R-02.
- **R-26 (sending) is marked done in code.** Proving it with a real mail server is the staging item H-04.
- **Two 16:25 items are counted once each.** Link previews are R-30's remainder and company data is R-33's; R-33 now
  blocks launch, since you put it on the list. I added L-06 (the Google and Meta tag ids), which the tracking needs.
- **"Blocks launch" follows the readiness review,** plus the new N-01, N-03, N-05, L-01, L-06 and H-04.
- **I ran the production gate on a scratch copy** of `content/` in which every record was published. Nothing in the
  repository changed.

## 5. Questions for you

Each has a recommendation; the findings file gives the details.

1. **The rules file (CN-01).** A: adopt the corrected copy, then freeze it. B: a full rewrite that also explains the
   stages, mail and scripts, then freeze. C: freeze it as it is. *Recommended: A now; B's additions if you want one
   document that also explains the live stage.*
2. **Category photographs on Home (CN-04).** A: each category with records shows its own record's photograph, and the
   round 12 photograph only where a category is empty (today shower enclosures). B: keep your round 12 choices and record
   their rights as cleared. C: your own photographs. *Recommended: A.*
3. **Numbers (CN-05).** A: figures exactly as the maker prints them on every page, as you ruled for sizes on
   22 November, with the old importer stopped from converting. B: each language's own decimal mark and thousands
   separator, the print kept in the collected data. C: A, but no thousands separator on English pages. *Recommended: A.*
4. **Review shows the live pages (CN-07).** A: the real Kronos and Florim brand pages and record photographs in review
   now (the three sample pages stay until launch). B: keep the sample data until launch day. *Recommended: A.*
5. **The decisions log (CN-06).** A: two short dated notes, under "Standing" and under GitHub's two headings. B: leave
   it. C: rename round 17's waves. *Recommended: A.*
6. **Ceramica Cielo's finish names (CN-13).** A: descriptive words in Greek, colour names as printed (as on Itaca).
   B: everything as printed (as on Enjoy). *Recommended: A.*
7. **One wording per action (CN-15).** A: «Κλείστε ραντεβού» / "Book a visit" and «Αίτημα» / "Enquiry" everywhere.
   B: keep the wording per place. *Recommended: A.*
8. **Buttons (CN-16).** A: keep the Greek buttons as nouns and reword the rule. B: Greek buttons as imperatives.
   *Recommended: A.*
9. **The configurators' raw data (CN-19).** A: bring it into `scraping/` so the eight skipped checks run. B: you run
   them on your computer before each release. C: delete them. *Recommended: A.*
10. **Tile looks (CN-26).** A: file each tile collection under the look its maker prints. B: leave them unfiled, with
    the reason in the record. *Recommended: A where the maker names a look, otherwise B.*
11. **Coverage (CN-29).** A: coverage thresholds for the server-side code become a step of `npm run check`. B: a separate
    command, with the rule stated where it applies. *Recommended: A.*
12. **«Σκίαστρα» in English (CN-31).** A: "Sunbreaks". B: "Celosias" (as built). C: «Celosías» in both languages.
    *Recommended: A, your most recent word.*

Still open from earlier waves and on the launch list: the language switch's place (N-02), the "leads elsewhere" mark
(N-13), the wave 6 layout questions (N-17), the wave 1 choices (N-19), and A-07's fold per group or per collection
(CN-14).

## 6. Found outside my task (left alone)

- `BRIEF.md` says `CLAUDE.md`'s «Stage: planning» line «is stale by design (S4)». That line no longer exists: GitHub's
  rewrite removed it, and S4 ended in round 18.
- In this workspace `master` is at `bbebb23` while `round-17/finalize` is at `88210ff`, and `push-to-github.bat`
  pushes `master:main`. Lens A should confirm the owner's `master` before the next push.
- For lens A (dead code): `prototype-data/catalogue.json` is read by nothing; `ITACA_PATH`
  (`components/prototype/configurator/itaca.ts:19`) is exported and unused; the two `font-size: 9px` rules never apply.
- `lib/content/integrity/redirects.ts:28` counts every taxonomy sub-category as a served address, including the taps
  ones, which have no page. Harmless today.
- A 404 under `/_next/static/` still has no Content-Security-Policy (wave 2 Open; launch list N-09; lens C's).

## 7. For `DECISIONS.md`

> ### The consistency audit (round 17, wave 7, 2026-11-22)
>
> **The owner's words (16:30).** "should we now do a full cleanup of redundant files, inconsistencies and bugs in our
> repo?" Read-only: nothing fixed, deleted or committed. Lens B compared what two places say: `CLAUDE.md` against the
> site, `DECISIONS.md` against itself and the code, the documents against the scripts, the records against the rules and
> against each other, and the interface words.
>
> - **`CLAUDE.md`** is untrue in 21 places about the site after round 17 (English, sending, hosting, rights, the
>   departures, the Octo X and colours-band decisions, `/soon`). `CLAUDE.proposed.md` corrects only those sentences;
>   D-13's one rewrite and freeze are the owner's.
> - **One launch list** (`launch-list.md`): 113 items from R-01 to R-54, A-01 to A-30, every wave's Open points and the
>   16:25 entry. 48 done, 7 replaced, 58 open, 29 of them blocking launch: 9 the owner's inputs, 1 his decision, 13 build,
>   6 hosting.
> - **The content gate measured:** with every record published in a scratch copy, the production check finds 33 problems
>   in 14 files: the owner's texts, nine flagged records, and Florim SensiTerre's and Glam Luxe's technical tables
>   (SensiTerre's 16 null cells were on no list).
> - **Found:** the Credits page and five of Home's category tiles still treat the round 12 photographs as current;
>   English pages show the makers' decimal marks («2.600 kg/m³»); D-05's saving of each publish to the repository is not
>   built; `npm run check` has never passed whole; `docs/agent-api.md` asks for placeholder records that the tests refuse;
>   11 code files name particular records.
> - **Not verified:** Firefox, WebKit, a screen reader, the production stage served for real, `next dev`, the owner's
>   computer and GitHub.
>
> **Open:** the owner's answers to the twelve questions of the consistency report; the D-13 rewrite.

## All findings

| Id | Class | Severity | Size | Title |
| --- | --- | --- | --- | --- |
| CN-01 | OWNER | breaks | S | `CLAUDE.md` untrue in 21 places |
| CN-02 | FIX | risk | S | The content gate: 33 problems; SensiTerre's 16 null cells on no list |
| CN-03 | LATER (R-15) | breaks | S | Credits page says rights unconfirmed and lists categories "with no products" that have them |
| CN-04 | OWNER | risk | S | Home's tiles: round 12 photographs (rights "review") over the records' cleared ones |
| CN-05 | OWNER | breaks | S | Decimal marks two ways; «2.600 kg/m³» on English pages |
| CN-06 | OWNER | tidy | S | DECISIONS's Standing rules stale; two "round 17"s and an earlier "round 18" |
| CN-07 | OWNER | risk | S | Review shows demo brand pages and photographs that will not launch |
| CN-08 | FIX | tidy | S | Smile 120: 9003 in Greek, 9005 in English; the log says kept off |
| CN-09 | FIX | risk | S | `agent-api.md` asks for placeholder records the tests refuse; nine page files named, none exists |
| CN-10 | FIX | tidy | S | `dynamicParams` brought back on one page |
| CN-11 | FIX | risk | M | Record slugs in 11 code files; two definitions of a kitchen composition |
| CN-12 | FIX | tidy | S | Seven new template files import `components/prototype` |
| CN-13 | OWNER | tidy | S | Cielo finishes named two ways on Greek pages |
| CN-14 | LATER (A-07) | tidy | M | Three listing patterns by category id; fold per group, not per collection |
| CN-15 | OWNER | tidy | S | One action, five names |
| CN-16 | OWNER | tidy | S | Greek buttons are nouns; the rule says verbs |
| CN-17 | FIX | tidy | S | `npm run dev` does not hydrate; only the log says so |
| CN-18 | FIX | risk | M | `import:scraped` would undo Nostromo's later changes and converts decimals |
| CN-19 | OWNER | risk | S | The 8 skipped tests: configurator data never checked against its source |
| CN-20 | FIX | tidy | S | Printed units with a breaking space or none |
| CN-21 | LATER (R-04, R-34) | tidy | S | «[PLACEHOLDER]» on 910 of 918 pages in review |
| CN-22 | FIX | tidy | S | `SITE_PLAN.md`'s note says the sitemap and error pages were never written |
| CN-23 | KEEP | tidy | S | Keep `commit-map.md`: 36 cited hashes resolve only through it |
| CN-24 | FIX | tidy | M | No gate on type values: 66 literal font sizes |
| CN-25 | FIX | tidy | S | Old addresses redirected in two places |
| CN-26 | OWNER | tidy | S | Five of eight tile collections on no look page |
| CN-27 | LATER (R-44, R-45) | risk | M | D-05's saving to the private repository not built |
| CN-28 | LATER (R-50) | risk | S | `npm run check` never passed whole |
| CN-29 | OWNER | risk | S | The 80% coverage rule not in the gate |
| CN-30 | FIX | tidy | S | Three module headers contradict their code |
| CN-31 | OWNER | tidy | S | «Σκίαστρα»: "Celosias" on the site, "Sunbreaks" in the owner's papers |
| CN-32 | FIX | tidy | S | `scraping/README.md` contradicts itself and the digest in five places |

Totals: 32 findings. By class: FIX 14, OWNER 12, LATER 5, KEEP 1. By severity: breaks 3, risk 10, tidy 19.
