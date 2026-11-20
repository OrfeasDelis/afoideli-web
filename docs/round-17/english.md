# Round 17 — English under /en (coder report)

Branch `round-17/english` in `/home/claude/wt/english`, on top of `master` (`bbebb23`). Nothing pushed. Port 3300; my server is stopped.

## 1. What I did

Commits, oldest first:

- `ea21667` feat: addresses and decimals in the page's language, for the English pages. Adds `localizeHref` and `languageHrefs` to `lib/content/routes.ts` and `formatFixed` to `lib/format.ts`, with tests.
- `624a650` feat: the site's interface text in English beside the Greek. Adds 235 keys under `site.*` to `messages/el.json` and `messages/en.json`, in the same order. No existing key was changed or removed. A parity test fails on:
  - a missing, extra or reordered key;
  - an empty value;
  - different ICU arguments or tags between the two languages;
  - a Greek letter in the English file (except the Greek language's own name).
- `f324036` feat: every page of the site in English under /en, with the language switch in the footer. This is the main change. It also updates the existing tests to the new signatures.
- `7311724` test: the English pages, the language switch and the message files kept on the server. New unit tests and `tests/e2e/english.spec.ts`.
- `a60da1a` fix: Kore's English facts read as the Greek ones, and the language switch lines up with its row.

**Commit granularity conflict.** The brief says one commit per task. The prompt asks for steps, so I followed the prompt.
- I could not split the string extraction by area. Every address builder in `components/prototype/nav.ts` now takes the page's language, and that change reaches every area at once. An area-by-area split would not have compiled.
- There is no "content" commit: no file in `content/` needed a change (see below).

**Deliverable 1: pages.** `/en` serves every page type the Greek site serves:
- Home, Brands and a brand.
- Collections and all four collection layouts: tile, fittings, standard, kitchens.
- The category, sub-category and space listings.
- The product sheet and both configurators.
- The kitchen page.
- Showrooms and a showroom, Contact, Credits, `/en/soon`.
- Not found, in the language of the address.

The 237 Greek paths reachable from Home and the record pages give the same status in English: 225 answer 200, 3 answer 404, 9 answer 308.

**Deliverable 2: no visitor-facing string in a component.**
- Trails, counts and units, headings, alt texts, aria labels, buttons, form titles and page titles now read messages.
- Components use `useTranslations`. Async pages, the demo adapters and the page titles use a server translator over the same files (`components/prototype/messages.ts`). That translator throws on a missing key instead of showing the key. Pure models receive a translator as a parameter.
- Greek string literals left in the scanned folders: 352 before, 17 after. None of the 17 is written to a page by a component:
  - 9 are words that rules match in record text: the fittings uses, the designer labels, the size and code labels, and final-sigma folding.
  - 7 are the Greek alt texts of the seven category photographs. They sit beside their English in `components/prototype/categories.ts`.
  - 1 is the kitchen's outdoor-use check, which reads its Greek summary.

**Deliverable 3: formatting.** Formatting goes through `lib/format.ts`.
- The configurators' file sizes use `formatFixed`, with the decimal mark of the language and an NBSP before "MB".
- Supplier values stay as printed.
- On Greek pages the output is unchanged.

**Deliverable 4: the language switch.**
- It shows «EL» and «EN». Each is named in its own language ("Ελληνικά", "English"), carries `lang` and `hreflang`, and the page's own language has `aria-current`, underlined.
- Each target is 44px. The focus ring is the paper ring on ink.
- It leads to the same page in the other language, never to Home unless you are on Home. It works from paths with or without the language prefix, including the proxy's internal `/el/…` rewrite.
- It sits in the third place of the footer's bottom row. The design writes three items there, and the design has no language control anywhere.
- This moves «Αθήνα · Ελλάδα» to the middle of that row on every page, Greek included.
- **Header option for the designer:** a single text button naming the other language ("EN" on Greek pages, "EL" on English pages). It would sit in the header cluster before "Search +", in the same `hbtn` style, so it costs one word of width. Below 1050px it would also sit at the foot of the menu panel. Not built.

**Deliverable 5: metadata and logo.**
- `<html lang>` follows the page.
- Every page except Not found names a canonical address (its own language) and `el`, `en` and `x-default` alternates. `x-default` is the Greek page.
- The addresses are relative until `SITE_URL` is set. The layout then sets `metadataBase` and they become absolute.
- English pages show the supplied Latin lockup (`design-system/vendor/assets/Logos/afoideli-logo-en-*.svg`), unchanged. It gets padding so its lettering draws at the Greek PNG's size.

**Deliverable 6: links, saved list, search and enquiry form.**
- Links inside English pages stay in English. I checked all 225 English pages: 7,407 site links, none outside `/en` apart from the switch's own «EL» link and static files.
- The configurators' saved choices and the enquiry links are in the page's language.
- The header search finds English labels. "tiles" finds the demo collections through their English category line and opens the English page.
- The saved list and the enquiry form work in English, including the demo result "nothing was sent".

**English content.**
- The interface English is the Floor + Bath design's own English where it has the line: Home's categories, company, services and showrooms copy, from `design-system/floor-bath/source/pages/1. Home Page.dc.html`. Elsewhere it is a plain translation.
- All content records already carry English, so no content file changed. Names, codes and values are untouched.
- Content records that show Greek on an English page: none.
- The grouping and parsing rules now read Greek and English alike, so both languages group and count the same products. Tested over every taps product. «Ράγα ντους» and «Ντουζ υγιεινής WC» are written "slide rail" and "WC hydrobrush" by the supplier, so those words count as shower.
- A fact line's count may now have a two-word noun. Kore's English "2 surface finishes" lists like the Greek «Επιφάνειες 2». No Greek line has that shape.

**What is still Greek on /en.** All of it is from the demo dataset, `design-system/vendor/data/catalogue-demo.json`, which is vendored and never edited. I did not translate it.
- `/en/collections/pierre-vive`:
  - Three open-issue sentences (`flags`): 342 characters, 50 words.
  - The technical table's source line «Κατάλογος Pierre Vive, σ.134–135» (`technical.source`, 32 characters).
  - Three table values, each in 4 columns (12 cells): «Ομάδα BIa» (Standard), «Κλάση 5» (Stain resistance), «Επιτυχής» (Frost resistance).
- `/en/collections/sensiterre`: one word, «εξάγωνο», in the sizes line (`formatsText`).
- Invisible Greek in the client payload of every English page:
  - the switch's name "Ελληνικά";
  - the design system's search match words "νιπτηρασ νιπτηρεσ" on three demo models (`components/ds-preview/demo/search.ts`). These are never displayed.

**Overflow.** None found. The document never scrolls sideways at 1440 or 390 on the 23 English pages of the e2e spec, nor on the 8 screenshot pages in either language.
- At 390 the Home hero links fit on one row in English; in Greek they wrap to two.
- English pages are 130 to 280px shorter at 390.

## 2. How I checked it

On the final commit (`a60da1a`):
- `npm run lint` (eslint and stylelint): pass.
- `npm run typecheck`: pass.
- `npx vitest run`: 226 files, 3742 passed, 8 skipped, 203 s. The brief's baseline is 220 files and 3630 passed.
- `npm run content:check`: 207 files, no problems.
- `npm run build`: pass. It shows 4 Turbopack warnings for `lib/content/sources/files.ts`; I did not touch that file.
- `npm run verify` fails. Checks 2 and 4 pass; checks 1 and 3 fail:
  - **Check 2:** 19,328 links on 450 pages, all valid.
  - **Check 1:** 24 misses, which is 12 records × 2 languages. Each one also misses in Greek, so no English page is missing:
    - the 3 placeholder brands (`brand-a`, `brand-b`, `brand-c`) answer 404, as on master;
    - the 9 Poetica compositions answer 308 to their place on the Poetica page.
  - **Check 3:** fails only on files this branch does not touch:
    - `styles/floor-bath/bridge.css` (7);
    - `styles/floor-bath/home.css` (25);
    - `styles/floor-bath/restyle-catalogue.css` (1);
    - `styles/floor-bath/restyle-forms.css` (3);
    - `public/brands/scavolini.svg` (1);
    - `tests/scripts/build-floor-bath.test.ts` (3).

**End-to-end, Google Chrome only.** My config is outside the repo: `/home/claude/round17/tools-english/playwright.english.config.mjs`, `channel: "chrome"`, port 3300.
- The whole suite ran on the build of `7311724`: **279 passed, 6 failed, 2 skipped**. None of the 6 is an English page:
  - 4 in `ds-preview-saved.spec.ts`: Chrome asks for `/favicon.ico`, and the site has no favicon by the client's decision, so the console logs a 404.
  - 1 in `global-styles.spec.ts` ("container rules…"): it expects `clamp(18px,3vw,50px)` padding on `.ad-wrap`; Floor + Bath gives 18px.
  - 1 in `global-styles.spec.ts` ("drawers and toast stay fixed"): it waits for every animation on Home to finish, and the brand line's slide never ends. It also fails when run alone.
- After the fix commit I reran `english.spec.ts` (30) and `home.spec.ts` (5): 35 passed.

**Greek pages unchanged.**
- I crawled all 225 Greek pages on master before my changes, and again on the final build, then compared normalized HTML.
- The only differences, on all 225 pages, are the canonical and three alternate link tags in the head and the footer switch.
- Status codes are identical.

**Greek characters on the built English pages.**
- I scanned the text and attributes of all 225 English pages, and their client payloads.
- Every hit is listed in section 1.

**Screenshots.** In Chrome at 1440 and 390, Greek and English side by side, in `/home/claude/round17/shots/english/`. I looked at all of them.
- Pages: Home, a tile collection (Kore), a tap collection (Nostromo), a product (ZOX564), a configurator (Octo X), the kitchen page, Contact, a showroom (Kolonaki).
- For each page: the whole page, the first screen and the footer row.
- Also close-ups: Kore's about section, both configurators, and the switch with its focus ring.
- From looking, I fixed two things in `a60da1a`:
  - Kore's English fact list had three cells where the Greek has four.
  - The switch's letters were indented 15px from the row's edge, and a focus ring touched the other link's letters.

## 3. Not verified

- Firefox and WebKit: not run (not installed).
- The 6 e2e failures were not run against a master build here. Master has no favicon and the same `global-styles` tests, and round 16 recorded `global-styles` failures. I did not prove it.
- `npm run test:coverage`: not run.
- A build with `SITE_URL` set, so absolute canonical and hreflang URLs: not built.
- Real screen readers.
- A native English reader's review of my translations.
- The site password on.
- `npm run audit`.
- Saved-list edge case: a selection saved on a Greek page keeps its Greek words when the visitor switches to English. The list shows no addresses, so no link crosses languages.
- Search across content records: the header's index is still the demo dataset's only, so the Fantini, Zucchetti, Cielo, Poetica and Kronos records are not searchable in either language. This is unchanged from master.

On tests first: the address, number, message-parity and language tests came before their code. The switch, server-messages and grouping-parity tests came after the code they test.

## 4. Choices I made on the owner's behalf

1. **The switch in the footer's bottom row, third place.** This moves «Αθήνα · Ελλάδα» to the middle on all pages. The design has no language control and the row already has three places.
2. **`x-default` is the Greek page.** It is the site's root language.
3. **The Latin lockup** with padding to match the Greek PNG's built-in margin, so both names read at one size.
4. **Interface English.** The design's own English where it exists. Elsewhere my plain translations, for example:
   - «Σε έλεγχο με τον κατασκευαστή» → "Being checked with the manufacturer";
   - «Πηγές φωτογραφιών» → "Photograph credits";
   - «Η σελίδα ετοιμάζεται» → "This page is being prepared";
   - «Εξωτερικοί χώροι» → "Outdoors";
   - «Πόρτες και υλικά» → "Doors and materials".
5. **English words in the rules.** The grouping rule counts "slide rail" and "hydrobrush" as shower so English groups like Greek. The count rule accepts a two-word noun, so Kore's English facts list like the Greek.
6. **Category photo alt texts.** The English alt texts of the seven category photographs are my translations. They are kept beside the Greek in `components/prototype/categories.ts`, because new content files belong to another coder.
7. **Demo dataset left as it is.** Its Greek-only text stays on the two demo pages, as instructed.
8. **Kept in messages for now.** Business statements stay in messages because no content field exists: Home's company paragraph, the services, the showroom sentences, the hero h1 pattern and Poetica's materials sentence. `CLAUDE.md` 4 says such facts belong in content.
9. **Not found** answers in the language of the address it was asked for.

## 5. Questions for the owner

1. **Where should the language switch live?**
   - (a) Footer only, as built.
   - (b) Also a one-word "EN"/"EL" button in the header beside Search, List and Menu.
   - (c) Also at the foot of the menu panel.
   - (d) Both (b) and (c).

   Recommendation: (d). Visitors from abroad land on the Greek root, and the footer is the last thing they see.
2. **The Greek text left on `/en/collections/pierre-vive` and `/en/collections/sensiterre`?**
   - (a) Leave it until both become content records, as Kore, Giant and Crush did.
   - (b) Translate the seven strings in the demo adapter.
   - (c) Hide the open issues and the source line on English pages.

   Recommendation: (a), with their English taken from the Kronos and Florim catalogues.
3. **Business statements kept in messages: what next?** These are Home's company paragraph, the services, the showroom lines and the hero h1.
   - (a) Keep them as design copy until the copy is approved.
   - (b) Add sourced fields to the site record (a schema change).

   Recommendation: (b), in the content round.
4. **Poetica compositions.** `gallery[].shown[].role` is Greek-only in 20 rows; the schema has one string, not a pair.
   - (a) Make the field a Greek/English pair.
   - (b) Leave it while those pages redirect.

   Recommendation: (a), before the compositions get pages again.

## 6. Found outside my task

- `verify` check 3 failures in Floor + Bath stylesheets, the Scavolini logo and a script test.
- Three stale e2e tests and Chrome's favicon request (section 2).
- The header search holds only demo entries, so no content record is findable.
- Kore's English fact "2 surface finishes" and Greek «2 επιφάνειες» say different things in content. I made the rule read both and did not change the content.
- `site.product` holds unused old keys.
- `i18n/navigation.ts` is unused. next-intl's `usePathname` cannot load under vitest's Node resolution, so the switch reads `next/navigation`.
- The product sheet's client bundle still reaches the demo data (round 15's open item).
- The English consent line reads "AFOI DELI" in capitals; that is the system's demo wording.

## 7. For `DECISIONS.md`

## English under /en, the interface text in messages, and a language switch (round 17, 2026-11-20)

**The request.** The owner decided on 2026-11-20 that the site launches in Greek and English, Greek at the root and English under `/en`. Branch `round-17/english`, commits `ea21667` .. `a60da1a`, on top of `bbebb23`; nothing pushed or merged.

**Every page in English.** `/en` serves every page type the Greek site serves:
- Home, Brands and a brand.
- Collections and the tile, fittings, standard and kitchen layouts.
- The listings.
- The product sheet and both configurators.
- The kitchen page.
- Showrooms, Contact, Credits and `/en/soon`.
- Not found, in the language of the address.

`nav.ts` keeps the prototype's addresses in Greek, and every builder takes the page's language, through `localizeHref` in `lib/content/routes.ts`. A link inside an English page stays in English. All 225 English pages were checked: 7,407 site links.

**No word in a component.** 235 keys were added under `site.*`, the same in `messages/el.json` and `messages/en.json`; a test fails when the files differ.
- Components read words with `useTranslations`.
- Async pages, the demo adapters and page titles use a server translator over the same files. It throws on a missing key.
- Pure models are handed a translator.
- A test keeps both message files and that translator out of every client component.
- Greek literals in components: 352 before, 17 after. All 17 are matching words or data held beside their English.

The English is the Floor + Bath design's own English where it has the line, otherwise a plain translation. Content records already carried English; none changed.

**Rules that read record text read both languages.**
- The fittings layout's uses, the designer's label, the size and code labels, and Poetica's door types read Greek and English. Both languages group every taps product alike, proven by a test over all of them. The supplier's "slide rail" and "WC hydrobrush" count as shower.
- A fact line's count may have a two-word noun. Kore's English "2 surface finishes" lists like «Επιφάνειες 2».

**Language versions.**
- `<html lang>` follows the page.
- Every page but Not found names its canonical address and `el`, `en` and `x-default` alternates. `x-default` is the Greek page.
- The addresses are relative until `SITE_URL` sets `metadataBase`.

**The switch.**
- «EL» and «EN» take the third place of the footer's bottom row. The design writes three items there and has no language control.
- This moves «Αθήνα · Ελλάδα» to the middle of the row.
- Each link is named in its own language and is a 44px target. The page's own is underlined and carries `aria-current`.
- It leads to the same page in the other language.
- English pages show the supplied Latin lockup.

**Greek pages.** All 225 pages are unchanged from `bbebb23` but for the four link tags in the head and the switch, compared as normalized HTML.

**Checks at `a60da1a`.**
- Pass: eslint, stylelint, tsc, vitest (226 files, 3742 tests), `content:check` (207 files) and the production build.
- `npm run verify` check 1: 24 misses, the 3 placeholder brands and the 9 Poetica compositions in both languages. No English-only miss.
- `npm run verify` check 3: fails on round 13 and 14 files.
- End-to-end in Chrome: 279 passed, 6 failed. The 6 are Chrome's favicon request and three stale `global-styles` tests. `english.spec.ts` checks 23 English pages, the switch, search, the saved list and the enquiry form.
- Firefox and WebKit: not run.

**Open.**
- Where the switch lives: footer only, or also the header and the menu panel.
- The demo pages Pierre Vive and SensiTerre still show seven Greek strings from the vendored demo dataset.
- Business statements (Home's company paragraph, services, showroom lines) sit in messages for want of content fields.
- Poetica's `shown[].role` is Greek-only (20 rows).
- The header search holds only the demo dataset's entries.
- The 7 category photographs' alt texts live in `components/prototype/categories.ts`, not in content.

---

# Merge with the import branch

Branch `round-17/finalize` in `/home/claude/wt/integrate`: `round-17/english` at `a60da1a`, with `round-17/import` at `9735238` merged in. When I finished, `round-17/import` was still at `9735238`, so there was nothing to merge again. Nothing pushed. Port 3300; my servers are stopped.

## 1. What I did

Commits, oldest first. No attribution lines.

- `a06e4a3` merge: the import of eight collections into the English site, every new page in both languages. One merge commit, parents `a60da1a` and `9735238`.
- `3bb9485` test: every collection record makes the same page in both languages, and the imported pages answer in English.

**The 17 files that conflicted.** I resolved each by hand, so both intentions hold: the import's lists and lookups come from the records, and every address takes the page's language with no visitor-facing word in a component. No file was taken whole from one side.
- **Brand pages:** `app/[locale]/(site)/brands/[brand]/page.tsx`, `components/prototype/brands.ts`, `BrandViews.tsx`, `BrandRecordView.tsx`, `components/floor-bath/home/HomePage.tsx`.
  - The import's rule stays: every brand record has a page, and a demo brand is answered first. The Brands index and Home's band link a client brand that has a record.
  - The addresses are mine. `brandPageHref(brand, locale)` builds `/brands/<slug>` through `pathFor`, and the page's title goes through `pageMeta`. A record brand's page links its collections and its listing in the page's language.
- **Listings:** `categories/[category]/page.tsx`, `SanitaryListing.tsx`, `TapsListing.tsx`, `categories.ts`.
  - The import's record cards stay. A category without a view of its own lists its records, and Sanitary and Taps add the records they do not draw.
  - Their headings, counts and units read `site.common` and `site.units`, and their addresses are in the page's language. `CategoryViews.tsx` and `category-records.ts` had no conflict and take the language the same way.
  - Home's accessories tile shows its first record's card photograph in both languages.
- **Search:** `Shell.tsx`. The index is the content layer's in the page's language, after the demo's entries, whose addresses are also in the page's language. The import's rule stays: the demo's entry wins for an address both have.
- **Navigation:** `nav.ts`, `spaces.ts`. Accessories is in the category list, the menu, the footer, Home and the bathroom space, and last in the products panel's bathroom column. Its label is a message (below).
- **Heads:** `collection/HeadParts.tsx`, `product/SheetTitle.tsx`. The brand line links the view's own brand address, as the import made it; the content layer already builds that address in the page's language. My `isSoon` check still shows a brand with no page as text, without a link.
- **Tests:** `brands.test.ts`, `category-photos.test.ts`, `collections-index.test.tsx`. See the counts below.

**No visitor-facing word in a component, on the import's side.** The import wrote four Greek strings in components. Each now reads messages:
- «Αξεσουάρ» (`OWNER_CATEGORY_LABELS` in `nav.ts`) is the new key `site.categories.accessories`: «Αξεσουάρ» / "Accessories".
  - `categoryLabel(id, locale)` reads it for the family the owner added. The other twelve labels still come from the demo dataset, in both languages.
  - Each message file now has 461 keys (460 before). The parity test passes.
- «Συλλογές», «συλλογή» and «συλλογές» in the sanitary and tap listings read the existing `site.common.collections` and `site.units`.
- «Μπάνιο» in the import's space list reads the existing name key.

The scanned component folders hold the same 17 Greek literals as before the merge (first part, section 1).

**The message files stay off the client.**
- `nav.ts` now calls the server translator for the accessories label.
- The product sheet's client options (`SheetOptions.tsx`) reached `nav.ts` through `product/model.ts`, whose `sheetBack` imports the record back links. That path would have put both message files in the client bundle.
- `sheetBack` now lives in `components/floor-bath/product/sheet-back.ts`, which only the server's `SheetTitle.tsx` imports.
- No client component reaches `nav.ts`, the server translator, either message file or the demo dataset. `tests/site/server-messages.test.ts` passes, and a scan of every client file's imports agrees.
- This closes round 15's open item (first part, section 6).

**The new records under /en.** The import adds 79 pages per language:
- the 8 collection pages;
- their 64 product pages (DIN has no products);
- 6 brand pages: Effe, Tubes, Decor Walther, Ceramica Flaminia, Treemme, Mutina. Florim stays the demo's page, which lists Glam Luxe after SensiTerre;
- `/categories/accessories`.

All of them answer 200 under `/en`, in English.
- `/en/categories/radiators` and `/en/categories/wellness` each list their one record.
- The header search finds the records in English. "sauna" opens Effe's English brand page, with Yoku and its products after it.
- This closes the first part's open item that the search held only demo entries.

**Rules that read record text behave alike.** A new unit test reads every collection record the site serves in Greek and in English: 15 records, the eight imported ones included.
- It asks for the same page in both languages:
  - the same sections;
  - the same number of facts and of sentences, and the same numbers in the counts;
  - the same note on what the source lacks;
  - the same designer;
  - the same products in the same use groups.
- Treemme Aurelia groups its twelve mixers alike: Washbasin 6, Bidet 1, Shower 2, Bath 3; «Νιπτήρας 6, Μπιντέ 1, Ντους 2, Μπανιέρα 3».

**One Greek page changes: Mutina DIN.** On `/collections/mutina-din`, the line «6 ειδικά τεμάχια» moves from the sentences to the facts, as «Ειδικά τεμάχια 6». The English page lists "Special pieces 6" the same way.
- The cause is `a60da1a`. It lets a count's noun be two words, so that Kore's English "2 surface finishes" lists like its Greek «Επιφάνειες 2».
- Its message says no Greek line has that shape. DIN, committed on the import branch four minutes earlier, has one.
- Leaving DIN's Greek as the import built it would need a rule that reads the two languages differently, and DIN's two pages would differ. Going back to one-word nouns would split Kore's two pages again.
- I kept the rule. See question 1.

**Tests that fixed counts, with the new numbers.**
- Collections index: 10 → 18 collections, in both languages. The category facet has 7 options instead of 4:
  - Greek: Πλακάκια, Είδη υγιεινής, Μπαταρίες, Wellness, Καλοριφέρ, Κουζίνες, Αξεσουάρ;
  - English: Tiles, Sanitary ware, Taps, Wellness, Radiators, Kitchens, Accessories.
- Category entries: 12 → 13. Accessories takes its first record's card.
- Tile listing: 5 → 7 cards (DIN and Glam Luxe). The English list is the Greek one under `/en`.
- Taps listing: 2 → 3 collections (Aurelia), in both languages.
- Category list: accessories is last, as «Αξεσουάρ» and as "Accessories".
- `tests/e2e/english.spec.ts`: 30 → 55 tests, adding 24 imported pages and a search.
- `npm run verify` check 1: 24 → 18 misses (section 2).

## 2. How I checked it

On `3bb9485`, after both commits:
- `npm run lint` (eslint and stylelint): pass, no warnings.
- `npm run typecheck`: pass.
- `npx vitest run`: 230 files, 3811 passed, 8 skipped, 205 s. Before the merge: mine 226 files / 3742 passed, the import's 223 / 3695.
- `npm run content:check`: 286 files, no problems.
- `npm run build`: pass, 721 pages, the same 4 Turbopack warnings.
- `npm run verify` fails, as before the merge. Checks 2 and 4 pass; checks 1 and 3 fail:
  - **Check 2:** 26,496 links on 614 pages, all valid.
  - **Check 4:** 2,143 spec values, all sourced or `[PLACEHOLDER]`.
  - **Check 1:** 18 misses, the 9 Poetica compositions in both languages. They answer 308 to their place on the Poetica page. The 3 placeholder brands no longer miss, because they now have pages (section 6).
  - **Check 3:** the same 40 hits in the same 6 files as before the merge. I touched none of them.
- End-to-end in Chrome, the whole suite on the final build: **304 passed, 6 failed, 2 skipped**. The 6 are the same six as before the merge (first part, section 2). `english.spec.ts`: 55 of 55.

**Greek pages against the import build.** I compared every Greek page, not a sample.
- I built `9735238` from a `git archive` snapshot outside the repository and served it on 3300.
- I crawled its Greek pages from Home and every record page: 316 paths, 307 answering 200 and 9 answering 308. The merged build gives the same status for every path.
- I compared the pages as normalized HTML, with scripts, build hashes, the head's link tags and the switch removed. 306 of the 307 pages are identical. The other is DIN (section 1).

**English pages.**
- The merged build answers the same 316 paths under `/en`, with the same statuses.
- Its 307 English pages hold 10,248 site links. None leads outside `/en`, apart from the switch's «EL» and static files.
- Greek text shows only on Pierre Vive and SensiTerre, as before the merge.

**Screenshots.** In Chrome at 1440 and 390, Greek and English, whole page and first screen: 92 files in `/home/claude/round17/shots/english/merge/`. I looked at them, mostly side by side.
- Pages:
  - the Yoku, TERRE, Decor Walther, Glam Luxe and Aurelia collection pages;
  - one product of each: Yoku H, TERRE Bathroom Electric h.140, BROWNIE SBG, Groove and Washbasin mixer 96;
  - `/categories/accessories`;
  - Home's category grid.
- Every page answered 200, and none scrolls sideways.
- Each page has the same sections, in the same order, with the same counts, in both languages.
- Greek labels are longer. At 390, Aurelia's product page puts its two text links on two rows in Greek. At 1440, TERRE's range note runs to two lines in Greek.
- Home's grid has 13 tiles, with Accessories / Αξεσουάρ last.
- `/categories/accessories` holds one card (Decor Walther Accessories, 10 products) under «Αξεσουάρ» / "Accessories".

## 3. Not verified

- Firefox and WebKit: not run.
- A native reader's review of the records' English (the supplier's) and Greek (the import's translation).
- `npm run test:coverage`, `npm run audit`, a build with `SITE_URL`, screen readers.
- The import's digests: not re-run. The merge changes no content file.

## 4. Choices I made on the owner's behalf

1. **DIN's count line** lists as a fact in both languages. This is the one Greek change.
2. **Accessories' label** is a message, read for the family the owner added. The other twelve labels stay the demo dataset's.
3. **`sheetBack` in its own module**, to keep the message files and the demo dataset out of the product sheet's client bundle.
4. **The heads' brand line** links the view's own brand address (the import's choice). My check still shows a brand with no page without a link.
5. **The search** lists the demo's entries first and the records after them, in each language, in the import's order.

## 5. Questions for the owner

1. **How should Mutina DIN's «6 ειδικά τεμάχια» read?**
   - (a) As a fact, «Ειδικά τεμάχια 6» / "Special pieces 6", as merged.
   - (b) As a sentence in both languages, as the import built the Greek. The count rule would go back to one-word nouns, and Kore's English would list three facts where its Greek lists four.

   Recommendation: (a). Both pages then agree, for Kore and for DIN.
2. **Which decimal mark should a printed value use?**
   - Today, values show as printed:
     - English pages show TERRE's «140,0» and «26,0» and DIN's «3,8x3,8x3,8 cm» with the supplier's comma.
     - Greek pages show Decor Walther's «11.5 cm» with a point (the import's section 6).
   - (a) Keep values as printed, in both languages.
   - (b) Use the page's decimal mark for the numbers inside a printed value. The stored value stays as printed.

   Recommendation: (b). `CLAUDE.md` asks both for the page's decimal mark and for values as printed. (b) keeps the value and formats only its mark, as the site already does for its own numbers.

## 6. Found outside my task

- The import gives every brand record a page. So the seed's three placeholder brands («[PLACEHOLDER] Brand A», B and C) now answer 200 in both languages, where master answered 404. Their placeholder collections and products link to them.
- The decimal marks of question 2.

## 7. For `DECISIONS.md`

Text to add to the round 17 entry «English under /en, the interface text in messages, and a language switch», after its checks:

**Merged with the import (`a06e4a3`, then `3bb9485`).** Branch `round-17/finalize` holds `round-17/english` at `a60da1a` and `round-17/import` at `9735238`. In the 17 files that collided, both intentions hold: lists and lookups come from the records, addresses take the page's language, and no visitor-facing word sits in a component.
- «Αξεσουάρ» is the message `site.categories.accessories` ("Accessories"). The import's other Greek headings and counts read the existing messages.
- The 79 pages the import adds per language answer under `/en`, in English: 8 collections, 64 products, 6 brands and the accessories family. The header search finds the records in English.
- Every collection record the site serves makes the same page in both languages. A test reads all 15.
- The product sheet's back link moved to `product/sheet-back.ts`, so no client component reaches the navigation, the message files or the demo dataset. This closes round 15's open item.
- 306 of the 307 Greek pages match a build of `9735238`, but for the head's link tags and the switch. On Mutina DIN, «6 ειδικά τεμάχια» lists as the fact «Ειδικά τεμάχια 6», by `a60da1a`'s two-word count rule, as its English does.

**Checks at `3bb9485`.**
- Pass: eslint, stylelint, tsc, vitest (230 files, 3811 tests), `content:check` (286 files) and the production build.
- `npm run verify` check 1: 18 misses, the 9 Poetica compositions in both languages. Check 3 fails on round 13 and 14 files. Checks 2 and 4 pass.
- End-to-end in Chrome: 304 passed, with the same 6 failures as before the merge. `english.spec.ts`: 55 of 55.
- Firefox and WebKit: not run.

**Open.**
- DIN's count line: a fact, as merged, or a sentence in both languages.
- The decimal mark inside printed values, on the pages of both languages.
- The seed's placeholder brands now have pages.
