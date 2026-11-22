# Wave 8, Pages track: what a visitor sees on a page

*Saved by the orchestrator from the agent's hand-back: the environment refused the report file from this agent.*

All the findings and decisions I was given are settled, except the sitemap half of BR-15, which sits in files that are not mine. Every check before the last commit passed.

Branch `round-17/w8-pages` in `/home/claude/wt/w2-design`, from `c7015f2`: 14 commits, none pushed, no attribution lines, working tree clean. I used port 3424 only. My server is stopped and `.next/cache` is deleted. Screenshots are in `/home/claude/round17/shots/w8/pages-*.png` as before/after pairs; I looked at each one named below.

## 1. What I did

| Finding or decision | Commit | What a visitor meets now |
|---|---|---|
| BR-05 (his answer: the table scrolls inside its own box) | `52fa169`, `465a0c6` | Opening «Τεχνικά χαρακτηριστικά» on a collection page no longer makes the page wider than the window, at any width. The table scrolls inside its labelled region, with the first column pinned, as on the product sheet. Cause: the files column's grid track grew to the table's width. Second commit: once the table scrolled inside its box, the pinned first column covered every value on two records at 390px. Below 1051px that column now takes the configuration table's widths (9rem on a phone, 13.5rem up to 1050px) and its labels wrap. |
| BR-07 (the ring) | `cbf5e2d` | A brand card on /brands reached by Tab draws the 2px ring at 2px offset. It is a rule in `styles/floor-bath/pages.css`; the generated file is untouched. |
| BR-22 | `9d314bc` | Below 761px every collection listing stands two across: Collections, category, sub-category, brand and space pages. As on the similar collections: photograph, maker, name, counts; the card's line is left out. A lone last card spans the row with its words beside the photograph. Card pictures are requested at half a phone's width. From 761px nothing changes. |
| BR-14 | `2db8360` | The page shown when the site's frame fails now stands in the page's margin, with the logo leading home. It keeps its title, sentence and two buttons, then shows «Μπορείτε να μας καλέσετε ή να μας γράψετε:», each showroom's phones and the company email as links, all read from the records. |
| BR-15, the wording | `c648dc5`, `6dcb003` | With nothing published, /collections and /showrooms say so: «Οι συλλογές / Τα showrooms δεν έχουν καταχωριστεί ακόμη στον ιστότοπο.» Gone: the filter bar, «0 συλλογές · 0 brands», «Καμία συλλογή δεν ταιριάζει…», «Καθαρισμός φίλτρων» and «0 showrooms στην Αθήνα». `6dcb003` stands the empty Showrooms sentence under the title on a phone (it was squeezed beside it). |
| BR-15, the sitemap | **Not settled: not my files** | See section 6. |
| BR-16 | `55b4e38` | Without scripts, a form sent too soon with missing fields now shows the error summary and the marked fields first, exactly as a later send does. The time notice comes only once the fields are right. An expired form gets a fresh token along with its field errors. |
| Colour charts open at full size (his answer is listed as "wave 6", no id) | `24f2926`, `a963f69` | Each chart's picture is a plain link to the chart's own file, opened at full size in the same tab; Back returns to the page. The link's name: «Δείτε το χρωματολόγιο σε πλήρες μέγεθος: <caption>». It keeps the system's 2px ring; below 1051px the scrolling row makes room above for the ring's 4px, so nothing on the page moves. Note: my first form of `a963f69` drew the ring inside the frame, where the frame hid it at every width. I saw this in the screenshot, amended the commit, and the Chrome test now reads the ring in the window's pixels. |
| CN-15 | `18d553e` (last commit) | Every link that books a visit reads «Κλείστε ραντεβού» / "Book a visit". The English says "Enquiry" wherever the Greek says «Αίτημα». |
| BR-19 | `8cb14c9` | A visually hidden h2 now stands before the cards, so card names no longer follow the h1 two levels down: «Συλλογές» / "Collections" on the Collections index, the tile pages and their looks, and the record-built category pages; «Στοιχεία επικοινωνίας» / "Contact details" on /showrooms and on each showroom's page. Nothing changes to the eye. |
| BR-17 | `03a8b74` | Home's brand logos go through the image optimizer at their slot's width. The header wordmark has a `sizes`. |
| BR-08 | `0aa0eb5` | A file to download is a plain `<a download>`, so nothing fetches it before a click. Links to pages stay `next/link`. |

**Tests.** Every fix has a test that failed before the change and passes now:
- BR-05: `technical-phones.spec.ts`. The pinned-room tests failed on the earlier build, for example 73.66 < 120 at 320px.
- BR-07: `brand-focus.spec.ts`.
- BR-22: `listings-phones.spec.ts`, `listing-cards-phones.test.tsx`.
- BR-14: `frameless-error.test.tsx`, `error-contact.test.ts`, `layout.test.tsx`.
- BR-15: `empty-listings.test.tsx`.
- BR-16: `tests/mail/enquiry.test.ts`, `enquiry-nojs-fields.spec.ts`.
- Charts: `collection-charts.test.tsx`, `colour-charts.spec.ts`. The pixel test found no ring on any side with the inset ring, and finds all four sides now.
- CN-15: `tests/site/visit-enquiry-wording.test.ts`. Run against `c7015f2`'s messages, 6 of its 7 tests fail.
- BR-19: `listing-headings.test.tsx`, `heading-order.spec.ts`.
- BR-17: `logos-optimizer.test.tsx`.
- BR-08: `download-link.test.tsx`, `download-prefetch.spec.ts`.

The Chrome specs take their pages from the records (`tests/e2e/records.ts`); no test names a collection, brand or product.

### BR-05: the eight pages at 390px (Greek)

How far the page scrolls sideways once the technical table is open, and the table's box and width:

| Page | Sideways scroll, before → after | Box, before → after | Table width |
|---|---|---|---|
| mutina-din | 348 → 0 | 720 → 354 | 720 |
| mutina-faces-figures | 348 → 0 | 720 → 354 | 720 |
| florim-glam-luxe | 348 → 0 | 720 → 354 | 720 |
| kronos-pierre-vive | 348 → 0 | 720 → 354 | 720 |
| florim-sensiterre | 802 → 0 | 1174 → 354 | 1174 → 720 |
| euval-matheria | 765 → 0 | 1137 → 354 | 1137 → 1075 |
| antonio-lupi-street | 709 → 0 | 1081 → 354 | 1081 |
| mutina-emisferi | 348 → 0 | 720 → 354 | 720 |

Other widths, sideways scroll before → after:

| Width | Before | After |
|---|---|---|
| 320 | 418 (five pages), SensiTerre 872, Matheria 835, Street 779 | 0 (box 284) |
| 390, English | 348, SensiTerre 807, Matheria 768, Street 719 | 0 |
| 761 | SensiTerre 435, Matheria 399, Street 343 | 0 (box 715) |
| 1024 | 180 / 144 / 88 | 0 (box 963) |
| 1051 / 1100 / 1200 | SensiTerre 154/107/10, Street 62/14/0, Matheria 118/70/0 | 0 |
| 1440 | 0 | 0 |

- **1440:** SensiTerre's 1,174px and Street's 1,081px tables used to run past the files column; they now scroll inside its 874px box.
- **Pinned column at 390px, first commit alone:** the first value started at 69 to 356px into a 354px box; SensiTerre's label column was 713px wide. No value showed on SensiTerre or Emisferi.
- **Pinned column after `465a0c6`:** 144px at 320 and 390, 216px at 761 and 1024.

### Every string a visitor reads that changed or is new (Greek / English)

| Key | Greek | English | Where |
|---|---|---|---|
| `ds.visit` | «Ραντεβού σε showroom» → «Κλείστε ραντεβού» | "Book a showroom visit" → "Book a visit" | the help block under listings, empty states |
| `site.shell.planVisit` | «Σχεδιάστε μια επίσκεψη ↗» → «Κλείστε ραντεβού ↗» | "Plan a visit ↗" → "Book a visit ↗" | the footer |
| `site.showrooms.planVisit` | «Προγραμματίστε επίσκεψη» → «Κλείστε ραντεβού» | "Plan a visit" → "Book a visit" | Home's showrooms, a collection's showrooms column |
| `ds.request` | unchanged «Αίτημα» | "Request" → "Enquiry" | a document sent on request |
| `ds.availability` | unchanged | "Availability is confirmed with your request." → "…with your enquiry." | |
| `site.enquiry.sentType` | unchanged | "Request: {type}. …" → "Enquiry: {type}. We reply to the email address you gave." | after sending |
| `site.enquiry.sentAbout` | unchanged | "Request: {type}, about {items}. …" → "Enquiry: {type}, about {items}. We reply to the email address you gave." | after sending |
| `site.collectionsPage.notListed` (new) | «Οι συλλογές δεν έχουν καταχωριστεί ακόμη στον ιστότοπο.» | "The collections are not listed on the site yet." | |
| `site.showroomsPage.notListed` (new) | «Τα showrooms δεν έχουν καταχωριστεί ακόμη στον ιστότοπο.» | "The showrooms are not listed on the site yet." | |
| `site.collection.chartRow.open` (new) | «Δείτε το χρωματολόγιο σε πλήρες μέγεθος: {chart}» | "See the colour chart at full size: {chart}" | each chart link's accessible name |

Existing words now shown in new places:
- On the error page: `site.enquiry.contactUs` («Μπορείτε να μας καλέσετε ή να μας γράψετε:» / "You can call or write to us:"), `tpl.enquiryForm.email` («Email»), and the showrooms' names, phones and email from the records.
- On the empty Collections page: `site.listing.nothingListed` («Χωρίς καταχωρισμένα προϊόντα» / "No products listed") as the kicker.
- Hidden headings: `site.common.collections`, `site.contactPage.details`.

`messages/register.json` notes the three system values that were replaced (`visit`, `request`, `availability`).

**Message keys added:** `site.collectionsPage.notListed`, `site.showroomsPage.notListed`, `site.collection.chartRow.open`, in both languages.

### Changes outside my files (the smallest I could make)

- `components/prototype/CollectionsView.tsx`, `CategoryViews.tsx`, `ShowroomViews.tsx` (Catalogue's): the hidden h2s (BR-19) and the empty states (BR-15).
- `components/prototype/record-collection-card.ts` (Catalogue's) and `components/ds/Media/sizes.ts`: the card's `sizes` (BR-22).
- `components/floor-bath/home/brand-line.ts`, `home/BrandLine.tsx`, `Wordmark/Wordmark.tsx`: BR-17.
- `lib/mail/enquiry.ts`, `lib/mail/result.ts` (Edge's): the order of the checks (BR-16).
- `app/[locale]/layout.tsx`, `lib/content/index.ts` (new export `getErrorContact`), and the new files `lib/content/error-contact.ts`, `components/site/ErrorContact.tsx`, `components/site/FramelessError.tsx`: BR-14.
- Existing tests adjusted:
  - `tests/app/layout.test.tsx`, `fonts.test.ts`, `tests/security/rendering.test.ts`: mock server-only.
  - `tests/content/index.test.ts`: the layer's function list.
  - For CN-15: `tests/floor-bath/home.test.tsx`, `shell-data.test.ts`, `tests/app/ds-preview-captions.test.tsx`, `tests/parity/wording.ts`, `tests/parity/component-parity.test.tsx`.

**Parity tests.** They pinned the system's own `visit` and `request` values as kept. CN-15 replaces them through the register's `replacement` mechanism, as `availability` already was. The tests now assert the replacements and still refuse an ambiguous one. What they protected still holds: a ported component's words equal the system's unless the register names a replacement. The vendored system is untouched.

## 2. How I checked it

**Final checks** on the final tree, after the last build, inside one hold of the lock:

| Check | Result |
|---|---|
| `npm run lint` | 0 |
| `npm run typecheck` | 0 |
| `npm run content:check` | 429 files, no problems (review stage) |
| Whole unit suite | 340 files, 4,957 passed, 8 skipped |
| `npm run build` | exit 0, the same 4 warnings as the base build (`lib/content/sources/files.ts`) |
| `npm run verify` | all 4 checks passed: 846 record pages (18 redirects), 38,382 links on 898 pages, 1,543 files with no colour or font literal, 3,338 spec values sourced |
| Chrome suite, own config, `channel: "chrome"`, pass A (`chromium` + `controls`) | 481 passed, 2 skipped, 0 failed |
| Chrome suite, pass B: `enquiry.spec.ts` on its own server at 3424 | 32 passed |
| Chrome suite, pass B: the preview route's refusal test | 1 passed |

**My specs on the base build** before the fixes:

| Spec | Failed |
|---|---|
| technical-phones | 33 |
| brand-focus | 4 |
| listings-phones | 2 |
| download-prefetch | 1 |
| heading-order | 28, plus the sub-category test |
| colour-charts | 3 |
| enquiry-nojs-fields | 4 |

**Measurements:**
- **BR-22**, page height at 390px:

  | Page | Before → after |
  |---|---|
  | /collections | 23,151 → 7,830 (320px: 20,472 → 7,390; 761 and 1440 unchanged) |
  | tiles | 6,950 → 3,284 |
  | wall panels | 6,082 → 2,995 |
  | kitchens | 2,325 → 1,946 |
  | /brands/mutina | 6,081 → 4,956 |
- **BR-17, Home:**

  | | Before | After |
  |---|---|---|
  | Brand logos, 1440 | 29 logos, 181,190 bytes | 42 logos, 54,978 bytes (more of the sliding line was in view while measuring) |
  | Brand logos, 390 | 23 logos, 177,088 bytes | 21 logos, 44,298 bytes |
  | Header wordmark | 10,870 bytes (w=1920) | 3,516 (w=256) at 1440; 1,568 (w=128) at 390 |

  The brand band looks the same: 0.095% of its pixels differ.
- **BR-08:** the review-only sample /products/dave-cabinet-highline at 390px fetched a 9,894,907-byte PDF with no click; it now fetches nothing.
- **BR-16:** an empty form sent at once without scripts lands at #enquiry (y 304 at 1440, y 187 at 390).
  - Before: the only message stood far below (y 1380 / 2233) and no field was marked.
  - After: the error summary stands at the landing point, and the name, email and consent fields are marked, the same as a send after 3.6 s.
- **Chart ring fix:** nothing on the page moves at 390, 761, 1050, 1051 and 1440px (positions measured).
- **HTML accounting:** 860 pages crawled on the base build and on the first after-build, every difference traced to an intended change. Changes since then are stylesheet-only on served pages, plus the empty-only Showrooms hero.

**Pages looked at:**
- 390 and 1440 for every change.
- 320 and 761 where a breakpoint is involved: listings, technical tables.
- 1024 and 320/761 for the pinned column: the table region at start and end of scroll, SensiTerre and Emisferi.
- Empty states on a scratch content folder that holds only the site record and the taxonomy.
- The error page on a scratch folder where one record fails its check.

**Lock queue.** My build was queued three times. One background run was stopped at its 30-minute limit, and one flock gave up after 50 minutes. The first check run failed at once because `time` does not exist in `sh`; it was rerun clean. Earlier, `kill` of my own queued build was refused; I did not work around it.

## 3. Not verified

- Firefox and WebKit: not run, they are not installed here.
- Real phones, real touch scrolling, screen readers. The hidden h2s, the chart link's name and the region's label were checked in the DOM only.
- A production-stage build. BR-15 and BR-14 were seen in the review stage with scratch content folders standing in for production.
- `app/global-error.tsx`: unchanged and unreached. No failure I could cause reaches it; a stage mismatch is caught by instrumentation, which answers a plain "Internal Server Error".
- Real mail: the "Enquiry: …" answer after a send is covered by unit tests only.
- Test coverage (`test:coverage`) was not run.
- /brands/mutina has no usable "before" shot (my tool cut only the heading); the page height was measured instead.
- Whether the in-frame error page also shows the squeezed no-kicker hero on a phone (section 6) was not seen; it is inferred from the rule.

## 4. Choices made on the owner's behalf

1. **BR-05 at every width**, not only on phones: the widest tables still widened the page up to 1,200px.
2. **Pinned column bound below 1051px** at the configuration table's widths, with wrapping labels: without it, two records showed no value on a phone. Collection pages only.
3. **BR-22's lone card and hidden card line** follow the similar collections of wave 6.
4. **BR-19's hidden headings reuse existing words:** «Συλλογές», and «Στοιχεία επικοινωνίας» as Contact titles the same cards.
5. **BR-14's error page uses the first design system's logo, margin and buttons**, because Floor + Bath's stylesheets do not load when the frame fails.
   - Contacts are read from the site and showroom records, each file checked by its own schema.
   - At the production stage, only published records are read; if none passes, no contacts are shown.
6. **BR-15's empty Collections page keeps the empty category page's pattern:** kicker «Χωρίς καταχωρισμένα προϊόντα» plus the sentence. The Showrooms page has no kicker; both use the split arrangement.
7. **BR-16:** an expired form gets a fresh token together with its errors.
8. **Charts:** same tab, no lightbox (neither system has one), the system's ring kept whole.
9. **CN-15 scope:** I changed the link labels only. Left unchanged:
   - The form's type option «Ραντεβού showroom» / "Showroom visit": it names a kind of enquiry, not an action (question 3).
   - The preview route's demo sentences, which stand as the system wrote them.

## 5. Questions for the owner

1. **Product sheets' technical tables** have the same pinned-column defect: on a Nostromo sheet at 390px the label column is 356px wide in a 354px box. Options: A) bound it as on collection pages; B) leave it; C) unpin on phones. **Recommend A.**
2. **From 1051 to 1440px, SensiTerre's and Street's tables now scroll inside the files column.** Options: A) keep; B) design a full-width placement for wide tables. **Recommend A.**
3. **The enquiry form's type «Ραντεβού showroom» / "Showroom visit".** Options: A) keep it as the option's name; B) «Κλείστε ραντεβού» / "Book a visit"; C) «Ραντεβού» / "Visit". **Recommend A.**
4. **«Όλα τα προϊόντα»**, CN-15's third part, not covered by his answer. On brand pages it leads to one collection (Zebis, Inda) or to a whole category of every brand (Zucchetti → /categories/taps). Options: A) name the brand page's link for what it opens; B) keep. **Recommend A.** The file is Catalogue's.
5. **Wording of the empty states**, and whether the empty Collections page keeps the kicker «Χωρίς καταχωρισμένα προϊόντα», which repeats the sentence. Options: A) keep, as the empty category pages do; B) the sentence alone. **Recommend A for consistency**, but B avoids the repetition.
6. **Brand pages' collection cards.** On /brands/mutina, DIN's card lists its long key facts (special pieces with sizes), about 20 lines at half a phone's width; the Collections index shows «8 χρώματα» for the same collection. Options: A) brand pages' cards show the index's counts; B) keep. **Recommend A** ("a card is a name, one line and two or three facts"). The file is `BrandRecordView.tsx`, Catalogue's.

## 6. Found outside my task

- **The sitemap (BR-15's second half).** `app/sitemap.ts` lists `servedPagePaths()` from `components/prototype/site-pages.ts`, whose `FIXED` list always holds `collections` and `showrooms`.
  - It must leave out /collections and /en/collections while no collection is served, and /showrooms and /en/showrooms while no showroom is served. This only matters at the production stage; the review-stage sitemap is empty anyway.
  - /brands is never empty: it lists the owner's 17 brands from code.
- **A hero with no kicker keeps two columns on a phone.** In `styles/floor-bath/pages.css`, `.fb-page-hero--no-kicker .page-hero-grid` has no media query and outranks Floor + Bath's phone rule. The in-frame error page (`ErrorView`, `app/[locale]/(site)/error.tsx`) renders such a hero. I avoided it on my empty Showrooms page and left the rule unchanged.
- **The brand page's collection cards** have no `sizes` and carry long facts (question 6).
- **The phone and email link helpers** used by four site views and the new error page live in `components/ds-preview/demo/props/showroom-card.ts`. They need a new home when phase two retires the demo adapters.
- **`app/global-error.tsx`** is unchanged and still has no logo or contacts.

## 7. For DECISIONS.md

### Pages, wave 8 (2026-11-22)

**The owner's answers** on the page "Afoi Deli cleanup audit", built on `round-17/w8-pages`:

- **Technical data on a phone (BR-05).** "The table scrolls inside its own box, as on product pages."
  - A collection page's open table scrolls inside its labelled region, first column pinned, at every width. The eight pages were 348 to 802px wider than the window at 390px; now none is.
  - Below 1051px the pinned column takes the configuration table's widths and its labels wrap, so the values show beside it.
- **Brand cards (BR-07).** "The same ring as everywhere else": the 2px ring.
- **Listings on a phone (BR-22).** "Two across on phones, like the similar collections": every collection listing below 761px. /collections falls from 23,151 to 7,830px at 390px.
- **"Fix all three" (BR-14, BR-15, BR-16).**
  - The site-wide error page stands in the page's margin with the logo, the showrooms' phones and the email from the records.
  - Collections and Showrooms with nothing published say so plainly.
  - Without scripts, a form sent too soon is told what its fields lack first.
  - The empty pages are still listed in the sitemap: open.
- **Colour charts.** "A chart opens at full size when clicked": each chart is a link to its own file, opened in the same tab.
- **One name for one action (CN-15).** «Κλείστε ραντεβού» / "Book a visit" on every link that books a visit; "Enquiry" in English throughout.
- **Also:**
  - Listings' cards follow a hidden h2 (BR-19).
  - Home's logos and the header wordmark are fetched at their size (BR-17).
  - A download is not fetched before a click (BR-08).

**Checked:** lint, typecheck, content:check, the unit suite (4,957 passed, 8 skipped), build, verify (4 of 4), and the Chrome suite (481 + 33 passed, 2 skipped). Pages were looked at 320 to 1440px.

**Not checked:** Firefox, WebKit, phones, screen readers, the production stage, real mail, coverage.

**Open:** questions 1 to 6 above, and the sitemap.
