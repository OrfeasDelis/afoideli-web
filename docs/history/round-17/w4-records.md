# Round 17, wave 4: Records track, part 3

Branch `round-17/w4-records`, from `round-17/finalize` at `55d637d`, in `/home/claude/afoideli-web`. Three commits, not pushed. The owner's untracked `product-pages-drafts/` and `scraping/KRONOS/_scripts/` are left alone.

## What I did

| Item | Commit | Where |
| --- | --- | --- |
| 1. Names for the parts of a combined finish (q-axis-names) | `4332961` | `lib/content/schemas/records.ts` (`finishParts`); `lib/content/views.ts` and `resolve/records.ts`; `scripts/lib/digest/schemas.ts` and `products.ts` (`finishPartsOf`); `components/floor-bath/product/SheetAxes.tsx` (the legend) and `SheetPanel.tsx` (one prop); `site.crystal.json`, `site.stone.json` |
| 2. Companion pieces in `related` (q-companions) | `f801adf` | `scripts/lib/digest/products.ts` (`productSlug`, `relatedOf`); the sidecar's `related`; `scraping/TUBES/TERRE/data/{collected,site}.json`; the TERRE records |
| 3. Poetica's opener (q-poetica-hero) | none | Nothing qualifies on disk (see below) |
| 4. TERRE towel rail correction | `f801adf` | The sidecar's `finishImages` and `alts`; the galvanic rail's `unknown` line |
| 5. TERRE shelves' image mode | `f801adf` | The sidecar's per-product `imageMode` |
| 6. `docs/family-schemas.md` | none | Regenerated: no change |
| Follow-up: Enjoy's wave 3 cards | `4937010` | `scraping/CERAMICA-CIELO/ENJOY/data/{collected,site}.json` |

Items 2, 4 and 5 share one commit. All three change the same TERRE records and the same new sidecar fields, and they are written in one digest run. The commit message names each.

### 1. q-axis-names

- **Record.** A product record may now carry `finishParts`: the name of each part of a combined finish, in both languages.
- **Sidecar.** A product item states the names and a `proof`: where the maker says what each part is.
- **Digest checks.** It refuses a name the product's own type line, description or spec labels do not print. It also refuses a count that differs from the number of parts in the finish names.
- **Sheet.** The legend shows the names in place of «Επιλογή n». It keeps «Επιλογή n» wherever the record names no parts, or names a different number of parts.
- **KR TAB:** «Γυαλί / Glass» and «Λαβή / Handle». Source: the page's type line, «Tray made of brilliant crystal glass, Handles in various colors».
- **STONE HTE:** «Ορυκτό υλικό / Mineral material», «Ράβδος πετσετών / Towel rail» and «Πλάτος / Width». Source: «100% recyclable mineral material» in the type line, «The towel rail is made of … stainless steel» in the description, and the spec label «Width».
- No other product has combined finishes.

### 2. q-companions

The sidecar may now list, by printed code or name, the products a source says go with a product. Each tie carries its proof, and the record lists the products as `related`. Every tie below is listed in both directions.

| Ties | Source in the data sheet (`TUBES_TERRE_EN.pdf`) |
| --- | --- |
| TERRE Electric h.140 with the three shelves and the two towel rails | The TERRE ELECTRIC page lists the towel rail and the shelf under «How to compose and complete the model»; the rail's own line reads «for TERRE Electric model supplied as an accessory» |
| The two TERRE Bathroom models with the three shelves | The TERRE BATHROOM ELECTRIC page lists the shelf: «the TERRE BATHROOM model does not include the Shelf» |
| All three radiators with the three ZRF thermostats | «ELECTRICAL CONNECTION DIAGRAMS TERRE & TERRE BATHROOM» and «ELECTRICAL CONTROLS WITH «ZRF» Thermostats» |

**Ties left out for lack of a source:**
- The bathroom models with the separate towel rails: each bathroom model is sold with its own rail.
- **Every Flaminia App tie.** App's «Complements» name seats and covers (QKCW07, QKCW09), the urinal AP28G and the TWO, HOOP and FOLD accessories. None of these has a record.
- App's «Technical accessories» are siphons and wastes. None of them has a record either.

**Pages, both directions** (screenshots, Greek and English, 1440 and 390):
- The radiator's page lists six pictured companions as cards, and the coloured towel rail and the Wireless thermostat as lines of their name.
- The shelf's page lists the bathroom radiator with the galvanic rail as a card, and the other two radiators as lines.

**Fixing a gap from wave 3.** TERRE's and Enjoy's wave 3 pictures were tied by editing the records by hand, so a redigest would have dropped them. They now come from `collected.json` (with a note) and the sidecar:
- The sidecar gives each picture its own alt text (`alts`) and a product its own image mode (`imageMode`).
- The two TERRE manuals are now documents of their products, offered on request.
- After the redigest, Enjoy's records are the same as before except for the pictures' file names.

### 3. q-poetica-hero: nothing changed

The opener today is cut from `POETICA_pag_8-9.jpg`, composition 1's own photograph. Nothing on disk can replace it:
- **None of Scavolini's original Poetica files is in the checkout.** `scraping/SCAVOLINI/POETICA/images/` is empty, and the owner's download did not cover Scavolini.
- **On disk, only the copies the site already serves exist.** The only one that is no composition's own is `editorial.webp`, 1200×800 from `POETICA_pag_26-27.jpg`. It would repeat the editorial, and it is too narrow for the opener.
- **The collected list** (`data/pages.json`) **names three wide photographs that no composition uses:**
  - `POETICA_pag_26-27.jpg`, 4096×3722, the editorial.
  - `POETICA_pag_16_17.jpg`, 4000×2998, an editorial photograph.
  - `POETICA_pag_68.jpg`, 4096×3070, an uncaptioned room photograph.
- **None of the three has a caption.** So none can name the kitchen truthfully, and none is on disk to be looked at.

**To ask Scavolini for:** a wide photograph of a Poetica kitchen, at least 2400 px wide, that is not one of the seven compositions' photographs, with its composition and finishes named. Or the captions of `POETICA_pag_16_17.jpg` and `POETICA_pag_68.jpg`.

### 4. TERRE towel rail

- The galvanic rail's finish list (collected from Tubes's TERRE page) prints «G1-NIS Satin Nickel» and «G2-NNO Matt Black Nickel».
- The two photographs whose Tubes file names carry «NIS» and «NNO» are now tied to those finishes (`finishImages`), so the sheet shows each finish's photograph. Each also shows a metallic rail.
- The wave 3 line saying those codes were printed nowhere is replaced with one that says where the codes come from.
- **The bathroom version with the galvanic rail** lists no finishes: Tubes prints its rail finish only as «yyy». Its photograph's file name names no rail finish code («Bianco Vetroso» is the body's glaze). So no finish is tied, and its `unknown` says so.

### 5. TERRE shelves

- The three shelves and the galvanic towel rail are close room photographs, not cut-outs. They are now `context`, and their alt texts say «a close room photograph» / «a close photograph».
- **At 390 and 1440:**
  - The card covers its frame and keeps the shelf.
  - The product stage shows the shelf in its room.
  - The thermostats stay `isolated` (cut-outs on white).

## How I checked

- Tests were written first:
  - The legend names and the fallback, on the sheet.
  - The view in both languages.
  - The digest's `finishParts` with its two refusals.
  - Its alt texts and per-product image mode.
  - Its finish pictures, with their two refusals.
  - `related` in both directions, with its refusal.
- **Checks run**, each heavy job under `flock -w 1800 /tmp/r17-heavy.lock`:
  - `npm run lint`: passed.
  - `npm run typecheck`: passed.
  - `content:check`: 268 files, no problems.
  - `npm run build`: passed.
  - `npx playwright test --project=chromium --project=controls`: 368 passed, 2 skipped.
  - **Whole unit suite: 4,430 passed, 8 skipped, 1 failed.** The failure was `tests/agent-api/media.test.ts` «refuses a photograph of more pixels…», which timed out at 5 s under load. It passes alone (35 of 35). It is not this branch's code. Every other file passed.
- **Screenshots:** 28 in `/home/claude/round17/shots/w4-records/`, Greek and English at 1440 and 390, taken with `tools-orch/shot.mjs` (scroll through, wait for every picture). They cover KR TAB, STONE HTE, TERRE Electric, a shelf, the galvanic rail, ZRF007 and the TERRE collection.
  - No request failed.
  - KR TAB reports 18 to 23 of its 38 images, and STONE HTE 2 at 390, as not loaded. Those are the gallery's other finish photographs in thumbnails not drawn at that width, with no failed request.
  - Server on port 3200, stopped by PID after checking `/proc/<pid>/cwd`.

## Not verified

- I did not read the two TERRE manuals for drawings.
- Poetica's originals: not on disk (item 3).

## Choices made on the owner's behalf

- **The names of STONE HTE's parts:** «Ορυκτό υλικό», «Ράβδος πετσετών», «Πλάτος». Each is the word the page prints for that part, in my Greek translation. The Greek awaits review, like the rest of the brand's Greek.
- **Thermostats as companions of all three radiators.** The data sheet's controls page covers TERRE and TERRE Bathroom alike.
- **The NIS and NNO ties** rest on the file names' codes matching the printed finish codes, together with what the photographs show.

## Questions for the owner

1. **Poetica:** ask Scavolini for a wide, captioned photograph that is not one of the compositions' own, or for the captions of pages 16–17 and 68? **Recommendation:** ask for both. Until then the opener stays.
2. **Flaminia App complements** (seats QKCW07 and QKCW09, urinal AP28G, the TWO, HOOP and FOLD accessories): should they become records so the ties can be shown? **Recommendation:** only the seats, which every wc names.

## Found outside my task

- **`tests/agent-api/media.test.ts`** times out under a full parallel run. A longer timeout would help.
- **The related section's title on TERRE's product pages** reads «Από τη συλλογή TERRE» while it holds the companions. That is the Design track's wording.

## Changes outside my files

- `components/floor-bath/product/SheetAxes.tsx` (the legend) and `SheetPanel.tsx` (one prop): the brief gives me this slice.
- `lib/content/views.ts` (`finishParts`).
- `tests/floor-bath/product-families.test.tsx` (one test).

## Message keys added

None. «Επιλογή n» stays as the fallback.

## DECISIONS.md text

- **q-axis-names.** A product record names the parts of its combined finishes (`finishParts`) only where the maker's text says what each part is, and the sidecar cites it. The product sheet's legend shows the names. Otherwise it keeps «Επιλογή n».
- **q-companions.** A product lists as related the pieces a source says go with it. Each tie is stated both ways in the sidecar, with its proof. Flaminia App's complements have no records yet, so they have no ties.
- **Pictures tied by viewing** are kept in `collected.json` and the sidecar (`alts`, `imageMode`, `finishImages`), never in the records alone, so a redigest keeps them.
- **q-poetica-hero.** The opener is unchanged until Scavolini supplies a captioned wide photograph that is not a composition's own.
