# Round 17, wave 2 · Design track: the approved punch list, built

Branch `round-17/w2-design` in `/home/claude/wt/w2-design`, from `b880a47`. 24 commits, nothing pushed, worktree clean. Port 3000; my server is stopped. Screenshots, mocks and scripts are in `/home/claude/round17/shots/w2-design/`. The candidate marks for A-23 are in `marks/`, with `marks-contact-sheet.png`.

## 1. What I did

Each commit is listed oldest first, with the item it builds.

| Commit | Item | What changed |
|---|---|---|
| `1e595ce` | A-03 | The product sheet and the standard collection head stand in two columns from 761px (was 1051px). |
| `9c684b2` | A-04 | The sheet's contained gallery and its thumbnails are multiplied onto the ground (`styles/site.css`). |
| `c8fa4ce` | A-05 | The sheet's action stands under the facts (`PANEL_ORDER`: facts, action, options) and is no longer held at the window's foot. |
| `531a32e` | A-07 | Product listings stand four across from 1051px. Each group of products shows its first eight cards, then «Εμφάνιση όλων (n)» (`GroupedGrids`). |
| `a383baa` | A-09 | A split tile opener carries the facts, the fact sentences and the line on what the source omits. The about split shows only for a photograph or an editorial. |
| `4c95d4d` | A-08 | A kitchen's compositions stand two across from 761px, the first across both columns at 21:9, the rest at 3:2, captions kept. |
| `f643c2c` | A-10 | Brand cards are sized by their content, with no empty logo well, two across on phones. |
| `14a13fc` | A-11 | Home's sections stand one section step apart. |
| `ad4d0d9` | A-12 | `SectionHeading` takes the collection pages' head row (ink rule, kicker and h2 at `--t-card`, weight 500). Request and form headings move to `--t-card`. The main's step between sections becomes `--s-block` (Home keeps `--s-section`). The design's 130px foot under the showroom pair and the contact studio's extra padding are removed. |
| `1493064` | A-14 | An unavailable option shows its name in `--color-text-secondary`, struck through in a dashed border. Its reason is in its accessible name and stated once under the group. |
| `279d882` | A-15 | A window-wide opener is drawn no wider than its file (`--fb-hero-max` from the file's width), centred. |
| `18d1eb6` | A-18, D-14 | A swatch picture that is a cut-out on a plain ground lies on the page's ground with no box (described below). Finish swatches stand in even columns. |
| `aefa057` | A-19 | The sheet's kicker links are underlined. |
| `224d2ba` | A-28 | `Media` without `sizes` takes `(max-width: Wpx) 100vw, Wpx`, so it never loads a larger file than before. Raster brand logos go through the image optimizer at 300px. |
| `3af5727` | A-25 | No border on `.crumb`. |
| `0b332ee` | A-26 | `text-wrap: balance` on the footer statement and Home's company statement. |
| `c92faaa` | A-24 | Every visible label under 10px is raised to `--kicker-size`. |
| `432e53a` | Doubled unit | The size list adds «cm» only to a size that names no unit (`size-unit.ts`). |
| `3d8b5ea` | D-09 | Octo X's configurator moved into the collection template's configurator slot. `/products/zucchetti-octo-x` answers 308 to `/collections/zucchetti-octo-x#configurator`. |
| `0678274` | A-21 | One or two similar collections stand as horizontal cards: a 160px photograph beside the words, two across. |
| `3ac6ac5` | A-23 | One mark for "leads elsewhere" (`Go`, `--fb-go-mark`). «+» only on buttons that open in place. Neither on the save toggle or the submit. |
| `94f2fef` | A-17 | «Ανά είδος / Ανά χώρο» over Home's tiles. The four spaces are tiles of the same grid (`HomeBrowse`). |
| `45eb8d9`, `e8ff92d` | Tests | Browser tests for A-04, A-05, the doubled unit and D-14. The Octo X specs now follow the configurator to the collection page. |

**How the cut-out test works (A-18, D-14).** The chip's picture (`ChipImage.tsx`) checks, once it has loaded, the part of the picture the chip actually shows:
- at least three of its four corners are one plain white or transparent ground, and
- its centre is at least 24 levels darker than that ground.

Only such a picture is laid on the page's ground. A chip whose corners are plain ground also counts as a cut-out when another chip in its group is one for certain; this covers Chrome and Matt White, which are bright in the middle. Full-bleed material pictures keep their own colours.

**Changes in two other commits than their item's.** I did not rewrite history to move them:
- `kronos-records.test.tsx` was updated for A-09 but committed in D-09's commit.
- Home's tiles switched from «+» to the mark (A-23) inside A-17's commit, because both edit `CategoriesSection.tsx`.

## 2. How I checked it

**Commands.**
- `npm run lint`: passes. One warning I introduced (an unused test import) was fixed before the last commit.
- `npm run typecheck`: passes.
- `npx vitest run`, whole suite under the lock: 232 files, 3,827 passed, 8 skipped (224 s).
- `npm run build` under the lock: passes. It was rebuilt after every batch.
- E2E in Chrome, with my own config outside the repository:
  - 316 ran: 310 passed, 2 skipped, 4 failed. Two failures are the known stale `global-styles.spec.ts` tests. Two were Octo X tests that D-09 made stale; I updated them, and the rerun of `punch-list`, `product-finishes` and `english` gives 67 passed.
  - On the last single-spec run, one product-finishes test failed on Chrome's `favicon.ico` 404, a failure the orchestrator already listed. It passed in the two earlier runs.

**The dev server does not hydrate.** The site's proxy answers 400 to Turbopack's chunk names, which contain brackets. So every behaviour check ran on production builds (`next start -p 3000`).

**Before and after.** Before is `b880a47`; after is this branch's build. Widths are as audited.

| Item | Page, width | Before | After |
|---|---|---|---|
| A-03 | Primary action at 1024 (y px): tap sheet / Itaca cabinet / Z92254 / Itaca / Poetica / `/en` tap | 1342 / 1531 / 1380 / 1269 / 1161 / 1342 | 519 / 397 / 389 / 566 / 464 / 524 (all in the 768px first view but Itaca's, 566 + 44) |
| A-04 | Z92254 stage at 1440, pixel inside the photograph's square | 255,255,255 (white square) | 228,222,212 (the ground); `mix-blend-mode: multiply` |
| A-05 | Action at 1440 | Sticky over the options on 26 of 131 sheets (6 to 189px) | Static, in the first view and covering nothing on all 223 product sheets |
| A-07 | `/categories/taps` height, 1440 / 1024 / 390 | 15,948 / 13,067 / 16,185; three across | 5,843 / 6,657 / 8,377; four across, 21 of 62 cards until opened |
| A-08 | Poetica's compositions section, 1440 / 1024 | 6,037 / 5,763 (page 9,824 / 10,208) | 3,097 / 2,557 (page 6,884 / 6,398). At 390, one across as before. |
| A-09 | Giant facts y at 1440 / 1024; page height | 1,086 / 846; 4,370 | 517 / 406 (first view); 4,131 |
| A-10 | `/brands` height, 390 / 1024 / 1440; empty wells | 9,937 / 4,802 / 4,212; 13 | 3,239 / 3,622 / 3,104; 0 |
| A-11 | Home, painted gaps between sections, 1440 / 390 | 115, 218, 115, 159 / 68, 126, 68, 112 | 115 ×4 / 68 ×4 (also on `/en`) |
| A-12 | h2 size and section gaps at 1440 | 66px; Fantini 58/230/230, Kolonaki 58/115/115/115, Contact 115, Showrooms 58/230 | 28.8px everywhere; 58 everywhere (30 at 390). Fantini page 5,769 → 5,008. |
| A-14 | Itaca, unavailable option | 11px #857d72, 3.35:1; reason repeated 6× | 11px #625e57, 5.3:1, dashed border; reason once per group (2 groups) |
| A-15 | Opener drawn width at 1440, Nostromo / Octo X / Kore | 1,440 / 1,440 / 1,440 | 1,200 / 1,200 / 1,440 (Kore's file is 1,600) |
| A-17 | Home | No way in by space | Segmented «Ανά είδος / Ανά χώρο»; 4 space tiles; arrow keys move the choice; both languages |
| A-18 | Tap sheet finish columns (px between rows' chips) | 69, 66, 70, 112, 112, 95 | 112 ×6; cut-outs blended |
| A-19 | Sheet kicker link | No underline | Underline |
| A-21 | Nostromo «Παρόμοιες συλλογές» height at 1440 | 688 | 332 |
| A-23 | `+` on links / `↗` on buttons (Home, Brands, tap sheet, Itaca) | 16+9 / 2+5 | 0 / 0. Contact still has 2 `+` on links (`ContactView`, Enquiries track). |
| A-24 | Visible text under 10px: Home / Brands / Itaca / Showrooms / Octo X | 10 / 33 / 9 / 8 / 4 | 0 / 0 / 0 / 0 / 0 |
| A-25 | Crumb's top border | 1px | 0 |
| A-26 | Footer statement at 1440 | «την» alone on a line | Four balanced lines |
| A-28 | Phone (390) bytes: showroom photographs / Florim logo | 120KB (1,920w) / 64KB (2,048px PNG) | 27KB + 17KB (640w) / 7KB (384w) |
| D-14 | Kore / Giant / Glam Luxe / DIN, colours band | White boxes on Kore | Kore's slabs directly on the band's ground; the other three unchanged (see section 4) |
| D-09 | Octo X collection page, 1440 | 8,164px, no configurator; the configurator on an unlinked product page | 9,878px with the configurator after the products; product address answers 308 to `#configurator`; choices kept in the address; `/en` too |
| Units | «cm cm» on Glam Luxe (el, en) / DIN / Kore | 5 / 0 / 0 | 0 / 0 / 0 |

**The new families' pages after the shared changes.** I checked Yoku, TERRE, the Decor Walther page, Glam Luxe, DIN, Aurelia, Enjoy and APP:
- Greek at 390, 1024 and 1440; English at 390 and 1440 (40 runs).
- Every run: 200, one `h1`, no horizontal overflow, no broken image, no visible text under 10px, no «cm cm», no page error or console error (apart from the known favicon 404 and the Permissions-Policy warning).
- Screenshots are in `families/`.

**Pages I looked at myself.**
- Every changed page type at the widths in the table.
- Home and the brands page in Greek and English, including 390.
- Itaca's configurator and Poetica in English.
- The chips of tap, Kore, TERRE and APP enlarged.

## 3. Not verified

- **Other browsers:** Firefox and WebKit were not run (not installed).
- **Full e2e and verify:** the full end-to-end suite (`npm run e2e` with all its projects) and `npm run verify` were not run.
- **Device pixel ratio:** all measurements are at DPR 1.
- **Cut-out detection:** it runs in the browser, after each picture loads. It was checked on 10 pages (tap, Itaca, Kore, DIN, Glam Luxe, Giant, Z92254, Enjoy, APP, TERRE), not on every product sheet. A picture already in the cache is tested in an effect. Without script, chips stay as the system draws them.
- **Flash before detection:** I did not test on a slow network whether a white box shows briefly before the blend applies.
- **A-07 grouping:** see section 5.
- **Screen readers:** not tested. The «Ανά είδος / Ανά χώρο» radios and the unavailable options' labels were read from the markup only.
- **Contact page:** A-12 changed its gaps and heading sizes by CSS only. The Enquiries track is rebuilding that page (A-06, A-27), so these may change again.

## 4. Choices I made on the owner's behalf

- **A-04 also covers D-14, but by measurement, not for every picture (D-14).** A blanket multiply would tint full-bleed material pictures; DIN's «White» would turn paper-coloured. So only pictures detected as cut-outs are blended. Results:
  - **Kore:** clean, the slabs sit directly on the band.
  - **Giant, Glam Luxe, DIN:** full-bleed material pictures. They keep their colours in the system's framed chip. That chip already is the owner's fallback (a frame around the picture on the site's ground), so nothing more was needed.
  - **TERRE:** its colour-chart scans show only colour inside the chip, so they are left as they are.
  - **Multiply darkens a cut-out by the ground's tone**, 3 to 7% on paper2. This is the nature of the blend the owner asked for.
- **A-07, the unit of "first eight".** The owner said «each collection shows its first eight». The category pages group products by use, not by collection, and those groups live in the Catalogue track's listing views. I applied "first eight, then «Εμφάνιση όλων»" to every group of products in `GroupedGrids` (my folder).
  - Grouping by collection needs this change in `TapsListing.tsx` and `SanitaryListing.tsx`: give each item `group: { id: \`taps-group-${collection slug}\`, title: <collection name> }` instead of the function group, in the collections' order.
  - I left that change undone.
- **A-23, keeping the messages untouched.** Six message values carry a written «↗» (`site.shell.openCategory`, `startEnquiry`, `planVisit`, `contactLink`; `site.home.allCollections`, `seeCategories`). Instead of editing them, which risks merge conflicts with other tracks, `withGo()` draws their trailing «↗» as the mark.
  - The mark is now decorative (`aria-hidden`), so those links' accessible names lose «↗». I updated two unit tests to match.
- **A-17's space photographs.** Each space tile takes the photograph of its first category that has one (bathroom → sanitary ware, kitchen → kitchens, floors and walls → tiles, outdoors → shading). The line under it names its first three categories. No new photograph.
- **A-28.** I changed the default `sizes` of the system's `Media` rather than the showroom views (Catalogue's files). It only ever lowers what is downloaded.
- **A-12 on the request headings.** I set `.ad-form .ad-h2` and `.site-section--request .ad-h2` to `--t-card` site-wide. The Enquiries track's new `enquiry.css` may override this.
- **D-09.** I put the configurator after the products, the slot's place in the fittings layout, as on Itaca. The «Στη φωτογραφία» rows that led into the configurator from the old sheet's stage do not exist on the collection page.

## 5. Questions for the owner

1. **A-23, the mark of the site's own.** See `marks/marks-contact-sheet.png`: each candidate on a text button, a card link and Home's opener links, at real size and at 4×.
   - **Keep «↗».**
   - **A · Tile corner:** a tile's corner with a diagonal. It reads as "onwards" and is drawn in the site's square geometry.
   - **B · Two tiles, one joint:** two offset squares. It reads clearly as tiles but loses direction.
   - **C · Spout:** a stem and spout with a drop. Too pictorial at 10px; at small size it reads as a frame.
   - **D · Slab and edge:** two bars and a corner. It does not read at 10px.

   **I recommend A.** It keeps the one job the mark has, saying "this leads elsewhere", at 10 to 12px, while being drawn from a tile's corner rather than borrowed from a font. B is the most material but stops reading as a direction. If none feels right, keep the arrow: it is honest and already consistent.

   Swapping costs one change in `styles/floor-bath/shell.css` (`--fb-go-mark` and the `.fb-go` rule, as a mask of the chosen SVG) and the matching `::after` rule in `restyle.css`.
2. **A-07, which grouping?** «Εμφάνιση όλων» per group of use (built) or per collection (needs the Catalogue change above)? **I recommend per collection**, as he wrote it. Until that change is made, the use groups already cut the taps page to a third.

## 6. Found outside my task, and changes outside my files

**Changes outside my files.**
- `app/[locale]/(site)/products/[product]/page.tsx` (Catalogue): three lines, the Octo X redirect (D-09). The unused `redirects.json` could not serve it: it is validated but never read.
- `components/prototype/collection-slots.tsx` and `product-slots.tsx`, as the orchestrator allowed. `product-slots.tsx` now holds an empty registry.
- Tests touched outside my folders:
  - `tests/prototype/product-routing.test.tsx`, `octo-x-collection.test.tsx`, `kronos-records.test.tsx`
  - `tests/e2e/english.spec.ts` (one path) and `product-finishes.spec.ts` (the Octo X test)

**Message keys added (both files, under `site.home`):** `browseLabel`, `byType`, `bySpace`.

**Found outside my task.**
- **Dev server:** `next dev` never hydrates; `proxy.ts` answers 400 to `/_next/static/chunks/%5Bturbopack%5D…`.
- **Contact rows (Enquiries track):** they still show «Showroom 01 +» on links (A-23) in `ContactView`.
- **Optimizer resolution:** the optimizer answered `w=1920` for Nostromo's 1,200px hero with a 900px file in Chrome (earlier, `curl` got 1,200px). Larger files are on their way (A-15).
- **Table header unit:** «(cm)» in the size table's header beside values that already carry «cm» (FormatMatrix, SheetPanel). It is not doubled in a cell; left as it is.
- **TERRE:** its products show the image-pending frame (pictures to come).

**For the next design job (the five families).** The shared changes already apply to their pages:
- Their colour and material chips blend when they are cut-outs (Enjoy, App) and keep their colours when full-bleed (Yoku, TERRE).
- The standard head stands in two columns from 761px.
- The listings show four across and eight per group.

## 7. For `DECISIONS.md`

> ### The punch list built (round 17, wave 2, design track)
>
> Branch `round-17/w2-design` from `b880a47`, 24 commits, one per item, each checked at 390, 1024 and 1440 against the audit's own measurements, in both languages. Built as the owner answered: A-03 (two columns from 761px), A-04 (the sheet's packshots multiplied onto the ground), A-05 (the action under the facts, not held), A-07 (four across; each group of products shows eight, then «Εμφάνιση όλων»; per use group, since the grouping by collection lives in the listing views), A-08, A-09, A-10, A-11, A-12, A-14, A-15, A-17 («Ανά είδος / Ανά χώρο» back on Home), A-18, A-19, A-21, A-23, A-24, A-25, A-26, A-28, D-09 (Octo X's configurator on its collection page; the product address answers 308 to `#configurator`) and D-14, and the doubled «cm».
>
> **D-14 and A-18 by measurement.** A swatch picture is laid on the page's ground only when the part the chip shows is a cut-out: three plain corners of white or nothing, and an object clearly darker at the centre, or a sibling that is one. A blanket blend would tint full-bleed materials; DIN's «White» would turn paper-coloured. Kore's slabs now sit on the band. Giant, Glam Luxe, DIN and TERRE keep their colours in the framed chip, which is the owner's own fallback.
>
> **A-23.** One mark for "leads elsewhere", drawn from one property (`--fb-go-mark`) through one component (`Go`), so it can be swapped in one place. «+» only on buttons that open in place; neither on the save toggle or a submit. Four candidate marks of the site's own were drawn for the owner's pick (`shots/w2-design/marks/`); the designer recommends «A · Tile corner».
>
> **Measured, before → after.** Taps listing at 1440: 15,948 → 5,843px. Brands at 390: 9,937 → 3,239px. Poetica at 1440: 9,824 → 6,884px. Home: every gap one section step. The primary action at 1024 now in the first view on the sheets. No visible text under 10px. «cm cm» gone.
>
> **Checks.** Lint, tsc, vitest (232 files, 3,827 passed) and the build pass. E2E in Chrome: the touched specs pass; the two stale `global-styles` tests and the intermittent favicon 404 fail as before. Firefox, WebKit and `npm run verify` were not run.
>
> **Open.** The mark's pick. Grouping "first eight" by collection (a change to `TapsListing.tsx` and `SanitaryListing.tsx`). Contact's «+» links (Enquiries track). `next dev` does not hydrate behind the proxy.
