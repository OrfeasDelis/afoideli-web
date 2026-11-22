# Round 17, wave 8: Catalogue (branch `round-17/w8-catalogue`, from c7015f2, worktree `/home/claude/wt/english`, port 3425)

*Saved by the orchestrator from the agent's hand-back: the environment refused the report file from this agent.*

## One line per finding
- **RD-06 / CN-07 (Kronos and Florim brand pages from records in review):** settled in d86f12a. f68a094 fixes the test.
- **CN-04 / RD-06 / CN-07 (a category's tile and opener show its own first record's photograph; round 12 photograph only where the category is empty):** settled in af78e0f.
- **BR-04 (Home's tile lines name only brands with collections at the stage, taken from records):** settled in 2c24579.
- **BR-06 (19 Zucchetti accessories under «Αξεσουάρ» and on Zucchetti's brand page):** settled in 88aab95.
- **CN-10 (stray `dynamicParams`):** settled in 2351220.
- **CN-11 (no record slug in site code; one definition of a kitchen composition):** mostly settled in 187f4d6 and 37c7e1c. Four leftovers are not settled:
  - `HomePage.tsx` names Scavolini in `NOT_DRAWABLE_ON_INK`. It is a property of the logo artwork and not my file. It is question 6.
  - `octo-x-view.ts` still holds a "zucchetti" brand fallback and the hero codes ZOX5515/ZOX5516. This is dead code for phase two (RD-07).
  - `demo-addresses.ts` holds the demo names. They leave with the demo.
  - `lib/agent-api/paths.ts` names records in doc comments only.
- **CN-25 (old addresses redirected from one place):** settled in 2ebfd44 (12 entries in `content/site/redirects.json`). a0a2d1c fixes the tests.
- **CN-12 (template imports from the prototype):** partly settled in 28977a6. `count-label` moved to `components/site`, so eight templates lost their prototype import. A ratchet test pins the 14 that remain.

Every commit's message names its ids and has no co-author line. Nothing was pushed. The working tree is clean.

## 1. What I did
| Finding | Commit | Change |
|---|---|---|
| RD-06, CN-07 | d86f12a | `/brands/[brand]` serves `BrandRecordView` for every brand record, metadata from the record. The route's list is `listSlugs("brand")`. Brand pages list record products only, with no demo samples. |
| CN-04, RD-06, CN-07 | af78e0f | New `getCategoryPhotograph(locale, category)` in `lib/content`. It takes the first collection in Greek listing order whose card image has rights `cleared`, else the first product's card. An empty category falls back to the round 12 photograph. At production that photograph shows only if `credits.json` marks it cleared; otherwise the frame reads "image pending". `entryPhotoCredit` credits a photo only where it is actually shown. |
| BR-04 | 2c24579 | A tile's brand line is the brands of the collections that category lists at the stage, in the linked-brands order. `category-brands.ts` still feeds the Brands index. |
| BR-06 | 88aab95 | The 19 records' `category` changed from null to `"accessories"`. The category page lists loose products after its collections. When a brand's products span more than one category and some have no collection, its brand page shows one section per category (first six each, with a link). Otherwise it renders exactly as before. |
| CN-10 | 2351220 | `dynamicParams` removed from `categories/natural-materials/[sub]/page.tsx`. A route-exports test covers it. |
| CN-11 | 187f4d6 | `components/prototype/compositions.ts` is the one definition of a composition (a family with compositions, plus its collection). `COMPOSITION_COLLECTION_IDS` is gone. |
| CN-11 | 37c7e1c | The Itaca and Octo X collection ids and paths come from their data. Itaca's washbasin queries are derived and checked equal to the old 9-entry table. `NAMED_PAGES` and the literal paths in nav are gone. |
| CN-25 | 2ebfd44 | 12 redirects, el and en: `/collections/{kore,giant,crush,pierre-vive,sensiterre}` go to their records, and `/kitchens/kover-kitchen-outdoor` goes to `/categories/kitchens`. The nav exception tables are removed. |
| CN-12 | 28977a6 | `count-label` moved to `components/site`. Ratchet test `tests/floor-bath/template-imports.test.ts`. |
| tests | f68a094, a0a2d1c | Brand route list; the seed's redirects; a trail case that named an old demo address. |

**Changes outside my files:**
- The 19 Zucchetti product records.
- `content/site/redirects.json`.
- `lib/content/api.ts` and `index.ts` (one new function; the Search track merges here).
- Import lines in 8 floor-bath templates.
- Shared tests: index, redirects, seed-states, collections-index, brand-list, detail-pages, production-stage.

No message keys were added, and search is untouched.

## 2. How I checked
- **Tests first:** each change began with a failing test.
- **Crawl, review stage:** 946 addresses in both languages (900 pages, 46 redirects), saved before and after. Status codes and redirect targets: 0 differences.
  - 826 pages are byte-identical after normalising nonce and token.
  - 14 differ only in how the payload is chunked, with identical strings: kitchens, mirrors, parquet, radiators, shading, wall-panels and wellness, ×2.
  - 60 differ visibly, all from the four changes: Home×2; /brands×2 (the Zucchetti line); Kronos×2; Florim×2; Zucchetti×2; accessories×2; enclosures×2 (Inda leaves its line); 19 accessory product pages×2 (trail now reads «Αξεσουάρ» in place of Zucchetti); 4 spaces pages×2 (tiles).
- **Crawl, production stage:** a scratch published set (the test publication plus Fantini, Nostromo and zad813/zad815). 930 addresses (240 pages, 28 redirects, 662 Not found): 0 status differences.
  - 197 identical.
  - Radiators×2 differ in payload chunking only.
  - 41 differ visibly: Home×2; /brands×2; Zucchetti×2; accessories×2 (now lists its 2 products); 10 empty categories×2 (brand line gone, and the uncleared round 12 photograph and its credit replaced by "image pending"); zad813/815×2; spaces 4×2; the sitemap (adds accessories).
- **Search index:** identical at both stages (426 entries in review, 93 at production).
- **Tile photographs in review now:** Crush, App, Aurelia, Smile, Collage, Yoku, TERRE, the Poetica card, Impregnati, Emisferi. Shading's line now reads Mutina.
- **Screenshots:** before and after at 1440 and 390, in `/home/claude/round17/shots/w8/catalogue-*.png`. I looked at each: Home (el, en, 390), Kronos, Florim, Zucchetti, accessories, enclosures, and the production Home, accessories, enclosures and Zucchetti.
- **Last checks on the final HEAD (a0a2d1c), all passed:**
  - lint: pass.
  - typecheck: pass.
  - Whole unit suite: 343 files passed, 4912 tests passed, 8 skipped.
  - content:check: 429 files, no problems; also passes on both scratch production copies.
  - build, review and production: exit 0.
  - verify, on both builds: all 4 checks pass (898 pages, 846 record pages including 18 redirects, 38,454 links).
  - Chrome suite (own config, channel chrome, chromium and controls projects): 417 passed, 2 skipped, 0 failed.
- English pages show no Greek text.
- Cleanup: the port-3425 server is stopped and `.next/cache` is deleted.

## 3. Not verified
- Firefox and WebKit. `npm run audit` (network) and `ds:verify` were not run separately.
- Screen readers.
- Real mail.
- Production with any published set other than the one scratch set.
- The look of every one of the 60+41 changed pages. I viewed the screenshots listed above and read the text differences for the rest.

## 4. Choices on the owner's behalf
1. **The rule a new collection cannot break by accident:** a category shows the first cleared card photograph of its collections in listing order (record `order`, then name). Adding a collection changes the tile only if it sorts first. Pinning a tile means setting `order`.
2. **Round 12 photographs at production:** they show only if `credits.json` marks them cleared. None is marked, so the 10 empty categories show "image pending" at production. Review still shows them.
3. **Brand lines** count collections only. The Zucchetti accessories have no collection, so they do not add Zucchetti to «Αξεσουάρ»'s line.
4. **Zucchetti's brand page** splits into per-category sections only when a brand has loose products across more than one category. Every other brand page is unchanged.
5. **Loose products** are listed only on their category's page and their brand's page. They are not on Home's tiles.
6. **The 19 records** were edited by hand, setting `category` only. The four installation parts among them went to «Αξεσουάρ» too.
7. `hasCollectionPage` was kept, reduced to `slug !== ""`, so its callers stay unchanged until phase two.

## 5. Questions for the owner
1. **Who chooses a category's tile photograph?**
   - (a) The listing order, as built.
   - (b) A photograph named per category in the taxonomy.
   - (c) His pick, written once into each record's `order`.
   - Recommendation: (a) now; (b) if he wants a fixed tile.
2. **The round 12 category photographs at production.**
   - (a) Clear them on his statement, as for the makers' photographs (D-02), so they show.
   - (b) Keep "image pending" until each category has a record.
   - Recommendation: (a), if he states the brands' permission.
3. **Should a tile's brand line also name brands that have only loose products?** That would put Zucchetti on «Αξεσουάρ».
   - (a) No, as built.
   - (b) Yes.
   - Recommendation: (b), since the page now lists them.
4. **Zucchetti's page in per-category sections.**
   - (a) Keep it.
   - (b) One list.
   - Recommendation: (a).
5. **The four installation parts.**
   - (a) Keep them under «Αξεσουάρ».
   - (b) Back to no category, which unlists them.
   - Recommendation: (a), unless he says they are not sold separately.
6. **Scavolini's logo exception on Home (it cannot be drawn on ink).**
   - (a) Move it into the brand record as a logo property.
   - (b) Leave it in code.
   - Recommendation: (a), so no slug stays in code.

## 6. Found outside the task
- `/credits` (CN-03) is unchanged. It still lists round 12 photographs that production no longer shows.
- The search still holds demo entries in review.
- Dead code is waiting for phase two: the Octo X hero codes, the demo adapters and `demo-addresses.ts`.
- At production a few tiles show a packshot, because that category's first card is one.
- A category page's kicker repeats the count its listing also states.
- The boundaries lint test times out under machine load. It passes alone.

## 7. Text for DECISIONS.md (round 17, wave 8, catalogue)
"The owner asked that in review the Kronos and Florim brand pages and Home's tiles come from the records, as at launch, with Highline, Backwall and Flow kept until launch; that a tile names only brands whose collections the stage shows; that a category shows its own first record's photograph and the round 12 photograph only where it is empty and cleared; and that Zucchetti's 19 accessories be listed under «Αξεσουάρ» and on its brand page. Changed:
- d86f12a: brand pages from records.
- af78e0f: the category photograph by listing order, first cleared card; round 12 photographs gated by credits.json at production.
- 2c24579: brand lines from records.
- 88aab95: the accessories' category, and loose products on category and brand pages.
- 2351220: CN-10.
- 187f4d6, 37c7e1c: CN-11, one definition of a composition; the configurators' ids read from their data.
- 2ebfd44: CN-25, old addresses redirected only from redirects.json.
- 28977a6: CN-12, partly.
- f68a094, a0a2d1c: tests.
Checked: every address in both languages at both stages, before and after. The only differences are the four changes, on 60 review and 41 production pages. lint, typecheck, unit suite (4912 passed), content:check, builds, verify and the Chrome suite (417 passed) all pass. Not checked: Firefox, WebKit, screen readers. Open:
- The choice of tile photograph.
- Clearing the round 12 photographs.
- Brands of loose products on tile lines.
- Zucchetti's split page.
- The installation parts.
- The Scavolini logo exception.
- The 14 templates that still import the prototype.
- The CN-11 leftovers in dead demo code."
