## Round 23: maintenance, the repository and the owner's folder tidied (2026-12-05)

**The owner's words.** 5 December, 13:27, opening the maintenance chat: "MAINTENANCE - CODE CLEARANCE - COMPACTNESS. This chat will be used for cleaning up, compacting and improving performance, layout, and simplifying the repo and whole code structure (including the file layout of everything locally and on git) without impacting performance and our workflows." 16:06, to the audit's recommendations (project note `maintenance-audit.md`): "We will do all recommended actions once the kronos builder finishes building all of kronos' pages ok?". 18:56, after round 22: "Activate computer use and do all the above". 19:18: "Use chrome btw".

**What the audit found (13:27 to 14:10, nothing changed).** The site's code holds no dead files: 645 of 651 source files are reached from the site or an npm script, 3 only from tests, and no picture on GitHub's `main` was unused. The clutter stood around the code: GitHub 99 commits behind the owner's folder (158 after round 22), seven branches on GitHub of which five were merged, about 310 MB of review captures in his folder, and records every session reads (`docs/DECISIONS.md` at 539 KB, `CLAUDE.md` at 33 KB).

**What changed outside the repository's files.**

- **GitHub has what his folder has.** `push-to-github.bat` was run in his folder at 19:09: `9bfcc3a8..00efd1ae master -> main`, 3,316 objects.
- **Branches.** On GitHub six were deleted through its Branches page, signed in as him in Chrome: `cleanup/records-and-rules` (`5a3dfa63`), `cleanup/truthful-gates` (`988d670b`), `docs/readme-overview` (`9bfcc3a8`), `handoff/developer-ready` (`5893cba1`), `round-17/finalize` (`f72e2489`), all inside `main`, and `experiment/outlet` (`d2701e74`, one commit of its own: the draft plan, which the project note `outlet-experiment.md` keeps). In his folder: `import/2026-11-28-three-collections`, `import/2026-11-29-cielo-fima`, `import/2026-12-05-kronos` and `round-17/finalize`, all inside `main`, and `wip/step-2` (`682b4d7a`, one commit of 2026-10-04) and `round-17/_before-reauthor` (`6568e52c`, 263 commits: the history before the commits took his name). The six `round-17-checkpoint` tags stay.
- **His folder's branch is `main`**, renamed from `master`, following GitHub's `main`.
- **Review leftovers deleted from his folder:** `screenshots/`, `.playwright-mcp/`, `test-results/` and `tsconfig.tsbuildinfo`. All were git-ignored captures and caches of October and November.

**What changed in the repository** (branch `maintenance/compact`, six commits, `5b2c8dd` to `9522da6`, and this entry).

- **The decision log is split** (`5b2c8dd`, `eb44d21`). `docs/DECISIONS.md` is now the index: its title, the Standing section as it was, and one line per entry. The entries stand in `docs/decisions/`, one file per round or wave, numbered in the log's order; no line of any entry was changed (the index and the 25 files in order equal the old file byte for byte). The launch list's references to a part of the log name the file.
- **Round 17's reports** (`e409cd0`, `9522da6`). Of 65 files in `docs/history/round-17/`, the 41 that no test, script, record or living document cites left the working tree (904 KB); `docs/history/README.md` lists them and the command that prints one from git. The 24 that are cited stay.
- **`CLAUDE.md` cut to its rules** (`7935312`), on his instruction of 18:56, and frozen again. The chronicle of what was decided and built when, attributions and statements made twice went; no rule, exception, path, token or number that fixes a rule's meaning did. It is 5% shorter, not the half that was hoped: what remains is rules. `docs/history/round-23/claude-md-cut.md` maps every unit of the old file to the new one. The points where the file differs from the site as built (rounds 19 and 21) are untouched and still await his word.
- **`push-to-github.bat`** (`e222c21`) sends `main` to GitHub's `main`, and no longer names the round 17 branch and tags.

**Checked.**

- The split: proven lossless twice, by the builder's script and by the orchestrator's own count of lines and bytes.
- No file under `app/`, `components/`, `lib/`, `styles/`, `content/`, `public/`, `design-system/`, `scraping/` or `tests/` changed.
- `CLAUDE.md`: every changed sentence read by the orchestrator against the old file; its eight headings and its set of named paths, tokens and commands are the same.
- The gate, `npm run check`, on `7935312`: audit (one low advisory, as on `main`); lint; types; 5,857 unit tests in 430 files, coverage thresholds held; content check, 685 files; the vendored design system against its manifest; build; 636 browser tests passed and 2 skipped, in Chromium; site check 4 of 4 (1,416 pages, 60,934 links). The commits after it change Markdown only.
- Every relative link and named `docs/` path in `README.md`, `CLAUDE.md` and the living documents resolves.

**Not checked.** The new `push-to-github.bat` has not been run. GitHub's own drawing of the index. Firefox, WebKit, real phones.

**Not done, and why.**

- `owner-inputs/` stays in the folder: collected records cite its files by path.
- `product configurators/`, `reference/` and `product-pages-drafts/` were to move beside the repository; no folder outside it could be made from the session. They move once he makes one.
- `design-system/vendor/assets` (18 MB) was not slimmed: `CLAUDE.md`, section 5, has the package never edited and held byte for byte.
- `scripts/clear-image-rights.ts` stays: it has its test and belongs to the photographs' rights.
- The gallery and the parity tests stay: his choice, not yet made.
- `.next/` was left, in case his review site runs from it.

**Open for him.**

- The repository's visibility: the change to private was submitted on GitHub at 19:20 and waits for him to confirm his identity there.
- The installed design skills (`.agents/`, `.claude/`, `.impeccable/`, `PRODUCT.md`, `skills-lock.json`): keep or remove.
- The gallery and the parity tests: keep or remove.
- A folder beside the repository for his own material.
- Whether section 5's rule on the vendored package may change, to drop its 9.6 MB catalogue PDF.
