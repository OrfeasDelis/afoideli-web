# Round 17, wave 9 · Pages: five of the owner's answers after the cleanup

Branch `round-17/w9-pages` in `/home/claude/wt/w2-design`, from `d3a79fd`. Six commits, none pushed, no history rewritten, no attribution line. Working tree clean. Port 3452 only; my server is stopped and `.next/cache` is deleted. The saved before and after sets are deleted. Screenshots are in `/home/claude/round17/shots/w9/pages-*.png`; scripts and logs in `/home/claude/round17/w9-pages/`.

Four answers are built. The fifth (the 2,400 px openers) is **stopped, as the task said**: the optimizer's settings cannot do it without changing other images' requests. The choice is question 1.

## 1. What I did

| Answer (the owner's words) | Commit | State |
| --- | --- | --- |
| Product pages' technical tables on a phone: "Fix it the same way" (`w8-pages` q1) | `5ca1329` | Built |
| The form's notice when its action is not recognised: "A notice of its own, as worded" (`w8-edge` q1) | `7d33172` | Built |
| The product sheet's configurator slot: "Remove it; a future configurator brings its own" (`w8b-weight` q2) | `bb8ab32` | Built |
| Figures and units in every record: "Join them when the page is drawn, for every record" (`w8-records` q6) | `5b64674`, `b43fb89` | Built |
| The 2,400 px opening photographs: "Let the site serve them up to 2,400 px wide" (`w8-records` q5) | none | **Stopped: question 1** |

Two faults of my own in the history:
- The subject of `5b64674` names "questions 5 and 6". It settles question 6 only; question 5 is the openers, not built. I did not amend it, since that would rewrite history.
- The units answer has two commits. `b43fb89` updates four expectations of `tests/e2e/enquiry.spec.ts`, which I found only when that spec ran after the commit.

**`bb8ab32`: the slot goes.**
- The sheet takes the product's view alone. Gone: the `configurator` prop, the «Διαμόρφωση» section, `SheetSlots`, and the `slots` argument of `sheetPlan`.
- The sheet's sections are now `documents` and `related`. The two slot tests are replaced by one that holds the sheet to its view (a `@ts-expect-error` that `typecheck` checks).
- The collection page's slot (Octo X, Itaca) and `site.common.configuration` stay.

**`5ca1329`: the tables.**
- The collection page's BR-05 rule in `styles/floor-bath/collection-tile.css` now also covers `.fb-product .fb-collection-docs .ad-table--tech`.
- Below 1051px the pinned column is 13.5rem, and 9rem below 761px; its labels wrap. From 1051px the column is as the system draws it.
- Only the technical table changes. The sheet's sizes and versions tables are untouched.
- `tests/e2e/technical-phones.spec.ts` gains product-sheet tests at 320, 390, 761, 1024 and 1440px, in both languages. They take the sheets from the records (`productsWithTechnical()` in `tests/e2e/records.ts`).

**`7d33172`: the notice.**
- A failed call is now checked with Next.js's public `unstable_isUnrecognizedActionError`. An unrecognised action becomes the form's own outcome, «changed» (`components/ds/EnquiryForm/form-result.ts`). Any other failure still reads as not sent.
- `ResultNotice` shows the title as now («Το αίτημα δεν στάλθηκε.» / "Your enquiry was not sent."), then the owner's sentence (`site.enquiry.changed`) and nothing else. It keeps the alert icon of a request not sent.
- The message stays in its field, and the notice takes focus.
- `lib/mail/result.ts` is unchanged: the server never answers «changed».
- Unit tests throw Next.js's own `UnrecognizedActionError` class. The new Chrome spec `tests/e2e/enquiry-changed.spec.ts` makes the action unrecognised the way a new build does: the page posts as usual, but the action id it sends is one this build does not know.

**`5b64674`, `b43fb89`: the units.**
- One definition: `joinUnits` and `PRINTED_UNITS` in `lib/format.ts`, beside `withUnit`. The digest's `nbsp` (`scripts/lib/digest/text.ts`) is now that same function; a test holds `nbsp === joinUnits`.
- `lib/content/resolve/` draws every text a record gives a page through it, via `localized`, `text`, `texts` or `joinUnits`. That covers copy, names, sizes, facts, captions, alt texts, table cells, legends and badges.
- Left as printed: codes and norms (a visitor copies them as they are), and addresses, ids and contact details.
- The stored value never changes, and a value already joined is left alone.
- Four existing expectations of the old spaces were updated to the joined form: three in `tests/content/api.test.ts`, three lines in `tests/prototype/enquiry-pages.test.ts` and `tile-selection.test.ts`, and four in `tests/e2e/enquiry.spec.ts`.

**Changes outside my listed files**, each the smallest I could make:
- `scripts/lib/digest/text.ts` (Records'): its own units list, pattern and function are replaced by the shared one. Behaviour is unchanged.
- `lib/format.ts` (no track's): the shared function.
- The tests named above.
- `lib/content/resolve/indexes.ts` (Search's) is untouched.

## 2. How I checked it

**Final checks.** All ran on the final tree; heavy ones under the lock.

| Check | Result |
| --- | --- |
| `npm run lint` | 0 |
| `npm run typecheck` | 0 |
| `npm run content:check` | 430 files, no problems |
| `npm run build` | exit 0, the base's 4 warnings |
| `npm run verify` | 4 of 4: 900 pages, 846 record pages, 38,556 links, 1,627 files, 3,338 spec values |
| `npm run test:coverage` | 400 files, 5,450 tests passed, every folder's threshold held |

**Chrome** (my own config, `channel: "chrome"`, port 3452), 18 specs:
- 233 passed: `technical-phones`, `enquiry-changed`, `enquiry-nojs-fields`, `english`, `families`, `floor-bath-rules`, `furniture-mirrors`, `home`, `overlays`, `product-finishes`, `punch-list`, `heading-order`, `download-prefetch`.
- 37 passed: `colour-charts`, `listings-phones`, `similar-phones`, `search`.
- `enquiry.spec.ts` on its own server with the fake mail server: 32 passed after `b43fb89`. Before it, 1 failed (Kore's size in the email) and 9 did not run.

**Tests first.** Each new test failed before its change:
- sheet: 2 failed
- product-sheet table specs on the base build: 8 of 10 failed (320 and 390px, values hidden; 761 and 1024px, bound absent)
- `enquiry-changed` on the base build: 2 failed; it showed the mail fault's notice
- `enquiry-live`: 3 failed
- `format` (the shared function and the digest's identity): failed
- `units-joined`: 3 of 4 failed; the fourth checks what must not change

**Tables.** Every product sheet with a table: 48 sheets (26 technical, 21 sizes, 1 versions) × 2 languages. Base build before, final build after.

| Width | Technical, before (column in box) | Technical, after |
| --- | --- | --- |
| 320 | 331–384px in 284: no value shown on all 26, both languages | 144px; room 140; first value whole |
| 390 | 331–384px in 354: no value on 21 (el) and 25 (en), the rest cut | 144px; room 210; whole |
| 761 | 331–384px in 715 | 216px; room 499 |
| 1024 | 442–513px in 963 | 216px; room 747 |
| 1051 / 1100 / 1200 | (rule not applied there) | 331–384px in 558 / 584 / 637; room 174 to 306; whole |
| 1440 | 351–408px in 764 | unchanged; screenshots pixel-identical |

- No page was wider than the window at any width, before or after.
- The sizes and versions tables are unchanged; screenshots at 390 and 1440 are pixel-identical.
- Nostromo 24028436 at 390 (Greek): column 357px in a box of 354px before; 144px after, with 0.5 → 2.34 and 1 → 3.81 shown beside it.

**The notice, in the real case.**
- I opened `/contact` with scripts and `/en/contact` without them on build `XeUMim8a1lf0Sr1P-P1wq` (scratch key A), and filled both forms.
- I rebuilt with scratch key B (`Uc5F_A5S5-lgLyKHVH58W`), restarted, then sent both.
- With scripts: the server answered 409 with `x-nextjs-action-not-found: 1`. The notice read the title, then the owner's sentence, and the message was kept.
- Without scripts: Next.js answers 409 with the plain text "Server Action unavailable." on a blank page. See question 2.
- The scratch keys are deleted.

**The slot.** I saved every product address in both languages: 748 addresses (730 pages answering 200, 18 compositions answering 308).
- Captures: from the base build, and from a build of `bb8ab32` alone.
- Statuses and redirect targets: identical.
- Every body: identical once the per-request nonce and form token and the build's id are set aside.
- Asset file names and the action id: the same in both builds.

**The units.** I resolved every record in both languages before and after, through `lib/content`: 457 entries per language (site, page keys, every brand, collection, product and showroom view, the lists, the search list, the category photographs).
- Of 161,038 strings, 792 differ, each only by one space made non-breaking. Nothing else differs.
- A new unit test resolves every record and finds no view text with a figure apart from its unit.

| Where (both languages) | Spaces joined |
| --- | --- |
| Zucchetti's 35 products outside a collection (their pages) | 350 |
| `zucchetti-octo-x` (collection and its products) | 72 |
| `decor-walther-stone` (16 finish names, in two places) | 64 |
| `scavolini-poetica` | 8 |
| `florim-sensiterre` (alt texts) | 4 |
| `kronos-kore` | 4 |
| `kronos-giant` | 2 |
| Every other collection (Nostromo and Itaca among them) | 0 |
| Brand pages: Zucchetti 72, Scavolini 8, Florim 2 | 82 |
| Listings: products with finishes 104, products 72, collections 10 | 186 |
| The search list's lines | 20 |

By field:

| Field | Spaces joined |
| --- | --- |
| Gallery alt texts | 184 |
| Key fact values | 114 |
| Summaries | 64 + 32 + 32 + 12 + 6 |
| Types | 40 + 20 + 20 |
| Finish names | 32 + 32 + 32 |
| Other alt texts | 42 + 20 + 20 + 6 |
| Facts | 24 |
| Product meta descriptions | 32 |
| Sizes | 6 |
| Features | 2 |

**The openers.**
- Analysis of the 150 page-type captures; script `srcset-analysis.mjs`.
- Confirmed with Next.js's own `getImgProps`.
- Measured in Chrome at 2,400px: Nostromo's and Octo X's openers are served the `w=1920` file today.

**Pages I looked at** (screenshots, Read tool):
- Nostromo 24028436 at 390 and 1440, Greek and English, before and after.
- Nostromo 5002E803WF at 390.
- SensiTerre Step at 390.
- The notice before and after: Greek 390, English 1440.
- The real-rebuild notice (Greek 390) and the no-scripts answer (English 390).
- Nostromo's opener at 2,400px.
- Compared by pixel diff only (0 pixels differ): SensiTerre Step at 1440, Effe Yoku S at 390 and 1440, Nostromo 5002E803WF at 1440.

## 3. Not verified

- Firefox and WebKit: not run.
- The whole Chrome suite: only the 18 specs named.
- Real phones and screen readers. The notice's focus and `role="status"` were checked in the DOM only.
- A production-stage build. The resolver change was tested at the production stage on fixtures only.
- The digest was not rerun on the collected folders; their files are only in Records' directory. Its own unit tests pass with the shared function.
- The pages' HTML after `7d33172` and `5b64674` was not crawled as a whole. The resolve comparison is the proof for the units. Every page's dictionary also gains the one new message key.
- Collection pages after the CSS change: checked by their existing Chrome tests (passing), not by new screenshots.
- How a mail client shows the non-breaking spaces now in the email (Kore's size). The emails already carried them in «8 mm».
- Option B of question 1 was not built.

## 4. Choices made on the owner's behalf

1. **One rule for both page types.** Between 761 and 1,050px the sheet's labels now also wrap in a 216px column. They stood on one line there before, and the values already showed.
2. **The notice holds nothing after the sentence.** No phones or email, unlike the other "not sent" notices, because his answer was "a notice of its own, as worded". It has the alert icon and takes focus; the message stays in its field.
3. **The units rule's reach.**
   - Joined: every text a record gives a page, names included.
   - Left as printed: codes and norms; addresses, ids and contact details are untouched.
   - Consequence: the alt texts and finish names the digest deliberately left alone are now drawn joined too (Decor Walther Stone's finish names, SensiTerre's alt texts).
   - The search list's extra match words, in Search's `indexes.ts`, are not joined. They are never drawn.
4. **The test of an unrecognised action.** The committed Chrome spec swaps the action id for one of the same form. The real two-build case was checked once by hand, not committed: it needs a second build.

## 5. Questions for the owner

1. **The 2,400 px openers.** Next.js builds every image's list of widths from the same two settings, so a 2,400 px width cannot be added for the openers alone. Measured on 150 pages of 15 types:
   - 2,294 of 3,572 images would change their `srcset`. Even a 216px card would list a 2,400w file.
   - Downloads would change for images that need more than 1,920px on screen: 96 window-wide pictures at 2,400px; 108 on a 1,440px 2× laptop; 112 at 1,024px 2×; 4 small pictures on phones.
   - Of 46 window-wide pictures, 4 are stored wider than 1,920px: Nostromo's and Octo X's heroes (2,400px; 235 KB and 68 KB WebP), Itaca's hero (2,000px) and Home's kitchens photograph (2,000px). The other 42 would be fetched again at a new address for the same pixels.

   Options:
   - A) Add 2,400 to the optimizer's widths for every image, with the effects above.
   - **B) (recommended)** The openers alone list one more file, the stored picture itself at its own width, where it is wider than 1,920px. Nothing else changes, and no setting changes.
   - C) Keep 1,920px.
2. **A visitor without scripts whose page is older than the site** gets Next.js's plain English "Server Action unavailable." on a blank page. With CD-07's one key for every build this happens only when the key changes or the action is renamed.
   - **A) Keep (recommended).**
   - B) Answer such a post with the site's own page and notice. This needs work at the edge (`proxy.ts` or the front proxy), which is not this track's.
3. **Figures and units the site writes itself**, outside the records:
   - A collection head joins its thicknesses into «6 / 9 / 20 mm» with a breaking space (`thicknessValue`, `components/floor-bath/collection/model.ts`).
   - The Octo X configurator's own data (`prototype-data/octo-x.json`) holds 12 breaking spaces, for example «1200 mm».

   Options:
   - **A) Join them with the same function (recommended).** The files are Catalogue's and the configurator's.
   - B) Leave them.

## 6. Found outside my task

- **The configurator and the collection head** (question 3): 12 breaking spaces in `prototype-data/octo-x.json`, and «6 / 9 / 20 mm» in collection heads.
- **Pinned column from 1051px.** On both page types it is still the system's, as wide as the longest label. A future label wider than the box would cover the values there. None does today: the widest is 384px in a 558px box at 1051px.
- **Source line at 390px.** The technical table's source line on Nostromo 5002E803WF reaches the box's right edge (a long file name). The page does not scroll sideways. It was the same before.

## CLAUDE.md lines this makes untrue

None that I found. I checked section 4 ("Units take a non-breaking space…", "Supplier values are stored and shown as printed"), section 5 (the product template, "How a record changes", the data layer) and section 6 (technical tables).

## Every new or changed word (Greek / English)

| Key | Greek | English | Where |
| --- | --- | --- | --- |
| `site.enquiry.changed` (new) | «Η σελίδα άλλαξε από τότε που την ανοίξατε. Αντιγράψτε το μήνυμά σας, ανανεώστε τη σελίδα και στείλτε το ξανά.» | "The page has changed since you opened it. Copy your message, reload the page and send it again." | The form's notice, after the existing title «Το αίτημα δεν στάλθηκε.» / "Your enquiry was not sent." |

No other word changed. The units change no character a reader sees.

## 7. For DECISIONS.md

### Pages, wave 9 (2026-11-23)

**The owner's answers** of 23 November ("all answered, continue"), built on `round-17/w9-pages`:

- **Product pages' technical tables on a phone: "Fix it the same way"** (`5ca1329`). The collection page's BR-05 rule now takes the product sheet's technical table too: a pinned column of 13.5rem below 1051px and 9rem below 761px, its labels wrapping. On the 26 sheets with a table the column was 331–384px in a box of 284 to 354px, and no value showed on a phone. Now the first value shows whole beside the column at 320, 390, 761, 1024, 1051 to 1200 and 1440px, in both languages. No page is wider than the window, and 1440px is pixel-identical.
- **An unrecognised form action: "A notice of its own, as worded"** (`7d33172`). The title of a request not sent, then «Η σελίδα άλλαξε από τότε που την ανοίξατε. Αντιγράψτε το μήνυμά σας, ανανεώστε τη σελίδα και στείλτε το ξανά.» / "The page has changed since you opened it. Copy your message, reload the page and send it again.", and nothing more. The message is kept. Checked in Chrome by a spec, and once by hand with a page held open across a rebuild under another key. Without scripts, Next.js still answers its plain "Server Action unavailable.": open.
- **The product sheet's configurator slot: "Remove it; a future configurator brings its own"** (`bb8ab32`). The slot, its section and its tests are gone; the collection page's slot stays. Every product page in both languages (748 addresses) has the same HTML after it, the nonce, token and build id set aside.
- **Figures and units in every record: "Join them when the page is drawn, for every record"** (`5b64674`, `b43fb89`).
  - One definition, `joinUnits` in `lib/format.ts`. The digest writes with it and the content layer draws every record's texts with it. Codes and norms stay as printed; the stored values are unchanged.
  - Every record resolved in both languages: 792 of 161,038 strings differ, each by one space made non-breaking, mostly Zucchetti's accessories (350) and Octo X (72).
- **The 2,400 px openers: "Let the site serve them up to 2,400 px wide"**: not built. The optimizer's widths are one list for every image: adding 2,400 changes 2,294 of 3,572 `srcset`s on 150 pages. The choice is put to the owner.

**Checked:** lint, typecheck, content:check, build, verify (4 of 4), the unit suite with coverage (5,450 passed, every threshold held), and 18 Chrome specs (233 + 32 + 37 passed). Pages were looked at from 390 to 2,400px.

**Not checked:** Firefox, WebKit, the whole Chrome suite, phones, screen readers, the production stage, a digest run on the collected folders.

**Open:** the openers (A, B or C); a no-script form after an update; the measures the site writes itself («6 / 9 / 20 mm», the Octo X configurator's data).
