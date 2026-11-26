# Wave 9 · Server: the publishing API's two faults, the browser tests, the downloader

Branch `round-17/w9-server` in `/home/claude/wt/readiness`, from `d3a79fd`. Six commits, nothing pushed, tree clean. No
server left running, `.next/cache` deleted, no scratch file left in the checkout. Nothing a visitor sees or reads
changed; no word was added to `messages/`.

## 1. What I did

Task 5 holds two of his answers, so the five tasks took six commits.

| Answer (his words) | Question | Commit | Settled |
| --- | --- | --- | --- |
| "Fix both: write past the cap and retry, …" | w8b-coverage 1 | `d9723f1` fix: no audit line is lost while the full log cannot be renamed: the line is written past its size, the server's log says so, and the next line tries the rename again | Yes |
| "… and name the missing file" | w8b-coverage 2 | `e4ebfa6` fix: when putting files back stops at a file the backup has lost, the note names that file, what is left as written, and where each file can still come from | Yes |
| "Chrome only is enough" | w8-gate 2 | `4840cf0` chore: npm run e2e, and so npm run check, runs the browser tests in the Chromium projects only, chromium and controls; Firefox and WebKit stay in the configuration and run with npm run e2e:all | Yes |
| "The tests ignore the password, as the site check does" | w8-gate 3 | `5b98e7c` fix: the browser tests' servers ignore the site password and the agent API's keys of .env.local, as npm run verify's server does | Yes |
| "Yes: refuse a file whose first bytes are another format" | w8-downloads 5 | `6e59c67` fix: the downloader refuses a new file whose first bytes are not the format its target's extension names, PNG, JPEG, WebP, SVG or PDF, and writes the refusal to its results like any other | Yes |
| "A separate command, run when the downloader changes" | w8-downloads 6 | `7aebb18` chore: the downloader's test is a command of its own, npm run test:fetch, run when the downloader changes and no step of npm run check | Yes |

**The audit log (`d9723f1`).** `lib/agent-api/audit.ts`: a failure to keep the log to its size (the rename of the full
log, or removing the oldest renamed logs) no longer stops the line. The line is appended; then the server's log says
"agent API: the audit log could not be kept to its size (…); the line was written all the same, and the next line past
the size tries again", with the error. The next line is still past the size, so it tries the rename again. Once the
rename can be made, the whole log is renamed and a new one begins, so the log is past its size only while the rename
is refused. A line that cannot itself be written is still thrown to its caller, which logs "could not be written" as
before. The lost-race path (ENOENT) is unchanged. Also `lib/agent-api/limits.ts`'s comment and two passages of
`docs/agent-api.md` (the data folder, the limits table).

**The note (`e4ebfa6`).** `lib/agent-api/apply.ts`: `restore()` still stops at the file whose backup is missing, as it
did. It now throws `BackupMissing`, which names the file (`content/moodboard/story-2.json`, the form the recovery note
already uses). A new `putBack()` reports how putting back went. `lib/agent-api/publish.ts`: the three notes that said
"the backup … holds them" (a failed write, a failed check, a roll back) read it. In that one case each now says: "the
backup in the data folder misses <file>, so putting back stopped there, leaving that file and those listed before it in
this record as the publish wrote them; <file> can be put back from the site's last backup, the others from the backup
in the data folder". Every other note is word for word as before. What is written or removed did not change. The
manual says so, and its `publish_failed` row no longer says the files were always put back.

**Chrome only (`4840cf0`).** `package.json`: `"e2e": "playwright test --project=chromium --project=controls"`, and
`"e2e:all": "playwright test"` for whoever has Firefox and WebKit. `check` still runs `npm run e2e`.
`playwright.config.ts` keeps all four projects; its header says which script runs which.

**The password (`5b98e7c`).** `playwright.config.ts` gives `SITE_ACCESS_PASSWORD_SHA256`, `AGENT_API_KEY_SHA256` and
`OWNER_API_KEY_SHA256` empty to its web server, as `scripts/lib/verify/site.ts` does for verify's server. Next.js takes
from `.env.local` only what the environment lacks, and `lib/env.ts` reads an empty digest as unset. The three are also
set on the run's environment. Playwright forks its workers from it (`{ ...process.env, … }`, read in
`node_modules/playwright/lib/runner/index.js`), so every server a spec starts with that environment ignores them too:
`tests/e2e/next-server.ts`, used by the enquiry and preview specs. A spec that wants a password or keys gives its own,
as `agent-publish.spec.ts` does.

**The downloader (`6e59c67`, `7aebb18`).** `scraping/_fetch/fetch.py`: after the size check, a file is saved only where
its first bytes are the format its target's extension names. The four binary formats are read by the signatures
`lib/agent-api/media.ts` uses. An SVG is read by its opening: an optional byte order mark, then white space, the XML
declaration and other processing instructions, comments, and a doctype naming svg, then `<svg`. That pattern is written
so that a long text that is not an SVG is read once. A refusal is written like the others: status `refused`, a detail,
and `final`. A target whose extension is none of the five is refused before any request. A file already on disk is
kept before any request, as before. `npm run test:fetch` runs `python3 scraping/_fetch/test_fetch.py`, outside `check`.

## 2. How I checked it

**Tests first.** Every new test was run on the unchanged code first and failed there, for the reason it names:
- audit log: 5 of 5 failed, the rename's error thrown and the line lost;
- note: 3 of 3 failed, the note saying "holds them";
- gate: 2 of 2 failed for Chrome only, 2 of 2 for the password, 1 of 1 for `test:fetch`;
- downloader: 22 checks across 6 tests failed or errored on the old code. Its two guard tests (files saved, a file kept)
  passed before and after, as they must.

Each new or changed test file was run 5 times in a row after its fix: 5 of 5 each time. No `/tmp/agent-*` or
`/tmp/e2e-env-*` folder was left. The tests have no fixed waits; the store's rename retries run under the faked
`setTimeout` of `tests/agent-api/waits.ts`.

**What each new test holds.**
- `tests/agent-api/audit.test.ts`. The old test that pinned the lost line is replaced by four:
  - Two lines written while the rename is refused (EBUSY): both are kept, past the size. The server's log says so each
    time. The third line, once the rename works, renames all three and begins a new log. All four lines read back in
    order.
  - A log kept to two lines, held for six lines, then let go: files of 6, 2, 2 and 2 lines, all 12 lines in order.
  - Removing the oldest renamed log refused: the line is kept and the log says so once; the next rename removes both
    old logs.
  - The rename refused and the line itself unwritable (ENOSPC): the caller gets ENOSPC, and no "written all the same"
    line is logged.
- `tests/agent-api/disk-faults.test.ts` (one test). The real store, with `node:fs/promises`' rename out of `audit.jsonl`
  refused five times (EBUSY, EPERM, EACCES, EBUSY, EBUSY), as Windows refuses it while a program holds the file. The
  store's five tries run out, the line is written past the size, and the log names EBUSY. The next line renames the
  two-line log and begins a new one. The file's mock gained `renameFrom` beside `renameInto`.
- `tests/agent-api/publish.test.ts`, new block "when its backup has lost a file it must put back" (two tests). The
  changeset replaces story-1 and story-2, then adds brand-z and brand-y.
  - Write path: the fourth write fails (ENOSPC) after the backup lost story-2's copy. The answer is `publish_failed`,
    and its message holds the note. The note names `content/moodboard/story-2.json`, says what is left and where each
    file can come from, and does not say "holds them". The tests then check what the note says on disk: both brands are
    gone, story-2 and story-1 are as the publish wrote them, the backup still holds story-1 as it was, and the
    changeset is still submitted.
  - Check path: the same with the site's check failing (1 problem). `publish_failed` carries `problemCount` 1 and names
    the file; the disk state is the same; no marker.
- `tests/agent-api/revert.test.ts` (one test). A roll back of a publish of story-1, story-2 and brand-z whose backup
  lost story-2. The record is rolled back with the note naming the file; brand-z is gone, both stories are as published,
  and the changeset is rejected with the reason.
- `tests/vitest/gate.test.ts`:
  - "runs the Chromium projects only": the `e2e` script, and each project it names uses Chromium.
  - "keeps Firefox and WebKit in the configuration": the four projects with their browsers; `e2e:all` is
    `playwright test` with no project named; `check` does not run it.
  - "starts its servers without the site password and the agent API's keys": the web server's `env`, and the run's
    environment.
  - "keeps them empty when .env.local gives them": a scratch project whose `.env.local` holds a made-up digest for each
    of the three. In a child with `NODE_ENV=production`, as `next start`, `@next/env`'s `loadEnvConfig` takes the three
    values; with the configuration's settings it leaves them empty. This holds the precedence across a Next.js upgrade.
  - "runs as npm run test:fetch, which the gate does not run".
- `scraping/_fetch/test_fetch.py`, class `FirstBytes` (seven tests, 27 in the file):
  - saved under an extension that names the format: 8 cases, `.jpeg`, `.JPG` and a drawing program's SVG among them
    (byte order mark, CRLF, declaration, comment, doctype with an internal subset);
  - another format refused, the exact detail and `final` checked, nothing written: 8 cases, the first the audit's SVG
    with a script sent as `image/jpeg` for a `.jpg`;
  - none of the formats refused: a host's page, an empty answer, text holding an svg element, XHTML, `<svgz/>`, a page
    named `.svg`;
  - an opening that runs on is refused: 50,000 spaces, an unclosed comment, a doctype that never ends;
  - the refusal in `results.jsonl` like any other;
  - an unknown extension (`.gif`, `.avif`, `.html`, none) refused before any request, robots.txt not even asked;
  - a file on disk kept whatever it holds (`.jpg`, `.gif`), nothing asked.
  - The file's usual target became `photo.png`, since its usual answer is a PNG; the 20 old tests are otherwise
    unchanged and pass.

**The first-bytes check on real files.** With `fetch.py`'s own functions, every line of the eight download lists (1,138
lines) was checked against the supplier folder `/home/claude/afoideli-web/scraping/`, read only. The 1,109 files on
disk all pass (655 JPEG, 278 WebP, 129 PDF, 34 PNG, 13 SVG). 29 lines have no file, and none has an unknown extension.
So no file saved so far would have been refused. The Downloads report thought some would be.

**The password, shown with a real server.** I built this tree (`npm run build`, exit 0). Then I wrote a scratch
`.env.local` holding a random digest for each of the three settings: mode 600, git-ignored, values never printed.
- `home.spec.ts` on the configuration before `5b98e7c` (a scratch copy at the repository's root): 5 of 5 failed. The
  saved page snapshot reads "Authentication required".
- The same spec through the new script, `npm run e2e -- tests/e2e/home.spec.ts` (`--project=chromium
  --project=controls`; controls holds none of its tests): 5 of 5 passed in 15.5 s. This also shows the new `npm run e2e`
  starts, with Playwright's Chromium 1243 from `/opt/pw-browsers` on port 3100.
- `enquiry.spec.ts`'s test "a record's band is compact…", on its spec's own server (port 3103): failed on the old
  configuration ("Authentication required"), passed through `npm run e2e`.
- The scratch `.env.local` and the scratch configuration were then removed. Nothing scratch was committed.

**Last checks, on the last commit's tree:**
- `npm run lint`: pass.
- `npm run typecheck`: pass.
- `python3 scraping/_fetch/test_fetch.py` and `npm run test:fetch`: 27 tests, OK.
- `flock -w 3000 /tmp/r17-heavy.lock npm run test:coverage`: exit 0. 399 files, 5,422 tests passed, 444 s of tests
  (14 min 50 s with the wait for the lock). No threshold error. The log is `/tmp/w9s/coverage-full.log`.
- My first `npm run build` failed at its type check on my own new gate test (`NODE_ENV` is required in Next.js's
  `ProcessEnv` type). I fixed it before committing; the build then passed.

**Coverage of `lib/agent-api/**`** (statements / branches / functions / lines; threshold 99 / 95 / 98 / 100):

| Run | Figures | Counts |
| --- | --- | --- |
| Before, `tests/agent-api` alone, at `d3a79fd` (equal to the Coverage track's whole-suite figure) | 99.11 / 95.25 / 98.78 / 100 | 1561/1575, 884/928, 405/410, 1292/1292 |
| After, `tests/agent-api` alone | 99.18 / 95.40 / 98.78 / 100 | 1573/1586, 893/936, 407/412, 1303/1303 |
| After, the whole suite | 99.18 / 95.40 / 98.78 / 100 | the same counts |

By file, before → after:
- `apply.ts`: 96.87 / 91.66 / 100 / 100 → 100 on every figure. Line 33, the case the Coverage track left out on purpose,
  is now tested.
- `audit.ts`: 100 → 100, with 37 statements and 18 branches, from 32 and 16.
- `publish.ts`: 99 / 91.48 / 100 / 100 → 99.01 / 92.15 / 100 / 100. Its 4 unmeasured branch arms are the old ones.

Every other folder's threshold holds on the whole suite (measured, rounded down ≥ threshold):

| Folder | Measured | Threshold |
| --- | --- | --- |
| `proxy.ts` | 98.33 / 100 / 100 / 98.07 | 97 / 100 / 100 / 97 |
| `instrumentation.ts` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `lib/content/**` | 98.53 / 94.40 / 99.25 / 99.49 | 98 / 94 / 99 / 99 |
| `lib/mail/**` | 97.01 / 90.90 / 97.18 / 98.10 | 96 / 90 / 96 / 97 |
| `lib/security/**` | 99.63 / 96.80 / 100 / 100 | 99 / 96 / 100 / 100 |
| `lib/search/**` | 98.48 / 94.25 / 100 / 100 | 98 / 94 / 100 / 100 |
| `lib/*.ts` | 98.68 / 97.51 / 100 / 99.19 | 98 / 97 / 100 / 99 |
| `lib/format.ts` | 100 / 100 / 100 / 100 | 100 / 100 / 100 / 100 |
| `lib/env.ts` | 100 / 98.26 / 100 / 100 | 100 / 98 / 100 / 100 |
| `app/api/**` | 0 / 100 / 0 / 0 | 0 / 100 / 0 / 0 |
| `i18n/**` | 20 / 0 / 0 / 20 | 16 / 0 / 0 / 16 |
| `scripts/*.ts` | 69.35 / 68.18 / 68.43 / 70.91 | 50 / 53 / 45 / 51 |
| `scripts/lib/*.ts` | 92.32 / 83.92 / 98.07 / 96.03 | 85 / 75 / 94 / 92 |
| `scripts/lib/agent/**` | 96.44 / 83.22 / 98.18 / 98.21 | 95 / 80 / 96 / 95 |
| `scripts/lib/digest/**` | 97.92 / 88.10 / 99.68 / 100 | 97 / 87 / 99 / 100 |
| `scripts/lib/serve/**` | 94.75 / 88.23 / 90.32 / 96.69 | 94 / 85 / 88 / 96 |
| `scripts/lib/verify/**` | 65.47 / 58.69 / 53.33 / 69.56 | 65 / 58 / 53 / 69 |
| `components/prototype/enquiry-action.ts` | 96.29 / 100 / 85.71 / 96 | 96 / 100 / 85 / 96 |

## 3. Not verified

- **Windows.**
  - A file really held open by a backup program: the rename refusals are staged in `node:fs/promises`.
  - `npm run test:fetch` with his Python (see question 1).
  - The browser tests' configuration on his computer.
- **Firefox and WebKit:** not run; they do not exist here. `npm run e2e:all` was only listed (1,472 tests in 25 files,
  against 526 for `npm run e2e`).
- **The whole Chrome suite:** not run, as the task said. Two Chrome runs were made: `home.spec.ts` (5 tests) and one
  test of `enquiry.spec.ts`.
- **The downloader against real hosts:** not run (no network). Its tests replace urllib's handlers; the check was
  measured on the 1,109 files on disk.
- **Python other than 3.13:** not run. The code uses the standard library and no syntax newer than Python 3.6.
- **Not run:** `npm run check` as one command, `npm run verify`, `npm run content:check`. No record, page or anything
  they read changed.
- **Two real processes writing the audit log while its rename is refused:** not tested; one process with a refusing
  file area was.

## 4. Choices made on the owner's behalf

1. **Removing old renamed logs costs no line either.** His answer named the rename, but the task's rule is "never lose a
   line because of the cap". An old log that cannot be removed goes at the next rename.
2. **The server's log says so each time a line goes past the size.** That is one line in the server's log per audit line
   while the rename is refused, as the old "could not be written" line was. It is written only once the line is.
3. **Putting back still stops at the file the backup lost.** A publish writes its photographs before its records, so
   that a record never names a missing photograph. The lost file is left as the publish wrote it; going on past it would
   take away photographs that this record may name. The note therefore names the lost file, says the files listed
   before it are left as written too, and says where each can come from.
4. **"The site's last backup"** is the runbook's own phrase. On the server it is step 9's daily backup; on his computer,
   the repository, which tracks `content/` and `public/media`. Files are named by area and path, as the recovery note
   names them, so a photograph reads `media/media/…`, the backup folder's own layout.
5. **The password settings are set on the run's environment too,** not only on Playwright's own server. Otherwise the
   enquiry and preview specs' own servers would still meet the password. This is shown by the enquiry test's run.
6. **The downloader's details.**
   - A target whose extension is none of the five is refused before any request. No line has one today.
   - Extensions are compared without case: `.JPG` names JPEG.
   - An SVG is recognised in UTF-8, with or without a byte order mark, within its first 64 KB, by a root element `svg`.
     A UTF-16 file, or a root written `<svg:svg>`, would be refused; none is on disk.
7. **The downloader test's usual target is now `photo.png`,** matching its usual PNG answer. Before, it saved PNG bytes
   as `.jpg`.
8. **`npm run test:fetch` runs `python3`,** as the task gave it. See question 1.

## 5. Questions for the owner

1. **`npm run test:fetch` on Windows.** `run-fetch.bat` finds Python as `python`, then `py -3`. A python.org install on
   Windows has no `python3` command, so the new script may answer "not recognized" there.
   - A: keep `python3` (Linux, macOS, and Windows with the Microsoft Store's Python).
   - B: find Python the way `run-fetch.bat` does (`python3`, `python`, then `py -3`), through a small launcher.
   - C: on Windows, run `python scraping\_fetch\test_fetch.py` by hand.
   - **Recommendation: B,** since he runs the downloader on Windows.
2. **The browser tests and the mail settings of `.env.local`.** `tests/e2e/english.spec.ts` sends the enquiry form on
   Playwright's own server and expects "nothing was sent". If his `.env.local` holds the mail settings (D-04), every run
   sends a real enquiry ("Test Visitor") to his inbox, and that test fails.
   - A: the tests ignore the mail settings too: `SMTP_HOST` empty, beside the password (sending off).
   - B: keep the mail settings out of `.env.local` on the computer that runs the tests.
   - C: leave it.
   - **Recommendation: A.**
3. **A download line whose target has another extension** (`.gif`, `.avif`; none today).
   - A: refuse it before any request, as built.
   - B: download it unchecked, as before.
   - **Recommendation: A:** a file that cannot be checked is not taken.

## 6. Found outside my task

1. **`english.spec.ts` and the mail settings:** question 2.
2. **`restore()` does not check a backup copy's digest.** `lib/agent-api/apply.ts` writes a copy back as it reads it,
   while `recover.ts` and `planRevert` refuse a copy whose digest is not the one recorded. A damaged copy would be put
   back as it is when a failed publish or a roll back puts files back. It is not one of the two faults, so I left it.
3. **Three documents still say the e2e step runs three engines:**
   - `docs/round-17/launch-list.md`, R-50: "its e2e step runs Playwright's Chromium, Firefox and WebKit";
   - `SITE_PLAN.md` 4.1, a record of the plan;
   - `CLAUDE.md` section 8 (below).
4. **What the review command shows.** The notes' "(npm run agent:review shows this publish)" is old wording that I kept.
   `agent:review` lists a publish's summary line only. The note itself is in `GET /publishes` and in
   `backups/<id>/publish.json`.
5. **The downloader's old logging fault is still there.** After a line that is not JSON, `fetch.py`'s `main()` logs the
   previous line's `url` and `to` (line 223, the Downloads report's finding).
6. **The session's working directory changed by itself.** The environment moved it twice, to `/home/claude/round17` and
   then `/home/claude/wt/english` (the Catalogue track's). Every command of mine named `/home/claude/wt/readiness`, and
   nothing was run in or written to another track's directory. I read the supplier folder in `/home/claude/afoideli-web`
   without writing, as the brief allows.

## CLAUDE.md lines this makes untrue

- Section 8 says: "`e2e` (Playwright on Chromium, Firefox and WebKit against the build)". The new fact: `e2e` runs
  Playwright's two Chromium projects, `chromium` and `controls`, against the build. Firefox and WebKit stay in
  `playwright.config.ts` and run with `npm run e2e:all`, which is no step of the gate (the owner, 2026-11-23: "Chrome
  only is enough").
- Not untrue, but not named: section 8 lists neither `npm run e2e:all` nor `npm run test:fetch`, the downloader's test
  run when it changes and no step of `check`.

## 7. For `DECISIONS.md`

### The publishing API's two faults, the browser tests and the downloader (round 17, wave 9, Server, 2026-11-23)

- **The audit log** (w8b-coverage question 1, "Fix both: write past the cap and retry, …"; `d9723f1`). A full
  `audit.jsonl` that could not be renamed, for any reason but a lost race (on Windows, a backup program holding it at
  16 MB), lost every line until it was let go. Now the line is written past the size, the server's log says "the audit
  log could not be kept to its size", and the next line tries the rename again. An old renamed log that cannot be
  removed goes at the next rename. Once the rename can be made, the log is renamed whole and keeps to its size again.
- **The note when a backup lost a file** (question 2, "… and name the missing file"; `e4ebfa6`). Putting back stops at
  that file, as before. The note of a failed publish or revert, and of a roll back, now names it. It says that the file
  and those listed before it in the record are left as written, and that it can be put back from the site's last
  backup, the others from the backup in the data folder. Every other note reads as before. The tests check the note
  against the files on disk.
- **The browser tests in Chrome only** (w8-gate question 2, "Chrome only is enough"; `4840cf0`). `npm run e2e`, and so
  `npm run check`, runs the projects `chromium` and `controls`. Firefox and WebKit stay in the configuration and run
  with `npm run e2e:all`.
- **The browser tests ignore the password** (w8-gate question 3, "The tests ignore the password, as the site check
  does"; `5b98e7c`). The run's servers start with the site password and the agent API's two keys empty, as verify's
  server does: Playwright's own and every spec's own. With a scratch `.env.local` holding a password and both keys,
  `home.spec.ts` failed 5 of 5 on the old configuration («Authentication required») and passed 5 of 5 through
  `npm run e2e`; one test of `enquiry.spec.ts`, on its own server, failed and then passed.
- **The downloader** (w8-downloads questions 5 and 6).
  - `6e59c67`: a new file whose first bytes are not the format its target's extension names (PNG, JPEG, WebP, SVG,
    PDF) is refused, and written to the results like any other refusal. A target of any other extension is refused
    before any request, and a file on disk is kept as before. All 1,109 files the eight lists have brought down pass.
  - `7aebb18`: `npm run test:fetch` runs its 27 tests, with no network, outside `npm run check`.
- **Measured.** lint and typecheck pass. The whole unit suite with coverage: 399 files, 5,422 tests, exit 0, every
  folder's threshold met. `lib/agent-api/**` went from 99.11 / 95.25 / 98.78 / 100 to 99.18 / 95.40 / 98.78 / 100, and
  `apply.ts` is at 100 on every figure.
- **Not checked.** Windows (a file really held open, his Python), Firefox and WebKit, the whole Chrome suite, the
  downloader against real hosts.
- **CLAUDE.md.** Section 8's "`e2e` (Playwright on Chromium, Firefox and WebKit against the build)" is untrue since this
  wave: the step runs the two Chromium projects.
- **Open.** Three questions: `python3` on Windows for `npm run test:fetch`; the mail settings of `.env.local` in the
  browser tests; refusing a download whose extension is none of the five.
