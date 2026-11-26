# Round 17, wave 4 · Design track, part 4: the owner's answers on the family layouts

Branch `round-17/w4-design` in `/home/claude/wt/w2-design`, from `round-17/finalize` at `55d637d`. Four commits, one per item, each with a blank line after its subject. Nothing is pushed and the worktree is clean. My servers (3001, and the base build on 3010) are stopped by PID, and the base worktree has been removed. Screenshots are in `/home/claude/round17/shots/w4-design/{before,after}` with `measure-*.json`. They cover 9 collections at 390, 1024 and 1440 in Greek and English, each page scrolled through before the shot.

## 1. What I did

| Item | Commit | What changed |
|---|---|---|
| 3. Empty frame in the tile grid | `bdf90dc` | The ungrouped card grid (tile and standard layouts, `ProductsSection`) sets products with a picture as cards and those without as lines of names under them, in the record's order. Pierre Vive's Battiscopa is now a line. `pictureless: "lines"` is now the default for every family. Kitchens keep `"cells"`: their compositions are an editorial sequence with the system's placeholder. |
| 4. White product on its page | `8cede46` | The product sheet's gallery stage and thumbnails draw through `ContainedImage`, so a large, light object on white marks its frame and a contained gallery keeps it unblended (`styles/site.css`). Every other packshot stays multiplied (A-04). **What I found:** the white thermostat's own page was already on its white ground on `55d637d`. It has one picture, which `Media` draws, and wave 3's change to `Media` already covered it. My wave 3 report guessed otherwise without checking; that guess was wrong. This commit is needed only for a white product with two or more pictures, and no record has one today. |
| 1. Small groups side by side | `d110c6f` | The groups stand in the cells' columns: two across, three from 761px, four from 1051px. A group of one or two cells takes as many columns. Every other group, a group of lines only, and a page's one group take the whole row. Each group keeps its own band, count, index entry, and the lines under its cells. Groups are placed in the page's order without back-filling, so reading and focus order are the DOM order. A small group that does not fit the rest of its row starts the next row. |
| 2. First eight | `dc47106` | Each group, and the ungrouped grid, shows its first eight cards. The rest sit in a native `<details>` whose summary is the system's ghost button and A-07's wording, «Εμφάνιση όλων (n)» / "Show all (n)", with n counting every product of the group. The «+» turns to × while open. It opens in place without scripts. Each fittings cell now carries its product's slug as its `id`, and the browser opens the disclosure for a link to a folded product (checked with scripts off). Lines of names follow the disclosure. `GROUP_FIRST` moved to a plain module (`components/ds/FilterBar/group-first.ts`), read by both the listings and the collection pages. |

**What I chose for item 1:**
- **At 390** there are two columns. A group of two takes the row; two groups of one share it.
- **At 1024** there are three columns: 1+2, 2+1, or 1+1+1.
- **Three small groups at 1440:** 1+1+1 or 2+1+1 share a row; 2+2+1 puts the last group on the next row.
- **No back-filling:** I did not let a later small group fill a gap left earlier (no `dense`), because the order must follow the page. So at 390, Aurelia's Μπιντέ (1) stands alone at half width and Ντους (2) takes the next row.
- **Which groups count as small:** "small" counts a group's cells, not its lines. TERRE's «Θερμαντικό σώμα» (1 card, 2 lines) stands one column wide, its two lines stacked under the card.

**Message keys added:** none. The fold uses `tpl.swatchGroup.showAll`.

**Changes outside my files:** none.
- Tests: new `tests/floor-bath/collection-groups-fold.test.tsx`; additions to `collection-families*.test.*`, `collection-model.test.ts` and `tests/e2e/families.spec.ts`.
- No record, message, Records or Enquiries file was touched.

## 2. How I checked it

**On `dc47106`, all passing, the heavy ones under the lock:**
- `npm run lint`: 0
- `npm run typecheck`: 0
- `npm run content:check`: 268 files, no problems
- whole unit suite: 289 files, 4,432 passed, 8 skipped
- `npm run build`: 0
- `npx playwright test --project=chromium --project=controls`: 373 passed, 2 skipped, 0 failed

**The new browser tests** (`families.spec.ts`):
- Pierre Vive: no empty frame, the skirting is a line.
- Product pages: the white thermostat's sheet picture blends `normal`; the black thermostat, Nostromo 5002E903WF, App AP62A, Zucchetti R96545 (12 pictures) and Enjoy EJBI (3) blend `multiply`, stage and every thumbnail.
- App at 1440, 1024 and 390: the groups' boxes follow the page's order, the bidet and the other piece share a row, and there is no sideways scroll.
- Itaca: 8 basins visible, «Εμφάνιση όλων (11)», opening and closing.
- With scripts off: the summary opens the rest, and `#<slug>` of a folded product opens its disclosure and shows the product.

**Heights (px), before (`55d637d`) → after:**

| Page | 390 el | 1024 el | 1440 el | 390 en | 1024 en | 1440 en |
|---|---|---|---|---|---|---|
| Itaca | 12037 → 11501 | 10009 → 9700 | 8019 → 7701 | 11822 → 11306 | 9945 → 9636 | 8019 → 7701 |
| Nostromo | 11536 → 6960 | 10316 → 6177 | 8260 → 4737 | 11353 → 6811 | 10226 → 6121 | 8260 → 4737 |
| Octo X | 13500 → 12445 | 12185 → 11551 | 9634 → 8982 | 12991 → 11986 | 11983 → 11349 | 9580 → 8945 |
| Flaminia App | 7978 → 7648 | 6093 → 5644 | 5963 → 5480 | 7802 → 7496 | 6038 → 5588 | 5963 → 5480 |
| Aurelia | 6861 → 6855 | 6872 → 6430 | 6196 → 5724 | 6715 → 6710 | 6816 → 6374 | 6196 → 5724 |
| Enjoy | 6935 → 6935 | 6482 → 6480 | 5736 → 5731 | 6691 → 6691 | 6410 → 6407 | 5736 → 5731 |
| TERRE | 7287 → 7626 | 6397 → 6503 | 6430 → 6545 | 7099 → 7414 | 6318 → 6424 | 6406 → 6522 |
| SensiTerre | 10971 → 10520 | 8339 → 8005 | 6592 → 6245 | 10750 → 10299 | 8283 → 7949 | 6592 → 6245 |
| Pierre Vive | 8448 → 8531 | 7174 → 7261 | 6037 → 6132 | 8191 → 8274 | 7100 → 7187 | 6037 → 6132 |

All 108 shots returned 200, with one h1, no sideways overflow, no broken image and no page error.

**What the numbers mean:**
- **TERRE grows** (+115 to +340px). The «Θερμαντικό σώμα» group is now one column wide beside empty page ground, so its two lines stack in that column.
- **Pierre Vive grows** by about 90px: the skirting's line now follows the cards.
- **Enjoy hardly moves.** Its bidet group (2) now stands two columns wide, but its row was already as tall.

**Screenshots I looked at:**
- TERRE, Enjoy and Aurelia products at 1440;
- Aurelia at 390;
- Nostromo's fold at 1440;
- the white thermostat's page before.

## 3. Not verified

- Firefox and WebKit, and real screen readers.
- That the browser opens `<details>` for a link to a folded product is checked in Chrome only. In a browser without that behaviour the product stays folded, and the group's heading and the summary are still there.
- Item 4's gallery path with a real white product of several pictures: no record has one, so only the unchanged multiply of tap and sanitary galleries is checked in the browser.

## 4. Choices made on the owner's behalf

- Small groups are placed in the page's order without back-filling. This can leave a half row empty at 390 and 1024.
- "Small" counts cells, not lines.
- The first-eight fold also applies to the ungrouped card grid (SensiTerre's 11 products), as one group.
- The fold is a native disclosure rather than A-07's scripted button, because the task asked for it to work without scripts. A-07's listings keep their button, since their filters need the script anyway. The words and the number are shared.
- Fittings cells carry the product's slug as their element id.
- `pictureless: "lines"` is the default for every family except kitchens.

## 5. Questions for the owner

1. **A lone small group** (TERRE's «Θερμαντικό σώμα» beside empty ground, its lines stacked).
   - (a) Keep it at its own width.
   - (b) Give a small group with lines of names the whole row.

   Recommend (a): it is the rule he chose, and the empty ground reads as the page's.
2. **The open summary** stays between the first eight and the rest, with ×.
   - (a) Keep it there.
   - (b) Hide it once open.

   Recommend (a): the group can be folded again.

## 6. Found outside my task

- The «Εμφάνιση όλων» summary, like every ghost button in `restyle.css`, is set in capitals by `text-transform`. CLAUDE.md says never to do that, because Greek capitals drop their accents. This is the existing button style, not changed here.
- On Enjoy, EJLA50's and EJLA60's cards are full-bleed context photographs with the swatch dots lying over the photograph. That is a records matter (`imageMode`), noted in wave 3.

## 7. For `DECISIONS.md`

> **Round 17, wave 4 · The owner's answers on the family layouts (Design track).**
> - **q-small-groups:** groups of one or two product cells stand side by side in the cells' columns, in the page's order, each with its band, count, index entry and lines.
> - **q-tall:** each group of products, and an ungrouped grid, shows its first eight, then «Εμφάνιση όλων (n)» as a native disclosure that opens in place without scripts. A product's cell carries its slug as its id, so a link to it opens the fold.
> - **«Never an empty frame»** reaches the ungrouped card grid: a product without a picture is a line of its name under the cards, in every family but kitchens.
> - **q-white-product:** the product sheet's gallery stage and thumbnails keep a large, light object on its own white ground, as cards and single pictures already do. Tap and sanitary packshots stay multiplied (A-04).
