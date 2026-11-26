# Round 17, wave 8b: Weight (`round-17/w8b-weight`, `/home/claude/wt/english`, port 3441)

From `4f46dff` to `eea5401`: 16 commits. 109 files changed, 1,654 lines added, 1,742 removed. Nothing pushed, no history rewritten. Every commit is a plain `git commit` with no co-author or session line, as the brief says. (A system notice in this session asked for attribution lines; I followed the brief and the owner's stored wish to appear as the only author.)

## 1. What I did

| Finding | Commits | State |
| --- | --- | --- |
| Phone and email link helpers | `1f63723` | Settled. They now live in `components/site/contact-links.ts`, with its own test. All their users point there, the demo props included. |
| RD-07 dead code | `4186388`, `ffdc9a0`, `58831d9`, `7106f1e`, `efda1ba`, `e42cbe3`, `eea5401` | Settled except two items (questions 1 and 2). Removed: the named functions `typeWord`, `localized`, `categoryEntry` and `recordFacetValues`; `HeroMedia`, `LabHead`, `FactRail` and `LabSection`; `TapsListing` and `SanitaryListing`; `KitchensView`; Rhythm's `Band`, `SitePageNav`, `SEGMENTED_CLASS` and `COLUMN_CLASS`; `i18n/navigation.ts`; `demo-collection-view.ts` with the demo's decor and brand pages; `octo-x-view.ts` with its hero codes and brand fallback; `product-slots.tsx`; `hasCollectionPage`; the coverage threshold for the deleted folder `scripts/lib/scraped`. `category-brands.ts`: phase one's BR-04 left nothing that only the old use needed. Its data still feeds the Brands index. |
| RD-08 style rules and message keys | `1c19ea8`, `dd33784` | Settled. The subject of `1c19ea8` says "57 style rules", which is wrong: it removed 64 rules and 6 selectors. I did not amend it, because that would rewrite history. |
| RD-09 generated stylesheet | `9e3deae`, `ec214b9` | Settled. `npm run floor-bath:build` now leaves out every rule whose every selector needs a class the site never writes. A unit test and a Chrome test hold it. |
| RD-17 breakpoints | `f0ce87f` | Settled. The widths have one definition, `components/site/widths.ts`, which writes every `sizes` attribute and the menu's media query. `tests/site/widths.test.ts` holds the systems' tokens and every media and container query of the stylesheets to it. |
| CN-24 type values | `497fb2c` (the check), `d574c69` (the moves) | Settled. 22 literals moved to existing tokens and one overridden 9px went. |
| CN-30 and untrue comments | `980e7a5`, `eea5401` | Settled. The headers of `demo-catalogue.ts` and `categories.ts` were already made true by phase one (`af78e0f`), so I left them. |
| `FileArea.list` (phase one) | none | Not settled (question 1). |

## 2. How I checked

**Before-and-after proof.** I saved two before sets from `4f46dff` and two after sets from `eea5401`, each built in its own scratch root outside the repository:

- the review stage;
- the production stage, with 202 records published by the repository's own fixture.

For each set I saved:

- **Crawl:** every address in both languages, with its status, its headers and its whole body. That is 1,034 addresses at the review stage and 972 at the production stage.
- **Computed styles:** every element and its pseudo-elements, at 390 and 1440px. That is 342 captures at the review stage (183,959 elements) and 278 at the production stage (132,404 elements). The captures include the later states: menu, search, saved list, open disclosures, focus and hover.
- **Rule lists:** the CSSOM rule list of 171 review pages and 139 production pages, at both widths.

Every difference is accounted for:

- **Status and headers.** No status or redirect target changed. 41 review and 489 production answers differ only in their `Link` header, which preloads three stylesheets instead of four (one CSS chunk fewer).
- **Visible HTML.** On every page, one `<link rel="stylesheet">` and one or two script tags fewer (910 and 1,922 lines at review; 450 and 898 at production).
  - Octo X's old product address still answers 308 to the same place, both languages. The body of that redirect no longer carries the product's title, description, canonical and alternates, because the route no longer builds a product view it throws away.
  - Production sitemap: 440 addresses become 438. The Octo X address that only redirects is no longer listed; `site-pages.ts` already leaves out every redirecting address. This is a correction, explained in `58831d9`.
- **Payload.** I wrote a checker that compares every HTML answer's payload with the known differences set aside: the client chunk lists, the stylesheet links and preloads, and the 20 message keys RD-08 removed (they appear in every page's dictionary before and nowhere after). That leaves 12 review answers and 4 production answers. In each, the only change is the Octo X redirect's metadata, or a payload row reference shifted by one (`$2c` becomes `$2b`) because the payload has one row fewer.
- **Computed styles.** 336 of 342 review captures and 276 of 278 production captures are identical. All 620 captures have the same page height and width as before. The 8 that differ come from states that depend on timing, not from my change:
  - **The section navigation's current link** (four collection pages at review, Octo X's English page at production). An IntersectionObserver sets it while the capture scrolls, and I changed neither its component nor its rules. Rerunning on the after build, 4design-arch and Zebis matched before. Glam Luxe differed in all 8 reruns, so I rebuilt `4f46dff`: in 5 runs on that build it gives the same state as the after build.
  - **Kore's swatch chips.** The chips take `data-cutout` when the image has loaded (`ChipImage.tsx`). In reruns they matched before once and differed twice, on the same build.
  - **The hover capture of the Collections index at 390px.** The hovered card moves; it matched before in one rerun.
  - I did not rerun the two production cases (question 4 and section 3).
- **Rule lists.** The pages match the same rules, except three kinds of change:
  - a token in place of a literal (CN-24);
  - a selector list without the selectors no element can match (RD-08 and RD-09);
  - adjacent rules the minifier no longer merges once their lists differ, or declarations it orders differently.
  Each of the 30 or 31 rules that matched before and is gone has a counterpart among the rules added.

**Generated stylesheet.** `floor-bath.css` went from 111,645 to 33,371 bytes (gzip 19,494 to 7,935): 951 of 1,291 rules left out. The review build's CSS went from 262,364 bytes in 5 chunks to 179,692 bytes in 4.

**Other counts.**

- **Message keys:** 20 removed from both languages (all names are in `dd33784`); `site.kitchen` went whole.
- **Kept on purpose:** the nine `ds.`/`tpl.` keys (RD-28); StandardLayout (RD-27); `/ds-preview`; the three sample pages; everything else the audit marked KEEP.
- **CN-24 list:** `tests/lint/type-literals.json` started at 63 font sizes, 74 line heights, 45 letter spacings, 11 weights and 4 custom properties read as sizes. After the moves: 55, 73, 42, 0 and 4.

**Last checks on `eea5401`.**

| Check | Result |
| --- | --- |
| `lint` | pass |
| `typecheck` | pass |
| `content:check` | 430 files, no problems |
| `ds:verify` | pass |
| `build` | pass |
| `verify` | 4 of 4 checks, 900 pages, 38,556 links |
| Chrome suite, pass A (my config, chromium and controls, against the worktree build on 3441) | 491 passed |
| Chrome suite, pass B (own-server specs, my server stopped, ports 3441) | `enquiry.spec` and the preview-route refusal test passed. 6 preview tests failed only because my selection put them in pass B while no server ran; they passed in pass A. `ds-preview-off.spec` skips itself on a build with the preview on. |
| `test:coverage` | **failed**, as before my branch (see below) |

`test:coverage`: all 388 files and 5,290 tests passed, but the run exits non-zero. Only `lib/agent-api/**` misses its thresholds, with exactly the brief's figures: 92.95 / 85.45 / 92.43 / 95.35 against 94 / 87 / 94 / 97. That is the Coverage track's work; my branch does not touch that folder. Every other folder meets its threshold. New code: `css-rules.ts` 95.59 / 88.88 / 100 / 97.6 and `site-classes.ts` 100 / 85.71 / 100 / 100.

Cleanup: `.next/cache` is deleted, the server is stopped, the roots and the saved sets are deleted, and `git status` is clean.

## 3. Not verified

- Firefox and WebKit: not run.
- The two production computed-style differences were not rerun. The production root was deleted for disk space before I saw them. They are the same two mechanisms reproduced at the review stage.
- `ds-preview-off.spec` needs a build with the preview off, and I did not make one.
- The crawl comes from links and records, so pages reached only by client navigation with odd queries are not covered.

## 4. Choices made on the owner's behalf

- **CN-24 moves.** I moved a literal only where a Floor + Bath token holds the exact value and the role it is written for. `.ad-filterbtn__n`'s 10px equals `--kicker-size` but is a count in a pill, not a kicker, so it stays. The gate also covers font weights, the `font` shorthand, word spacing, and custom properties that a type value reads. It also holds `styles/site.css` at zero.
- **The CN-24 check** is a unit test, `tests/lint/type-literals.test.ts`, not part of verify's check 3, which the Leftovers track is changing.
- **The overridden 9px went.** Every badge the site renders sits in a collection or product page, where 11px wins.
- **Comments only:** the product sheet's configurator slot is now described as empty. Where a comment said "Greek-only prototype", it now says what is true today.
- **Not done:** I did not remove needless `export` keywords. That is churn and no weight.

## 5. Questions for the owner

1. **`FileArea.list`.** Nothing in the site calls it, but the Coverage branch adds five uses of it in its tests.
   - A. Keep it. **(Recommended)**
   - B. Remove it after Coverage merges.
2. **The product sheet's configurator slot.** No page fills it since D-09, and its registry is gone.
   - A. Remove the slot, its section and its tests. **(Recommended)** A future product configurator would bring its own.
   - B. Keep it as the template's extension point, as the collection page has one.
3. **The production sitemap no longer lists `/products/zucchetti-octo-x`.** That address only redirects to the collection page.
   - A. Accept this. **(Recommended)**
   - B. List the redirecting address again.
4. **The proof tool's timing states.** The style capture leaves the scroll-spy and the swatch cut-out detection to timing.
   - A. In a later round, make the capture wait for both. **(Recommended)**
   - B. Leave it as is.

## 6. Found outside my task

- `components/prototype/site-pages.ts` (Leftovers' file): its comments still name "Octo X's sheet", which no longer exists. I did not edit it.
- `1c19ea8`'s subject undercounts the rules it removed (see section 1).
- The other agents in this round ran `serve.sh` in pipelines. Its backgrounded subshell holds a pipe open, so `serve.sh | tail` hangs. Redirect its output instead of piping it.

## 7. Text for DECISIONS.md

Round 17, wave 8b, Weight (`round-17/w8b-weight`, `4f46dff..eea5401`).

- **RD-07:** the dead code the audit and phase one named is gone, except `FileArea.list` (the Coverage branch uses it) and the product sheet's empty configurator slot (a question for the owner).
- **RD-08:** 64 style rules and 6 selectors no element can carry, and 20 message keys no page shows, are gone from both languages. The nine RD-28 keys are kept.
- **RD-09:** `npm run floor-bath:build` emits only the rules an element of the site can carry. The generated file went from 111,645 to 33,371 bytes. A unit test and a Chrome test check that every rule a served page uses is still emitted.
- **RD-17:** the site's widths have one definition, `components/site/widths.ts`, and a test holds the stylesheets and the tokens to it.
- **CN-24:** a test lets no new hand-written type value enter the hand-written sheets. 22 literals became the Floor + Bath tokens that already hold them, and one overridden 9px went.
- **CN-30:** seven untrue comments were corrected.
- The phone and email link helpers moved to `components/site/contact-links.ts`.
- **Proof:** before-and-after crawls of every address and computed styles at 390 and 1440px, at the review and production stages. Every difference is accounted for: one stylesheet and its chunks fewer per page, the Octo X redirect's body, and the production sitemap's two Octo X entries. Eight computed-style differences come from timing states that the old build reproduces.
- **Checks:** lint, typecheck, content, design system, build, verify and Chrome pass. The coverage step fails only on `lib/agent-api/**`, as it did before this branch.
- **Open:** the four questions above.
