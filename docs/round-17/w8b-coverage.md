# Wave 8, phase two · Coverage: the agent API's tests after the Publish merge

Branch `round-17/w8b-coverage` in `/home/claude/wt/readiness`, from `4f46dff`. 11 commits, nothing pushed, tree clean. No server started, no build made, no `.next/cache` left.

**Result.** `lib/agent-api/**` on the whole suite went from 92.95 / 85.45 / 92.43 / 95.35 (statements, branches, functions, lines) to **99.11 / 95.25 / 98.78 / 100**. Its thresholds are now **99 / 95 / 98 / 100** (were 94 / 87 / 94 / 97). `npm run test:coverage` exits 0 with every folder's threshold met. `check-worker.ts` is measured in-process, so nothing is left out of the measure. No production code changed.

## 1. What I did

| Commit | What it adds |
| --- | --- |
| `2eb1d6a` | Recovery: the tests' replaced record is put again; a crash between two files, a lost or damaged backup, an unreadable file, and the changeset published again afterwards. |
| `ad65241` | The lock: a lock file left empty or cut off, one that cannot be read, a data folder that is gone, a lock taken from a running change, a lock that cannot be let go, a full disk as the lock is written. |
| `747d50c` | The store: public/media kept to in every operation, a damaged data folder told from an empty one, a removed data folder made again, no temporary file left by a failed write, a rename retried while Windows holds the file. |
| `20059a2` | Publishing: a file that moves between plan and backup, the note when putting files back fails after a failed write or check, a publish that stands when its copies cannot be dropped, `not_found`. Revert: a lost or damaged backup, a photograph a later record still names. Roll back that cannot put back. The publish records' ids, damage and order. |
| `c9d23b2` | The audit log written on after another writer renamed it, any other failed rename reported, a change answered when its audit line cannot be written, 503 `busy` while another process holds the lock. |
| `0d99d7c` | Bodies: read by their declared length, longer than declared (even when the stream cannot be cancelled), cut off, broken off; a Content-Type of parameters only; an upload cut off in transfer. |
| `bdc2f45` | AVIF boxes: size 0 and 64-bit sizes accepted; trailing bytes, a box smaller than its header, a 64-bit size cut off or past 4 GB refused. A PDF token at the very end of the bytes. |
| `72928b6` | `index.ts` and `config.ts`: the API made once per process from the environment, off with no digest, 500 naming nothing for a bad digest or a data folder inside content/. |
| `7174ee4` | `check-worker.ts` run on the test's thread; the runner with a worker that throws, a stray message, a worker that fails while idle. |
| `31f2e93` | The API: a page of publishes after an unknown one, a submitted changeset validated again, a damaged upload copy named, a stray content file listed. |
| `690f95d` | `vitest.config.ts`: the `lib/agent-api/**` threshold at 99 / 95 / 98 / 100, with a note of when and how it was measured. |

New files: `tests/agent-api/check-worker.test.ts`, `config.test.ts`, `index.test.ts`, `disk-faults.test.ts`, `publish-record.test.ts`, and the helper `waits.ts`. Every other change is an addition to an existing test file of `tests/agent-api/`. The suite went from 384 files and 5,266 tests to 389 files and 5,341 tests.

### The real fault found (in a test)

Since CN-09 (Publish track), the API refuses records with status `placeholder`, and the review fixture's records have that status. `recover.test.ts` put `moodboard/story-2.json` straight from the fixture and never checked the reply. The put answered 422 `gate-placeholder`, so the publish never replaced that file.

Its test "puts back every file of a publish left applying, from its backup" therefore passed without putting anything back from a backup. That is why `recover.ts` lines 26 to 29 counted as never run.

`2eb1d6a` puts the record in review, as `publish.test.ts` and `revert.test.ts` already did. It also makes the helper fail on any refused step: with the old put, all 8 tests now fail, naming the 422.

The same commit simulates a crash more faithfully. The old simulation left the changeset published and the publish marker moved on, which a crash in the middle of a publish does not do.

No production fault was shown by a test. Two candidates are in questions 1 and 2.

### `check-worker.ts`

Its logic can be exercised in-process, and it now is. The test loads the worker module itself, with two module boundaries replaced:
- `node:worker_threads`: a stand-in port that hands the module jobs and takes its replies, plus the worker data (a temporary project);
- `node:os`: `setPriority` is watched.

The whole file is measured this way, its top-level wiring included (100 / 90 / 100 / 100). So no exclusion was needed: `vitest.config.ts` has none, and `tests/vitest/gate.test.ts` is unchanged (it still holds that every server-side file lies under a threshold). `check-runner.test.ts` still runs the real worker thread.

### Each file, whole suite, before (`4f46dff`) and after

| File | Before | After |
| --- | --- | --- |
| `actions/changesets.ts` | 100 / 73.68 / 100 / 100 | 100 / 78.94 / 100 / 100 |
| `apply.ts` | 87.5 / 83.33 / 100 / 89.65 | 96.87 / 91.66 / 100 / 100 |
| `audit.ts` | 87.5 / 68.75 / 92.3 / 88 | 100 / 100 / 100 / 100 |
| `body.ts` | 94.44 / 85.71 / 91.66 / 98.27 | 100 / 100 / 100 / 100 |
| `check-runner.ts` | 92.94 / 84 / 89.65 / 95.77 | 100 / 92 / 100 / 100 |
| `check-worker.ts` | 0 / 0 / 0 / 0 | 100 / 90 / 100 / 100 |
| `checks.ts` | 100 / 86.66 / 100 / 100 | 100 / 100 / 100 / 100 |
| `config.ts` | 40 / 16.66 / 50 / 50 | 100 / 100 / 100 / 100 |
| `handler.ts` | 97.95 / 98.52 / 92.85 / 100 | 100 / 100 / 100 / 100 |
| `index.ts` | 38.88 / 66.66 / 50 / 41.17 | 100 / 100 / 100 / 100 |
| `media.ts` | 95.65 / 82.05 / 100 / 100 | 100 / 94.87 / 100 / 100 |
| `paging.ts` | 100 / 92.3 / 100 / 100 | 100 / 100 / 100 / 100 |
| `pdf-actions.ts` | 95.83 / 85.71 / 100 / 100 | 100 / 92.85 / 100 / 100 |
| `plan.ts` | 96.49 / 88.23 / 100 / 100 | 98.24 / 94.11 / 100 / 100 |
| `publish-record.ts` | 89.65 / 73.68 / 100 / 100 | 100 / 100 / 100 / 100 |
| `publish.ts` | 94 / 82.97 / 85 / 100 | 99 / 91.48 / 100 / 100 |
| `recover.ts` | 80 / 60 / 85.71 / 85.18 | 100 / 95 / 100 / 100 |
| `store/fs-store.ts` | 91.93 / 72.22 / 88.88 / 92.45 | 100 / 94.44 / 100 / 100 |
| `store/lock.ts` | 85 / 84.74 / 73.07 / 92.55 | 93.33 / 93.22 / 80.76 / 100 |
| `store/safe-path.ts` | 88.88 / 82.6 / 100 / 96.55 | 97.22 / 95.65 / 100 / 100 |
| `validation.ts` | 95 / 90 / 100 / 100 | 100 / 100 / 100 / 100 |

The other 22 files are unchanged (most were already at 100 on every figure). Folder totals: statements 1464 → 1561 of 1575, branches 793 → 884 of 928, functions 379 → 405 of 410, lines 1232 → 1292 of 1292.

### What the new tests hold

- **Recovery.**
  - A publish that ended between two files: the photograph it wrote goes, and the records it had not reached are left as they were.
  - A replaced file is put back from its backup.
  - A replaced file whose backup is lost or damaged is left as the publish left it, and named in the note; the other files are still put back.
  - A file that cannot be read is left and named.
  - The changeset stays submitted, and publishing it afterwards lands every file.
- **The lock.**
  - A lock file left empty or cut off makes a change wait while it is fresh, and is broken once it is stale.
  - An unreadable lock file counts as busy, never as an error.
  - A data folder that is gone fails at once with ENOENT, rather than waiting 15 s as if busy.
  - A change whose lock was taken from it runs to its end, and its failed refreshes stay quiet. Without that `.catch`, the server process would meet an unhandled rejection: shown by a scratch edit, then restored.
  - A lock that cannot be read when let go is tried three times, and the change's result stands.
  - A full disk as the lock is written leaves no lock behind.
- **The store.**
  - `public/media` is kept to in append, rename, children, stamps and list, as it already was in read and write.
  - A folder where a file should be, or a file where a folder should be, is an error, never "nothing there".
  - A data folder removed while the server runs reads as empty and is made again by the next change.
  - A write that cannot be renamed into place leaves no temporary file.
  - A rename refused as busy (EBUSY, EPERM, EACCES, as Windows does) is tried again up to five times; any other refusal is not retried.
- **Publishing.**
  - A file written by someone else between the plan and the backup: `changed_since`, nothing changed, the changeset stays submitted.
  - A failed write, or a failed check, followed by a failed put-back: the record is failed, its note says the backup holds the files, and the backup does hold them.
  - A publish stands when its copies of the uploads cannot be dropped.
  - Publishing a changeset there is none of answers `not_found`.
- **Revert and roll back.**
  - A revert is refused when its backup lost or damaged a file.
  - A revert is refused when it would take away a photograph a later record still names (rule-4).
  - A roll back that cannot put a file back is recorded, the changeset still rejected.
- **The publish records.** An id of any other form never becomes a path. A damaged record is reported, read alone or listed. Publishes made in the same millisecond are listed by sequence, then by id.
- **The audit log.**
  - A writer that finds the full log renamed by another writes on, and no line is lost; this is now deterministic, which the existing concurrency test never was.
  - Any other failed rename is reported to the caller.
  - A request whose audit line cannot be written is still answered, and the server's log says so.
- **Busy.** A change answers 503 `busy` with `Retry-After: 5` while another live process holds the data folder's lock longer than a change waits.
- **Bodies.**
  - A body is read by its declared length, the production path, which no test sent before.
  - A body longer than its Content-Length is refused at once (400), even when its stream cannot be cancelled.
  - A body cut off before its declared length gives only what came, never one padded with zeros; an upload so cut is refused as incomplete (422).
  - A broken stream fails with its own error.
- **AVIF.** A last box of size 0 or with a 64-bit size is accepted and measured. Bytes after the last box, a box smaller than its header, a 64-bit size cut off, and a 64-bit size past 4 GB are refused as incomplete.
- **`index.ts`.**
  - With no digest set, every `/api` request answers the bare 404 and no data folder is made.
  - With digests set, the API is made at the first request over the project's folders, and kept for the process: a setting changed later counts only after a restart.
  - A key pasted where its digest belongs answers 500 naming nothing; the log names `AGENT_API_KEY_SHA256` and never the value.
  - A data folder inside content/ answers 500, and the log says why.
- **`config.ts`.** Off with no digest. The default data folder is `.agent-data` in the project, which `.gitignore` holds; `AGENT_DATA_DIR` is relative to the project, or absolute.
- **The worker.**
  - It answers each kind of job as the checks in place answer it.
  - It hands back the first 100 problems with the count of all.
  - A failing job is answered with its message, and the next job is still answered.
  - Its priority is lowered on Linux, a refusal of that changes nothing, and elsewhere the call is not made.
  - It refuses to run outside a worker thread.
- **The runner.** A worker that throws: its job is rejected and the next job gets a fresh worker. A message that answers no job is passed over. A worker that fails while idle is forgotten, never an error of the process.
- **The API.**
  - `GET /publishes/before/<unknown>` answers 404.
  - Validating a submitted changeset checks it against the site as it is now, and leaves it as submitted.
  - A damaged copy of an upload is named (rule `file`).
  - The content list shows a stray file with no kind, and a record without a slug or status with nulls.

### What stays unmeasured, and why

14 statements, 44 branch arms and 5 functions are unmeasured; no line is.

- **Races between two processes**, which no test can stage without a new seam in production code:
  - `lock.ts` 73 (the lock gone between create and read), 104 and 105 (the lock gone or changed while it is broken);
  - `record-index.ts` 32 (a record gone between its stamp and its read);
  - `recover.ts` 53;
  - `publish.ts` 189;
  - `check-runner.ts` 80 and 109 (a worker replaced or closed while its message is on its way);
  - `fs-store.ts` 115, 137 and 151 (an `lstat` that fails other than ENOENT just after the path check's own `lstat` passed);
  - `plan.ts` 35 (a copy damaged between validation and plan, both under the lock).
- **`.catch` callbacks of calls that cannot fail here** (4 of the 5 functions): `lock.ts` 98, 99, 109, 126 (`rm` with `force`; a `stat` of a breaker that vanished).
- **Dead code** (the 5th function): `lock.ts` 194, `before.catch(() => undefined)`. The queue holds only promises that never reject.
- **Fallbacks no input reaches:**
  - `?? ""` in `actions/context.ts` (routes that read an id always have one);
  - `actions/changesets.ts` 64 (a validation is always set there);
  - `changeset-model.ts` 165 and 244;
  - `decode.ts` 40, 46, 58;
  - `media.ts` 46 (a WebP is at least 12 bytes once sniffed) and `pdf-actions.ts` 28;
  - `records.ts` 32 and `check-worker.ts` 49 (only `Error`s are thrown there);
  - `code()` of a non-object in `fs-store.ts` and `lock.ts`;
  - `publish.ts` 185.
- **States the API cannot produce:**
  - `changeset-model.ts` 243;
  - `publish.ts` 197 and 201's other arm;
  - `safe-path.ts` 55 (only a root of "/" could reach it);
  - `plan.ts` 98 (rule-4 asks a missing photograph's size first and stops there).
- **Left out on purpose:** `apply.ts` 33, a put-back whose backup lost a file. It is reachable, but the note it then leaves is untrue (question 2), and a test would set that note in stone.

### Thresholds set

`lib/agent-api/**`: statements 99, branches 95, functions 98, lines 100. Each is the whole-suite figure rounded down, and none is below 94 / 87 / 94 / 97. No other entry was touched.

## 2. How I checked it

- **Five runs.** Each new or changed test file was run 5 times in a row. All passed 5 of 5. Each new test takes 2 to 240 ms. There are no fixed ports and no sleeps over 12 ms in the tests; the production code's own waits (rename retries, the lock's release) run under faked `setTimeout` (`tests/agent-api/waits.ts`). `/tmp/agent-*` was empty after every run, and `git status` was clean after the runs that load the project's folders.
- **Tests first.** These are tests of code that already works, so each was run with coverage to see that it reaches the code it names. Two were also shown to fail without what they hold:
  - the recovery scenario with the old put (8 of 8 fail);
  - the lock refresh without its `.catch` (unhandled rejections).
- **Stable figures.** Three targeted runs (47 files, 705 tests, about 45 s each) gave identical per-file covered counts, and the whole suite gave the same. The figures do not depend on timing.
- **Last checks, on the tree of the last commit:**
  - `npm run lint`: pass.
  - `npm run typecheck`: pass.
  - `flock -w 3000 /tmp/r17-heavy.lock npm run test:coverage`: exit 0. 389 files, 5,341 tests, 716 s under load 3 to 8. No threshold error.
- **Every folder's threshold holds** (whole suite, measured / threshold):
  - `proxy.ts` 98.33 / 100 / 100 / 98.08 ≥ 97 / 100 / 100 / 97
  - `instrumentation.ts` 100 on every figure ≥ 100
  - `lib/content/**` 98.45 / 94.39 / 99.07 / 99.40 ≥ 98 / 94 / 99 / 99
  - `lib/mail/**` 96.83 / 90.91 / 96.50 / 97.87 ≥ 96 / 90 / 96 / 97
  - `lib/security/**` 99.64 / 96.81 / 100 / 100 ≥ 99 / 96 / 100 / 100
  - `lib/search/**` 98.48 / 94.25 / 100 / 100 ≥ 98 / 94 / 100 / 100
  - `lib/*.ts` 98.68 / 97.52 / 100 / 99.19 ≥ 98 / 97 / 100 / 99
  - `lib/env.ts` 100 / 98.26 / 100 / 100 ≥ 100 / 98 / 100 / 100
  - `lib/format.ts` 100 on every figure ≥ 100
  - `app/api/**` 0 / 100 / 0 / 0 ≥ 0 / 100 / 0 / 0
  - `i18n/**` 16.67 / 0 / 0 / 16.67 ≥ 16 / 0 / 0 / 16
  - `scripts/*.ts` 68.89 / 67.78 / 67.69 / 70.57 ≥ 50 / 53 / 45 / 51
  - `scripts/lib/*.ts` 85.14 / 75 / 94.44 / 92.44 ≥ 85 / 75 / 94 / 92
  - `scripts/lib/agent/**` 96.45 / 83.23 / 98.18 / 98.21 ≥ 95 / 80 / 96 / 95
  - `scripts/lib/digest/**` 97.92 / 87.81 / 99.67 / 100 ≥ 97 / 87 / 99 / 100
  - `scripts/lib/scraped/**` 100 on every figure ≥ 95 / 83 / 98 / 99
  - `scripts/lib/serve/**` 94.76 / 88.24 / 90.32 / 96.69 ≥ 94 / 85 / 88 / 96
  - `scripts/lib/verify/**` 65.48 / 58.70 / 53.33 / 69.57 ≥ 65 / 58 / 53 / 69
  - `components/prototype/enquiry-action.ts` 96.30 / 100 / 85.71 / 96 ≥ 96 / 100 / 85 / 96
- **Where the figures are.** The whole run's per-file figures are in `/home/claude/wt/readiness/coverage/coverage-summary.json` (git-ignored); its log is in `/tmp/w8b-cov/full.log`.
- **No page looked at.** Nothing a visitor sees changed.

## 3. Not verified

- **The checks' worker memory limit (`CHECK_MEMORY_MB`, 1 GB) is not tested.** A scratch run outside the repository started a worker with `resourceLimits.maxOldGenerationSizeMb: 16` that allocated arrays of a million elements in a loop. It was not stopped at its limit: it grew to 4.7 GB until the system's memory guard ended the process.
  - The guard was confined to my own process group, and the other agents' processes were unharmed.
  - So the manual's "is given at most 1 GB" is unverified for large allocations, and I did not try again on a shared machine. It needs an isolated machine.
- **Windows.** The rename retries are made with a stand-in for `node:fs/promises`, not a file really held open.
- **Two real processes.** Contention for the lock is staged as the existing tests stage it: lock files carrying the test runner's parent pid (alive) or an unused pid (gone).
- **A real crash.** It is simulated as before: a real publish, then the data folder put back as an ended process leaves it. No process was killed mid-publish.
- **Not run:** `npm run check` as one command, the build, `verify`, and the e2e suite (not asked of this task; no page changed).

## 4. Choices made on the owner's behalf

1. **`check-worker.ts` measured in-process.** Its port and the priority call are replaced at the module boundary in the test. I chose this over leaving it out of the measure or adding a seam to production code.
2. **The lines threshold is at 100**, as the rule gives (100 rounded down), so there is no slack. Four runs gave the same figure. A later untested line in `lib/agent-api` fails the gate until it is tested or the reason is recorded.
3. **Faults injected only at boundaries the code already has:**
   - the file system: temporary folders, and `node:fs/promises` replaced in one test file for a full disk and a held rename;
   - the clock: faked `setTimeout` with real I/O;
   - the environment: `vi.stubEnv`, with `process.cwd` and `process.platform` swapped for one call;
   - the services a publish is given: its records, checks and changesets, beside the store wrapping `publish.test.ts` already used.
4. **The memory limit was not tested** on the shared machine (section 3).
5. **The recovery tests' crash is more faithful.** The changeset is put back as submitted with its copies, and the marker is removed.

## 5. Questions for the owner

1. **An audit line when the full log cannot be renamed for a reason other than a lost race.** Today the line is not written, and the server's log says "the audit log could not be written", without the line. On Windows, a backup program that holds `audit.jsonl` open when it reaches 16 MB would lose every line until it lets go (each line first tries the rename five times).
   - A: as now.
   - B: write the line to the full log anyway, past 16 MB, and try the rename again at the next line *(recommended: no line is lost; the log passes its size only while the rename fails)*.
   - C: write lines to a second file until the rename works.
2. **The note when a backup itself lost a file.** A put-back that fails because the backup misses a file still leaves the note "the backup in the data folder holds them", which is untrue in that one case (`apply.ts` 33).
   - A: name the missing file in the note *(recommended; a few lines)*.
   - B: leave it.
3. **The lines threshold of `lib/agent-api` at 100.**
   - A: keep it *(recommended: the Gate's rule)*.
   - B: 99, leaving room for one defensive line.

## 6. Found outside my task

1. **The data folder is made before it is refused.** `createFsStore` makes the data folder, then refuses it. A wrong `AGENT_DATA_DIR` such as `content/.agent-data` leaves an empty folder there (hidden, so the reader skips it), and `public/data` would leave an empty `public/data`. Visitors are not affected (`lib/agent-api/store/fs-store.ts`).
2. **The worker's memory limit** (section 3).
3. **A 64-bit box in an AVIF.** `lib/content/sources/image-size.ts` stops at a box with a 64-bit size, which the upload check accepts. An AVIF with such a box before `meta` is therefore refused as "pixel size cannot be read": refused, never wrongly accepted. Encoders write `meta` first.
4. **Dead code.** `lib/agent-api/store/lock.ts` line 194's callback can never run; it is harmless (for the dead-code pass).
5. **The gate log's one failure.** In `/home/claude/round17/logs/w8g-unit.log` it was `push-to-github.bat`'s CRLF check (`tests/scripts/local-server.test.ts`). It passes on this branch, so it belongs to the `integrate` checkout.
6. **Thresholds that could rise.** Their owners could raise these, which now measure above their thresholds: `scripts/*.ts` (68.89 / 67.78 / 67.69 / 70.57 against 50 / 53 / 45 / 51), `scripts/lib/agent`, `scripts/lib/scraped`, `scripts/lib/serve` and `lib/security`.
7. **`lib/content/**` fell with the merges.** It is at 98.45 / 94.39 / 99.07 / 99.40, from the Gate's 98.61 / 94.56 / 99.17 / 99.55. It still holds its 98 / 94 / 99 / 99, but functions has 0.07 left.

## 7. For DECISIONS.md

### The agent API's tests after the Publish merge (round 17, wave 8, phase two, Coverage, 2026-11-23)

- **Why.** The gate's coverage step failed on the merged tree. `lib/agent-api/**` measured 92.95 / 85.45 / 92.43 / 95.35 against its 94 / 87 / 94 / 97, measured before the Publish track's code arrived. The Gate's rule, which the owner accepted: a merge that lowers a folder adds tests or records why.
- **What changed.** Tests, and the folder's threshold. No production code changed.
  - Recovery (`2eb1d6a`). A test had passed vacuously since CN-09: its replaced record was refused as a placeholder and the reply never checked. The scenario now holds a crash between two files, a lost or damaged backup, an unreadable file, and a publish again afterwards.
  - The lock (`ad65241`) and the store (`747d50c`): half-written, unreadable and lost locks; a full disk; a damaged or removed data folder; `public/media` in every operation; a rename retried while Windows holds the file.
  - Publishing, reverting and rolling back with a file moving or the disk failing under them, and the publish records' ids, damage and order (`20059a2`).
  - The audit log's rotation races and failures, and a change answered `busy` while another process holds the lock (`c9d23b2`).
  - Bodies by declared length, longer, cut off and broken off (`0d99d7c`). AVIF box sizes and a PDF token at the end (`bdc2f45`).
  - The API made once per process from the environment, off, or 500 for a bad setting (`72928b6`).
  - The checks' worker run on the test's thread so that it is measured, and the runner's failures (`7174ee4`). Four API answers (`31f2e93`).
  - The threshold: 99 / 95 / 98 / 100 (`690f95d`).
- **Measured.** The whole suite: 389 files, 5,341 tests, exit 0, every folder's threshold met. `lib/agent-api/**` is at 99.11 / 95.25 / 98.78 / 100, the same in four runs. What stays unmeasured is races between processes, callbacks of calls that cannot fail, one dead callback, fallbacks no input reaches, and one put-back left out on purpose (question 2).
- **Not checked.**
  - The worker's 1 GB memory limit: a scratch worker with a 16 MB limit grew to 4.7 GB without being stopped.
  - Windows.
  - Real concurrent processes and a real crash.
  - `npm run check` whole.
- **Open.**
  - The owner's three questions: the audit line lost while the full log cannot be renamed, the note when a backup lost a file, and the lines threshold at 100.
  - The memory limit, on an isolated machine.
