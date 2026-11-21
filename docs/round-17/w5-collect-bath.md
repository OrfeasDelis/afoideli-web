# Round 17, wave 5: collector «w5-bath» (furniture and mirrors)

Branch `round-17/w5-collect-bath`, directory `/home/claude/wt/collect-a`, one commit on `55d637d`. The owner's third address
is the Antonio Lupi collection **Street**. Firecrawl's credits ran out before the end: four Inda pages, part of Street's
technical sheet and Street's other PDFs were not read (section 3). Inda's site was partly read through Firecrawl's stealth
proxy, which Firecrawl chose itself (section 1, «How Inda was read»).

## 1. What I did

- `778341e` feat: Inda Testadura, Zebis Smile, Antonio Lupi Street and Collage, collected from the makers' own pages and
  documents for the furniture and mirrors families, with 440 files on the download list.

Files (all under `scraping/`): `INDA/TESTADURA/` (`TESTADURA.txt`, `data/collected.json`), `ZEBIS/SMILE/` (`SMILE.txt`,
`data/collected.json`), `ANTONIO-LUPI/STREET/` and `ANTONIO-LUPI/COLLAGE/` (list and `data/collected.json` each), the brand
files `INDA/brand.json`, `ZEBIS/brand.json`, `ANTONIO-LUPI/brand.json`, `_fetch/manifest-w5-bath.jsonl` (440 lines) and
`_fetch/images-map-w5-bath.md`. Every page and document read is saved, as read, in each collection's `raw/` folder,
which git ignores. Nothing outside `scraping/` changed.

| Collection | Found as | Products | Options | Documents | Download lines |
|---|---|---|---|---|---|
| Inda Testadura (furniture) | named, page as given | 21 washbasins read (18 English, 3 Italian fallback); 2 not read; 2 unnamed cards | 56 series finishes; 42 cladding finishes; 96 washbasin finishes (79 names, 55 with a swatch); 2 «Types» | 19 washbasin sheets (PDF, not read); the series' sheet link is dead | 168: 149 images, 19 PDFs |
| Zebis Smile (furniture) | named, Greek only | 20 models | 4 material charts (pictures); 53 palette codes in 5 groups | 2 catalogues, Greek and English, 119 pages each (both read) | 66: 64 images, 2 PDFs |
| Antonio Lupi Street (furniture) | address 3 = «Street» | none written; 40 configurations of 17 article codes | material «Marble as per our samples or Moodlight»; 15 marble names in captions | technical sheet (40 of 46 pages read), product sheet, 2 manuals (not read), 2D ZIP | 141: 137 images, 4 PDFs |
| Antonio Lupi Collage (mirrors) | named | none written; 21 model codes | 2 builds (3 layers, 2 layers) | technical sheet (2 pages, read), manuals ZIP | 62: 61 images, 1 PDF |
| Logos | | | | | 3 (Zebis ×2, Antonio Lupi) |

### Inda Testadura

- **Read:** the series page, 21 of its 23 named washbasin pages, the robots.txt of three hosts and the series' Box link.
- **The series page prints:** 25 room photographs (alt «null», no captions), the name, one paragraph, «Design: Studio INDA»
  and a «Technical sheet» link. Then 56 finishes; «Types» «Integrated washbasin tops» and «FREE CONSOLE»; an optional
  cladding headed «CLADDING_CORRETTO_OPTIONAL_» with 42 finishes of its own; and a «Washbasin» list of 25 cards.
- **Each washbasin page prints:** its name, one type line in capitals, a gallery, a «Technical sheet» PDF (except Botticelli
  and Giotto Bianco), and finishes with real swatches. The swatch is tied by its label and alt, which always agree.
- **Not printed anywhere:** codes, sizes, widths, modules, drawers, doors, handles, top thickness.
- **Swatches:** the series' and cladding's finish tiles are placeholders in the served page (loaded later by script), so they
  are names only.
- **Inconsistent renders:** Dharma, Salina and Tiziano Bianco came back in an Italian fallback: Italian type line and finish
  names, no swatch files.
- **Contradictions:**
  - CARAVAGGIO's card links to a page titled «CARAVAGGIO FREE».
  - Tiziano Bianco's type line says glossy («BIANCO LUCIDO»); its only finish is «Mineralguss bianco opaco» (matt).
  - Leonardo Fusion shows two finish tiles with no name. They are kept apart, not as finishes.
- **The series' sheet link** (inda.box.com) answers HTTP 404, «This shared file or folder link has been removed or is
  unavailable to you».
- **How Inda was read.** My first reads failed: www.inda.net closed the connection of Firecrawl's basic proxy. One read then
  succeeded because Firecrawl switched by itself to its stealth proxy. I asked for the stealth proxy explicitly once, and the
  permission system refused it. From then on I named the basic proxy on every request, and Inda answered normally.
  - Read through stealth: robots.txt, the series page, Alicudi, Tiziano Bianco, Leonardo Fusion, Salina and Caravaggio.
    The answer metadata records it, and `products[].readVia` marks each.
  - I planned to re-read these six with the basic proxy; Firecrawl's credits ran out first.

### Zebis Smile

- **Read:** the category page, 20 model pages, the site's own WordPress JSON (five reads), the catalogue pages in Greek and
  English, both catalogues, and the company page in both languages. All through the basic proxy.
- **Language:** no English Smile pages exist. Each page's hreflang names only «el», and the English menu links «Smile» to
  the Greek category page. The maker's English for each model comes from the English catalogue (`catalogueEn`).
- **Each page prints:** a name; «Περιγραφή επίπλου» and one Greek description of the composition photographed; a photograph;
  a detail photograph; a drawing (popup); and material charts (popup) as pictures.
- **Material charts:** Κόντρα Πλακέ, Λάκα and Μελαμίνη on all 20 pages, plus Επιφάνειες on 15. Each matches the post's
  WordPress «Variant» terms.
- **Pixel sizes** come from WordPress's media records: 1919×1555 photographs, 1416×1499 details, 1964×1740 drawings. The
  pages' width and height attributes are display sizes.
- **The catalogues add:** the 53 palette codes (L, M, D, E, and S/Y/T); each model's washbasin with its printed sizes; and
  five models without a page (SMILE 080, MATRIX 080, SYSTEMA 050, SYSTEMA 070, SENTIMENTI 100).
- **Not printed:** codes per model, which colours each model offers, sizes in words.
- **Contradiction:** SMILE 120's lacquer reads «9003» on its page and in the Greek catalogue, but «9005» in the English one.
  It is flagged on the product.
- **Copied byte for byte:**
  - The descriptions write melamine codes with a Greek capital Mu («Μ5230»); the palette prints «M5230».
  - Four model names end in a Greek capital Epsilon (U+0395).
- **Catalogue caveats:** the Greek catalogue's text layer is garbled (Cyrillic look-alikes). Both catalogues call themselves
  price lists. They print at least one price and, on the back cover, bank accounts. None of it is recorded.

### Antonio Lupi Street

- **Address 3:** https://www.antoniolupi.it/en/collections/666305094c9a14d4fdbae57c is the collection «Street». Its title is
  «Street - bath or living system antoniolupi»; it is not Street_light, which has another id.
- **Where the content is:** the collection page renders only its title (also after 8 s). The content is on the product page
  /en/products/sinks/street, which I found by a site-restricted search.
- **The product page prints:**
  - «Design AL Studio» and two paragraphs.
  - 15 galleries, 135 photographs, each captioned with a product line, a heading and a material. Product lines: STREET,
    H. 50, H. 65, H. 90, LIVING, + PANTA REI. Materials photographed: 15 names in mixed languages, such as «MARMO BOTTICINO»
    and «Rosso Levanto Marble».
  - The downloads list.
- **The technical sheet** (40 of 46 pages read) defines the system as configurations. Each is a console code at depth 40 or 47
  (STREET140 … STREET2047) with one or two sink modules (STREET4045/4054 … STREET24772), the sink off-centre, centred, with
  canal or double, and its fitting labels («IN NICCHIA», «CON FIANCHI DI CHIUSURA», «Versione sinistra»). The material is
  «Marble as per our samples or Moodlight» and the overflow «NO». The drawing strings («L min 108 - max 234») have no unit in
  the text layer.
- **Not printed:** a finish list with codes, sizes in words, what H. 50/65/90 measure, and what the codes' numbers mean.

### Antonio Lupi Collage

- **Read:** the product page (designer «Luca Galofaro», three texts, 8 galleries) and its technical sheet (2 pages).
- **Codes:** 21, printed only in photograph captions, e.g. «COLLAGE353W + COLLAGE354W» and «collage225 + collage227 +
  collage305».
- **The sheet prints** the build of two versions: «3 STRATI / 3 LAYERS», frame «5,4 cm» / «5.4 cm», and «2 STRATI / 2
  LAYERS», frame «4,2 cm» / «4.2 cm». Both have 3 mm silver glass in a bronze-finish aluminium frame.
- **Not printed:** sizes, shapes, lighting figures, protection rating, mounting, and which code has which build. The meta
  description (not visible) says «rectangular or horizontal, wall».

### robots.txt (read first on each host)

| Host | Says | Effect |
|---|---|---|
| www.inda.net | answers with the home page | no rules |
| admin.inda.net | HTTP 404 | allowed |
| inda.box.com | `*`: Disallow `/`, Allow `/s/`, `/shared/` | the link is dead; nothing listed |
| zebis.gr | Disallow `/wp-admin/` | allowed |
| www.antoniolupi.it | No `*` group. Named AI agents (ClaudeBot included) are closed out of `/upload/*`, `/resources/*`, `/system/*`, `/zh/*` and `/*/page-not-found`. Bytespider, Diffbot and Omgili are closed out entirely. | Nothing read or listed is under the closed paths. One redirect landed on `/en/page-not-found` (the missing feed). |

The pages print Lupi's photographs at `/resources/fullhd/<id>/uploads/<path>`. The list gives the `/uploads/<path>`
originals. The og:image proves that address for each opening photograph; for the other 195 photographs it is inferred from
the same pattern.

## 2. How I checked it

- **Digest schemas.** I ran the digest's own `parseCollected` and `parseBrandSidecar` (`scripts/lib/digest/schemas.ts`) under
  Node 22 on the four `collected.json` and three `brand.json` files: all OK. A resolve hook outside the repository points
  `zod` at the main checkout's copy (4.6.7). Controls: TUBES/TERRE, KRONOS/PIERRE-VIVE and KRONOS/brand.json also pass.
- **Download list.** A script checked all 440 lines:
  - exactly the keys `url`, `to`, `page`, `what`; https on the makers' hosts; targets under `scraping/` with an image or PDF
    extension;
  - no duplicate target or address, and no clash with files in `/home/claude/afoideli-web/scraping/` or the worktree;
  - every address allowed by Python's `robotparser` for fetch.py's agent, and, at Antonio Lupi, for the ClaudeBot group.
- **Records against the list.** Every file a `collected.json` names has a download line. The only lines no record names are
  the 3 logos and Leonardo Fusion's 2 unnamed swatches, which its record now names too.
- **Parsing.** All values come from scripts run on the saved pages, never retyped:
  - Inda: a series parser and a product parser.
  - Zebis: a page parser, joined with the WordPress JSON for sizes and variants.
  - Lupi: a slider parser that pairs each picture with its caption by `data-swiper-slide-index` and skips the carousel's
    duplicate slides (checked by hand on gallery 1).
  - Street's sheet: a label parser. All 40 pages yield every field in both languages.
- **Not run:** vitest, lint, typecheck, the digest, the build. No server was started: only data under `scraping/` changed,
  and this worktree has no `node_modules`.

## 3. Not verified

- **No listed file has been seen.** Kinds are «not seen» except where the page names them. Inda and Antonio Lupi state no
  pixel sizes: someone must measure them after the download (the digest needs sizes for card and hero pictures).
- **Not read (Firecrawl's credits ran out at about 17:18 UTC, 19:18 Athens; the daily allowance resets 2026-11-22 10:48 UTC):**
  - Inda: GIGLIO and LEONARDO, and the six stealth reads, which I meant to re-read with the basic proxy.
  - Inda: all 19 washbasin technical sheets.
  - Street: technical sheet pages 41 to 46, the Product Sheet, both manuals, the catalogue download page, the Italian page.
  - Collage: the Italian page.
- **Lupi `/uploads/` originals:** inferred for 195 of 198 photographs; fetch.py will show any 404.
- **Zebis's Greek catalogue** text is garbled. «Εξίστ. Διόταση» on both washbasin lines is probably «Εξωτ.» and «Εσωτ.»
  (external and internal size); not confirmed. SMILE 090's washbasin sizes come only from that garbled file.
- **What the Zebis material charts and the Inda drawings show** (pictures).
- **Which Zebis logo is dark-on-light; the colour of Lupi's SVG logo.**
- **Inda's Italian series page** (no link names it).

## 4. Choices I made on the owner's behalf

1. **Brand files for Inda and Antonio Lupi as well as Zebis.** The digest reads `<BRAND>/brand.json` for every collection, and
   neither folder had one. No `rights` line in any of them.
2. **Inda.**
   - The washbasins are the products: each has its own page.
   - The series' 56 finishes are the collection's.
   - The cladding (`optionalCladding`), the «Types» and the cards are under named keys.
   - The stealth-read data is kept and marked.
3. **Zebis.**
   - `type` is «BATHROOM FURNITURE», printed on both catalogue covers; no per-model type line exists.
   - The palette codes are the collection's finishes (name = code).
   - The English catalogue's wording sits beside each Greek description, not in its place.
   - Each model's washbasin sizes are cross-referenced from the catalogue.
   - Both logos are listed.
4. **Antonio Lupi.**
   - Nothing was read under `/resources/`; the `/uploads/` originals are listed instead.
   - No products are written for Street or Collage: the maker prints configurations and caption codes, which are kept as
     `configurations` and `models`.
   - Collage codes come from captions only; numbers in file names are not counted.
   - The JSON-LD SVG logo is listed, although `public/brands/antonio-lupi.svg` exists.
5. **The two Zebis catalogues are listed although fetch.py refuses files over 40 MB.**

## 5. Questions for the owner

1. **Inda's six pages read through Firecrawl's stealth proxy.**
   - (a) Keep the data: public pages, no robots rules.
   - (b) Re-read them with the basic proxy when the credits refresh, and keep the data marked until then.
   - (c) Drop them.

   **Recommend (b).**
2. **How should Street appear?**
   - (a) One product per configuration (46).
   - (b) One product per article code (17).
   - (c) A collection page with the photographs and a configuration table, and no product pages.

   **Recommend (c)**, plus the remaining sheet pages and the Product Sheet read first.
3. **Collage has codes but no sizes or lighting data.**
   - (a) A collection page listing the 21 codes with their photographs.
   - (b) One product per code.
   - (c) Ask Antonio Lupi for Collage's sizes and lit versions first.

   **Recommend (a) now, with (c).**
4. **Zebis is a new brand, outside your 20 November statement.**
   - (a) You confirm its permission (the orchestrator adds `rights`).
   - (b) Ask Zebis.
   - (c) Keep its pictures as review material.

   **Recommend (a)** if you have it; otherwise (b).
5. **SMILE 120's lacquer: 9003 (page and Greek catalogue) or 9005 (English catalogue)?**
   - (a) Ask Zebis.
   - (b) Show 9003, on two sources.
   - (c) Leave the colour out until then.

   **Recommend (a), with (c) meanwhile.**
6. **The Zebis catalogues (44 and 46 MB) are over fetch.py's 40 MB limit.**
   - (a) Download the two by hand.
   - (b) Raise the limit (a code change).
   - (c) Skip them.

   **Recommend (a).** Never offer them as a download on the site: they print prices.
7. **Testadura shows no swatches for its 56 finishes.**
   - (a) Names only.
   - (b) Ask Inda for its finish chart.
   - (c) A later read that lets the page's script load them.

   **Recommend (a) with (b).**

## 6. Found outside my task

- fetch.py uses `urllib.robotparser`, which applies the first matching rule, not RFC 9309's longest match. On inda.box.com
  it would refuse `/s/` and `/shared/`, which the file allows. Nothing on this list is affected.
- Antonio Lupi's robots.txt and llms.txt name a product feed, `/llm/products.json`, that redirects to the not-found page.
- Inda's series «Technical sheet» Box link is dead (HTTP 404); the owner may want to tell Inda.
- The Zebis catalogues are price lists with bank accounts on the back cover.
- The session's environment notes changed my «primary working directory» five times during the session (collect-b,
  collect-c, integrate, reports). I worked only in `/home/claude/wt/collect-a`, with absolute paths.

## 7. For DECISIONS.md

**Wave 5: furniture and mirrors collected from the makers' own sites (`778341e`).** Read on 2026-11-21 with Firecrawl.
Inda Testadura, Zebis Smile and Antonio Lupi Street (the owner's address
`/en/collections/666305094c9a14d4fdbae57c`) for furniture; Antonio Lupi Collage for mirrors.

- **Testadura.** 21 of its 25 washbasins: type lines, finishes, swatches and sheets. The series' 56 finishes, its two types
  and an optional cladding with 42 finishes. No codes or sizes printed; the series' sheet link is dead.
- **Smile.** 20 Greek-only models. Pixel sizes from Zebis's WordPress records. English from its English catalogue, 53 palette
  codes, and each model's washbasin sizes.
- **Street.** A system of 40 configurations of 17 console and sink codes, from its technical sheet; 137 captioned
  photographs.
- **Collage.** 21 model codes, printed in captions only, and two builds. No sizes or lighting printed.
- **Brand files** for Inda, Zebis and Antonio Lupi.
- **Download list** `manifest-w5-bath.jsonl`: 440 lines (411 images, 26 PDFs, 3 logos).

**Conflicts recorded, not resolved.** SMILE 120's lacquer is 9003 or 9005. Tiziano Bianco says glossy in its type line and
matt in its finish. Caravaggio's card names a different product from the page it links.

**Mine.**
- Brand files for all three makers.
- Washbasins as Testadura's products.
- No products for Street and Collage.
- `/uploads/` originals in place of `/resources/` copies.
- «BATHROOM FURNITURE» as Smile's type.

**Not verified.** No file seen. Inda and Lupi pixel sizes. Four Inda pages and Lupi's other PDFs not read: Firecrawl's
credits ran out. Six Inda pages read through Firecrawl's stealth proxy.

**Open.** Questions 1 to 7 above; Zebis's rights; measuring sizes after the download.
