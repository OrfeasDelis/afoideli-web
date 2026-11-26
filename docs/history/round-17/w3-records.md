# Round 17, wave 3 — Records track, part 2 (the owner's download)

Branch `round-17/w3-records`, made from `round-17/finalize` at `574621c`, in `/home/claude/afoideli-web`. Seven commits, not pushed. `package-lock.json` was the same as before, so `npm ci` was not run. The owner's untracked `product-pages-drafts/` and `scraping/KRONOS/_scripts/` were left alone.

All seven items are done. Item 6 needed no commit: nothing was tied (see below). The addendum on Aurelia's finish count is done in `50c3467`.

## What I did

| Item | Commit | Where |
| --- | --- | --- |
| 1. Pierre Vive and SensiTerre as records (D-03) | `c32dbbe`, fix `60b1771` | `scraping/KRONOS/PIERRE-VIVE/data/{site,collected}.json`, `scraping/FLORIM/SENSITERRE/data/site.json`; `scripts/lib/digest/measure.ts` with `scripts/digest-collected.ts` (`measureFiles`); `components/prototype/demo-addresses.ts` (`COLLECTION_IDS = []`, the two search targets removed); `components/prototype/nav.ts` (`DEMO_COLLECTIONS_NOW_RECORDS`); `content/site/redirects.json` (12 decor addresses); `scripts/lib/digest/range.ts` (`sizeFact`, `printedOnlyOnWithheld`) |
| 2. Cards for Itaca, Enjoy and TERRE | `a7ce545` | 26 Cielo records and 8 TERRE records, with `public/media/ceramica-cielo`, `public/media/tubes` |
| 3. Aurelia drawings, and the withheld finish count (addendum) | `50c3467` | `scripts/lib/digest/products.ts` (alt text for kind `drawing`); `scraping/TREEMME/AURELIA/data/{collected,site}.json`; 12 records |
| 4. Openers (A-15) | `69c8cab` | `public/media/fantini/nostromo/hero.webp`, `public/media/zucchetti/octo-x/hero.webp`, both collection records, `scripts/lib/scraped/fantini-nostromo.ts` |
| 5. Logos (I-14, S-02) | `06a8ff0` | `public/brands/` |
| 6. Kronos (A-29) | none | Matching done; nothing tied |
| 7. `docs/family-schemas.md` | `fab2913` | Regenerated |

### 1. Pierre Vive and SensiTerre

- **Pixel sizes.** The digest shell now measures any file whose size `collected.json` leaves empty, and passes the measured size to the pure digest (`withPixelSizes`, tested). SensiTerre's 205 files are measured this way. Pierre Vive's recorded sizes are checked against the files, as before.
- **Photographs.**
  - I viewed all 16 Pierre Vive gallery photographs, all 51 SensiTerre gallery photographs, every decor picture and every colour image.
  - Pierre Vive's gallery prints no captions. The alt texts describe the scene and name only the collection: card PierreVive_6, a kitchen; opener PierreVive_9, a covered pool.
  - SensiTerre's card (gallery-13) and opener (gallery-14) name «Sabbia 120x120 cm Matte», which Florim's own list for those photographs names.
  - Every decor picture showed the decor and colour its row says.
- **Pierre Vive technical table (page 69).** The rendered page is unambiguous. I re-read the table into `collected.json`, with a note saying so, under the four printed columns (6mm 120x280, 9mm, 9mm GRIP, SKE 2.0).
  - The table now has 19 rows, including slip resistance (R10/R10/R11/R11), bending, breaking and deep abrasion per column.
  - The hazardous-substances norm is printed «DM-1-2-2007-Reg-CE 193-2004» on the page itself. My wave 2 note called it a misreading; that was wrong, and the row is back.
  - Left out: the pendulum (PTV) rows, the rows printed «-» in every column, and the SKE 2.0 load rows.
- **SensiTerre technical table.** Each page prints its own thickness (6, 8,5, 9 and 20 mm), so the table now has one column per thickness, 22 rows. Page 3's values are printed across MATTE, CANNETÉ and GRIP, so they go in the 9 mm column.
  - Left out: page 3's per-surface friction and pendulum rows.
  - Left out: page 2's per-colour abrasion, printed as is, including «MATTTONE».
  - Left out: page 4's «Average value 140 N/mm3», printed so with a unit that does not fit.
- **Withheld codes stay withheld.** These are PV042 and PV057, Mosaico 3x3, Close, and the brick. Screenshots showed the brick's size still in SensiTerre's sizes fact and an empty Matte Silk surface in its range. Fixed in `60b1771`: a row whose every code is withheld now states no size and no surface.
- **Real digest run for both collections.**
  - Pierre Vive: 6 decor products and 30 pictures.
  - SensiTerre: 11 products and 58 pictures.
  - Rights are cleared through the brand file's owner statement.
- **Demo layer.** The demo no longer serves the Pierre Vive and SensiTerre pages or the six Pierre Vive decor pages. `/collections/pierre-vive` and `/collections/sensiterre` lead to the records, the same way Kore, Giant and Crush already do. Five decor addresses lead to the records' decor products in both languages, and Mosaico 3x3 (withheld) leads to the collection.
- **What the demo layer still holds:** the Kronos and Florim brand pages, Highline, Backwall and Flow (and the code for them, `demo-collection-view.ts` and `demo-product-view.ts`, which now serves only the three models). Kover Bathroom, Flow, Highline and Backwall were not touched.

### 2. Card pictures

I viewed every file. Cielo's listing files are 1000×750. That is enough for a card (the 1:1 frame, contained). It is not enough for a sharp product stage on a high-density screen at 1440. Nothing was upscaled.

- **Itaca:** 16 cards. They became `isolated`, so the renders are contained. The room photographs stay in the gallery.
  - The four cabinets 90/128 show the cabinet to the right of the washbasin. The record offers right or left; the alt text names the side shown and `unknown` says so.
  - The four fittings are shown mounted, and say so.
  - Floor module 40 and the symmetrical cabinet keep their earlier 1333×1000 renders, which are larger.
- **Enjoy:** 10 cards.
  - **EJLA50 and EJLA60 are not tied.** Their pictures show on-top basins, against the code line «wall-hung». The contradiction is in `unknown`.
  - EJVS and EJVSK look alike. The tie rests on Cielo's link, which is in `unknown`.
- **TERRE:**
  - The three shelves, including Marquina's second photograph.
  - The galvanic towel rail (NIS as the card, NNO second), and the TERRE Bathroom with the galvanic rail.
  - The two Wi-Fi thermostats.
  - **The rail ties rest on the metallic finish the pictures show.** NIS and NNO are printed nowhere, and `unknown` says so.
  - No card for the coloured rail, the coloured bathroom rail, the electric radiator (I did not view its room photographs) or ZRF007.
  - The accessories manual is offered on request on the five accessory records, and the ZRF007 manual on ZRF007's record. Each is added as a source.

### 3. Aurelia

- Each article's data sheet drawing is cut inside the frame and above the title block, with the maker's lockup painted out. I checked all 12 cuts on one sheet: all are clean.
- The digest labels a picture of kind `drawing` «…: dimensioned drawing» / «διαστασιολογημένο σχέδιο».
- **Addendum:** the «12 finishes» fact is removed. `unknown` says the page says twelve, the catalogue prints ten, and Treemme has been asked. No «10 finishes» line was added. The ten finishes stay listed. The sidecar's `facts` is hand-written, so deleting the line was the whole change.

### 4. Openers

- **Nostromo:** the source checksum matches (5430b4a9…). The new 2400×1200 cut uses the same centred crop: downscaled to the old size, it differs from today's opener by a mean 2/255.
- **Octo X:** the 3000×1500 file is the same photograph (checked by eye, mean difference 0.9/255). It is cut to 2400×1200.

### 5. Logos

Eleven placed, as `lib/brand-logos.ts` reads them:

- **Taken unchanged from the downloaded SVG files**, removing only comments, metadata and title: Kronos, Fima, Quadro, Effe, Decor Walther, Ceramica Flaminia, Mutina (the wordmark, not the compact mark).
  - `quadro.svg`'s `<use>` refers only to its own `#path-1`.
  - Decor Walther's came back as an SVG, not a raster.
- **Taken whole from the saved pages' inline `<svg>`:**
  - Ceramica Cielo: `xmlns` added. It has no fill of its own, so it draws in black.
  - Tubes: the #222222 dark-on-light copy.
- **Rasters as served:** Inda (the dark `logo-black` file) and Euval (WebP).

Not placed:

- Nicolazzi: both files are light-on-dark («OFFICINA» and «DAL 1960» are white).
- Original Parquet: a white wordmark.
- Treemme: the file was refused.
- Zucchetti: no page saved.
- Ferrés: the candidate is «Cerámica de La Bisbal», another maker.

**S-02 was already in place on `574621c`.** Brands lists 20 (the 17 plus Mutina, Flaminia and Decor Walther), and Home says 20 brands.

### 6. Kronos (A-29)

I matched the 34 photographs by perceptual hash and confirmed by eye. Two are certainly the same photographs as Crush's captioned journal pictures:

- Kore-More_7-collection is crush-p10-1.
- Kore-More_8-collection is crush-p10-2.

Both web files are 572×800, smaller than the journal extracts already in use (1125×1600 and 878×1175), so nothing changed. None matched Giant. 32 stay untied.

## How I checked

- Each heavy job ran under `flock -w 1800 /tmp/r17-heavy.lock`.
  - Lint and type check: pass.
  - Whole unit suite: 262 files, 4,095 passed, 8 skipped. This run was before the final fix `60b1771`. After that fix, the digest tests and the build passed, and the whole-suite rerun passed too: 262 files, 4,097 passed, 8 skipped.
  - `content:check`: 268 files, no problems.
  - Production build: passes.
- New tests: `digest-measure`, the drawing alt text, the sizes fact and surface of withheld rows.
- Tests rewritten for the hand-over (listed under "Changes outside my files").
- Server on port 3200, stopped by PID after matching `/proc/<pid>/cwd`. 48 screenshots in `/home/claude/round17/shots/w3-records/`, Greek and English at 1440 and 390: both collections and one product each, Itaca, Enjoy, TERRE, Aurelia, the Nostromo and Octo X openers, Brands and Home. All 200, no broken image.

What the screenshots show:

- Pierre Vive and SensiTerre read well: the opener, the collection's photograph and facts, the colour chips.
- The Aurelia drawings sit cleanly on the ground, each contained and unbroken.
- **SensiTerre's chips look poor in two ways:**
  - A colour whose card image is in another surface (the Grana and Cannettato colours) shows an empty grey chip under the default surface.
  - Rigatino's portrait image makes its chip taller than the others. This is the Design track's chip and material logic.
- Itaca mixes looks: the contained grey-ground renders sit beside the two full-bleed 1333×1000 renders.
- TERRE's white thermostat nearly disappears on the ground.
- On narrow element shots the sticky header covers part of the products section. That is a screenshot artefact.

## Not verified

- The electric radiator's room photographs were not viewed, so it keeps its placeholder.
- The two manuals were not read for drawings.
- Pierre Vive's PTV values were not taken.
- The 6 mm SensiTerre ramp rows were not collected, so they are not shown.
- Cielo cards on a high-density product stage: 1000 px may look soft.

## Choices made on the owner's behalf

- I re-read Pierre Vive's technical table into `collected.json` from the rendered page, with a note. I also added the 12 cut Aurelia drawings to `collected.json` as images of kind «drawing».
- Bath-room rail and towel rail ties rest on the visible metallic finish.
- Aurelia's drawings are cleared under the owner's statement, which names photographs and logos (question 3).
- Mosaico 3x3's old address leads to the collection.
- Cielo's logo draws black, because the saved mark has no fill of its own.

## Questions for the owner

1. **Nicolazzi and Original Parquet:** their sites serve only light-on-dark logos. Ask the brands for dark-on-light files? Recommendation: yes. Until then the name is written.
2. **Treemme's logo and Aurelia photographs:** the host refused. Allow fetching from `cdn.rubinetterie3m.it` despite its 403 robots answer, or ask Treemme? Recommendation: ask Treemme. The drawings serve meanwhile.
3. **Does the owner's statement cover the makers' data-sheet drawings?** Recommendation: confirm. If not, Aurelia's 12 pictures go back to review.
4. **Zucchetti's mark:** save its page, or ask Zucchetti? Recommendation: ask Zucchetti for a file.

## Found outside my task

- **SensiTerre chips:** an empty chip for a colour that exists only in another surface, and an uneven chip height for portrait swatches. Design track.
- Brands index title is «Brands» on the Greek page too. Unchanged, not mine.

## Changes outside my files

- `components/prototype/demo-addresses.ts`, `components/prototype/nav.ts`: the hand-over, a few lines.
- Tests updated for the hand-over:
  - `tests/app/indexing-review.test.ts`
  - `tests/prototype/`: `catalogue-records`, `collection-routing`, `collections-index`, `kronos-records`, `locale-addresses`, `no-dead-links`, `product-routing`, `production-stage`, `record-reach`, `shown-links`, `demo-product-view`
  - `tests/content/redirects.test.ts`, `seed-states.test.ts`
  - `decor-pages.test.tsx` and `demo-collection-view.test.ts` were rewritten to what the demo now serves and where the old addresses lead.
- `public/brands/` (logos).

## Message keys added

None.

## DECISIONS.md text

- **D-03 (Pierre Vive, SensiTerre).** Both are their makers' records. The demo serves neither, nor the six Pierre Vive decor pages, and their old addresses redirect. The demo keeps the Kronos and Florim brand pages, Highline, Backwall and Flow.
- **Withheld rows.** A size row whose every code is withheld states no size and no surface.
- **Drawings.** A product without a photograph may show its maker's dimensioned drawing, cut from its data sheet. Its alt text says it is a drawing.
- **Aurelia finish count.** Withheld pending Treemme: no number of finishes is stated.
- **Logos.** A maker's logo is placed only as the dark-on-light artwork the maker serves, cleaned of non-drawing content. Light-only marks wait for the maker.
