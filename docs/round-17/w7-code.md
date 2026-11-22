# Wave 7 · Lens D · Code: an outside reviewer's reading

Read-only review of `/home/claude/wt/readiness`, a detached checkout of `round-17/finalize` at `88210ff`. Nothing in the
repository was changed: no commit, branch or stash; `git status --short` prints nothing; `.next/cache` deleted; no server of
mine is running. Scratch work, scripts, logs and
`findings.json` are in `/home/claude/round17/audit7/code/`; screenshots in `/home/claude/round17/shots/w7/code/`.
19 findings: by class 12 FIX, 4 OWNER, 1 KEEP, 2 LATER; by severity 1 breaks, 15 risk, 3 tidy; by size 14 S, 5 M.

## The ten findings that matter most

1. **CD-01 · The bigger the catalogue, the more each page costs, and faster than the catalogue grows.** At ten times
   today's catalogue every page is 2 to 6 times slower and the server serves a quarter as many visitors. Fix: work out the menu, counts and search list once per server start instead of on every page (invisible to visitors).
2. **CD-19 · When the agent checks an upload, the site stops answering visitors until the check ends.** That is about 0.7 s
   today and 4 to 6 s at ten times the catalogue, so a busy or stolen agent key could keep the site frozen. Fix: run the check beside the site, not inside it.
3. **CD-04 · The server layout planned for deployment breaks the agent's photograph uploads.** With the photographs in a
   shared folder linked into each release, visitors see them but every upload and photo publish is refused. Fix: a few lines in the upload code, or mount the folder instead of linking it.
4. **CD-03 · One read error while `npm run serve` checks a publish makes it undo every later publish.** It also leaves an
   extra server process running, and nothing says why until someone restarts it. Fix: always stop a half-started server process.
5. **CD-02 · Every page carries the whole search list, and search shows only the first 12 matches.** The list is two thirds
   of each page today and 1.2 MB at ten times the catalogue. Your choice: load it only when search opens (now), and move search to the server later.
6. **CD-05 · The project claims to run on Node 22.13 and later, but on 22.13 to 22.17 every command you use fails.** That
   includes serve, content check, keygen and publish. Fix: require Node 22.18 or later (one line).
7. **CD-07 · After each new release, a contact form opened before it can no longer be sent.** The visitor is wrongly told the
   mail server failed, and trying again never works. Fix: one fixed secret in the build settings, and a truthful message.
8. **CD-06 · One damaged content file makes every page show an error, the contact form included, and nothing raises an alarm.**
   The agent and `npm run serve` protect against it, but hand edits and restores do not. Your choice: keep failing safe and add an alert (recommended), or serve the rest of the site.
9. **CD-13 · Two automated tests fail at random when the computer is busy, so "every check passes" cannot be trusted.**
   They failed in all three of today's runs here. Fix: make the slow test data fast.
10. **CD-14 · The code that runs the live site is the least tested.** `npm run serve`'s wiring and the importer's file writes are about a quarter
    covered, and no test publishes through the agent from start to finish. Fix: add those tests, and coverage limits for the server code.

## All findings

Each in the order of the list above, then the rest. `S` is the scratch folder `/home/claude/round17/audit7/code/`.

### CD-01 · Every page rebuilds the whole catalogue for its frame: the work grows with collections times products
- **Where:** `components/prototype/Shell.tsx:39-40` (`siteSearchIndex`, `subShown` on every page);
  `components/prototype/catalogue-records.ts:33-35` (the full view of every collection), `:138-143` (every category's
  product cards), `:179`; `lib/content/resolve/records.ts:145` (each collection view filters all products);
  `lib/content/resolve/cards.ts:79-81`; `lib/content/taxonomy.ts:55-63` (the taxonomy mapped and frozen again on every lookup).
- **Evidence:** `S/scripts/layer-bench.ts` on a copy of `88210ff`, then on the same copy with every collection cloned ten times
  (`S/scripts/clone-catalogue.mjs`: 34 to 340 collections, 371 to 3,260 products; `content:check` passes). The content work
  the frame asks for on every page: 7.4 ms at 1x, 116.7 ms at 10x (every collection's full view 6.7 to 72.8 ms; every
  category's product cards 2.4 to 21.3 ms; the search index 1.3 to 24.0 ms). Production builds on port 3414
  (`S/scale-1x-pages.txt`, `S/scale-10x-pages.txt`): Contact, which shows no catalogue, median 205 to 480 ms and 8.3 to 2.3
  pages a second four at a time; the Collections index 102 to 649 ms, 5.4 to 1.3 pages a second; a collection page 138 to
  493 ms; server memory after the run 438 to 784 MB; the first page after a start 1.7 to 10.0 s.
- **Why:** hundreds of collections multiply by thousands of products on every request; nothing caches a page (each is
  rendered per request for its nonce). During a publish switch two server processes run.
- **Fix:** compute what depends only on content once per server process (content is read once and frozen): the presence
  counts, the listings' collection views, the search index, the taxonomy labels; index products by collection. A
  performance test on a 10x fixture with a budget. **Size** M. **Risk** low: pure functions of frozen content; compare the
  rendered pages before and after. **Severity** risk. **Class** FIX.

### CD-19 · An agent's validation freezes the server process that answers visitors
- **Where:** `lib/agent-api/validation.ts:23-39`, `overlay.ts:75-82` (`checkContent` is synchronous;
  `lib/content/sources/files.ts:68-88` reads every picture's header with synchronous calls), run inside `next start` by
  `app/api/[[...path]]/route.ts`; `lib/agent-api/limits.ts:51-52, 64` (2 checks at once, 30 a minute per key, sized when a
  check cost "a few hundred milliseconds").
- **Evidence:** `S/scripts/validate-blocks.mjs`: a production build on 3414 with a scratch agent key; `/contact` asked every
  100 ms; three `POST …/validate`. 1x: validations 889, 793, 667 ms; `/contact` median 85 ms before, 700 ms during. 10x:
  validations 5,789, 3,749, 5,115 ms; `/contact` median 365 ms before, 5,028 ms during. `S/tests/cd-validate-cost.ts`: one
  validation 529 ms at 1x, 3,500 ms at 10x; 30 a minute is 26% of a core today and more than the minute at 10x.
- **Why:** every validate, submit, publish and `GET /content` over HTTP stops the site while it runs; at the catalogue the
  owner expects, one key working within its limits keeps the site frozen.
- **Fix:** run the whole-site check off the serving thread (a worker thread, or a child process as `npm run serve` and the
  command line already do), then size the limit by time. **Size** M. **Risk** medium: the check's result must stay the
  same; the API's tests cover it. **Severity** risk. **Class** FIX.

### CD-04 · The planned server layout makes the agent API refuse every photograph
- **Where:** `lib/agent-api/store/safe-path.ts:53` (any link on the path is refused); `lib/agent-api/store/fs-store.ts:150`
  (the media area's root is `public/`, so `media` is a segment of every path); `lib/agent-api/actions/operations.ts:78`;
  `docs/round-17/readiness.md`, deployment outline step 3 (R-44 option A).
- **Evidence:** `S/tests/cd-symlink-media.ts` (`public/media` a link to a shared folder): the site's own reader finds the
  picture; the store's `media.size` and `media.write` both throw `UnsafePathError: the path passes through a link` (every
  upload answers 400 `invalid_path`; a publish that adds a photograph fails); a linked `content/` works. A production build of
  the scratch copy with `public/media` linked served the photograph (200, 245,906 bytes), the image optimizer (200) and a
  collection page (200): Next.js follows the link, which closes that "Not verified" line of `readiness.md`.
- **Why:** the outline moves content and pictures out of each release so a code update cannot overwrite a publish; built as
  written, agent uploads stop on day one.
- **Fix:** give the store a media root of its own, resolved with `realpath` at start as `content/` is, still checking every
  path below it for links; or mount the shared folder at `public/media` (bind mount). A test with a linked folder.
  **Size** S. **Risk** low. **Severity** risk. **Class** FIX.

### CD-03 · `npm run serve`: one error while listing what to check leaves a process running and rolls back every later publish
- **Where:** `scripts/lib/serve/supervisor.ts:116-127` (the candidate started at 117 is stopped only when `smoke()` reports
  a failure, not when `smokeTargets()` or `smoke()` throws); `scripts/serve.ts:128-150` (`smokeTargets` reads every publish
  record and backup); `lib/agent-api/publish-record.ts:85` (a damaged `publish.json` throws).
- **Evidence:** `S/tests/cd-supervisor-orphan.ts` drives `createSupervisor` with fakes, as its own tests do. `smokeTargets`
  throws once after the second process started on 3002: that process is never stopped; next tick «not switched: the new
  server process did not start: port 3002 is taken by another process; rolling back the publishes after marker 0»; a later
  good publish is rolled back the same way. Two server processes stay up.
- **Why:** one read error turns every later publish into a rollback with a misleading reason, the agent's changesets
  rejected, until a restart; the orphan holds 0.4 to 0.8 GB.
- **Fix:** stop the candidate in a `finally` whenever it does not become the serving process; test the throwing step.
  **Size** S. **Risk** low. **Severity** risk. **Class** FIX.

### CD-02 · The whole search index goes with every page and is prepared on every load; search shows the first 12 matches
- **Where:** `components/prototype/Shell.tsx:71` (the index into `FrameNav`, a client component);
  `components/floor-bath/Header/Header.tsx:76`; `components/floor-bath/SearchPicks/SearchPicks.tsx:41` (prepared on mount);
  `components/ds/Search/search-index.ts:27` (`MAX_RESULTS = 12`, in index order).
- **Evidence:** `S/contact-1x.html`: the index is about 151 kB of Contact's 232 kB (65%). Index entries per page: 426 to 460
  at 1x, 3,621 to 3,961 at 10x; HTML 227 to 1,360 kB (Contact), 378 to 2,823 kB (Collections). Gzipped 40 to 67 kB, but
  the clones repeat each other; distinct records compress about 5.7 to 1 as today's pages do, about 240 kB.
  `S/scripts/search-bench.ts`: preparing the index 8.9 ms at 1x, 253.8 ms at 10x on this server's CPU (a phone is slower).
  At 10x «νιπτήρας» matches 640 entries, 12 shown; «kronos» 101, 12 shown; there is no results page.
- **Why:** every visitor downloads and prepares the whole catalogue's index on every page; at scale search cannot reach most
  of what it matches.
- **Fix and options:** A, a server search with a results page; B, load the index only when the search opens (one request),
  12 results kept; C, leave it. **Recommendation:** B now, A past about 100 collections. **Size** M. **Risk** medium (the
  combobox behaviour of `CLAUDE.md` 6 must be kept). **Severity** risk. **Class** OWNER.

### CD-05 · `package.json` admits Node 22.13 to 22.17, on which every owner command fails
- **Where:** `package.json:6-8` (`"node": ">=22.13.0 <23"`); the scripts that run `node scripts/*.ts` (serve, content:check,
  agent:*, digest, verify, ds:*, tokens:build).
- **Evidence:** Node 22.17.0 and 22.18.0 from the npm registry (`node-linux-x64`) in scratch, deleted after. 22.17.0:
  `TypeError [ERR_UNKNOWN_FILE_EXTENSION]: Unknown file extension ".ts" for …/scripts/content-check.ts`, the same for
  `agent-keygen.ts`. 22.18.0: «content:check: 429 files, no problems». 22.23.5 works.
- **Fix:** `">=22.18.0 <23"`, also in the deployment outline. **Size** S. **Risk** none. **Severity** risk. **Class** FIX.

### CD-07 · After every new build, a form opened before it cannot be sent, and the visitor is told the mail server failed
- **Where:** `node_modules/next/dist/build/index.js:654-658` (a random key per build unless
  `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` is set, handed to Turbopack at `turbopack-build/impl.js:44` and to webpack as the
  action ids' salt at `webpack-config.js:420`); `components/ds/EnquiryForm/useLiveEnquiryForm.ts:120` (a call that never got
  an answer reads as «failed»); `messages/el.json:502`.
- **Evidence:** the same code built twice: action ids `60e6b452…` (checkout) and `60d354dd…` (scratch copy).
  `S/scripts/form-deploy-skew.mjs` in Chrome: Contact filled on one build, server replaced by the other, send: the server
  answered 404 (action not found); the form says «Το αίτημα δεν στάλθηκε. Ο διακομιστής αλληλογραφίας δεν το δέχτηκε ή δεν
  απάντησε. Δοκιμάστε ξανά σε λίγο.» (`/home/claude/round17/shots/w7/code/form-after-a-new-build.png`); retrying from that page
  cannot succeed. The same notice when the server is away a moment (`form-server-away.png`); the control on one build says
  «unconfigured» (`form-control-same-build.png`). The typed text is kept. With one fixed `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`, the scratch copy and the checkout, built in their two folders, gave the same id (`6094a230…`, `S/build-key-a.txt`, `build-key-b.txt`): the fix holds across release folders.
- **Fix:** set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` (a secret, in the environment file) for every build; give an unrecognised
  action its own notice (reload; the typed text kept), worded with the owner. **Size** S. **Risk** low (the key stays secret
  and constant). **Severity** risk. **Class** FIX.

### CD-06 · One broken record takes every page down, Contact included, and nothing notices
- **Where:** `lib/content/sources/json.ts:20-25` (a failed load is kept; every call fails, by design);
  `lib/content/sources/load.ts:123-127`; `scripts/lib/serve/supervisor.ts` (replaces a process only when it exits).
- **Evidence:** the 10x scratch build with one truncated file in `content/collections` (`S/server-badrecord.log`): `/`,
  `/contact`, `/en/contact`, a collection page 500; a photograph, `robots.txt`, `sitemap.xml` 200; the server stays «Ready»
  and logs the stack on every page request.
- **Why:** a hand edit, a restore or a digest run that leaves a bad file, then a restart, takes the whole site and its only
  enquiry path down. The agent API and `npm run serve` refuse bad content before it is shown.
- **Options:** A, keep failing closed, add an uptime alert on Home (behind the password, with a check password) and
  `npm run content:check` before every restart in the runbook; B, serve every valid record and hide the broken one, logged;
  C, `npm run serve` keeps the last content that passed and starts from it. **Recommendation:** A for launch, C if content is
  edited on the server often. **Size** S. **Risk** low for A. **Severity** risk. **Class** OWNER.

### CD-13 · Two unit tests outlast their 5-second limit on a busy machine: the merge gate fails at random
- **Where:** `tests/agent-api/media.test.ts:93-96` with `tests/agent-api/media-files.ts:17-22` (a 4000×3000 PNG built from
  JavaScript arrays); `tests/prototype/category-photos.test.ts:83`.
- **Evidence:** `S/tests/cd-media-fixture-time.ts`: that fixture alone takes 13.2 s and about 440 MB here. Today, on this
  shared machine: the whole suite with coverage failed on category-photos (9,959 ms, `S/coverage.txt`); the server-side run
  failed on the media test (9,127 ms, `S/coverage-server.txt`); the two files alone failed on it (10,802 ms). `DECISIONS.md`
  says it "passes alone".
- **Fix:** build the PNG with `Buffer` (milliseconds), or check the pixel limit on a header-only file; an explicit timeout
  for tests that load all of `content/`. **Size** S. **Risk** none. **Severity** breaks (the owner's gate). **Class** FIX.

### CD-14 · What runs the site in production is the least tested
- **Where:** `scripts/serve.ts` (22.8% of statements), `scripts/digest-collected.ts` (23.5%), `lib/agent-api/index.ts`
  (28.6%); `vitest.config.ts:28-32` (thresholds only for `lib/content`, `lib/format.ts`, `lib/env.ts`); no e2e spec publishes.
- **Evidence:** `S/coverage-server.txt` (agent-api, mail, security, lib, scripts, content, site tests; 1,807 tests):
  `lib/agent-api` 95.5%, `lib/mail` 96.8%, `lib/security` 99.6%, `proxy.ts` 97.8%, `scripts/lib/serve` 94.0%; but the
  composed `serve.ts` and the digest's shell (the code that writes and deletes files) about a quarter. The whole-suite
  coverage run printed no report because one test failed (`reportOnFailure` is off).
- **Fix:** test `serve.ts`'s `main()` against a fake backend, the digest's writes and removals on a scratch folder, one
  publish and revert through `npm run serve` end to end; thresholds for `lib/agent-api`, `lib/mail`, `lib/security`,
  `scripts/lib`; `reportOnFailure` on. **Size** M. **Risk** none. **Severity** risk. **Class** FIX.

### CD-08 · `npm run verify` cannot finish at ten times the catalogue
- **Where:** `scripts/lib/verify/site.ts:97, 126` and `scripts/verify.ts:124` (every crawled page's HTML kept in memory);
  `scripts/verify.ts:94` (`maxPages: 5000`, concurrency 6); `package.json` `check` (verify is its last step).
- **Evidence:** the 10x copy (at least 7,236 record pages in two languages, over the cap), under the heavy lock: «exit -9,
  1058.0 s, peak RSS of the process tree 5596 MB»; `dmesg`: «Memory cgroup out of memory: Killed process 27377 (node) …
  anon-rss:4961112kB». The `next start` it spawned kept running after it was killed (stopped by me). At 1x it passes.
- **Fix:** keep each page's links and ids, not its HTML; derive the cap from the records; stop the server it started on any
  exit. **Size** S. **Risk** low. **Severity** risk. **Class** FIX.

### CD-09 · The agent API keeps every changeset, upload and backup for ever, and three requests read all of it
- **Where:** `lib/agent-api/changeset-repo.ts:41-49`, `publish-record.ts:90-97` (each list reads every folder and record);
  `actions/changesets.ts:31` (under the lock, on every new changeset), `:41-44` (`GET /changesets`, unpaged, not "heavy",
  `handler.ts:118`); `actions/owner.ts:44-47` (`GET /publishes`); `recover.ts:49` (every publish and revert).
- **Evidence:** `S/tests/cd-history-growth.ts` (published changesets of 20 photographs each): `changesets.list` 74 ms at
  100, 720 ms at 500, 2,354 ms at 2,000; `publishes.list` 24, 111, 336 ms. Each upload stays in its changeset folder after
  publishing: a second copy of `public/media`.
- **Options:** A, keep the history, page the lists, drop a published upload's copy; B, also delete changesets after a year;
  C, leave it. **Recommendation:** A. **Size** M. **Risk** low. **Severity** risk. **Class** OWNER.

### CD-10 · A photograph with an EXIF rotation gets the wrong size: the API states it sideways, the digest squashes it
- **Where:** `lib/agent-api/media.ts:117`, `decode.ts:39-46` (the stored raster's size, orientation ignored);
  `scripts/digest-collected.ts:86, 98` (`metadata()` without orientation) and `:109-113` (`rotate()`, then `fill` to those sizes).
- **Evidence:** `S/tests/cd-exif-orientation.ts`, a 400×200 JPEG with orientation 6 (seen 200×400): the API accepts it as
  400×200, the size records must state; the optimizer (which rotates) serves 200×400; the digest writes 400×200 from the
  rotated picture, stretched (its red top half spans the top row). 0 of the 1,364 collected pictures carry a rotation
  (`S/scripts/exif-scan.mjs`): latent today.
- **Fix:** read the displayed size (sharp's `autoOrient`) in the API, digest and content check, or rotate and strip the tag
  on upload. **Size** S. **Risk** low. **Severity** risk. **Class** FIX.

### CD-11 · The downloader follows a redirect anywhere: plain HTTP, other sites, past robots.txt and the image check
- **Where:** `scraping/_fetch/fetch.py:58-71` (https and robots.txt checked on the listed address only; urllib follows redirects).
- **Evidence:** a copy of `fetch.py` in `S/fetch-redirect/repo`; a local HTTPS «maker» whose `/photo.jpg` redirects to a
  plain-HTTP site whose robots.txt disallows everything: «saved», an SVG with a script written as `photo.jpg`;
  `results.jsonl` names the first address only; the second robots.txt was never asked for (`kit/servers.log`).
- **Fix:** refuse a change of scheme or host on redirect (or re-check https, host and robots.txt), log the final address,
  check the leading bytes against the extension. **Size** S. **Risk** low. **Severity** risk. **Class** FIX.

### CD-12 · `review-site.bat` and `npm run proto` serve the review copy to the whole local network
- **Where:** `review-site.bat:25` (`call npm run start`); `package.json` `start` and `proto` (`next start`, no `-H`).
- **Evidence:** `next start --help`: «-H, --hostname … (default: 0.0.0.0)». With no `.env.local` there is no password; the
  review stage serves `/ds-preview` too.
- **Fix:** `next start -H localhost` in the batch file (not 127.0.0.1: `scripts/lib/serve/backend.ts:10-13`). **Size** S.
  **Risk** none. **Severity** risk. **Class** FIX.

### CD-15 · Eight configurator tests can run only where the raw supplier files are
- **Where:** `tests/prototype/octo-x.test.ts:10, 46, 51`, `itaca.test.ts:23, 52, 60` (`skipIf` the file under
  `product configurators/` is absent; the folder is git-ignored).
- **Evidence:** every run today: 8 skipped. The data they check (`prototype-data/*.json`) decides what the configurators offer
  and what an enquiry names. Lens B lists the skips; this is why they can never fail.
- **Options:** A, commit the fields they read as a fixture; B, delete them when `prototype-data` is retired; C, leave them.
  **Recommendation:** B (A until then if the configurators stay). **Size** S. **Severity** tidy. **Class** OWNER.

### CD-16 · Node 22 leaves support on 30 April 2027; runtime packages are current
- **Where:** `package.json:6-8, 45-74`. **Evidence:** `npm audit --json`: 0 vulnerabilities (`S/npm-audit.json`).
  `npm outdated`: next 16.4.6, zod, sharp, server-only current; react and react-dom 19.3.0 (19.3.1 out), next-intl 4.14.9
  (4.15.3 out); a major behind, all development tools: eslint 9→10, typescript 5.9→7.0, stylelint 17→18, jsdom 29→31,
  jest-dom 7→8. **Fix:** Node 24 with the deployment, patches with the monthly audit. **Size** S. **Severity** tidy.
  **Class** LATER (R-46).

### CD-17 · The audit log is never rotated; a looping key can add about 250 MB a day
- **Where:** `lib/agent-api/audit.ts:35-37`; `docs/agent-api.md` «Limits». **Evidence:** `S/tests/cd-audit-line.ts`: one
  upload's line is 293 bytes; every POST, PUT and DELETE is logged, refused ones included; 600 a minute is 253 MB a day.
  Not run at that rate.
  **Fix:** rotate by size in code. **Size** S. **Severity** risk. **Class** LATER (R-41).

### CD-18 · Keep: the server pieces that look over-built carry real weight
- **Where:** `lib/mail/smtp.ts`; `scripts/lib/serve/front-proxy.ts`, `supervisor.ts`; `lib/security/site-gate.ts:94-124`
  (the optimizer's pass without Host); `lib/agent-api/structure.ts`; `lib/security/rate-limit.ts`.
- **Evidence:** `git diff --stat 4e6e0ba HEAD` over `lib/mail`, the enquiry action and resolver, `lib/security`,
  `proxy.ts`, `scripts/lib/serve`, `lib/agent-api`, `lib/env.ts` prints nothing: the code is the one the second security
  re-check approved; its tests pass at `88210ff`. `docs/round-17/review-enquiries.md` explains each piece.
- **Why:** a cleanup reading them as redundancy would reopen closed findings (header injection, TLS, the shared address
  behind a proxy, unbounded bodies, the optimizer behind the password). **Fix:** none; revisit the SMTP client only once the
  mail provider is known. **Severity** tidy. **Class** KEEP.

## 1. What I examined, and what I left

**Examined.** Server side: `proxy.ts`, `lib/security/*`, `lib/env.ts`, `lib/stage-guard.ts`, `lib/preview.ts`,
`instrumentation.ts`, `next.config.ts`; all of `lib/agent-api` (handler, auth, body, routes, paths, store, lock, publish,
apply, recover, plan, overlay, validation, audit, marker, media, decode, structure, limits, actions); `lib/content`'s entry,
API, JSON source, loader, taxonomy, redirects and the resolvers the listings use; the enquiry action and `lib/mail/enquiry.ts`,
`enquiry-mail.ts`, `form-token.ts` (to confirm the reviews still hold); the error pages. Scripts the owner runs: `serve.ts`
and `scripts/lib/serve/*`, `agent-owner.ts`, `agent-keygen.ts`, the terminal escaping, `digest-collected.ts` with the
digest's media, leftout and sentence-case modules, `scraping/_fetch/fetch.py`, `run-fetch.bat`, `review-site.bat`,
`push-to-github.bat`. Client side by search across `components/`: every event listener (each removed), browser storage
(guarded), render-time clocks and ids, Greek search folding (accents, final sigma), the live form's failure path. Tests:
coverage, skips, mocks, the media fixture. Dependencies and Node. Scale, by a ten-times catalogue.

**Left unexamined.** `lib/mail/smtp.ts`, `rules.ts`, `request.ts`, `limits.ts`, `message.ts` in depth (reviewed three
times, unchanged since); `lib/content/integrity/*` and the schemas beyond what the findings cite; the older importers
`import-scraped.ts` and `import-configurators.ts` (0% covered, to be retired); `build-tokens`, `ds-sync`; the e2e specs;
client components beyond the searches above.

## 2. How I checked it

- **Coverage:** `npx vitest run --coverage` under the lock: 332 files, 1 failed (category-photos, timeout), 4,895 passed,
  8 skipped, 628.7 s; no report (Vitest skips it on a failure). Then the server-side test folders with
  `--coverage.reportOnFailure=true`: 129 files, 1 failed (media, timeout), 1,806 passed, 190.7 s; included server paths
  87.0% statements, 82.3% branches, 88.9% functions, 88.4% lines (`S/coverage-server.txt`).
- **Builds** (under the lock, the machine shared with three agents and two Chrome crawls): checkout 186.4 s, peak 1,379 MB;
  10x copy 161.7 s, peak 1,717 MB; later, the machine quieter, 56.2 s (10x, fresh) and 19.9 s (checkout): build time follows
  the machine's load, not the catalogue. `.next` 185 MB either way. **content:check:** 1x 1.2 s, 163 MB; 10x 3.3 s, 302 MB.
  **verify:** 10x killed by the memory limit at 1,058 s, 5.6 GB (CD-08). **npm audit:** 0. **npm outdated:** CD-16.
- **Scale copy:** `git archive HEAD` into `S/scale10`, `node_modules` hard-linked (Turbopack refuses a linked one),
  `S/scripts/clone-catalogue.mjs … 10`; deleted once measured (the scripts remain). Measured with `S/scripts/measure.py` (wall time and peak memory of the process
  tree), `layer-bench.ts`, `page-timings.mjs` (each page once to warm, 15 times in a row, 40 four at a time),
  `search-bench.ts`, `tests/cd-validate-cost.ts`, `scripts/validate-blocks.mjs`. Port 3414 only, one server at a time;
  `verify`'s own server took an ephemeral port, as its code does.
- **Scratch tests** (each prints what it proves; run with `node <file>`): `tests/cd-symlink-media.ts`,
  `cd-exif-orientation.ts`, `cd-history-growth.ts`, `cd-supervisor-orphan.ts`, `cd-media-fixture-time.ts`,
  `cd-validate-cost.ts`, `cd-audit-line.ts`.
- **Live runs:** the 10x build with `public/media` linked (photo, optimizer and page 200, then restored); the 10x build with
  one truncated record (500s, then removed); the downloader against two local servers with a scratch CA; the Contact form in
  Chrome across two builds and a stopped server (three screenshots, looked at); Node 22.17.0 and 22.18.0 from the registry.
- **Enquiry path:** not attacked again; `git diff --stat 4e6e0ba HEAD` over its files prints nothing, and its tests pass.

## 3. Not verified

- `npm run serve` end to end with a real publish, rollback and image-cache emptying (it needs three ports; I had one).
- The production stage with published records, and `withoutPlaceholders`' cost there (no record is published; Lens C).
- A rollback's reach: a good publish made while another publish's check runs is rolled back with it. Read, not run.
- The client search's preparation time on a phone (measured on this server's CPU only); gzipped sizes at 10x are
  understated, since clones repeat each other.
- Timings are indicative: the machine ran three other agents and two Chrome crawls throughout.
- Windows behaviour of `serve`, the `.bat` files and the lock; nginx or Caddy in front; a real mail server; Firefox, WebKit.
- Re-digesting Kronos's three collections (crops missing): read only; the digest stops at the first missing picture.

## 4. Choices made on the owner's behalf

- The scale trial ran on a scratch copy, not the checkout; `node_modules` hard-linked there, removed afterwards.
- Two Node versions were installed from the npm registry into scratch to test the engines range, then deleted.
- `verify`'s own server used an ephemeral port, since its code chooses one; port 3414 served everything else.
- CD-01's per-process caching is classed FIX (nothing visible changes); the search and paging of CD-02 are OWNER.
- CD-13 is `breaks`: the owner's merge gate failed in all three of today's runs here.

## 5. Questions for the owner

1. **Search at scale (CD-02).** A, a server search with a results page; B, the search list loaded only when the search
   opens, 12 results kept; C, leave it. **Recommended:** B now, A past about 100 collections.
2. **A damaged content file (CD-06).** A, keep showing an error page and add an alert; B, serve the rest of the site; C,
   `npm run serve` restarts from the last content that passed. **Recommended:** A for launch.
3. **The agent's history (CD-09).** A, keep it, page the lists, drop published uploads' second copies; B, also delete
   changesets after a year; C, leave it. **Recommended:** A.
4. **The eight configurator tests (CD-15).** A, commit their raw fields as a fixture; B, delete them with `prototype-data`;
   C, leave them. **Recommended:** B.
5. **The notice for a form left open across a release (CD-07).** A, «Η σελίδα άλλαξε: φορτώστε τη ξανά» with the typed text
   kept; B, keep today's mail-server notice. **Recommended:** A, worded by you.

## 6. Found outside my task

- The «unknownItem» notice does not say which attached item is gone (`messages/el.json:508`).
- `proxy.ts` reads `content/site/redirects.json` again on every request while it is invalid (each request then 500).
- A `verify` killed from outside leaves its `next start` running (seen; part of CD-08).
- `readiness.md`'s "Not verified: that Next.js serves public/media through a symlink" is now verified: it does.

## 7. For DECISIONS.md

### The code read from outside (round 17, wave 7, lens D, 2026-11-22)

- **What was examined.** A reviewer who had not seen the code read the server side (`proxy.ts`, `lib/security`, `lib/env`,
  all of `lib/agent-api`, `lib/content` at run time, the enquiry action), the scripts the owner runs (`serve`, `agent:*`,
  the digest, `fetch.py`, the `.bat` files), the client's listeners and storage, the tests and the dependencies, and
  measured a copy with every collection cloned ten times. Read-only: nothing committed. Report
  `/home/claude/round17/reports/w7-code.md`; 19 findings in `audit7/code/findings.json`.
- **Measured at ten times the catalogue (340 collections, 3,260 products):** the content work every page's frame does
  7 to 117 ms; Contact 205 to 480 ms and 8.3 to 2.3 pages a second; every page 227 kB to 1.36 MB of HTML (today two thirds
  of it is the search list); server memory 438 to 784 MB; first page after a start 1.7 to 10 s; an agent's validation 0.5 to 3.5 s,
  during which the site does not answer; `content:check` 1.2 to 3.3 s; the build unchanged; `npm run verify` killed for
  memory at 5.6 GB.
- **To fix (no visible change):** per-process caching of what the frame computes (CD-01); the whole-site check off the
  serving thread (CD-19); a media root the agent store accepts in the planned layout (CD-04); `npm run serve` stopping a
  half-started process (CD-03); Node `>=22.18.0` (CD-05); a fixed Server Actions key for every build (CD-07); `verify`
  keeping no HTML (CD-08); EXIF rotation read (CD-10); the downloader refusing redirects off-site (CD-11);
  `review-site.bat` on localhost (CD-12); the two slow tests (CD-13); tests and thresholds for the production pieces (CD-14).
- **For the owner:** search at scale (CD-02), a damaged content file (CD-06), the agent's history (CD-09), the eight
  configurator tests (CD-15), the notice for a form open across a release (CD-07).
- **Held:** the enquiry path is the code the security re-check approved, and its tests pass; on reading, the agent API's
  keys, paths, body limits and lock are sound, its problems being scale and deployment (CD-03, CD-04, CD-09, CD-19); npm
  audit finds nothing; Next.js serves pictures through a linked folder.
