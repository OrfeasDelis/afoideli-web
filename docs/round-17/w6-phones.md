# Round 17, wave 6 · Phones: similar collections two across on a phone, on every collection page

Branch `round-17/w6-phones` in `/home/claude/wt/w2-design`, from `0dcab98`. One commit, nothing pushed, worktree clean.
It was committed with a plain `git commit` under the repository's identity (OrfeasDelis), with no attribution or co-author line.
My servers (3001 for my build, 3010 for the base) are stopped by PID. The base worktree (`/tmp/w6p/base`) is removed.
Screenshots: `/home/claude/round17/shots/w6/phones/` (32 files and `views.json`). Scripts, logs, crawls and measurements:
`/home/claude/round17/tools-w6-phones/`.

## 1. What I did

| Commit | What |
|---|---|
| `c06e28c` | feat: similar collections stand two across on a phone, on every collection page |

**Before.** Below 761px each similar collection stood alone in its row, its card the full column width with a 4:5 photograph and its line. The section was 1,187 to 2,552px tall at 390px.

**After, below 761px.** This applies on every layout that offers similar collections: tile, fittings and kitchen.
- The cards stand two across, in the system's gaps (`--s-row` between rows, `--fb-c-gap` between columns, 10px on a phone), as the page's product cells stand on a phone.
- **What a card shows** at 172px (390) and 137px (320):
  - its 4:5 photograph (172×215 and 137×171), with the save toggle over it at 44×44 (`--size-touch`);
  - its maker;
  - its name, at the card name size (`--t-card`, 21px);
  - its counts (colours, sizes, surfaces, thicknesses, as the record counts itself).
- **What I dropped: the line under the name** (the record's summary). Measured in that column, it would run 2 to 6 lines at 390 and 2 to 7 at 320. It would make each row uneven and taller, and the collection's own page states it. The Floor + Bath system does the same on a phone: its own `site.css` hides a row's paragraph at ≤760px (`.material p`, `.brand-row p`, `.chapter-list p`).
- **What I kept: the counts.** They are what tells the similar collections apart. They wrap to two or three lines.
- **A card alone in its row** (one similar collection, or the last of an odd number) spans the row. Its photograph stays one column wide and its words stand in the second column, from the photograph's top. This is A-21's horizontal card on a phone. The row is full and every photograph is the same size.
- **Each card is unchanged otherwise.** It keeps its one link, on its name, stretched over the card, and its save toggle, a separate button with `aria-pressed`.
- **Each picture** is fetched for half the column: `calc(50vw - 23px)` replaces `calc(100vw - 36px)` in both slots.

**From 761px up nothing changes.** Every rule at 761px and 1051px, and every image condition from 761px, is as it was.

**Files:**
- `styles/floor-bath/collection-tile.css`:
  - The similar grid's first rule is two columns where it was one.
  - A new `@media (max-width: 760px)` block hides the line in the similar section and sets the lone card.
  - The 761px rule naming the grid's two columns is kept as it was; it now equals the first rule.
- `components/floor-bath/collection/shared/model.ts`:
  - `SIMILAR_SIZES`' phone slot changes.
  - New export `SIMILAR_FEW_SIZES`, moved out of `CollectionFoot.tsx`'s private `FEW_SIZES`.
- `components/floor-bath/collection/shared/CollectionFoot.tsx`: uses `SIMILAR_FEW_SIZES`; the doc comments are corrected (two of them were stacked on one constant).
- Tests:
  - new `tests/floor-bath/collection-similar-phones.test.tsx` (20 tests);
  - `tests/floor-bath/collection-tile.test.tsx` (one expectation: the slot string of the one or two cards);
  - new Chrome spec `tests/e2e/similar-phones.spec.ts` (23 tests).

**Untouched:** records, sidecars, messages, `CLAUDE.md`, `DECISIONS.md`, and vendor and generated files.

**The standard template and the kitchen:**
- The standard template has never offered similar collections, and no collection takes it today. So there is nothing to lay out, and a unit test pins that it renders none.
- Poetica is the only kitchen, so its page has no similar kitchens. The kitchen layout uses the same section and stylesheet, which the unit tests check with one to four kitchens.

## 2. How I checked it

**Tests first.**
- Before the change:
  - The new unit file failed its four sizes and stylesheet tests.
  - Against the base build, the Chrome spec failed 18 of 23. Twelve failed on "each card is half the column" and six on "the lone card's photograph is one column". The five tests that describe what must not change passed (the focus rings, and 761, 1024 and 1440).
- After the change:
  - unit file: 20 of 20;
  - the new file with the five collection test files around it (tile, fittings, families, page, tile model): 163 of 163;
  - Chrome spec: 23 of 23 on the final build.

**Final checks on `c06e28c`:**
- `npm run lint`: 0 (eslint and stylelint).
- `npm run typecheck`: 0.
- `npm run content:check`: 427 files, no problems.
- `npm run build` under the lock: exit 0 (115 s). Its stylesheet is byte-identical to the build the screenshots, crawl and pixel comparisons were made against (the last source edit was a comment), and a crawl of it matches that crawl on all 854 pages.
- **Whole unit suite under the lock: one failure, not mine.**
  - 307 files: 4,620 passed, 1 failed, 8 skipped. That is the baseline's 4,601 plus my 20.
  - The failure was a timeout in `tests/agent-api/media.test.ts`, "refuses a photograph of more pixels than the optimizer is asked to decode" (6.9 s against 5 s, while other agents' jobs ran).
  - Run alone, that file passes 35 of 35. The fittings designer saw the same timeout in wave 5.
- verify's style scan (`scanText` from `scripts/verify.ts`): no colour or font literal in any of my six files.
- Chrome spec alone, with my own config outside the repository (`tools-w6-phones/pw.config.mjs`: Chrome channel, port 3001): 23 passed in 33 s.

**What the Chrome spec checks** (at 390 and 320):
- **Two-across pages:** Kore, Arch, Nostromo and Testadura in Greek; Kore and Testadura in English.
  - The cards stand in two equal columns, row by row, with the photograph over the words.
  - Each name shows whole: no word runs past its box and nothing clips it.
  - Each card has one link, on its name.
  - Each save toggle is at least `--size-touch` and lies on its photograph.
  - The line is not shown.
  - Nothing scrolls sideways.
- **The lone card:**
  - Nostromo with one card, Kore with three, and Testadura in English with one.
  - The card spans the row; its photograph is one column wide; its words stand in the second column from the photograph's top.
- **Keyboard focus:** Tab from the showrooms link rings the first card's save toggle, then the card. Each ring is solid 2px, inside the window, and no box cuts it off.
- **From the breakpoint up:**
  - At 761 and 1024: Kore two across with the line, and Nostromo's horizontal cards with 160px photographs and the line.
  - At 1440: Kore four across with the line.

**HTML of every page:**
- I crawled the base build and mine (854 pages each, Greek and English, all 200).
- **54 pages differ.** They are exactly the 27 collection pages with a similar section, in both languages.
- Each differs only by the similar pictures' `sizes` attribute. Replacing the two old slot strings in the base HTML gives the new HTML byte for byte, and every replaced string sits inside the similar section.
- 30 pages carry four four-across slots (8 tiles and 7 wall-panel lines, ×2). 24 pages carry two slots for one or two cards (3 taps, 3 sanitary, 3 accessories and 3 furniture, ×2).
- `srcset` is unchanged. The other 800 pages are identical.
- Tools: `crawl.mjs` and `htmldiff.py` (from the tile designer); `htmldiff.txt` holds the list.

**Pixels from the first breakpoint up.**
- **What I shot:** 122 full-page pairs, base and mine, each scrolled through with every picture waited for:
  - the 34 collections in Greek at 1024 and 1440;
  - the 27 with similar collections in Greek at 761 (the breakpoint itself) and in English at 1440.
- **Result:**
  - Every pair has the same height, with no broken picture, no 4xx and no page error.
  - **104 pairs are identical.**
  - **18 differ, by 0.000% to 0.036% of their pixels.** No differing region meets the similar section in any of them, so the similar section is pixel-identical in all 122 pairs.
- **What the 18 differences are** (`pixwhere.cjs`, crops in `pixcrops/`), two kinds:
  - **The page index's current-section mark.** It depends on when the scroll-spy fires after the shot returns to the top. Impregnati marks «Αρχεία» before and «Χρώματα» after, or the index text sits a pixel apart (Milled).
  - **Multiplied product drawings and packshots resampled differently:** Aurelia, Octo X, Enjoy, and Nostromo in English.
  - Impregnati has no similar section and byte-identical HTML, yet it differs.
- **Settled re-shoot of those 18:** I waited 2 s at the top before each shot.
  - Base against mine: 13 identical, 5 differ in the same kinds of places.
  - The same base build shot twice: 6 differ (Octo X ×3, Aurelia ×2, Nostromo English). So this noise exists within one build.
- **Where the full-page shots went.** They are not in the shots folder: the pages do not change from 761px. I compared the
  PNGs (573 MB), then deleted them for disk space. What is kept is in `tools-w6-phones/`: the measurements
  (`measure-pix-*.json`), the results (`pixdiff.txt`) and the crops of every difference (`pixcrops*/`).

**Heights at 390** (scrolled through; px; the similar section in the last column):

| Family | Collection | Greek | English | Similar section |
|---|---|---|---|---|
| Tiles | Kore | 8,001 → 6,270 (−1,731) | 7,804 → 6,090 (−1,714) | 2,511 → 780 |
| Wall panels | Arch | 7,800 → 6,128 (−1,672) | 7,698 → 6,026 (−1,672) | 2,334 → 662 |
| Taps | Nostromo | 7,027 → 6,141 (−886) | 6,878 → 5,992 (−886) | 1,287 → 401 |
| Sanitary | Itaca | 11,568 → 10,682 (−886) | 11,372 → 10,486 (−886) | 1,287 → 401 |
| Accessories | BROWNIE | 4,465 → 3,638 (−827) | 4,363 → 3,536 (−827) | 1,187 → 360 |
| Furniture | Testadura | 5,599 → 4,736 (−863) | 5,425 → 4,580 (−845) | 1,264 → 401 |
| Kitchens | Poetica | 7,254 → 7,254 | 6,965 → 6,965 | none |
| Mirrors | Collage | 4,191 → 4,191 | 3,979 → 3,979 | none |
| Natural materials | Matheria | 5,486 → 5,486 | 5,378 → 5,378 | none |
| Parquet | Impregnati | 4,628 → 4,628 | 4,479 → 4,479 | none |
| Radiators | TERRE | 7,692 → 7,692 | 7,481 → 7,481 | none |
| «Σκίαστρα» | Emisferi | 4,685 → 4,685 | 4,536 → 4,536 | none |
| Wellness | Yoku | 5,443 → 5,443 | 5,294 → 5,294 | none |

- **All 68 collection pages at 390** were measured (`tools-w6-phones/heights-390.json`). On every one of the 54 pages with similar collections, the page shortens by exactly the similar section's change: −827 to −1,772px. All 68 have one h1, no sideways scroll and no broken picture.
- **At 320** (the screenshot pages):
  - Kore: 8,980 → 7,475;
  - Arch: 7,409 → 6,023;
  - Nostromo: 7,140 → 6,367;
  - Testadura: 5,683 → 4,933;
  - Poetica: 7,217, unchanged.

**Screenshots I looked at, every one:**
- **Foot shots** (32; the foot of the page from the showrooms to the enquiry's heading), at 390 and 320, before and after:
  - Kore (tiles); Arch (wall panels, four similar lines); Nostromo (taps); Testadura (furniture);
  - Poetica (the kitchen, no similar section; identical before and after);
  - Nostromo with one similar collection (**simulated**);
  - Kore with three (**simulated**);
  - Kore in English.
- **What the simulated shots are.** No collection has one or three similar collections today, so I removed cards in the browser after load. The server's page for fewer collections differs only by the cards and by the grid's class, which changes at two (checked in jsdom for one to four). `views.json` marks both cases SIMULATED.
- **Other things I looked at:**
  - the 761, 1024 and 1440 foots of Kore and Nostromo on the base;
  - the brand page's model grid and Nostromo's product cells at 390, as the existing two-across cards on a phone;
  - the pixel crops of all 18 differences.

## 3. Not verified

- Firefox and WebKit: not run.
- Real phones (iOS Safari, Android Chrome), high-density screens (I shot at device scale 1) and screen readers: not run.
- One and three similar collections on a real page: none exists today. These cases were checked in jsdom and by removing cards in Chrome, not on a served page with that data.
- The kitchen's similar section on a real page: none exists (one kitchen).
- **Widths I did not measure:**
  - **Pages:** checked only at 320 and 390 (the screenshots, the spec and the heights) and at 761, 1024 and 1440. Untested between those: 321 to 389px and 391 to 760px.
  - **600 to 760px:** the cards are 290 to 350px wide and still hide their line. This is by construction; I did not look at it.
- Pixel comparison of other page types (product pages, listings, home): not shot. Their HTML is identical, and the only rule changed outside the phone block names `.fb-tile-similar__grid`.
- Coverage (`npm run test:coverage`): not run.
- The whole Chrome suite: not run, as the brief says. Only my spec was run.

## 4. Choices made on the owner's behalf

1. **On a phone a similar card shows its photograph, maker, name and counts; its line is left out.** Reasons:
   - In half a phone's column the line runs 2 to 7 lines and makes rows uneven and taller.
   - The collection's page states it.
   - The Floor + Bath system leaves a row's paragraph out on a phone in the same way.
2. **A card alone in its row spans it, its words beside its photograph.** This is A-21's horizontal card at phone size. The row reads as full instead of a missing card, and every photograph keeps one size.
3. **"On a phone" means below 761px,** the site's first breakpoint, so 600 to 760px also gets two compact cards.
4. **Names keep the collection card's name size** (`--t-card`, 21px on a phone), as the system's two-across category tiles keep it on a phone (`.category-compact-grid h3`), not the model cards' smaller size. Every current name fits at 137px; «Geometric cover» wraps to two lines.
5. **The counts keep the system's wrapping meta row.** At 320 to 390px a line can end on its «·» separator, as the system draws it wherever a facts line wraps.
6. **The pictures are fetched for half the column on a phone.** A phone downloads a smaller file; nothing from 761px changes.
7. **The kitchen and the standard template get nothing new** (see section 1).

## 5. Questions for the owner

1. **What a similar collection's card shows on a phone.**
   - (a) Its photograph, maker, name and counts; the line is left to the collection's page (built).
   - (b) Its line too. That is 2 to 7 more lines per card, so each row grows by about 40 to 120px.
   - (c) The line only on a card alone in its row, beside its photograph.

   Recommend (a): the cards stay one height per row, and the collection's page says the rest.
2. **A card alone in its row on a phone** (one similar collection, or the third of three; no collection has either today).
   - (a) It spans the row, its words beside its photograph (built).
   - (b) It keeps half the row and the other half stays empty, as a lone small group of products does.
   - (c) Full width, its photograph across the column, as before.

   Recommend (a): it reads as deliberate, and it is the horizontal card he approved for one or two (A-21).
3. **The collection listings on a phone** (outside this task). `/collections` is 23,151px tall at 390, its 34 cards one per row; the tiles category is 6,950px.
   - (a) Keep one per row.
   - (b) Two across, as the similar collections now stand.

   Recommend deciding after he has seen the similar collections on his own phone; (b) if he likes them.

## 6. Found outside my task

- **Collections that offer no similar collections.** Seven collections are alone in their category, so their pages have no similar section and do not change: Poetica (kitchens), Collage, Matheria, Impregnati, TERRE, Emisferi and Yoku. Categories hold 1, 3, 7 or 8 collections, and the limit is four, so no page has one or three similar collections today.
- **The standard template** has no similar section. If a collection takes it later and should offer similar collections, `StandardLayout` needs `SimilarSection` (not built).
- **The unit suite's one failure** is the `tests/agent-api/media.test.ts` timeout under load (section 2), not my code.
- **For anyone comparing screenshots:**
  - Two full-page shots of the same build differ in the page index's current-section mark and in multiplied product drawings, as in section 2.
  - Waiting at the top after scrolling through removes most of the index differences (13 of 18 then matched); the drawings still vary.
- **The names' glyphs** reach 2 to 3px past their 1.1 line box at every width, so `scrollHeight` exceeds `clientHeight`. Nothing hides them; it is the approved style. My spec tests clipping and sideways overflow instead.
- **`CLAUDE.md` section 3 is stale here.** It still says collection cards stand "three, two and one across". The owner's answer now sets two across on a phone for similar collections; like the other Floor + Bath departures, the rounds outrank it (`CLAUDE.md` is never edited).

## 7. For `DECISIONS.md`

> **Round 17, wave 6 · Similar collections two across on a phone (Design track, phones).**
> - **The owner's answer (22 November):** "Two across, on every collection page".
>   - Below 761px the similar collections at a collection page's foot stand two across on every layout that offers them: tile, fittings and kitchen. The standard template offers none.
>   - From 761px nothing changes.
> - **What a card shows on a phone.**
>   - A card half a phone's column shows its photograph, maker, name and counts. Its line is left to the collection's own page.
>   - A card alone in its row (one similar collection, or the last of an odd number) spans the row with its words beside its photograph, as A-21's horizontal cards.
>   - Each card keeps its one link on the name and its 44px save toggle. Its picture is fetched for half the column.
> - **At 390px:**
>   - tile pages are 1,696 to 1,772px shorter;
>   - wall-panel lines 1,672 to 1,690px;
>   - taps, sanitary, accessories and furniture pages 827 to 922px;
>   - the seven collections alone in their category are unchanged.
> - **Checked:**
>   - the HTML of all 854 pages: 54 differ, only by the similar pictures' `sizes`;
>   - full-page pixels at 761, 1024 and 1440: the similar section is identical in all 122 pairs;
>   - a Chrome spec at 390 and 320.
> - **Awaiting the owner:**
>   - the line left out on a phone;
>   - the lone card's arrangement;
>   - whether the collection listings follow.

## The owner's answer built, and how to see it

- **"Similar collections on a phone: Two across, on every collection page".** Built in `c06e28c`.
- **How to see it.** On a phone, or in a window narrower than 761px, open a collection with similar collections and scroll to «Παρόμοιες συλλογές»:
  - `/collections/kronos-kore` (four, tiles);
  - `/collections/4design-arch` (four lines);
  - `/collections/fantini-nostromo` (two, taps);
  - `/en/collections/inda-testadura` (two, furniture, English).

## Shared files changed

- `components/floor-bath/collection/shared/CollectionFoot.tsx`: the foot shared by the tile, fittings and kitchen layouts.
- `components/floor-bath/collection/shared/model.ts`: the `SIMILAR_SIZES` value; new `SIMILAR_FEW_SIZES`.
- `styles/floor-bath/collection-tile.css`: the similar collections' rules.
- `tests/floor-bath/collection-tile.test.tsx`: one expectation.

None of these were touched: `scripts/lib/digest/*`, the record schemas, the view resolvers, `messages/*.json`, or the list tests.

## Message keys added

None.

## What a later agent must still do

- The orchestrator: run the whole Chrome suite on the merged branch. `tests/e2e/similar-phones.spec.ts` (23 tests, about 30 s) joins it.
- If the owner answers question 1 (b) or (c), or question 2 (b) or (c), only the `@media (max-width: 760px)` block in `collection-tile.css` changes, with its tests.
- If he answers question 3 (b): the listings' grid (`ad-grid--collections`) is a separate task.
