## Round 17: the audit before a cleanup, wave 7 (2026-11-22)

**The owner's words (16:30).** "should we now do a full cleanup of redundant files, inconsistencies and bugs in our repo?" Answered yes, in two steps: first a read-only audit, then the fixes once he has seen the list. This entry is the audit. **Nothing in the repository was changed by it**; each reviewer's checkout was clean when it finished.

**Four reviewers that had not seen the code being written**, each on a detached checkout of `88210ff`: redundancy (`docs/round-17/w7-redundancy.md`, RD-01 to RD-30), consistency (`w7-consistency.md`, CN-01 to CN-32), the site in Chrome as a visitor and from outside as an attacker (`w7-browser.md`, BR-01 to BR-26), and the code as an outside reviewer with the catalogue multiplied ten times (`w7-code.md`, CD-01 to CD-19). All 107 findings with their evidence, class and severity are in `docs/round-17/w7-findings.json`: 46 FIX (safe, no visitor sees a difference), 38 OWNER, 15 LATER (already on the launch list), 8 KEEP; 10 break something today, 40 are risks at scale, at the production stage or under attack, 57 tidy.

**What holds.** All 880 addresses answer in both languages at six widths with no error, broken picture or sideways scrolling on load; axe-core finds no A or AA failure on 66 page types apart from two caption links on a sample page; every control works by keyboard except the brand cards; the enquiry form contained 17 injection attempts; the agent API and the site password held; the stage guard shows exactly the published records; `npm audit` finds nothing; no commit has touched the enquiry, security, agent API or serve code since the second security re-check.

**What matters most.**
- The production build fails with today's content: twelve site-wide placeholder texts (R-04, R-34) and 33 problems in 14 files (BR-01, CN-02).
- The search: nothing shown when nothing matches, 8 of 67 matches with no way to the rest, and no match for everyday Greek words, Greek-keyboard codes or look-alike letters (BR-02, BR-03).
- Every page carries the search index (175 KB of Contact's 232 KB, measured by the orchestrator too) and recomputes the catalogue for its frame; at ten times the catalogue Contact goes from 205 to 480 ms and the server from 8.3 to 2.3 pages a second (RD-02, CD-01, CD-02, BR-09).
- `review-site.bat` serves the review copy on every network address of the owner's computer, without a password (CD-12).
- The makers' files every digest needs are in no repository and have no backup (RD-01); 150 of 371 products do not come from the digest (RD-04).
- `CLAUDE.md` is untrue in 21 places (CN-01); a corrected copy that changes only those is `docs/round-17/CLAUDE.proposed.md`, for the owner to adopt or not.
- In review the demo still draws two brand pages and two of Home's tiles (RD-06, CN-07).
- On the planned server layout the agent API refuses every photograph (CD-04), one read error leaves `npm run serve` rolling back every later publish (CD-03), and a form opened before a release cannot be sent after it (CD-07).
- 19 Zucchetti accessories are reachable from no page (BR-06); technical data widens 8 of 34 collection pages at 390px (BR-05).

**One launch list.** `docs/round-17/launch-list.md` (and `.json`) reconciles R-01 to R-54, A-01 to A-30, every wave's open points and the entry of 16:25 against the code: 113 items, 48 done with their evidence, 7 replaced, 58 open, of which 29 block launch (the owner's inputs 9, one decision, build 13, hosting 6). It replaces `readiness.md` as the list to read.

**Checked by the orchestrator:** each checkout clean and each server stopped; the search index's weight on Contact; `.gitignore`, `package.json`'s engines and scripts, and the missing `@next/env` entry; on the owner's computer, that `test-results/_transfer` does not exist (RD-25 falls away), that four old branches are inside `master` and that `wip/step-2` holds one change `master` lacks. **Not checked by anyone:** Firefox, WebKit, real phones, screen readers, a real mail server, a real host, `npm run serve` through a whole publish. One step was refused to the redundancy reviewer (running the digest in its checkout); it did not work around it, and RD-01 rests on reading the code.

**Open.** The 38 OWNER findings, merged into 36 decisions with the four still open from wave 6, are before the owner on the page "Afoi Deli cleanup audit". The 46 safe fixes wait for his go.

