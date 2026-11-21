# Round 17, wave 3 · Design track, part 3: five defects from the owner's download

Branch `round-17/w3-design` in `/home/claude/wt/w2-design`, from `round-17/trial-w3` at `24f94cf`. Five commits, one per item. Nothing is pushed and the worktree is clean. My servers (3001, and the base build on 3010) are stopped by PID. The base worktree I made for the "before" build (`/home/claude/wt/w3-base`) has been removed. Screenshots are in `/home/claude/round17/shots/w3-design/`, in `before/` (build of `24f94cf`) and `after/`, each with a `measure-*.json`.

## 1. What I did

| Item | Commit | What changed |
|---|---|---|
| 2. Mixed groups | `1a40b33` | In a group, products with a photograph are cells. Those without one are lines of names under the cells, inside the same group frame, each in the record's order. The group's count still names every product. This applies to every family with grouped cells (`FittingsProducts`): sanitary ware, accessories (one grid, no group), radiators, and now taps (`taps.pictureless: "lines"`; no taps product lacks a photograph today, so no taps page changes). `families.spec.ts:61` is rewritten. It still guards "no empty frame": every product is a cell with a picture or a line, 11 in all, and the lines stand under the cells. |
| 1. SensiTerre band | `8e7bc3a` | (a) A slab shows the pair's picture, else the colour's own picture: never an empty frame. Where the chosen surface's size rows carry codes, a colour none of them names is not offered on that surface. Its slab takes the system's unavailable state: the diagonal stroke, the dimmed picture, `aria-disabled`, and the words «Όχι σε {surface}» / "Not in {surface}". Choosing a surface that does not offer the chosen colour moves the choice to the first colour it offers. (b) Every slab keeps the 4:5 frame (`min-height: 0`: the ratio's automatic minimum let a portrait picture stretch its chip). A band of seven colours or more (one that wraps) stands in equal columns of at least 9rem, so its last row matches the rows above. A band of up to six keeps its one row, up to 13.5rem a slab. |
| 3. Count of finishes | `091f9ac` | From 761px, «4 φινιρίσματα» stands under the card's words, as it already did on a phone. It is never laid over the picture. Swatch dots stay over the corner. |
| 4. White product | `5622158` | `Media` draws a contained picture through a new client `ContainedImage`. Once the picture loads, `ContainedImage` marks its frame `data-light` when it is a large, light object on a white ground (`components/ds/Media/light-object.ts`, a pure rule). The rule: three white corners, the object covering at least 40% of the picture, and the darker tenth of the object still at least 200. Such a frame keeps the picture's own white ground (`mix-blend-mode: normal`). Every other contained picture keeps the system's multiply. |
| 5. Itaca | `2f9437e` | Floor module 40 and the symmetrical cabinet were `imageMode: "context"` (full bleed). I viewed both files: they are Cielo's studio renders on the same grey ground as the other sixteen, at 1333×1000 against 1000×750. Both records are now `"isolated"`, so all eighteen are contained. No picture was changed. |

Message keys added, under `site.collection`, in both files:
- `notInSurface`: «Όχι σε {surface}» / "Not in {surface}"

Changes outside my track's files:
- `content/products/ceramica-cielo-itaca-floor-module-40.json` and `…-washbasin-symmetrical-cabinet.json`: one line each (`imageMode`), as the task allowed.
- Tests:
  - `tests/e2e/families.spec.ts`
  - `tests/floor-bath/collection-families*.test.*`
  - `tests/floor-bath/collection-fittings.test.tsx`
  - `tests/floor-bath/collection-model.test.ts`
  - `tests/floor-bath/collection-tile-*.test.*`
  - new `tests/floor-bath/media-light-object.test.ts`

`components/ds/Media/` is in my track. The vendored system is not edited.

### What I chose for item 2, and why

I chose cards for the pictured products and lines under them, in the record's order within each kind. This is the coordinator's suggestion, and it keeps the one principle: a frame never stands empty.

- I kept the products in one group rather than splitting them into a second "without photograph" band, because the group is a kind of product (radiators, other pieces), not a state of the records.
- The lines close the group's frame on the cells' own ground, so they read as part of the group.

### What I chose for item 4, and why

The coordinator named two candidates.

- **The sunken surface: not available.** The cards' ground (`--card-media-bg`) already is `--color-surface-sunken`. The multiply onto it is what turns a white product the stone's beige and merges its top face with the frame.
- **Keeping such a picture unblended: chosen.** The white thermostat then shows on its own white ground as Tubes photographed it, in its true colour, with its edges against white.

The difficulty was telling it apart without undoing A-04:
- 19 of the taps' white-ground packshots fail the swatch cut-out test (their centres are as light as their ground), so that test could not be reused.
- What sets the thermostat apart is that it is a large object (49% of the picture) whose darker tenth is still light (208).
  - Taps are small (1–20% of the picture).
  - Flaminia App's rendered ceramics shade below 200, or cover under 30%.

I measured all 209 isolated card pictures. With the thresholds above, my offline measurement keeps two pictures unblended. The browser confirms the thermostat; I did not check Trace Mix in the browser.
- the WI-FI Thermostat Matt WHITE;
- Pierre Vive's Trace Mix decor (light stone tiles on white), whose true colour is kept the same way.

The black thermostat, and every tap and sanitary packshot, stay multiplied. The browser test checks this on TERRE, Nostromo, Octo X, Flaminia App and Itaca.

## 2. How I checked it

**Final checks on `2f9437e`, all passing:**
- `npm run lint`: 0
- `npm run typecheck`: 0
- `npm run content:check` under the lock: 268 files, no problems
- Whole `npx vitest run` under the lock: 284 files, 4,354 passed, 8 skipped
- `npm run build` under the lock: 0
- `npx playwright test --project=chromium --project=controls` under the lock: 350 passed, 2 skipped, 0 failed (15.0 min). This includes `families.spec.ts` with:
  - the rewritten radiator test;
  - the count test at 390, 1024 and 1440;
  - the light-product test;
  - the SensiTerre band test (16 slabs, none empty, one height, Cotone Grana struck through with «Όχι σε Matte - R10 + PTV», the surface switch);
  - the Itaca test (18 cells, all contained).

**Before and after.** Builds of `24f94cf` and of my branch, full pages after scrolling through and waiting for every picture, in Chrome. Every page returned 200 with one h1, no sideways overflow, no broken image and no page error.

Heights in px, Greek / English, before → after:

| Page | 390 | 1024 | 1440 |
|---|---|---|---|
| SensiTerre | 11098 → 10971 / 10877 → 10750 | 8596 → 8339 / 8540 → 8283 | 6785 → 6592 / 6785 → 6592 |
| TERRE | 7580 → 7287 / 7376 → 7099 | 6598 → 6397 / 6519 → 6318 | 6296 → 6430 / 6273 → 6406 |
| Itaca | 12037 = / 11822 = | 10009 = / 9945 = | 8019 = / 8019 = |
| Enjoy | 6935 = / 6691 = | 6482 = / 6410 = | 5736 = / 5736 = |

TERRE grows at 1440 because the radiator group's three products are now a row of cells plus two lines; at 390 and 1024 it is shorter.

**Pages that should be unchanged or better** (1440 Greek, pixel comparison with the base build; SensiTerre, Glam Luxe, Giant, Crush, DIN, Kore and Pierre Vive also at 1024 and 390 after):
- Crush, Pierre Vive, Enjoy: identical.
- Giant, Nostromo, Octo X, Aurelia, Flaminia App: equal height. The only differences are image resampling: the largest difference in any page has a mean of 1.3/255, and side-by-side crops show no visible change.
- Kore: 31px shorter. Its chips stood taller than 4:5 (portrait pictures). They are now 4:5, with the strips whole (only white margin trimmed) and still laid on the ground with no box. The D-14 cut-out test still marks them.
- Glam Luxe: 466px shorter. Its second row of four slabs had stretched to 216px wide and its portrait pictures stretched their chips. It now shows twelve equal slabs in 8 + 4.
- DIN: the Dark Blue slab under Matt was an empty chip (the pair has no picture). It now shows Dark Blue's own picture.

**Screenshots I looked at:**
- SensiTerre's band at 1440 and 390;
- TERRE's products at 1440 and 390;
- Itaca's products at 1440;
- the Glam Luxe and Kore bands before and after;
- the difference crops for Nostromo, Aurelia, DIN and Giant.

## 3. Not verified

- Firefox and WebKit: not run, as the task asked for the Chrome suite.
- Real screen readers.
- I did not look at every one of the 76 after-screenshots by eye; the ones listed above were viewed.
- The thermostat's own product page: its sheet gallery uses the A-04 multiply (`.site-gallery--contain`, `styles/site.css`), which item 4 does not touch. Its main picture there is likely still tinted beige. I did not change it, because A-04 is the sheet's rule and the task named the card.
- `light-object.ts` was measured against today's 209 isolated card pictures. A future white-ground picture near the thresholds could fall either way.

## 4. Choices made on the owner's behalf

- A colour the surface's code table does not name is "not offered on that surface" (unavailable), not "unknown". The code tables list every combination the maker sells (CLAUDE.md: combinations only from code tables). Where a surface's rows carry no codes (DIN), no colour is judged.
- A slab whose pair has no picture shows the colour's own picture, which is that colour on another surface. The coordinator asked that "a colour that has a picture shows it". The name, and for a colour not offered the stroke and «Όχι σε…», say what it is.
- Taps join the "lines" families. Nothing changes on a taps page today. A future tap without a photograph becomes a line, not an empty frame.
- A band of up to six colours keeps its one row of slabs up to 13.5rem; seven or more use equal columns. The alternative, equal columns everywhere, would shrink Kore's and Pierre Vive's slabs from 216px to about 145px.
- Pierre Vive's Trace Mix decor card also keeps its white ground (see item 4).

## 5. Questions for the owner

1. **The white thermostat on its white ground.** It now reads as a white product inside a white rectangle on the stone card.
   - (a) Keep it.
   - (b) Ask Tubes for a picture of it on a coloured or transparent ground.
   - (c) Accept the multiply and the beige tint.

   Recommend (a) now and (b) when Tubes can.
2. **Slabs of colours not offered on the chosen surface.**
   - (a) Struck through in place, as built.
   - (b) Hidden while that surface is chosen.

   Recommend (a): the visitor sees every colour of the range and learns which surface makes it.

## 6. Found outside my task

- **Enjoy:** the coordinator wrote that EJLA50 and EJLA60 are untied. In the records on `24f94cf` both have a card picture (EJLA50's is `20180601-1491-ejla50-top.webp`), and Enjoy's page shows no empty frame. The Records report says they were left untied, so either the records or the report needs a second look (Records track).
- **TERRE's shelf cards** (`tubes-terre-shelf-*`) are `isolated`, but their pictures are full-bleed room photographs (dark corners). They are contained and multiplied, which darkens them slightly. The record should probably say `context` (Records track).
- **Pierre Vive's battiscopa** has no card picture and, on the tile layout (`ProductsSection`, not grouped), still shows the system's empty frame. The «lines» rule covers grouped cards only, as the task asked. Extending it to the tile layout's product grid is one family setting.
- The thermostat's product page gallery: see "Not verified".

## 7. For `DECISIONS.md`

> **Round 17, wave 3 · Design track: the owner's download.**
> - A product without a photograph is a line of its name under its group's cells, in the record's order. This holds in every family with grouped cells, taps included: a frame never stands empty, whether a group has every photograph, some or none.
> - A tile band shows each colour's picture in one 4:5 frame: the pair's picture, else the colour's own.
>   - A colour the chosen surface's code table does not name is struck through with «Όχι σε {surface}».
>   - A surface that does not offer the chosen colour moves the choice to one it offers.
>   - A band of seven colours or more stands in equal columns.
> - A card's count of finishes stands under its words at every width.
> - A contained picture of a large, light object on white keeps its own white ground instead of the stone's multiply (`components/ds/Media/light-object.ts`). Taps and sanitary packshots stay multiplied (A-04).
> - Itaca's floor module 40 and symmetrical cabinet are isolated renders, as the other sixteen.
