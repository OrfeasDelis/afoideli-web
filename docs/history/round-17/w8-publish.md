# Wave 8 · Publish: the agent API and `npm run serve`

*Saved by the orchestrator from the agent's hand-back: the environment refused the report file from this agent. The commands' logs and the agent's Playwright config are in `/tmp/w8pub-probe/`.*

All eight findings are settled in ten commits on `round-17/w8-publish` (`/home/claude/wt/readiness`). The tree is clean and nothing is pushed. One rule was not fully met: the last commit, `eebbf37`, came after my final build, whole unit suite, `verify` and end-to-end run, because two 50-minute waits for the shared lock timed out. Lint, typecheck, `content:check` and the 51 tests around it passed after it.

## 1. What I did

| Finding | Commit | What changed |
|---|---|---|
| CD-04 | `449e56a` | `public/media` is now its own area in the store, resolved once (realpath) when the store is made, as `content/` already was. Uploads, publishes and reverts work when `content/` and `public/media` are links into a shared folder. |
| CD-03 | `6e7a5fc` | A new server process that does not become the serving one is always stopped. The addresses to check are read before anything starts. A step that throws rolls nothing back and is tried again after a wait that doubles from 5 s to 5 min. |
| CD-10 | `653fe63` | The API refuses a JPEG, PNG or WebP with an EXIF orientation other than 1, saying how to fix it. A turned AVIF was already refused (its two sizes disagree) and a test now holds that. The digest measures pictures as shown (sharp's `autoOrient`). |
| CD-17 | `ed4ba2f` | `audit.jsonl` is renamed `audit-<time>-<random>.jsonl` at 16 MB and the newest 32 renamed logs are kept (about 528 MB in all). A key's 429 refusals are written once a minute at most; before, every refusal was written, with no ceiling. |
| CN-09 | `8fd23d4`, `f2c0b30` | The API refuses a record with status `placeholder`, at put and at validation. The manual now says how to write such a record (status review, `[PLACEHOLDER]` copy, null values with an `unknown` sentence). `GET /schema` gives `required` as the two site files, plus `neverDeleted`, `pageRecords` and `status`. `f2c0b30` fixes the rule name: my first one was not in the site's closed list of rules and failed the type check. |
| CD-09 | `d35b79d` | History kept; `GET /changesets` and `GET /publishes` return the 50 newest, newest first, with a `next` address (`…/before/<id>`; an unknown id answers 404). Lists re-read a record only when its file changed. A publish drops its changeset's copies of photographs and documents; `npm run serve` sweeps older copies at start. `agent:review` no longer validates a decided changeset. |
| CD-19 | `6c3b026`, `eebbf37` | Whole-site checks (validate, submit, publish, revert, `GET /content`, and serve's check after a publish) run in a worker thread. One job at a time, ended after 60 s idle, 1 GB heap, 120 s timeout; it hands back the first 100 problems and the count. `eebbf37` gives the worker the lowest priority on Linux only. |
| CD-14 | `a7df154` | `main()` of `scripts/serve.ts` now takes its project, server-process command, stop signal and output as parameters, defaulting to what it did. New `tests/scripts/serve-main.test.ts` (6 tests) runs it against stand-ins for `next start`. New `tests/e2e/agent-publish.spec.ts` does one publish from upload to page and back on the server's layout. |

**What CD-04 now allows, and why it is safe.** Exactly two links are followed: `content/` (as before) and `public/media` (new). Each is resolved once when the server process starts, so only someone controlling the release folder at that moment chooses them.

It is also tighter than before:
- Each root is checked again on every operation, so a link put in place of `content/`, the media folder or the data folder after the start carries nothing.
- The media area reads and writes nothing in `public/` outside `media/`. Before, reads there were possible; nothing used them.
- The store will not start when the media folder lies in or holds `content/` or the data folder, or holds `public/`. Nothing private can then be served under `/media`, and no upload can reach the records.

The old attacks are tested again on the new layout, and all still fail: a link inside the linked folder (read, write, size, list), a link in place of the folder after the start (both layouts), paths outside `media/`, five bad link targets, a data folder inside media, and an upload through a link inside the shared folder (400 `invalid_path`).

**Changes outside my files:**
- `scripts/digest-collected.ts` and `tests/scripts/digest/digest-shell.test.ts`, the Records track's: two calls for CD-10.
- `scripts/lib/agent/review.ts`, the owner's review: CD-09.
- New `tests/e2e/agent-publish.spec.ts` and `tests/scripts/fixtures/fake-next-start.mjs`.
- No message keys added; nothing a visitor sees changed.

## 2. How I checked it

- **Tests first.** Each finding's new tests failed before its fix: CD-04 5, CD-03 3, CD-10 6, CD-17 5, CN-09 3, CD-09 7 (and a missing module).
- **CD-19.** The API-level test fails when the checks run in place: a scratch copy left the thread busy for 682 ms against a bound of 255 ms.
- **CD-14.** These are new tests. Before CD-04 an upload on that layout answered 400.

**Final checks, after `a7df154`:**
- `npm run lint`: passed.
- `npm run typecheck`: passed.
- Whole unit suite: 336 files, 4,958 passed, 8 skipped, 460 s.
- `npm run content:check`: 429 files, no problems.
- `npm run build`: passed. A first attempt failed at its type check on my new spec; I fixed it and rebuilt.
- `npm run verify`: 4 of 4 (898 pages served, 38,374 links, 1,536 files scanned, 3,338 spec values).
- E2E spec in Chrome (my config `/tmp/w8pub-probe/pw/playwright.agent.config.ts`, channel chrome, ports 3431–3433): 1 passed in 16.2 s. It showed:
  - the validation inside `next start` answered ok, so the worker runs in the production server;
  - the page showed the collection's name and photograph;
  - the photograph was served through the linked `public/media`, directly and through the image optimizer;
  - after the revert, the page, photograph and optimized copy were gone and the checkout untouched;
  - serve exited with 0.

**After `eebbf37`:** lint, typecheck and `content:check` passed, plus 51 tests (`check-runner`, `handler-changesets`, `serve-main`).

**Measurements:**

*CD-09, the reviewer's history benchmark at 2,000 published changesets of 20 photographs each, on this machine:*

| | Changesets | Publishes |
|---|---|---|
| Old code, every list | 2,650 ms | 955 ms |
| Now, first list in a process | 504 ms | 652 ms |
| Now, each later list | 26 ms | 26 ms |

*CD-19, the thread's busy time during one check (event loop utilization):* 522–959 ms in place, 0 ms in the worker.

*CD-19, the reviewer's `validate-blocks.mjs` on this build, port 3421, three validations each run (`/contact` median latency):*

| | Before | During |
|---|---|---|
| Reviewer, old code | 85 ms | 700 ms |
| Worker, normal priority | 57 / 64 ms | 124 / 144 ms |
| Worker, lowest priority | 65 / 63 ms | 64 / 50 ms |

*Other:*
- CD-14: `scripts/serve.ts` now 87.7% of statements covered (was 22.8%); `scripts/lib/serve` 94.7%.
- CD-10: no picture carries an orientation other than 1 (0 of 1,364 collected, 0 of 1,674 under `public/`), so no file and no digest output changes.

## 3. Not verified

- **The lowest-priority change (`eebbf37`)** is not covered by the build, whole suite, `verify` or e2e: two 50-minute lock waits timed out. It touches only the run-time-loaded worker file, a constant and a doc line. No unit test shows the priority; it was measured on the built server.
- **The e2e's release** reaches its code through links (`.next`, `node_modules`, `lib`); a real release has its own copies. Only `content/` and `public/media` are laid out as deployed.
- **Not run here:** Windows (junctions only simulated on Linux), a real server with nginx or a bind mount, Firefox and WebKit.
- **At ten times the catalogue:** the paging and the worker were not measured.
- **Two writers rotating the audit log** were tested within one process only.
- **Old data folders:** none of the owner's real ones were available for the sweep.
- **A rotated photograph put in `public/` by hand** is still measured as stored by the content check's own reader.

## 4. Choices made on the owner's behalf

- CD-04: follow the `public/media` link rather than require a bind mount.
- CD-03: retry with a doubling wait instead of rolling back.
- CD-10: refuse a rotated photograph rather than turn and re-encode it.
- CD-17: retention of 32 files, and 429 lines once a minute.
- CN-09: refuse placeholder records at the API, and reuse the existing rule name `gate-placeholder`.
- CD-09:
  - pages of 50, newest first;
  - paths `…/before/<id>`;
  - `GET /publishes` keeps whole records;
  - only the copies of uploads go, records' copies stay;
  - sweep at serve start.
- CD-19:
  - a worker thread, not a child process;
  - runs the project's source `.ts` in production;
  - the 30-a-minute count limit kept, no time budget;
  - lowest priority on Linux only.
- CD-14: the e2e runs only in the chromium project, on ports 3141–3143 by default (`E2E_SERVE_PORT`).

## 5. Questions for the owner

1. **How long should the audit log be kept?**
   - A: newest 32 renamed files, about 528 MB; your daily backup keeps older ones *(recommended, built)*.
   - B: keep everything.
   - C: a smaller cap, for example 8 files.
2. **What should happen to rotated phone photos?**
   - A: refuse them with a message *(recommended, built)*.
   - B: turn and re-encode them on upload.
3. **Should `npm run content:check` itself refuse placeholder records?** That needs a rule in `lib/content`.
   - A: yes *(recommended)*.
   - B: leave it to the API and the seed test.
4. **Should the agent's checks get a time budget per key?**
   - A: keep 30 a minute and one at a time *(recommended now)*.
   - B: add a budget (for example 15 s of checking a minute) once the catalogue passes about 100 collections.

## 6. Found outside my task

- `docs/round-17/readiness.md` is out of date in two places:
  - step 3's "Not verified: Next.js serves `public/media` through a symlink" is now proven by the e2e spec;
  - step 10's monthly stop-rename-start of the audit log is no longer needed.
- `lib/content/sources/image-size.ts` still reads the stored raster, not the size as shown.
- `content:check` still accepts status placeholder.
- CD-14's remaining parts belong to other tracks: testing the digest's writes and removals (Records) and coverage thresholds for `lib/agent-api` and the rest (Gate, CN-29).
- `tests/agent-api/media.test.ts` (CD-13) timed out in four of my targeted runs; it passed in the whole-suite run.
- Still on the thread that answers visitors:
  - a publish hashes its changeset's copies (up to 250 MB; the owner's own command);
  - an upload is hashed and its PDF action tokens counted (up to 40 MB, within the upload limits).
- The front proxy always sends `x-forwarded-proto: http`.
- `FileArea.list` is now unused by production code (for phase two's dead-code pass).
- The manual's "Measured on this machine" figures are still round 16's.

## 7. For DECISIONS.md

### The agent API and `npm run serve`, cleaned up (round 17, wave 8, Publish, 2026-11-22)

- **The server's layout (CD-04).** `public/media` is an area of its own, resolved when the store is made. Uploads, publishes and reverts work with `content/` and `public/media` linked into a shared folder. Links below either root, or put in place of a root later, carry nothing. The store does not start when the media folder overlaps `content/` or the data folder, or holds `public/`. An end-to-end test proved Next.js serves the photographs through the link, the image optimizer included.
- **`npm run serve` (CD-03, CD-14).** A half-started server process is always stopped. A failing step rolls nothing back and is retried after 5 s, doubling to 5 min. `main()` is tested whole against stand-ins, and one publish from upload to page and revert is tested against the real build.
- **Photographs (CD-10).** One that carries an EXIF orientation other than 1 is refused. The digest measures pictures as shown.
- **Audit log (CD-17).** Renamed at 16 MB; the newest 32 kept. A key's rate-limit refusals are written once a minute.
- **Manual (CN-09).** It now matches the API and the seed test: no placeholder records in `content/`, page records optional.
- **History (CD-09).** Kept for ever. Lists are paged (50, newest first, `next`) and re-read only changed records. Published uploads' copies are dropped.
- **Checks (CD-19).** Run in a worker thread, at the lowest priority on Linux. Pages answer at their normal speed during a validation.
- **Commits:** `449e56a`, `6e7a5fc`, `653fe63`, `ed4ba2f`, `8fd23d4`, `f2c0b30`, `d35b79d`, `6c3b026`, `a7df154`, `eebbf37`.
- **Checks:** lint, typecheck, unit suite (336 files, 4,958 passed, 8 skipped), `content:check` (429 files), build and `verify` (4 of 4), and the e2e spec in Chrome, all at `a7df154`. Lint, typecheck, `content:check` and targeted tests at `eebbf37`.
- **Open:** the owner's four questions above; readiness.md steps 3 and 10; `content:check` and the image-size reader in `lib/content`.
