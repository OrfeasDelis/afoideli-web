## Round 17: finalization toward deployment, wave 1 (2026-11-20)

**The request (2026-11-20).** The user wrote: "I want fable 5.5 as the orchestrator, and opus 5.5 max as the coder and designer. I need to finalize the website, product by product schemas and layouts to solidify them, and fine tune some more aesthetic details in order to move towards the deployer." The orchestrator is Fable 5.2 (there is no 5.5); every coder, designer and collector is Opus 5.5 at max effort. Asked four things before any work, the user answered: the families to lock this round are those with real data (tiles, taps, sanitary ware, kitchens, plus wellness, radiators and accessories; bathroom furniture, mirrors, enclosures, shading and parquet wait for their first real collection); the aesthetic list comes from a designer's audit, and nothing visual changes until the user approves it; the site launches in Greek and English; it is hosted on the user's own server, not Vercel.

**How the round runs.** The repository could not be attached from GitHub in this session, so the work is done on a copy of the user's local folder and comes back to it as the branch `round-17/finalize`; nothing is pushed. Each agent worked on its own branch (`round-17/import`, `round-17/english`, `round-17/collect-samples`, `round-17/collect-images`; the audit and the inventory changed no file) and wrote a report; the reports, the punch list, the inventory and the user's answers are in `docs/round-17/`. `DECISIONS.md` was not edited by any agent: this entry is compiled from their reports by the orchestrator. Screenshots stayed outside the repository.

**Wave 1, what it is.** A designer's audit and a launch-readiness inventory (both read-only); the digest extended to every locked family and the eight collected collections imported; every page in English under `/en`; the two merged; the sample items the user wants remade collected from their makers' sites; a download list for the pictures the pages lack. The user then answered the 61 points of the review. Wave 2 builds what he approved.

### A designer's audit and a punch list for the owner (round 17, 2026-11-20)

**The request.** The owner wants to "fine tune some more aesthetic details" before deployment and chose a designer's audit over writing the list himself: nothing visual changes until he approves the list item by item. Read-only; branch `round-17/audit` at `bbebb23`, no commits. Audited against the Floor + Bath system on the pages (rounds 13 to 15), with the lenses of `prompts/aesthetic-review.md`.

**How.** The production build served on port 3017 (3000 was held by another process). 38 page types and variants at 390, 1024 and 1440 (114 runs): full-page and first-view screenshots, headings, kickers, buttons, section boxes, image sizes and weights, console, layout shift and LCP for each; interaction states (menu, search, saved list, hover, focus, filters, zero results, form errors, selected option, reduced motion); the owner's two saved reference pages, rendered without their remote photographs; the collected Effe, Tubes, Decor Walther, Cielo Enjoy and Flaminia App material. No console error, layout shift, broken image or image without `alt` on any run; one `h1` on every page.

**The list.** `punch-list.json`: 30 items (1 launch-blocking, 18 high, 11 polish; 16 in the system, 10 needing a decision, 4 needing the owner's photographs, copy or files), each with its measurement, the exact change in the system's terms and cropped evidence. The main findings: «[PLACEHOLDER]» copy on 64 of 191 pages; 7 of Home's 12 category tiles lead to empty pages; at 1024 the product sheet and the standard head stack, putting the action 1.5 to 2.4 screens down; Zucchetti's white-ground photographs show as white squares on 60 sheets (the sheet's gallery lacks the system's multiply blend); the held action covers finishes on 26 sheets; the enquiry band is a third of a product page; brand, listing, contact and showroom pages keep round 13's 66px headings and 115 to 244px gaps where collection pages use 29px and 57.6px.

**Round 15's open questions, the designer's recommendations.** The tile colours band stays light: the owner refused ink behind technical data (2026-10-03), and Kronos's cut-out slabs turn into white rectangles on ink (mock). The Octo X configurator keeps its page and is linked from the collection head. The 1200×600 tap heroes need larger files from Fantini and Zucchetti; until then a wide opener is drawn no wider than its file. Short tile pages are not padded: their facts move into the split opener and Kronos is asked for photographs.

**Directions for the next families** (sanitary ware and kitchens on new layouts; wellness, radiators and accessories from the collected material): sanitary ware and accessories lean on the fittings layout (grouped product cells, finish dots), kitchens, wellness and radiators on the tile layout (opener, material or colour band, sizes and codes).

**Open.** The owner's answers to the ten decisions and the inputs listed with them. Firefox and WebKit not run; images measured at DPR 1.

### Launch readiness inventory (round 17, 2026-11-20)

**The request.** The owner wants the site finished for deployment on his own server, in Greek and English. A read-only
review listed everything between `master` (`bbebb23`) and a public launch: `docs/round-17/readiness.json`,
54 items (26 to build, 13 decisions, 11 inputs only the owner has, 4 for the server's administrator; 38 block launch).

**What the review found.**
- The production stage has never served a page: with `SITE_STAGE=production` every page answers 500, since the site record is
  `review`; behind it, `navigation.json` points at placeholder page records and Home's page record at seed collections. No
  page renders the page records, `navigation.json` or the Moodboard stories. No record is `published`.
- The pages built from the design system's demo data, the taps and sanitary listings (`prototype-data/`), the brand list
  and the search are code lists outside the stage: at the production stage they still render, and the taps listing's 62
  cards link to 404s. Only Πλακάκια lists records by category; wellness and radiators always show the empty view.
- The search holds the demo index and finds none of the 150 product records. The saved list's request link reaches a
  Contact form with nothing attached. The enquiry form never sends.
- robots and `noindex` are fixed; there is no sitemap, canonical, hreflang, description or `metadataBase`; `SITE_URL` is
  validated and read by nothing.
- The preview route's switch is the build's while the content's stage is the server's: a build made without `SITE_STAGE`
  and served with it keeps `/ds-preview` on (1.10's open point, still open).
- 912 image references have rights `review`; public files are served whatever the stage.
- `npm run check` cannot pass: `global-styles.spec.ts` fails 3 tests (Greek-only `/en`, Floor + Bath padding, a page whose
  animations never end). `npm run verify` fails checks 1 and 3, as round 16 said.
- WCAG: the product page kicker's brand link is told apart by colour only (2.6:1); the Octo X configurator's caption links
  are 17px tall. axe-core found nothing else on 19 pages.

**Checks.** lint, typecheck, `content:check` (207 files), build, `npm audit` (0) pass; `verify` 2 of 4; Chrome e2e of three
specs 15 passed, 3 failed; axe-core on 19 pages at 390 and 1440. Not run: Firefox, WebKit, the unit suite (passed an hour
earlier), anything on a real host.

**Open.** The thirteen decisions of the list, in the order of the report; the owner's inputs (permissions, facts, texts,
legal texts, server and domain facts); the deployment outline in the report.

### Collected collections through one digest: six imported (round 17, 2026-11-20)

The digest (`npm run digest -- scraping/<BRAND>/<COLLECTION>`) now serves every family with no code per supplier:
technical tables, decors with codes as products, colours printed per surface, each family's printed labels mapped to its
fields, a proof for every image tied to a colour or finish, and every printed field the record leaves out named with the
reason in the sidecar. Six collections are imported through it: Effe Yoku (wellness), Tubes TERRE (radiators), Decor
Walther Accessories (accessories, the family the owner added: it is last in the category list, in the products panel's
bathroom column and in the bathroom space), Ceramica Cielo Enjoy and Ceramica Flaminia APP - APPLIGHT (sanitary), Treemme
Aurelia (taps). A collection record reaches its category page, its brand page, the Collections index and the search with
no code. `docs/family-schemas.md`, generated by `scraping/schemas/build.mjs`, gives the owner each family's fields and the
collections that prove them. Radiators gain `power` and `element`, sanitary `standard` and `note`.

**Mine.** Copy selected from printed sentences with prestige removed, Greek translated and awaiting review; codes the
collector misread or that belong to one finish left out with the reason (TERRE bathroom, Decor Walther); BROWNIE AWB and
Aurelia RWIT 2C03 flagged; the Αξεσουάρ label in `nav.ts` and its Home photograph from its record.

**Checks at `184c5d2`.** eslint, stylelint, tsc, vitest (223 files, 3692 passed, 8 skipped), `content:check` (278 files),
`validate.mjs` on the two records folders (55 of 55) and the production build pass. Chrome at 1440 and 390: each new
collection page and two of its product pages, Home, five category pages and two brand pages.

**Not verified.** Florim Glam Luxe and Mutina Din (not imported); Firefox and WebKit; English pages; the Greek by a native
reviewer; image rights.

**Open.**
- Decor Walther as one collection or three series; brands outside the client's list on the Brands index.
- Aurelia has no printed descriptions or product photographs; an optional `use` list for tap groups.
- Paired products (APP) and two-axis finishes (KR TAB) need a layout.
- Glam Luxe and Din are next; their collected data are not yet in the repository.

---

### Florim Glam Luxe and Mutina DIN through the same digest (round 17, 2026-11-20)

**Tile collections.** Florim Glam Luxe and Mutina DIN are imported through the same digest, the first real technical tables
and decors with codes on the tile layout. Glam Luxe's table has two columns, 6 mm and 9 mm; two values the collector read
wrong are corrected only with values the sheet's text prints (the 9 mm breaking strength's norm ISO 10545-4, the 6 mm frost
«Resistant»), and rows read wrong are left out with the reason. Its decors and trims become four products; a family whose
rows share one drawing shows it tied to no finish. DIN's colours are printed per finish, its shop item ids are left out, and
item 8334's picture is untied. The Florim record does not replace the demo's Florim page, which lists Glam Luxe after its
own collection; without the demo data, `/brands/florim` becomes the record's page.

**Checks at `9735238`.** eslint, stylelint, tsc, vitest (223 files, 3695 passed, 8 skipped), `content:check` (286 files)
and the production build pass. Chrome at 1440 and 390: both collection pages, two decor pages, the opened tables.

**Open.**
- The size list doubles «cm» for sizes printed with their unit (Glam Luxe, DIN, Kronos Kore).
- Blank printed cells and rows without a norm read «[PLACEHOLDER]»; norms the sheet prints but the collector did not tie.
- DIN 8334's picture awaits a check against a sample.

### English under /en, the interface text in messages, and a language switch (round 17, 2026-11-20)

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

### The import merged into the English site (round 17, 2026-11-20)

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

### The sample items collected from the makers' own sites (round 17, 2026-11-20)

**The sample items, remade from the makers' own sources (`a92333b` .. `69e1081`; D-03).** Every sample item was found as named on Kronos's and Florim's own sites and files, read live on 2026-11-20. Nothing came from the demo data. Kover Kitchen Outdoor was not collected (A-22).
- Pierre Vive (Kronos):
  - 4 colours and 4 surfaces; 35 size rows with 140 codes.
  - 36 decor rows: the six decors and mosaics (Vestige, Collage A/B, Trace Mix, Papillon, Mosaico 3,5x15, Mosaico 3x3) and the Battiscopa and Close trims, with codes from the catalogue's p. 67.
  - 10 technical rows; 216 images with pixel sizes from the site's media records; the catalogue.
- SensiTerre (Florim):
  - 16 colour entries and 10 surfaces; 22 size rows with 126 codes.
  - 38 decors and 36 special pieces; 88 technical rows.
  - 205 images without pixel sizes; 7 PDFs.
- Kover Bathroom (Kronos): Dave Cabinet Highline and Dave Cabinet Backwall, from the Kore & More journal. Descriptions only: no code, size or finish is printed.
- Flow (Kronos): a range of washbasins and shower trays, with no model named; recorded as a collection with no products.
- `scraping/KRONOS/brand.json` and `scraping/FLORIM/brand.json` say what each maker's site prints about itself. The prestige wording is left out. The Greek summaries await review.
- Download list `scraping/_fetch/manifest-samples.jsonl`: 430 lines (Pierre Vive 217, SensiTerre 212, the journal 1).

**Conflicts recorded, not resolved.**
- PV042 and PV057: Orval on the website, LOIRE in the catalogue.
- Mosaico 3x3: 3 or 9 mm. Close: 2¾" or 2 3/8". Trace Mix: 30x40 or 40x30. Trace: a surface or a decor. 20 mm: «grip» or not.
- The SensiTerre brick: 5,7x23,2 or 57x232 cm.
- Florim's legal name: printed three ways.

**Checks.** The digest's schemas pass on all six files. The rule mirror finds no problem in Pierre Vive, and only the ten multi-colour SensiTerre decors in SensiTerre. The code sets agree between each maker's two sources, but for the two Pierre Vive labels.

**Not verified.**
- Any downloaded file.
- SensiTerre's pixel sizes.
- Pierre Vive's p. 69 technical table beyond 10 rows.
- The SensiTerre colour pages, LEED sheets and declarations of performance.
- The journal's photographs and page numbers.

**Open.**
- The questions to Kronos (PV042 and PV057, the Kover and Flow data) and to Florim (the brick).
- Multi-colour decors in the digest.
- The new brand text into `content/brands/`, which the digest does not overwrite.
- Measuring pixel sizes after the download.

### Pictures from the manufacturers' sites: the download list (round 17, 2026-11-20)

The owner asked for the missing pictures to be collected from the manufacturers' own websites (I-14, I-15, A-15, A-16,
A-29). `scraping/_fetch/manifest-images.jsonl` lists 106 files for `scraping/_fetch/fetch.py`, and
`scraping/_fetch/images-map.md` ties each to its record with the proof its page gives.

- **Itaca and Enjoy.** Their 30 articles get the thumbnails Ceramica Cielo links to each article's page by name.
- **TERRE.** It gets six close-up photographs and two manuals; Tubes publishes no cut-outs.
- **Aurelia.** It gets the image each page's JSON-LD names for its sku. The collected data sheets already hold a coded
  line drawing of every article.
- **Openers.** Nostromo's opener has its own 2560×1600 source; Octo X's photograph exists at 3000×1500.
- **Kronos.** Its site shows Crush and Giant nowhere; 34 uncaptioned Kore & More photographs are listed for matching only.
- **Logos.** Thirteen brands have a logo line. Zucchetti, Ceramica Cielo and Tubes draw theirs inline only.

**Found.**
- Decor Walther's packshots are transparent PNGs, not black, so I-15 needs no download.
- Nostromo's opener is 1200×600 because the import cut it so, not because the source is small.
- Treemme's file host answers robots.txt with 403, which `fetch.py` reads as closed (13 lines).

**Mine.**
- Listing the refused Treemme lines, the 34 unidentified Kronos photographs and both variants of unclear logos.
- The target names.
- Reading NIS and NNO as galvanic finishes.

**Checks.**
- Every line passed the generator's checks: https, a target inside `scraping/`, unique, no clash with collected files,
  and robots.txt read live for its host.
- `fetch.py`'s own `target_of` accepted all 106.

**Not verified.**
- No listed file was seen.
- Kinds and sizes are those the pages state, or are marked unknown.
- The weaker ties are listed in the collector's report.
- The content check could not run in the collector's worktree (no `node_modules`).

**Open.**
- Treemme's 403 host.
- The three inline logos and Ferrés's hidden file.
- Re-cutting the two openers.
- TERRE's missing cut-outs.
- Cielo's press area.
- Kronos's photographs.

### The user's answers to the review (2026-11-20, 22:05)

The audit's punch list, the inventory's decisions and the import's questions were put to the user on one review page (61 points). He answered all of them; they are settled. Ids are the review page's; "Note" is what he typed.

#### Launch decisions

| Id | Question | His answer |
| --- | --- | --- |
| D-01 | Public on day one, or behind the password first | **Password first, open on launch day.** |
| D-02 | Photo permission missing at launch | Launch all, empty frames where missing. Note: "Every brand has said yes already". I-01: he has the permissions. |
| D-03 | Sample-data products (Pierre Vive, SensiTerre, Highline, Backwall, Flow, six Pierre Vive decors, the Florim page) | **Remake all of them as proper records before launch.** Kover is the exception: A-22 retires it. |
| D-04 | Enquiries | **Email to his inbox**, nothing kept on the server. |
| D-05 | Catalogue changes after launch | **On the server through the agent, each approved change also saved to the private repository.** |
| D-06 | Moodboard | **Remove the link, build later.** |
| D-07 | Empty categories | **Hide empty sub-categories; keep empty main categories on Home**, at the end of the grid, each opening an enquiry. |
| D-08 | About page | **Build it now.** (Needs his text and photographs.) |
| D-09 | Octo X configurator | **Inside the collection page, as Itaca's is.** |
| D-10 | Statistics | **None in the pages.** Server logs and Search Console. No banner. |
| D-11 | Showroom structured data | **Yes**, once the showroom facts are confirmed. |
| D-12 | Technical choices waiting for his word | **Accepted.** |
| D-13 | Rules document | **One rewrite of `CLAUDE.md` to the site as built, then freeze it**, after the punch list is settled. |
| D-14 | Tile colours band | **Light.** Note: "Id prefer the photos to be cropped and placed on the page color font to be honest. If too hard, opt for a frame around them, and fill in the color of our site as the backsplash". Reading: the slab cut-outs sit directly on the page ground with no white box; if that cannot be done cleanly, a framed chip filled with the site's own ground colour. |

#### From the imports

| Id | Question | His answer |
| --- | --- | --- |
| S-01 | Decor Walther | **Three collections, named as the maker writes them.** |
| S-02 | Brands not on his list of seventeen | **Add them to the Brands index and Home's brand line.** |
| S-03 | Products with no printed description | **Show no summary line for them.** |
| S-04 | Tap groups | **Add an optional list of uses per product**, wording as fallback. |
| S-05 | TERRE bathroom codes | **The sidecar may state a code he has confirmed against the printed sheet.** He has not yet confirmed the codes themselves. |

#### Design changes (the designer's punch list)

All approved. Where an item offered options:

| Id | His answer |
| --- | --- |
| A-01 | Hide placeholder blocks on the live site now; the copy is written later. |
| A-05 | Actions under the facts, not pinned. |
| A-06 | A compact enquiry band: request types first, fields open on choice. |
| A-07 | Four across, and each collection shows its first eight, then «Εμφάνιση όλων». |
| A-08 | Poetica two across, the first composition wide, captions kept. |
| A-15 | Ask for larger files; until then draw the opener no wider than its file. |
| A-16 | Collect Ceramica Cielo's product images and use them on the cards. |
| A-17 | Bring «Ανά είδος / Ανά χώρο» back over Home's category tiles. |
| A-21 | Horizontal cards when there are one or two similar collections. |
| A-22 | Retire the Kover page with the sample data. |
| A-29 | He will ask Kronos for photographs. |

Build it, no options: A-03, A-04, A-09, A-10, A-11, A-12, A-14, A-18, A-19, A-23, A-24, A-25, A-26, A-27, A-28, A-30.

A-23 note: "Maybe change the arrow to a tile or faucet relevant icon to add a bit of oomph to the site?" Reading: he is
open to a mark of the site's own in place of «↗». The Floor + Bath system has no icon set and names «+» and «↗» as its
only two devices, so this is a new piece: the designer proposes options for his pick; the rule of A-23 (links one mark,
in-place buttons another) is built so the mark can be swapped in one place.

Merged into decisions: A-02 into D-07, A-13 into D-09, A-20 into I-03.

#### What only he can supply

| Id | Item | Where it stands |
| --- | --- | --- |
| I-01 | Photo and logo permission from each manufacturer | He has it. |
| I-02 | Origin of Home's and the showrooms' photographs; the logo as vector files | He has it. |
| I-03 | Favicon | He has it. |
| I-04 | Showroom facts, confirmed | He has it. |
| I-05 | Company facts | He has it. |
| I-06 | Home's texts | He has it. |
| I-07 | The placeholder texts | He has it. |
| I-08 | A read of the translated Greek | He has it. |
| I-09 | ZOX379 and Cielo 347 | He has it (the answers were not typed). |
| I-10 | Enquiry address and sending account | He has it. |
| I-11 | Privacy notice and consent sentence | He has it. |
| I-12 | The server | He will get it. |
| I-13 | The domain | He will get it. |
| I-14 | 13 brand logo files | Note: "Scrape the supplier websites for this". |
| I-15 | Decor Walther images on white or transparent grounds | Note: "Scrape the website also, we will obtain those together". |

None of the items he has was typed or attached: each still has to reach the repository through him.

### The orchestrator's choices, awaiting the user's word where he has not given it

- **Kover is retired while the other sample items are remade**: the reading of D-03 with A-22, told to the user, who did not object.
- **Highline, Backwall and Flow stay out of launch** until Kronos sends their data: the maker prints a description and a photograph for each and nothing else. Told to the user as the default; his word is awaited.
- **Supplier values are shown as printed in both languages** (`CLAUDE.md` 4), so an English page shows a maker's decimal comma and a Greek page a maker's decimal point; the language's own decimal mark applies to the site's own numbers.
- **The count rule that lets a fact's noun be two words is kept** (`a60da1a`): it moves Mutina DIN's «6 ειδικά τεμάχια» from the sentences into the facts on the Greek page too, so that both languages list alike.
- **The doubled «cm» in size lists** («60x120 cm cm») is a defect to fix in wave 2: the size list adds the unit only when the size has none.
- **The downloader treats a robots.txt that answers 401 or 403 as closed.** Treemme's file host does so; its twelve Aurelia photographs and its logo are not downloaded, and the Aurelia cards take the coded line drawings already collected.
- **The download runs on the user's computer, by the user.** No shell of this session reaches a manufacturer's site, and a terminal on his screen takes clicks only; `scraping/_fetch/run-fetch.bat` runs `fetch.py` over the two lists.
- **The language switch stays in the footer** until the user answers where else it should be (asked on the fill-in page).
- **Collectors ran on Opus at max effort**, as the coders and the designer did.

### Open after wave 1

- The fill-in page for the facts and texts only the user has (showrooms, company, Home's texts, the placeholder texts, the enquiry address, the four records with flags, the TERRE codes, the server and the domain), and the files for `owner-inputs/` (permissions, logo, favicon, privacy notice, the About page's text and photographs).
- The download of the 536 listed files, then: pixel sizes measured, each file checked against its product, the sample collections digested, the openers re-cut, the logos placed.
- Wave 2, from `round-17/finalize`: the pipeline and record decisions (S-01, S-04, S-05, blank cells, rights cleared on the user's statement); the catalogue, search, production stage and indexing from records; the approved punch list and the five family layouts as drafts; enquiries by email.
- Questions for the makers, through the user: Kronos (PV042 and PV057, the Kover Bathroom and Flow data, photographs of Crush and Giant), Florim (the SensiTerre brick's size), Treemme (photographs and a vector logo), Tubes (cut-outs, the NIS and NNO finishes).
- The deployment kit, which waits for the server's facts.
- Six browser tests fail in Chrome on the merged branch (four on Chrome's favicon request, two stale tests of `global-styles.spec.ts`); `npm run verify` fails checks 1 and 3 as round 16 left them. Firefox and WebKit were not run by any agent.

