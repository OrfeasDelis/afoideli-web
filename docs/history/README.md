# History

The record of how the site was planned and built, kept as it was written. Nothing here is a rule: the rules are in
[`CLAUDE.md`](../../CLAUDE.md) and the decisions in [`DECISIONS.md`](../DECISIONS.md).

| Path | What it holds |
| --- | --- |
| [`SITE_PLAN.md`](SITE_PLAN.md) | The first plan: sitemap and addresses, record schemas, components, the build checklist. |
| [`AFOI-DELI-First-Iteration-Brief.md`](AFOI-DELI-First-Iteration-Brief.md) | The owner's first brief. |
| [`prompts/`](prompts/) | One-off prompts, kept for reference. |
| [`round-17/`](round-17/) | The round 17 reports that a test, a record or a living document still cites (below). |
| [`round-19/claude-md-changes.md`](round-19/claude-md-changes.md) | `CLAUDE.md` rewritten on 2026-11-26, line by line. |
| [`round-23/claude-md-cut.md`](round-23/claude-md-cut.md) | `CLAUDE.md` cut to its rules on 2026-12-05, rule by rule. |

## Round 17's reports

Round 17 left 65 files in `round-17/`: its agents' reports, one per agent and task, the lists they made and the
owner's answers. On 2026-12-05 the 41 that no test, script, record or living document reads or cites were removed from
the working tree. They stay in git, at commit `00efd1ae` and before it. To read one:

```
git show 00efd1ae:docs/history/round-17/<file>
```

The decision log and the reports kept here still name some of the removed files: those mentions are history and stay
as written; the command above opens each.

Kept, and why:

| File | Why it stays |
| --- | --- |
| [`punch-list.json`](round-17/punch-list.json) | read by tests: tests/e2e/punch-list.spec.ts names its items as the ids in its test titles, tests/scripts/verify.test.ts writes a fixture at its path; the launch list reconciles A-01 to A-30 from it; docs/README.md |
| [`readiness.json`](round-17/readiness.json) | the launch list reconciles R-01 to R-54 from it (docs/launch-list.md, launch-list.json) |
| [`readiness.md`](round-17/readiness.md) | docs/agent-api.md cites its deployment outline, step 3; docs/README.md names it as the launch inventory |
| [`w7-findings.json`](round-17/w7-findings.json) | defines the audit's finding ids (CD-, BR-, CN-, RD-) the launch list cites; docs/README.md |
| [`commit-map.md`](round-17/commit-map.md) | gives each round 17 commit's hash on main, the only way 36 hashes cited in the log resolve; docs/README.md |
| [`owner-answers.md`](round-17/owner-answers.md) | the launch list cites it (R-02, I-02); defines ids the log uses (docs/README.md) |
| [`owner-answers-cleanup.md`](round-17/owner-answers-cleanup.md) | defines ids the log uses (docs/README.md: owner-answers*.md) |
| [`owner-answers-after-cleanup.md`](round-17/owner-answers-after-cleanup.md) | defines ids the log uses (docs/README.md: owner-answers*.md) |
| [`owner-answers-families.md`](round-17/owner-answers-families.md) | defines ids the log uses (docs/README.md: owner-answers*.md) |
| [`owner-answers-new-families.md`](round-17/owner-answers-new-families.md) | defines ids the log uses (docs/README.md: owner-answers*.md) |
| [`w7-code.md`](round-17/w7-code.md) | scraping/_fetch/test_fetch.py cites it for the case it tests (CD-11) |
| [`w5-layouts-fittings.md`](round-17/w5-layouts-fittings.md) | two sidecars cite its sections as the source of what they do (scraping/ANTONIO-LUPI/STREET/data/site.json, 6.5; scraping/INDA/TESTADURA/data/site.json, 6.1) |
| [`collect-samples.md`](round-17/collect-samples.md) | two records and their sidecars cite its open questions to the makers (content/collections/florim-sensiterre.json, question 6; content/collections/kronos-pierre-vive.json, question 1) |
| [`w8-catalogue.md`](round-17/w8-catalogue.md) | the launch list cites it (N-03, N-07) |
| [`w8-edge.md`](round-17/w8-edge.md) | the launch list cites it (N-09) |
| [`w8-gate.md`](round-17/w8-gate.md) | the launch list cites it (N-18) |
| [`w8-pages.md`](round-17/w8-pages.md) | the launch list cites it (N-18, R-38) |
| [`w8-publish.md`](round-17/w8-publish.md) | the launch list cites it (R-41) |
| [`w8-records.md`](round-17/w8-records.md) | the launch list cites it (N-01, N-04, N-06, N-12) |
| [`w8-search.md`](round-17/w8-search.md) | the launch list cites it (L-05) |
| [`w8b-leftovers.md`](round-17/w8b-leftovers.md) | the launch list cites it (N-14) |
| [`w9-catalogue.md`](round-17/w9-catalogue.md) | the launch list cites it (N-03, N-14) |
| [`w9-records.md`](round-17/w9-records.md) | the launch list cites it (N-01; N-11: the maker questions are listed there) |
| [`w9-server.md`](round-17/w9-server.md) | the launch list cites it (R-41, R-50) |

Removed on 2026-12-05 (41): `audit.md`, `collect-images.md`, `english.md`, `import.md`, `review-enquiries.md`, `w2-catalogue.md`, `w2-design.md`, `w2-enquiries.md`, `w2-families.md`, `w2-records.md`, `w3-design.md`, `w3-records.md`, `w4-design.md`, `w4-records.md`, `w5-collect-bath.md`, `w5-collect-mutina.md`, `w5-collect-surfaces.md`, `w5-design.md`, `w5-layouts-tile.md`, `w5-records.md`, `w5b-records.md`, `w5c-records.md`, `w5d-furniture.md`, `w5d-surfaces.md`, `w5e-mutina.md`, `w5e-panels.md`, `w5e-woodstone.md`, `w6-furniture.md`, `w6-github-merge.md`, `w6-phones.md`, `w6-sizes.md`, `w6-structure.md`, `w6-technical.md`, `w7-browser.md`, `w7-consistency.md`, `w7-redundancy.md`, `w8-downloads.md`, `w8b-coverage.md`, `w8b-weight.md`, `w9-pages.md`, `w9-search.md`.
