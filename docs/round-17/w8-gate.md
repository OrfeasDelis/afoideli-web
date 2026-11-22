# Wave 8 · Gate: the tests and the checks

*Saved by the orchestrator from the agent's hand-back: the environment refused the report file from this agent. Scratch scripts and the logs of every run are in `/home/claude/round17/w8-gate/` (`runs/`, `scripts/`).*

Branch `round-17/w8-gate` in `/home/claude/wt/review-enquiries`, from `c7015f2`. It has 9 commits, nothing pushed, and the tree is clean. `.next/cache` is deleted and none of my servers are running.

**On the last commit (`31f0e78`), every step of `npm run check` passes when run on its own, except `e2e`.** That step cannot pass here because Firefox and WebKit are missing.
- **Suite time:** 387 s with 1 failure before, alone on the machine; 356 s with no failure after.
- **The two slow tests:** the media test went from 7,664 ms to 109 ms, and the category-photos test from 4,576 ms to 351 ms.
- **`verify` at ten times the catalogue:** it now finishes, in 27.6 min with 271 MB. Before, it was killed at 5.6 GB.

## 1. What I did

| Finding | Commit | Status |
|---|---|---|
| CD-13: the media test | `2b6d841` | Settled. The 4000×3000 test PNG is now built from two scanlines: 12.5 s → 0.28 s, byte-identical to the old builder at every size tried. |
| CD-13: category-photos, and the first test of every file that loads `content/` | `481ed88`, `31f0e78` | Settled for today's catalogue (not at ten times, see below). Vitest's global setup reads and checks `content/` once per run and writes the checked set to a 2.6 MB snapshot. Each test file serves it in 15–30 ms instead of 0.4–0.8 s of CPU. Anything else passes through to the real reader: another folder or stage, a `content/` that fails its checks, a test that mocks the JSON source itself, or `VITEST_CONTENT_SNAPSHOT=off`. `31f0e78` makes watch mode read `content/` again before each re-run. |
| CD-08 | `34ebcf9`, `4c87570` | Settled. `verify` keeps each page's hrefs and ids, not its HTML. The page limit is now twice the record pages plus 1,000 (2,692 today, 15,472 at ten times). The server it starts exits with it, even on SIGKILL. `4c87570` fixes a miss of mine (see below). |
| RD-19 | `1322833` | Settled. `tests/crawl/crawl-links.mjs` deleted; nothing but documents named it. |
| RD-05 | `ab1657b` | Settled. The 7 test files that wrote out the catalogue now derive their expectations from the records; shared helper `tests/prototype/record-listing.ts`. |
| CN-29 (and CD-14's coverage part) | `176e15f` | Settled. `check` runs `test:coverage`, with server-side thresholds and `reportOnFailure`. `tests/vitest/gate.test.ts` fails if any server-side file lies under no threshold. CD-14's own tests are the Publish track's. |
| R-50 / CN-28 | `cf78024` | Partly. I removed the one Windows blocker I could find (`"dir"` link → `"junction"`). `check` still cannot pass whole here (section 2.6). |

**My miss on CD-08:** `34ebcf9` still reached 4.5 GB at ten times. Strings taken out of a page by a regular expression are, in V8, slices that keep the whole page alive. I stopped that run before it hit the memory limit. `4c87570` copies the strings out with one JSON round trip per page. Its test holds 40 pages of 1.1 MB: 44.8 MB kept before, 1.1 MB after.

## 2. How I checked it

### 2.1 Proofs for each change
Each new test failed before its fix and passes after. I broke the code in scratch each time, saw the test fail, and restored it:
- **Media pixel limit:** with `>=` instead of `>`, and with the limit removed.
- **Category photographs:** a nulled photograph.
- **`verify`:** the exit-with-verify preload removed, and the HTML kept instead of dropped.
- **Collections index:** its order reversed, and an entry dropped.
- **Gate test:** against the old config, all 4 of its tests fail.

The exit-with-verify mechanism was also seen working for real: when I killed the ten-times `verify`, its server left 3 s later.

### 2.2 Suite times (`npx vitest run`)

| Run | Load | Wall | CPU | Result |
|---|---|---|---|---|
| Before `c7015f2`, alone | ≤2 | 387 s | — | 1 failed (media 7,664 ms) |
| Before `c7015f2`, under load | 7.4 | 813 s | 441 s | passed (media 3,956 ms) |
| After `34ebcf9`, under load | 9–12 | 703 s | — | passed (media 126 ms, category-photos 915 ms) |
| After `31f0e78` | 1.7–2.3 | 356 s | 395 s | 335 files, 4,923 passed, 8 skipped; no test over 2.5 s (slowest 2.0 s) |
| Gate step `npm run test:coverage` on `31f0e78` | 1.4–2.3 | 403 s | 477 s | every threshold met |

### 2.3 Last checks on `31f0e78`
- lint, typecheck, `content:check` (429 files), `audit` (0 vulnerabilities), `ds:verify`: pass.
- build: 16.6 s.
- `verify`: 4 of 4 checks; 898 pages, 38,374 links; 38.8 s.

### 2.4 `verify` memory and time

| Run | Time | Result | Memory |
|---|---|---|---|
| Old, today's size | 65 s | pass | holds 380.9 MB after the crawl |
| New, today's size | 51 s | pass | holds 3.9 MB after the crawl |
| Old, ten times (audit) | killed at 1,058 s | — | 5.6 GB |
| New before `4c87570`, ten times | stopped by me at 516 s | — | verify itself 4.5 GB |
| Fixed, ten times | 1,657 s | 7,126 pages, 308,820 links, under the 15,472 limit | verify itself 271 MB, tree 1,171 MB |

The ten-times copy had 340 collections, 3,260 products and 3,624 content files. Its build took 52 s at 1.7 GB, and its `content:check` 12.2 s at 306 MB.

At ten times, check 2 failed on 10 links. Scavolini's brand page links cloned kitchen compositions as product pages, which only redirect: `isCompositionCollection` names only `scavolini-poetica`. That is CN-11 (the Catalogue track's), exposed by a second kitchen collection, not a fault in `verify`.

### 2.5 RD-05 proof
On a copy of the branch I added a Kronos tile collection, a Treemme tap collection with 12 products (its own pictures and collected data), and a new brand with an accessories collection and 4 products. `content:check` passes on it.
- **Before the rewrite:** 20 tests failed in 7 files.
- **After:** the whole suite passed, 334 files and 4,917 tests, with no test edited.

### 2.6 Why `npm run check` cannot pass as one command
**Here, only `e2e` stops it.** I ran `home.spec.ts` on the real config's three engines, with my own config on port 3427:
- Chromium: 5 passed. Playwright's own Chromium 1243 *is* installed at `/opt/pw-browsers`, contrary to the brief.
- Firefox and WebKit: 10 failed at launch ("Executable doesn't exist at /opt/pw-browsers/firefox-1543/…" and "…/webkit-2359/pw_run.sh"). The proxy answers 403 to `cdn.playwright.dev`, so they cannot be downloaded.
- To pass here without weakening the gate, Firefox 1543 and WebKit 2359 would have to be placed there, and WebKit's system libraries installed (needs apt). Neither is possible from this shell.
- The config's fixed port 3100 would also clash on a shared machine.

**On the owner's computer (Windows), it has never been run.** Known requirements:
1. `npx playwright install`, once and after each Playwright upgrade.
2. Port 3100 free.
3. Network access, for `audit`.
4. If his `.env.local` sets `SITE_ACCESS_PASSWORD_SHA256`, the e2e step's server reads it and every spec meets the password page. `verify` blanks it; `playwright.config.ts` does not.
5. The `"dir"` link that failed with EPERM is fixed in `cf78024` (not run on Windows).

### 2.7 Coverage by server-side folder
Measured on the whole suite; thresholds are each figure rounded down (statements / branches / functions / lines). Under 80% on some figure: `app/api`, `i18n`, `scripts/*.ts`, `scripts/lib/*.ts`, `scripts/lib/verify`.

| Folder | Measured | Threshold |
|---|---|---|
| `proxy.ts` | 97.78 / 100 / 100 / 97.50 | 97/100/100/97 |
| `instrumentation.ts` | 100 / 100 / 100 / 100 | 100/100/100/100 |
| `lib/agent-api/**` | 94.78 / 87.20 / 94.69 / 97.32 | 94/87/94/97 |
| `lib/content/**` | 98.61 / 94.56 / 99.17 / 99.55 | 98/94/99/99 |
| `lib/mail/**` | 96.83 / 90.86 / 96.50 / 97.87 | 96/90/96/97 |
| `lib/security/**` | 99.58 / 96.53 / 100 / 100 | 99/96/100/100 |
| `lib/*.ts` | 98.65 / 97.52 / 100 / 99.17 | 98/97/100/99 |
| `lib/env.ts` | 100 / 98.26 / 100 / 100 | 100/98/100/100 |
| `lib/format.ts` | 100 / 100 / 100 / 100 | 100/100/100/100 |
| `app/api/**` | 0 / 100 / 0 / 0 (no test imports `route.ts`) | 0/100/0/0 |
| `i18n/**` | 16.67 / 0 / 0 / 16.67 | 16/0/0/16 |
| `scripts/*.ts` | 50.19 / 53.41 / 45.76 / 51.69 | 50/53/45/51 |
| `scripts/lib/*.ts` | 85.14 / 75.00 / 94.44 / 92.44 | 85/75/94/92 |
| `scripts/lib/agent/**` | 95.15 / 80.25 / 96.36 / 95.45 | 95/80/96/95 |
| `scripts/lib/digest/**` | 97.89 / 87.67 / 99.65 / 100 | 97/87/99/100 |
| `scripts/lib/scraped/**` | 95.76 / 83.42 / 98.04 / 99.12 | 95/83/98/99 |
| `scripts/lib/serve/**` | 94.03 / 85.80 / 88.89 / 96.43 | 94/85/88/96 |
| `scripts/lib/verify/**` | 65.48 / 58.70 / 53.33 / 69.57 | 65/58/53/69 |
| `components/prototype/enquiry-action.ts` | 96.30 / 100 / 85.71 / 96.00 | 96/100/85/96 |

Files under 80%, for the Publish track and others to lift:
- `scripts/serve.ts` 22.8%, `scripts/digest-collected.ts` 23.5%, `scripts/ds-sync.ts` 15%.
- `scripts/import-scraped.ts`, `import-configurators.ts`, `clear-image-rights.ts`, `fetch-category-photos.ts`: 0%.
- `lib/agent-api/index.ts` 28.6%, `lib/agent-api/config.ts` 40%.
- `i18n/request.ts` and `i18n/navigation.ts`: 0%.
- `scripts/verify.ts` 77.8%, `scripts/lib/verify/site.ts` 65.5% (its `startSite` runs in a child process in its test, which coverage does not see).

A threshold whose folder disappears (such as `scraping/` going away) passes; I checked this empirically.

### 2.8 The gate's steps now
`npm run check` = `audit && lint && typecheck && test:coverage && content:check && ds:verify && build && e2e && verify`.

## 3. Not verified
- Anything on Windows: the suite, the junction, the exit-with-verify mechanism, `taskkill`.
- Firefox, WebKit, and the whole Chrome suite (my track changes no page).
- `npm run check` as one command.
- Watch mode itself; only its hook was tested, with a stand-in.
- The merge with the other seven tracks. Their code may fall below a threshold, and their edits to the list tests may conflict with mine.
- The plain suite after the fixes under heavy load at `31f0e78`; the comparable "after, under load" run is `34ebcf9`.

## 4. Choices I made for the owner
1. **Thresholds at today's level, rounded down, as the task asked.** This includes 0 for `app/api`.
2. **Coverage scope:** the coverage step now covers only the server-side code. Components are no longer in `test:coverage`'s report; `--coverage.include` brings them back.
3. **`check` runs the suite once, as `test:coverage`, instead of `test`.** CLAUDE.md §8 (frozen) still says `test`.
4. **The per-run content snapshot,** with a switch to turn it off.
5. **The page limit for `verify`:** twice the record pages plus 1,000.
6. **RD-05 named examples:** I kept a few as "contains" checks; "says so plainly when it has none" now runs on whichever category holds no record.

## 5. Questions for the owner
1. **Coverage thresholds.**
   - A: each folder at today's level, as built; a merge that lowers one adds tests or records why.
   - B: 80% for every folder at or above it, today's level below.
   - C: check coverage before releases only.
   - Recommend A, and B if this wave's merges keep tripping it.
2. **The full gate.**
   - A: run `npm run check` once on his computer after `npx playwright install`, and before each release.
   - B: a Chromium-only gate plus a cross-browser run before launch.
   - C: allow Playwright's download host in the workspace.
   - Recommend A.
3. **The e2e step and the site password.**
   - A: e2e ignores the password and the agent keys from `.env.local`, as `verify` does (one line in `playwright.config.ts`).
   - B: leave it, and keep the password out of `.env.local`.
   - Recommend A.

## 6. Found outside my task
1. **CN-11 at scale:** Scavolini's brand page links cloned compositions as products (section 2.4).
2. **The test suite at ten times:** React's `cache()` does not memoize in tests, so `categoryEntries` costs about 3 s per call at ten times. 2 of category-photos' 12 tests exceed 5 s even with the snapshot (8.6 s for its first test without it). Re-measure after CD-01.
3. **`lib/content/sources/files.ts`** reads every picture up to 512 KB into a zero-filled buffer with no cache: 1,796 reads of 1,424 pictures per load.
4. **`playwright.config.ts`:** fixed port 3100, and no blanking of the password (section 2.6).
5. **This environment:** `NODE_OPTIONS=--max-old-space-size=8192`, so memory behaves differently here than on the owner's computer. Playwright's Chromium is installed here, contrary to the brief.

## 7. For DECISIONS.md
### The gate made trustworthy (round 17, wave 8, Gate, 2026-11-22)
- **What changed.**
  - The two tests that failed the gate at random are fast: `2b6d841`, and `481ed88`/`31f0e78`, the latter two reading `content/` once per test run.
  - `npm run verify` keeps only each page's links and ids, takes its page limit from the records, and its server exits with it (`34ebcf9`, `4c87570`).
  - The obsolete crawler is deleted (`1322833`).
  - The list tests are derived from the records (`ab1657b`).
  - The production fixture is Windows-safe (`cf78024`).
  - `npm run check` runs the suite with coverage of the server-side code, each folder held to today's level (`176e15f`, the owner's CN-29 answer).
- **Measured.**
  - Suite: 387 s with 1 failure before (alone); 356 s, 395 s of CPU, no failure after. No test passes 2.5 s.
  - `verify` at ten times: finishes in 27.6 min with 271 MB (was killed at 5.6 GB).
  - Adding three collections and a brand needs no test edit.
- **Not checked.** Windows, Firefox, WebKit, `check` as one command, the merge.
- **Open.**
  - R-50: Firefox and WebKit are missing here; the gate has never run on his computer.
  - Raise the folders under 80%.
  - CN-11 at scale.
  - The test suite's cost at ten times (CD-01).
  - CLAUDE.md §8 now differs from `check` by one word (`test` → `test:coverage`).
