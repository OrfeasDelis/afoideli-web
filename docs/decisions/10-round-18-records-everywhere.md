## Records everywhere, colour tokens, and the rules rewritten (round 18, 2026-11-20)

> **Note of 2026-11-22.** This entry is GitHub's line: written on GitHub on 2026-11-20, never pulled to the owner's computer, and merged into round 17 on 2026-11-22. Its «round 17» and «round 18» are not this log's round 17, whose waves 1 to 8 follow.

**The request (2026-11-20).** Shown round 17's audit and asked whether the design is robust, the user wrote: "ok lets fix the inconsistencies and the merge everything to have a main repo to keep working". Pull request 1 (round 17) was merged into `main` first (`16deb66`). This round is the branch `cleanup/records-and-rules` on top of it, opened as pull request 2 and merged at the same instruction. My reading of "the inconsistencies", told to the user before starting: everything the audit listed that needs no new design value and no decision only the client can take. Nothing a visitor sees was to change; screenshots were compared to show it.

**Records everywhere.** A record written by an importer or the agent API had its page and a card on the Collections index and nothing else: its category's page, its brand and the search did not see it.
- `19eb791` Category pages. `components/prototype/category-collections.ts` reads the served collection records of a category as cards. Μπαταρίες, Είδη υγιεινής, Κουζίνες and Έπιπλα μπάνιου read it, where the first three named their collections by slug; a category with no listing of its own lists its records when it has any, one card each under the page's count as Κουζίνες does, and keeps its empty state when it has none. A listing may lead with one collection and draw its card itself: Octo X still leads Μπαταρίες with the catalogue's count, Itaca keeps its own. `nostromoCollectionCard` goes; nothing called it.
- `ea1ca6d` Brands. `/brands/<slug>` serves the demo's two brands, then every brand record through `BrandRecordView`, now built from the record alone: its collections at their own pages and its first collection's products. Zucchetti and Ceramica Cielo still take their products from the supplier catalogue the category listings use. A collection's or product's kicker links the brand at the view's own address for it (the content layer's for a record, the demo adapter's for a demo entry), where it asked a hand-kept list. The Brands index adds a brand record the list of seventeen does not name once one of its collections names a category (`brand-directory.ts`).
- `6a7fdc0` Search. The header's index is the demo's entries that have a page and every served record (162 today), by kind, each address once; where a record and a demo entry name the same thing (Kore, Giant, Crush) the record's page stands. Tried in Chromium: «nostromo» offers the collection and its products, «24028436» the one product, «kore» the record's page; no error and no blocked request.

**Gates.**
- `bb5ba3f` The eight remaining `dynamicParams = false` exports go: with every page rendered for its request they decided nothing (round 16 found as much). `generateStaticParams` stays as each route's list of known slugs, which the tests read.
- `ada8a14` `npm run verify`, check 1: a record whose address answers 301 or 308 passes and is counted in the summary. The nine Poetica compositions lead to their collection page by round 14's decision, so the check could never pass. This reverses one of round 17's three choices.
- `7c9f533` Check 3: the 36 lines of colour literals in `styles/floor-bath/` move unchanged to `design-system/site/floor-bath-tokens.css` as `--site-fb-*` tokens; the bridge takes the system's own `--ink` and `--ink-panel-hover` where the values were the same. No colour is added or changed.
- `7af5cd0` `npm run check` ends with `npm run verify`, which passes its four checks for the first time.

**The rules.** S4 ("`CLAUDE.md` is never edited") ends here, by the instruction to fix the inconsistencies: the file described a stage with no code and forbade what rounds 12 to 16 built. Sections 1, 2, 5, 7 and 8 are rewritten to the site as it is; section 3 keeps the first system's rules and gains the list of departures in use, each with its round; sections 4 and 6 stand but for one sentence on English. `SITE_PLAN.md` 4 opens with a note on what was built instead, and 4.6 ticks steps 3 and 4. `scraping/README.md` says what a record now adds.

**My choices, awaiting the user's word.**
- `CLAUDE.md` 1 names Floor + Bath the authority for how pages look, and the first system the authority for the components' elements and behaviour. This is my reading of round 13's request and of "keep the latest design"; round 13 left the question open.
- English is recorded as deferred, not dropped.
- The placeholder seed stays in `content/`. Its three brands now have pages, as its collections and products have; none is listed in an index or found by search.
- A brand joins the Brands index only through a collection that names a category; a placeholder record is no search result and a placeholder sentence is never matched.
- The search index is still sent with every page. With the records in it a page's HTML grew from about 52 KB to about 120 KB before compression (22 KB compressed on Contact).

**Not changed, because a visitor would see it and section 2 leaves that to the client.** Listed for the user: text at 8 and 9 px on Home and in the footer, and 10 px capitals for every kicker and form label; the brand page's title on a phone (62 px where the other index pages use 39); an `h2` of 66 px under a 92 px title on category and brand pages; Home's six one-off `clamp()` sizes and the 64 literal `font-size` values, which could become tokens without a visible change; the order of search results, where a brand's own entry comes after its collections and products and can fall outside the eight offered.

**Checks at `7af5cd0`.** `npm run audit` (0 vulnerabilities), eslint, stylelint, tsc, vitest (223 files, 3655 passed, 8 skipped), `content:check` (207 files), `ds:verify`, the production build, `npm run verify` (all four checks; 228 pages served, 189 record addresses of which 9 are permanent redirects, 8440 links) and Playwright in Chromium (202 passed, 2 skipped, none failed). Screenshots of 21 page types at 390 and 1440 px before and after: 41 of 42 identical pixel for pixel; Home on a phone differs only inside its animated opener. Not run: Firefox, WebKit, the controls project, a hosted copy.

**Open.**
- The demo dataset and `prototype-data/` are still read (`CLAUDE.md` 5): Pierre Vive, SensiTerre, Highline, Backwall, Flow, Kover, the Kronos and Florim brand pages, and the taps and sanitary product listings, where Fantini's 42 products are still not listed.
- `components/floor-bath` and `components/prototype` still import each other; the kitchen wording of the collection template lives in `prototype/poetica-editorial.ts`.
- Three schema definitions (`scraping/schemas`, `lib/content/schemas`, `scripts/lib/digest/schemas.ts`) and three importers.
- Loading the search index on first use; brands first among the results.
- No continuous integration runs `npm run check`; no test compares how a page looks.
- Everything rounds 15 and 16 left open.

