# Decisions

The entries live in `docs/decisions/`, one file per round or wave, numbered in order with the newest last; a new round adds a file there, numbered after the last, and a line here.

Decisions the plan does not cover, changes the build forced, and fallbacks, in the order they were taken. Each names the checklist item it belongs to. `SITE_PLAN.md` stays the specification; this file explains where the build had to choose.

## Standing

- **S1 · Approval.** The instruction to work through the checklist is the approval `SITE_PLAN.md` 0.1 waits for. Every default in section 5 and every deviation in 3.8 applies as written there.
- **S2 · No stops.** The plan stops to ask in four places: a font or logo that cannot be fetched (1.1), a value with no token (step 2), six header items that do not fit (section 5), and the review stop (step 12). Under the instruction "don't stop to ask", each becomes: take the simplest option consistent with the design system, and log it here.
- **S3 · Commits.** Each checklist item is one commit whose message starts with the item number, then the conventional type: `1.1 chore: …`. A baseline commit (`docs: …`) holds the brief, the plan and the rules. No co-author line: the user's git rules disable attribution.
- **S4 · `CLAUDE.md` is never edited.** Step 1.2 requires it untouched, so its "Stage: planning" and "Commands: none" lines go stale; this file and `SITE_PLAN.md` 4.6 carry the state.
- **S5 · Progress.** `SITE_PLAN.md` gains section 4.6, a box per checklist item with the item's own name, ticked in that item's commit. No item is removed, merged or reworded.
- **Note of 2026-11-22.** Three of these ended later and are kept as written: S3's commit form (round 17's commits are plain conventional messages, with no item number), S4 (ended by GitHub's rewrite of 2026-11-20 and replaced by D-13: `CLAUDE.md` corrected once more, then frozen) and S5 (`SITE_PLAN.md` 4.6 stops at 2026-11-20). S1, S2 and the rule against attribution lines stand.

## Entries

Each line is an entry's heading as written, linked to the file that holds it; the first iteration's ten steps share one file, and so do the three entries of October.

- [1.1 Fetch the artifact](decisions/01-first-iteration.md)
- [1.2 Minimum scaffold](decisions/01-first-iteration.md)
- [1.3 Tokens](decisions/01-first-iteration.md)
- [1.4 Fonts](decisions/01-first-iteration.md)
- [1.5 Global styles](decisions/01-first-iteration.md)
- [1.6 Parity harness and dictionary](decisions/01-first-iteration.md)
- [1.7 Static components](decisions/01-first-iteration.md)
- [1.8 Behaviour hooks](decisions/01-first-iteration.md)
- [1.9 Interactive components](decisions/01-first-iteration.md)
- [1.10 Preview route](decisions/01-first-iteration.md)
- [Prototype (change of plan, 2026-10-04)](decisions/02-prototype.md)
- [Product records and finish-linked photographs (2026-10-04)](decisions/02-prototype.md)
- [Editorial Poetica page (user, 2026-10-08)](decisions/02-prototype.md)
- [Demo readiness (round 11, 2026-11-14)](decisions/03-round-11-demo-readiness.md)
- [Home after the Sant'Agostino landing page, and real category photographs (round 12, 2026-11-14)](decisions/04-round-12-home-and-category-photographs.md)
- [The MAIN WEBSITE LAYOUTS design: the Floor + Bath system on every page (round 13, 2026-11-15)](decisions/05-round-13-floor-bath-on-every-page.md)
- [Compact collection pages on one template, a product page draft, and the digest step (round 14, 2026-11-15)](decisions/06-round-14-compact-collection-pages.md)
- [Tile and tap collection pages after two reference pages (round 15, 2026-11-19)](decisions/07-round-15-tile-and-tap-pages.md)
- [Security hardening, an agent API with owner approval, and a site password (round 16, 2026-11-19)](decisions/08-round-16-security-agent-api-password.md)
- [Gates that report what is open (round 17, 2026-11-20)](decisions/09-round-17-gates.md)
- [Records everywhere, colour tokens, and the rules rewritten (round 18, 2026-11-20)](decisions/10-round-18-records-everywhere.md)
- [Round 17: finalization toward deployment, wave 1 (2026-11-20)](decisions/11-round-17-wave-1.md)
- [Round 17: finalization toward deployment, wave 2 (2026-11-21)](decisions/12-round-17-wave-2.md)
- [Round 17: the owner's download built into the site, wave 3 (2026-11-21)](decisions/13-round-17-wave-3.md)
- [Round 17: the owner approves the seven family layouts, and his answers built, wave 4 (2026-11-21)](decisions/14-round-17-wave-4.md)
- [Round 17: ten pages by family collected, built and laid out, wave 5 (2026-11-21 and 22)](decisions/15-round-17-wave-5.md)
- [Round 17: the owner approves the new families, and main takes round 17 (2026-11-22)](decisions/16-round-17-new-families.md)
- [Round 17: the owner's answers built, and GitHub's main joined, wave 6 (2026-11-22)](decisions/17-round-17-wave-6.md)
- [Round 17: the launch list after the owner's questions on deployment (2026-11-22, 16:25)](decisions/18-round-17-launch-list.md)
- [Round 17: the audit before a cleanup, wave 7 (2026-11-22)](decisions/19-round-17-wave-7.md)
- [Round 17: the cleanup, wave 8 (2026-11-22 and 23)](decisions/20-round-17-wave-8.md)
- [Round 17: the owner's answers after the cleanup, built, wave 9 (2026-11-23)](decisions/21-round-17-wave-9.md)
- [Round 19: the repository made ready for a developer (2026-11-26 and 27)](decisions/22-round-19-developer-handoff.md)
- [Round 20: three collections imported from their makers' pages (2026-11-28 and 29)](decisions/23-round-20-three-collections.md)
- [Round 21: five collections imported, three of Cielo's and two of Fima's (2026-11-29 to 2026-12-01)](decisions/24-round-21-five-collections.md)
- [Round 22: Kronos, fourteen collections imported from its pages (2026-12-05)](decisions/25-round-22-kronos.md)
- [Round 23: maintenance, the repository and the owner's folder tidied (2026-12-05)](decisions/26-round-23-maintenance.md)
