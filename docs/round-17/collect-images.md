# Round 17 — collector «images» (branch `round-17/collect-images`, `/home/claude/wt/collect-b`)

The download list `scraping/_fetch/manifest-images.jsonl` holds 106 lines, and `scraping/_fetch/images-map.md` ties each
file to its record with the proof its page gives. Three findings change the plan. Decor Walther's packshots are already
transparent, not black. Nostromo's and Octo X's openers exist on the brands' sites at 2560 and 3000 px. Kronos's site has no
Crush or Giant page. 13 lines sit on a host whose robots.txt answers 403, which `fetch.py` will refuse as it stands.

## 1. What I did

Three commits on `round-17/collect-images`, on top of the import branch (`6de4645`). No co-author or session line
(DECISIONS.md S3). Nothing pushed. Only the two files under `scraping/_fetch/` changed; nothing downloaded, no record or page
touched.

| Commit | Line |
|---|---|
| `3c6b7dc` | chore: the download list of product images for Itaca, Enjoy, TERRE and Aurelia, each tied to its record by a stated proof |
| `946310f` | chore: the download list of larger opening photographs for Nostromo and Octo X, and of what Kronos's pages offer for Crush and Giant |
| `eed0f04` | chore: the download list of brand logos for the Brands index, each confirmed in its brand's page HTML |

| Collection | Needed | Found | On the list |
|---|---|---|---|
| Ceramica Cielo Itaca | 18 articles | 18 | 18 |
| Ceramica Cielo Enjoy | 12 | 12 | 12 |
| Tubes TERRE | 11 | 8: new photographs for 6, close-ups already on disk for the 3 shelves (Marquina is in both counts); none for 3 | 8 (6 photographs, 2 manuals) |
| Decor Walther (white or transparent grounds) | 10 | 10, already collected and already transparent | 0 |
| Treemme Aurelia | 12 | 12 | 12, all on the host `fetch.py` refuses |
| Fantini Nostromo opener, 2400 px or wider | 1 | its own source at 2560×1600, and 3 alternatives at 2560×1707 | 4 |
| Zucchetti Octo X opener, 2400 px or wider | 1 | its photograph at 3000×1500, and 1 alternative at 3000×2500 | 2 |
| Kronos Crush and Giant | photographs | none tied: no Crush or Giant page on Kronos's site | 34 uncaptioned, for matching only |
| Brand logos (I-14) | 16 brands | a proven file for 12 (Treemme's on the refused host), an unproven candidate for Ferrés, none for 3 | 16 lines for 13 brands |

What each group rests on:
- **Itaca and Enjoy.** The four Cielo product pages I read end with «products of the collection»: one thumbnail per article,
  inside the link to that article's page, with the article's name as link text. A page does not list itself, so one thumbnail
  per collection comes from a second page. Itaca's collection page shows the same 18 files in the same order. The file
  names describe the article («wc-terra», «mobile-corto-sosp-dx»). Two of the same Itaca series are already on this
  machine and are studio renders on a grey ground. Two Itaca cards (symmetrical cabinet, module 40) already use such a
  render.
- **TERRE.** Tubes publishes no cut-outs. Listed: two towel-rail close-ups («Portasalviette … NIS», «… NNO»), a second
  Marquina shelf photograph, the bathroom page's opener, the Wi-Fi thermostat in black and in white, the wireless
  thermostat's manual (ZRF007) and the TERRE accessories' installation manual. The three shelf records can use the
  close-ups already collected (seen here).
- **Decor Walther (I-15).** All 94 collected PNG packshots have a real alpha channel (60–97 % of pixels fully transparent).
  Composited on white, they are clean cut-outs. They look black only where transparency is drawn as black. All 94 of the
  site's packshot WebPs keep a transparent alpha channel (checked). The live product data (`/en/products/brownie-awb-1.json`) gives the same files at the same upload
  sizes. No white-ground variants are published. Nothing to download.
- **Aurelia.** The pages show products in a 3D configurator, which is why the import found no photograph. Each page's JSON-LD
  `Product` names one image with the article's `sku`; those are the 12 lines. Their host, cdn.rubinetterie3m.it, answers
  robots.txt with 403. Already on disk and needing no download: each article's data sheet, a dimensioned line drawing with
  «CODE ART. …» printed (all twelve codes read; one sheet rendered and seen).
- **Openers (A-15).** Nostromo's 1200×600 opener is small because the import cut it at that size
  (`scripts/lib/scraped/fantini-nostromo.ts`) from a 2560×1600 photograph. That photograph is not on this machine, so it is
  listed again under the earlier collector's path, with that download's checksum. The Octo X photograph whose title names
  ZOX5515 and ZOX5516, as the opener's caption does, is 3000×1500 in the page's own image data.
- **Kronos (A-29).** No page on kronosceramiche.com names Crush, and only the Kore & More page's text names Giant. That
  page shows 34 photographs whose alt is their file name. They are listed only so that one matching a captioned journal
  photograph can be found.
- **Logos.** Each was found with Firecrawl's `branding` format and confirmed in the page's HTML (element, alt, enclosing
  header link):
  - SVG: Kronos, Fima, Quadro, Effe, Decor Walther, Ceramica Flaminia, Mutina (wordmark and compact mark).
  - PNG: Treemme, Nicolazzi (two variants), Original Parquet, Inda (two variants).
  - WebP: Euval.
  - Zucchetti, Ceramica Cielo and Tubes draw their marks inline (`<svg>` in the page), so they have no address.
  - Ferrés's header mark is inline too. Its one line is a footer image, marked as an unproven candidate.

## 2. How I checked it

- **Pages read with Firecrawl** (raw HTML, markdown, images or branding; `maxAge: 0`):
  - Ceramica Cielo: Itaca pages 346 and 347, the Itaca collection page, Enjoy pages 50 and 51, the home page.
  - Tubes: TERRE, TERRE bathroom, the accessories category, TERRE Accessories, Wi-Fi Thermostat, Wireless Thermostat,
    Press, the home page.
  - Decor Walther: the BROWNIE SBG page and `brownie-awb-1.json`.
  - Treemme: the IT 2C11 page, the home page, the IT 2C11 photographic catalogue (PDF parser).
  - Fantini: the Nostromo concept and gallery pages.
  - Zucchetti: the Octo X page and the home page.
  - Kronos: the home page, Kore & More, Crafted Edges, Maxi, Nativa.
  - The home pages of Fima, Quadro, Nicolazzi, Effe, Original Parquet, Euval, Inda, Ceràmica Ferrés, Ceramica Flaminia
    and Mutina.
  - Five web searches: Kronos's Crush and Giant pages (none found), and the official sites of Fima, Quadro and
    Nicolazzi.
- **Saved pages.** The other eleven Aurelia pages were read from the collector's copies (2026-11-14). Large results were
  saved to disk and parsed with Python. Every tie was confirmed in the HTML: the `<img>` inside a link and its link text,
  alt text, JSON-LD `sku`, or Zucchetti's Nuxt image data (width, height, title).
- **robots.txt, read live for every host** (also in the map):

  | Host | What its robots.txt says |
  |---|---|
  | www.ceramicacielo.it | `User-Agent: *`, no rule |
  | img.ceramicacielo.it | no file (404) |
  | configuratore.ceramicacielo.it | `Disallow: /`; not used |
  | www.tubesradiatori.com | `Disallow:` (empty) |
  | www.decor-walther.com | Shopify; product pages and `/cdn/shop/files/` allowed; cart, checkout, account, admin, orders, `/cdn/wpm/*.js`, `/services`, `/sf_*` and sort or filter URLs closed |
  | www.rubinetterie3m.it | closes `/*/download-wishlist`, `/api/*`, `/storage/reclami/`, `/storage/lavora_con_noi/` |
  | cdn.rubinetterie3m.it | 403 «AccessDenied» |
  | www.fantini.it | closes only the `/<lang>-<market>/account` paths |
  | res.cloudinary.com | comments only, no rule |
  | www.zucchettidesign.it | allows all |
  | assets.zucchettidesign.it | no file (404) |
  | kronosceramiche.com (and www.) | closes `/wp-admin/` |
  | fimacf.com | closes WooCommerce paths and `/wp-admin/`; AdsBot closed |
  | quadrodesign.it, originalparquet.com, euval.com, ceramicaferres.com, www.mutina.it | `Disallow:` (empty) |
  | www.nicolazzi.it | closes WooCommerce paths, `/wp-admin/`, `/imunify-bot-check` |
  | www.effe.it | closes `/materiale_prodotto/` |
  | www.ceramicaflaminia.it | closes WooCommerce paths and `/wp-admin/` |
  | www.inda.net | `/robots.txt` answers with the home page (no rules) |

- **Seen on this machine:**
  - Itaca's studio renders 20250626-7893 and 7898.
  - The Enjoy card 20180601-1521-ejbi-TOP (a room scene).
  - A contact sheet of the 11 collected TERRE photographs.
  - 51 Decor Walther packshots composited on white.
  - The rendered IT 2C11 data sheet.
- **Measured.** The alpha of all 94 collected Decor Walther PNGs, and of all 94 packshot WebPs in
  `public/media/decor-walther/` (RGBA, with fully transparent pixels).
- **The generator** (outside the repo) refused to write unless every line passed:
  - four keys; https;
  - a target inside `scraping/` with an image, SVG or PDF extension;
  - unique targets;
  - no existing file or case-insensitive name clash in `/home/claude/afoideli-web/scraping/` or the worktree;
  - the page allowed by its robots.txt.

  Each address was checked with `urllib.robotparser`, using fetch.py's user agent and its rules (404 allows, 403 closes):
  93 allowed, 13 refused (12 Aurelia images, Treemme's logo).
- **fetch.py's own `target_of`** accepted all 106 lines.
- **Not run.** `npm run content:check` failed to start: this worktree has no `node_modules` («Cannot find package
  'zod'»). It reads `content/`, which I did not change. I did not run `npm ci` on the shared machine for that. No code
  changed, so no tests, lint, typecheck or build were run. No page was looked at in a browser.

## 3. Not verified

- **I have not seen any listed file**, only its page and address. Kind and pixel size are unknown wherever the map says «not
  stated».
- **Ties resting on something weaker than a code, caption or linked name:**
  - **Itaca and Enjoy, kind of picture.** The link proves the article; that the picture is a studio render rests on file
    names and two viewed siblings.
  - **Itaca, hand and mounting.** The cabinets' hand (`dx` or `sx`) comes from file names. The four fittings are probably
    shown mounted on the WC, bidet or pedestal (file names).
  - **Enjoy EJLA50 and EJLA60.** File names say on-top («appoggio») while the code lines say wall-hung.
  - **Enjoy EJVS and EJVSK.** Two files with the same name «wc-sosp» that may look identical; the tie is the link alone.
  - **TERRE towel rail.** «NIS» = Satin Nickel and «NNO» = Matt Black Nickel, hence galvanic, is my reading of
    abbreviations printed nowhere.
  - **TERRE bathroom opener.** The rail type (coloured or galvanic) is not stated.
  - **Wi-Fi thermostats.** Tied by «nero» and «bianco» in the file names plus the data sheet's colour lines; the page
    prints no code.
  - **Octo X.** That the 3000×1500 file is the opener's source rests on the codes in its title matching the caption; not
    compared.
  - **Ferrés logo candidate.** Its identity is unproven.
- **The «products of the collection» block** was read on four Cielo pages (Itaca 346 and 347, Enjoy 50 and 51). The map's
  sentence that every Itaca product page carries it generalises from those two and the collection page; each row cites the
  page it was read on.
- **Not read:** the ZRF007 manual and the TERRE accessories manual.
- **Sizes not re-measured.** Nostromo's four sizes come from the earlier collector's record; today's pages confirm the file
  names, not the sizes. Zucchetti's sizes come from the page's data, not measured.
- **Aurelia freshness.** For eleven of twelve articles the JSON-LD was read from saved copies (2026-11-14); only IT 2C11
  was read live today.
- **Decor Walther live data.** Checked only for BROWNIE AWB; the other nine rely on the 2026-11-14 collection.
- **Logos.** Dark-on-light and lockup-or-symbol were judged from markup, file names and box sizes. Nicolazzi's and Inda's
  two variants were listed because the markup does not say which is which. Decor Walther's address carries `&width=600`
  and may come back as a raster.
- **Not run.** fetch.py itself (no network here); its robots behaviour was reproduced offline from the texts I read.
- **Kronos.** None of the 34 Kore & More photographs is identified.

## 4. Choices made on the owner's behalf

- **Aurelia's 12 images and Treemme's logo are listed** although `fetch.py` will refuse them. They are the brand's own
  files, and the refusal comes from `fetch.py`'s reading of a 403, not from a robots rule. The `what` says so.
- **Kronos's 34 uncaptioned photographs are listed** (A-29 asks what Kronos's pages offer). Each line says it is tied to
  nothing.
- **Both variants listed** where the markup does not say which is dark-on-light (Nicolazzi, Inda), and both of Mutina's
  marks.
- **Inline SVG logos were not written to files.** The collector downloads nothing; the map says where each mark is.
- **Not listed:**
  - Cielo's technical-sheet PDFs and 2D/3D ZIPs (the thumbnails suffice for cards).
  - Tubes's 3D ZIPs.
  - White or «light» logo variants.
  - Zucchetti photographs under 2400 px.
  - The bathroom page's «Grigio-Minerale_LR-2» (probably a re-upload of the collected file).
  - The unscaled original of the white Wi-Fi thermostat (not linked by the page).
- **Target names:**
  - Cielo and Aurelia: `<record suffix>__<served name>`.
  - Tubes: the served name, except one tidied (`…_NNO_LR.jpg`, served as `…._NNO_LRjpg.jpg`).
  - Fantini: the earlier collector's own paths, so a file already on the owner's computer is kept, not duplicated.
  - Zucchetti and Kronos: served names in new folders `ZUCCHETTI/OCTO-X/` and `KRONOS/KORE-MORE/`.
  - PDFs go to `documents/`.
  - Ferrés's file name is in ASCII (the site's slug is «ceràmica-ferrés»).

## 5. Questions for the owner

1. **Treemme's file host answers robots.txt with 403, so `fetch.py` refuses its 13 lines.** (a) Aurelia's cards use the
   coded line drawings already on disk. (b) `fetch.py` reads a 4xx robots.txt as RFC 9309 does (no restriction) for this
   host. (c) You ask Treemme for the product photographs and a vector logo. **Recommend (a) now, and (c).**
2. **Zucchetti, Ceramica Cielo and Tubes publish their logo only as inline SVG; Ferrés's file is hidden.** (a) The next
   agent copies each `<svg>` element exactly as served into `scraping/_logos/`. Tubes serves a #222222 copy. Cielo's and
   Zucchetti's have no fill and draw black. Ferrés's is #903d00. (b) You ask each brand for its logo files. (c) The vector
   lockup is taken from their own PDFs. **Recommend (a)**: it is each brand's own vector mark, as served.
3. **Decor Walther (I-15): the collected packshots are already transparent.** (a) Keep them, drawn on the page ground (the
   import found they read well). (b) A framed chip filled with the site's ground colour, as in your D-14 note. (c) Still
   ask Decor Walther for white-ground files. **Recommend (a).**
4. **TERRE: Tubes publishes no cut-outs; its agents' area is behind a login.** (a) The shelves, the galvanic towel rail and
   the Wi-Fi thermostats use their close-up photographs; the radiator, the coloured rail and ZRF007 keep the placeholder.
   (b) Placeholder for all until Tubes sends cut-outs. (c) You ask Tubes for cut-outs or drawings, and to confirm NIS =
   Satin Nickel and NNO = Matt Black Nickel. **Recommend (a) with (c).**
5. **Openers (A-15): the photographs exist at 2560 and 3000 px.** (a) Re-cut both openers from the listed originals at
   2400×1200, with no request to the brands. (b) Keep the interim rule (opener no wider than its file) and ask the brands
   anyway. **Recommend (a).**
6. **Ceramica Cielo's press area («Hi-res images») is behind a login.** (a) Use the listed thumbnails. (b) You log in and
   fetch high-resolution product images. **Recommend (a)**, with (b) only if the thumbnails prove too small for the cards.
7. **Kronos (A-29): nothing on its site shows Crush or Giant.** (a) Wait for the photographs you said you would ask for.
   (b) Also let the next agent compare the 34 Kore & More photographs with the journal's captioned ones. **Recommend
   both**: the 34 are already on the list.

## 6. Found outside my task

- **Decor Walther BROWNIE AWB.** The record is flagged because the page's colour list does not match its spec blocks.
  `/en/products/brownie-awb-1.json` ties each packshot to its variant's SKU and colour by `variant_ids` (Sand 0937547,
  White 0937550, Black 0937560, Taupe 0937549). This may resolve the flag.
- **Aurelia finishes.** The static page HTML holds a site-wide finishes menu: 20 finishes with codes as alt (e.g. «IS»,
  «PVD01») and swatch PNGs on the 403 host. The (identical, already collected) photographic catalogue prints ten Aurelia
  finish codes with names (NN matt black, UZ brushed brass, SZ brushed rose gold, CC chrome, DZ brushed gold, NF brushed
  nickel, CZ brushed black chrome, HH polished black chrome, DD gold, NL polished nickel). The import said the finishes
  exist only behind the closed API.
- **Kronos journal.** `KoreMore.pdf` is publicly linked on kronosceramiche.com
  (`/src/uploads/sites/3/2026/09/KoreMore.pdf`). The brand record cites «the user's download».
- **Logos in git.** `scraping/_logos/` is not git-ignored, unlike `images/` and `documents/`, so fetched logos would be
  committed.
- **No dependencies here.** This worktree has no `node_modules`, although the brief says `npm ci` was run in each
  directory.
- **Decor Walther robots.txt.** It contains text addressed to AI shopping agents; irrelevant here, not followed.
- **Probe refused.** One probe of an address no page cites (Treemme's image path on the main host) was refused by the
  auto-mode classifier; I did not retry it or try other hosts.
- **Enjoy documents.** Technical sheets for EJVSK and EJVSKR are not among the collected Enjoy documents.

## 7. For DECISIONS.md

## Pictures from the manufacturers' sites: the download list (round 17, 2026-11-20)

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
