# Round 17, wave 2 — Records track

Branch `round-17/w2-records` (from `round-17/finalize` at `b880a47`), directory `/home/claude/afoideli-web`. Twelve
commits, not pushed. **All eleven items are done.** Item 10's two collections are not digested, as the brief says.

## What I did

| Item | Commit | Where |
| --- | --- | --- |
| 1. S-01, Decor Walther as three collections | `0c7d2ef` | `scripts/lib/digest/schemas.ts` (`select`, `products.slugPrefix`); `scripts/digest-collected.ts` `sidecarNames`; sidecars `scraping/DECOR-WALTHER/ACCESSORIES/data/site.{brownie,stone,crystal}.json` |
| 2. S-03, no summary line when the maker prints no description | `c8ed8ac` | `lib/content/schemas/records.ts:79` (`summary: Localized.nullable()`); `scripts/lib/digest/products.ts:28` (`NO_DESCRIPTION`); resolvers give `""` and use the type as the page description |
| 3. S-04, optional `use` list per product | `1f01b30`, test `0b8c156` | `lib/content/schemas/records.ts:81`; `lib/content/constants.ts:77` (`PRODUCT_USES`); `scripts/lib/digest/products.ts:127-140` (`USE_WORDS`, `usesOf`); `components/floor-bath/collection/fittings/model.ts:69` |
| 4. S-05, a code the owner confirmed against the printed sheet | `007cdba` | `scripts/lib/digest/products.ts:148` (`confirmedCode`); `products.items[].code.confirmed` in `scripts/lib/digest/schemas.ts` |
| 5. A printed blank is not an unknown | `0cebdb8` | `lib/content/schemas/shared.ts:169`; `scripts/lib/digest/technical.ts:105` (`withBlanks`); `technical.blanks` in DIN's sidecar |
| 6. Multi-colour decors | `e0b4f0c` | `scripts/lib/digest/decor-products.ts:49` (`printedColours`) |
| 7. Kronos and Florim brand records | `c6eac67` | `scripts/lib/digest/brand.ts:12` (`brandRecordOf`); `scripts/digest-collected.ts:184` (`digestBrand`, `--brand`) |
| 8. Aurelia's finishes | `8c5fbca` | `scripts/lib/digest/range.ts:39,54` (`printedFinishesDocument`, `documentFinishes`); `printedFinishes` in Aurelia's sidecar |
| 9. Image rights | `c45caf8` | `lib/content/schemas/shared.ts:108-113` (`rightsSource`); `scripts/lib/rights.ts`; `scripts/clear-image-rights.ts`; `scripts/lib/digest/media.ts:91` (`imageRights`) |
| 10. Pierre Vive and SensiTerre sidecars | `f0edeba` | `scripts/lib/digest/range.ts:196-212` and `digest.ts` (`withheld`); `scraping/KRONOS/PIERRE-VIVE/data/site.json`; `scraping/FLORIM/SENSITERRE/data/site.json` |
| 11. `docs/family-schemas.md` | `04e89f6` | `scraping/schemas/build.mjs:179` (`sidecars`) |

Details:

1. **S-01.** A sidecar can select its products from a shared collected file (`select: { by, value }`) and keep the old address prefix (`products.slugPrefix`). A folder can hold several sidecars named `data/site.<name>.json`. The digest refuses a folder that has both kinds.
   - New collections: `decor-walther-brownie`, `-stone` and `-crystal`. The old collection record and its media folder are removed.
   - Redirects for the old address, in both languages, point to `/categories/accessories`.
   - The AWB flag is kept. CRYSTAL is used as the name, and KRISTALL is recorded in `unknown`.
2. **S-03.** The digest and the scraped importer write `summary: null` and put the reason first in `unknown`. The card's summary and the page lead are `""`, so the sheet's line is hidden (`SheetTitle` already hides an empty summary, so its file needed no change).
   - Aurelia (12) and Glam Luxe (4) were redigested.
   - **Nostromo's 17 records with a summary placeholder were set by hand** to what the importer now writes. `npm run import:scraped -- FANTINI/NOSTROMO` cannot run: `images/products/24028436-main.jpg` is not in the checkout.
3. **S-04.** A record may list its uses (`basin`, `bidet`, `shower`, `bath`, `kitchen`), each once. Cards carry them as `uses`. `productGroups` puts a product in every group it lists and reads the type line only when the record lists none.
   - The digest sets the list from `products.uses`, keyed by the printed type line, or from an item's own `use`. It refuses a use that the line's English does not name.
   - **Aurelia**: through its sidecar, then redigested. RWIT 2C68 «Washbasin, Bathtub» is now in both groups.
   - **Nostromo** (40 of 42) and **Octo X** (27 of 31): set directly in the records. They have no digest sidecar, and the importer cannot run. Types that name no use (deck-mounted mixer, diverters, wall valve) list nothing and fall back to the type line.
   - The English coder's test that both languages group alike passes. So does a new test on the real records, `tests/content/product-uses.test.ts`.
4. **S-05.** `products.items[<code>].code` takes `{ confirmed: { code, document, page, date } }`.
   - The confirmed code is shown in place of the collected one. The document must be one of the product's printed files.
   - The record's sources gain «The owner's confirmation of the code … against the printed sheet «…», on <date>», with the file and the page.
   - Mechanism and tests only. No TERRE value is set.
5. **Blank versus unknown.** A `TechTable` value is now `Text | "" | null`. `""` is a cell the source prints empty and shows empty. `null` is a cell nobody read, and shows `[PLACEHOLDER]` in review.
   - The sidecar's `technical.blanks` names each printed blank. The digest refuses a blank that is not a cell of the table, or that holds a value.
   - **DIN**: I checked the rendered catalogue page 88. Its nine «Value required» cells (DCOF, BS 7976-2, VOC Emission, Declaration of Contents, EPD, SDS, Red List, BPD3, HPD) are printed empty and are now `""`.
   - **Glam Luxe**: 9 mm frost and 6 mm staining were not read, so they stay `null`. `tests/content/technical-blanks.test.ts` covers both.
6. **Multi-colour decors.** A decor row whose name prints two or three of the collection's colours joined by a hyphen, with one code, becomes one finish named as printed («Amaranto-Rosato»).
   - Its id is the slug, its swatch is none, and its code is the row's.
   - Colours printed apart are still refused.
   - The SensiTerre dry run (item 10) builds Intreccio, Tappeto and Cubo with these finishes.
7. **Brand records.** `npm run digest -- --brand scraping/<BRAND>` rewrites the record from `brand.json` alone. A collection's digest still writes a brand record only when none exists. `brand.json` sources may carry `retrieved`.
   - Dates I gave: the journal 2026-11-15 and Glam Luxe's sheet 2026-11-14, as before. The collectors' new website sources and the SensiTerre catalogue 2026-11-20, the collectors' read date.
   - Both records were rewritten. The Greek summaries keep «The Greek summary translates the English and awaits the owner's review.» in `unknown`.
   - Florim's legal name is now «Florim S.p.A. SB», so Glam Luxe was redigested and its downloads' `source` follows.
8. **Aurelia's finishes.** New sidecar field `printedFinishes`: finishes a collected document prints and the page does not, as code and name. Each must be in the document's extracted text.
   - They become the collection's options, with no swatch and no picture. The document's page is added as a source.
   - Aurelia lists NN matt black, UZ brushed brass, SZ brushed rose gold, CC chrome, DZ brushed gold, NF brushed nickel, CZ brushed black chrome, HH polished black chrome, DD gold and NL polished nickel. They are named in the catalogue's lower case.
   - The proof is PDF pages 5 and 7, which I checked rendered. All twelve products carry the same file.
   - The page's «12 finishes» fact is kept, and `unknown` says the catalogue prints 10. I also replaced the stale `unknown` line about «the labelled placeholder» summary.
9. **Image rights.** The schema had no field for the source of rights. I added `ImageRef.rightsSource`. It is required with `cleared` and refused otherwise.
   - Every `brand.json` now has `rights.source`, the owner's statement: «The owner's statement of 2026-11-20 (round 17 review, D-02 and I-01): every maker has given permission to publish its photographs and logos.» With it, the digest writes pictures `cleared`.
   - `node scripts/clear-image-rights.ts` cleared each image with a file in the 208 brand, collection and product records that are not seed placeholders. This includes Zucchetti, Fantini, Scavolini and Ceramica Cielo, which have no digest.
   - Empty frames (`src: null`) stay `review`. Pages, showrooms and Home are not touched. No status changed, and nothing is `published`.
   - No logo is held in any record: the schema has no logo field, so there was no logo to clear.
10. **Pierre Vive and SensiTerre.** New sidecar field `withheld: [{ code, note }]`. The code's cell is left out, a size row or decor family left with no code is dropped, and the note goes to `unknown`.
    - **Pierre Vive** withholds PV042 and PV057 (question 1). It also withholds Mosaico 3x3 (PV186–189: 3 mm on the plate, 9 mm in the tables) and Close (PV226–229: 2¾″ against 2 3/8″). Its technical table leaves out the hazardous-substances row, whose norm is read garbled.
    - **SensiTerre** withholds the brick (787112–787118). Its technical columns are page 1 MATTE, page 2 MATTE SILK and page 4 GRIP. Left out: all of page 3 (span and thickness unclear), the dimensional rows, the heading's group «Bla», page 2's per-colour abrasion and page 4's «140 N/mm3».
    - Both were built by scripts in `/tmp/r17/build/` (`pv.py`, `st.py`) that check every image tie against `collected.json`. Both pass a dry run of the pure digest (`/tmp/r17/build/dry.ts`), which writes nothing.
    - **Not digested.** Kover Bathroom and Flow were not touched.
11. `docs/family-schemas.md` is regenerated. The generator missed Decor Walther's three named sidecars and would have listed the two undigested sidecars as digested. It now reads `site.<name>.json` and lists a sidecar only once its collection has a record.

## How I checked

- Tests first for every item. 3,860 tests, with 8 skipped as before. Final runs, each under `flock -w 1800 /tmp/r17-heavy.lock`: `npm run lint` passes, `npm run typecheck` passes, the whole `vitest run` passes, and `npm run build` passes.
- `npm run content:check` after each item: 288 files, no problems.
- Production server on port 3200, stopped by its PIDs. 38 screenshots in `/home/claude/round17/shots/w2-records/`: the three DW collections, an Aurelia product with no summary, the Aurelia groups, and the Glam Luxe and DIN technical tables, in Greek and English at 1440 and 390. Plus element shots of the Aurelia bath group, the DIN table and the Glam Luxe table.
- Checks on the DOM:
  - RWIT 2C68 is in both `products-basin` and `products-bath`, in both languages.
  - Aurelia's head lists the ten finishes with their codes.
  - The product page holds no `[PLACEHOLDER]` description.
  - DIN's DCOF «Value required» cell is `""`.
  - Glam Luxe's unread cells read `[PLACEHOLDER]`.

## Not verified

- **Pierre Vive and SensiTerre were only dry-run.** SensiTerre's 205 images have no pixel size, and the dry run gave them 1000×1000 in memory. Neither folder has its images or documents in the checkout, so the real digest will stop on those first.
- **Their alt texts name what the sources state, not the scene.** The proxy refused the image hosts, so I could not see the files. Pierre Vive's photographs print no captions; SensiTerre's alt text names Florim's `shown` list. Both sidecars say so in `unknown`.
- Pierre Vive's technical table: only the ten rows the collector judged column-independent, minus one. The rendered page 69 was not available, so it was not checked.
- Meta description of the no-summary product page: the API test covers it, but I did not see it in the rendered page.
- Nostromo's and Octo X's `use` lists and Nostromo's null summaries were set by hand. The next `import:scraped` run would drop `use` and write `review` rights, because `map-record.ts` sets neither.

## Choices I made

- **`use` is the record field** (as the brief names it). The card field is `uses`.
- **Bath-shower mixers sit under both shower and bath.** Octo X's «bath-shower mixer» lines name both, so ZOX5695, 775, 776 and 778 move from shower only to both groups. The Octo X band test was updated.
- **More withheld codes than the brief named.** Withholding Mosaico 3x3 and Close follows the collector's recommendation (question 2, «fields off until it is done»), because the catalogue disagrees with itself on those rows. Trace Mix (40x30 against 30x40, the same piece in two orientations) is kept with the catalogue's line, and the difference is noted.
- **Brand-source dates** are as listed in item 7.
- **Aurelia's finish names** are in the catalogue's lower case («matt black»), as printed.
- **SensiTerre's Matte Silk surface stays in the list.** After the brick is withheld, it has no size row: the Onda decors use it.

## Questions

1. Aurelia: the page says 12 finishes and the catalogue prints 10. Should the fact read «12 finishes» (the page) or «10 finishes» (what is shown)?
2. Should Octo X's bath-shower mixers sit under both shower and bathtub? This is the reading S-04 suggests.
3. Should the scraped importer (Nostromo, Scavolini) learn `use` and the brand's rights? Or should those records move to the digest?

## Found outside my task

- In review, technical rows named by their norm (DIN's DCOF, BS 7976-2, VOC …) show «[PLACEHOLDER]» under the label: the norm field is null because the norm became the label (`techTableView`, `norm ?? PLACEHOLDER`). This is a resolver display question for whoever owns that view.
- The Credits page text (`components/prototype/CreditsView.tsx`) still says supplier photographs are «review material until their publication rights are confirmed».
- Untracked folders `product-pages-drafts/` and `scraping/KRONOS/_scripts/` are in the checkout. They are not mine and were left alone.

## Changes outside my files

- `components/floor-bath/collection/fittings/model.ts`: `productGroups`, three lines (Design track, allowed by the brief).
- `tests/prototype/fittings-records.test.tsx`: the Octo X band counts (bath 2 to 6), plus one line listing the bath codes.
- `lib/content/views.ts` (`ProductCard.uses`, a `ProductUse` import), `lib/content/constants.ts` (`PRODUCT_USES`) and `lib/content/index.ts` (exports `ProductUse`).
- Item 1:
  - `content/site/redirects.json`, two redirects.
  - `tests/content/seed.test.ts` and `seed-states.test.ts`: they pinned empty redirects.
  - `tests/e2e/english.spec.ts`, `tests/prototype/category-photos.test.ts`, `collections-index.test.tsx` and `record-reach.test.tsx`, and `tests/site/record-rules-languages.test.ts`: the DW slug.
- `tests/content/integrity.test.ts`: the cleared-rights gate test now gives a source.

## Messages keys added

None.

## DECISIONS.md text (for the orchestrator to add)

- **S-03.** A product whose maker prints no description has `summary: null`, with the reason first in `unknown`. The page shows no summary line and uses the type as its description.
- **S-04.** A product record may list `use` (basin, bidet, shower, bath, kitchen) as its maker's type line names them. The fittings page puts it in each listed group, and reads the type line only when the record lists none.
- **S-05.** A sidecar may state a code the owner confirmed against the printed sheet: the code, the sheet (one of the product's files), its page and the date. The record cites it as a source.
- **Blanks.** A technical cell the source prints empty is stored as `""` and shown empty. `null` stays "not read", which is unknown.
- **Image rights.** `rights: "cleared"` requires `rightsSource`. The makers' photographs are cleared on the owner's statement of 2026-11-20 (D-02, I-01). Home and showroom photographs are not covered, and no record is published by this.
- **Withheld codes.** A code two sources disagree on is withheld (not shown, with the reason in `unknown`), not flagged, so the rest of the collection can be published.
