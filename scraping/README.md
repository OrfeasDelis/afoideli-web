# Supplier scraping and the collection schemas

Each supplier collection has a folder `scraping/<BRAND>/<COLLECTION>/` holding a list file (`<COLLECTION>.txt`, one URL per
line). Everything scraped from it is saved beside the list. The schemas in `schemas/` define one record format per product
category, so every supplier is collected the same way and a collected record maps onto a site record.

Supplier photographs, PDFs and cached pages are **review material**: publication rights are unconfirmed (`CLAUDE.md`,
section 3), so `raw/`, `images/` and `documents/` are git-ignored. The collected data and the schemas are not.

## Layout

```
scraping/
  schemas/                       the collection format (see FIELDS.md)
    categories.json              source of truth: each category's spec fields, in English and Greek
    model.mjs                    builds the strict validators from categories.json
    build.mjs                    generates generated/, templates/, FIELDS.md and the per-supplier schema .txt files
    validate.mjs                 checks records: node scraping/schemas/validate.mjs <file-or-folder>
    generated/*.schema.json      JSON Schema 2020-12, one per category plus collection and brand
    templates/*.json             blank records to copy, one per category plus collection and brand
    FIELDS.md                    the field guide: rules, mapping to site records, every category's fields
  FANTINI/NOSTROMO/
    NOSTROMO.txt                 the list
    scrape.py                    crawl4ai scraper: pages -> raw/pages, data/; --images, --documents pdf download the files
    extract_pdfs.py              reads the downloaded PDFs (text only): datasheets, spare parts, drawings, manual, catalogue
    build-records.mjs            data/ -> records/ in the collection format
    data/                        what the pages and PDFs print, as printed: products/, pdf/, series.json, series-pdf.json,
                                 catalogue.json, manifests
    records/                     the same, in the collection format: brand/, collection/, product/
    raw/pages/  images/  documents/    cached HTML, photographs and swatches, PDFs and their extracted text  (git-ignored)
  SCAVOLINI/POETICA/
    POETICA.txt                  the list (the Greek page; the English page is found through its hreflang link)
    scrape.py                    plain-HTTP scraper (the pages are server-rendered): pages -> raw/pages, data/pages.json;
                                 --images and --documents download the photographs, the catalogue and the colour chart
    extract_pdfs.py              reads the catalogue and the colour chart (text only: pdftotext and PyMuPDF)
    build-records.mjs            data/ -> records/ in the collection format
    data/                        pages.json, catalogue.json, colour-chart.json: what the pages and PDFs print, as printed
    records/                     brand/, collection/, product/ (one product per numbered composition)
    raw/pages/  images/  documents/    cached HTML, photographs and swatches, PDFs and their text  (git-ignored)
    KITCHENS SCHEMA.txt          generated: the kitchens category's fields
```

## Adding a supplier collection

1. Put the collection's page address in `<COLLECTION>.txt`.
2. Scrape it. `FANTINI/NOSTROMO/scrape.py` is the worked example (crawl4ai, polite, caches pages, honours robots.txt).
   Run `python scraping/<BRAND>/<COLLECTION>/scrape.py --images --documents pdf` once the parser reads the pages correctly.
3. If the supplier publishes datasheets, read them too (`extract_pdfs.py` is the worked example: text only, pdftotext and
   PyMuPDF). Cross-check what two sources print about the same fact; a conflict goes in the record's `flags`.
4. Write `build-records.mjs` for the supplier: it maps the printed values onto the category's `specs` and leaves the rest
   `null` with a sentence in `unknown`.
5. `node scraping/schemas/validate.mjs scraping/<BRAND>/<COLLECTION>/records` must report every record valid.

## Changing a schema

Edit `schemas/categories.json` (or `schemas/model.mjs` for fields every record shares), then run
`node scraping/schemas/build.mjs`. Never edit `generated/`, `templates/`, `FIELDS.md` or the `* SCHEMA.txt` files by hand.

A category marked `proposed` in `categories.json` has no supplier data behind it yet: its first real record should confirm
or change its fields before they are relied on.

## What the collection page shows from a record

Every `/collections/<slug>` page is one template (`components/floor-bath/collection/`), built from the site record
`content/collections/<slug>.json` alone. A valid record adds its page, its breadcrumb, its card in its space and on the
Collections index, with no code. The sections keep one order; a section renders only when the record has data for it.

| Record field | Where it shows | Shown when |
| --- | --- | --- |
| `name`, `brand` | head: the name (the page's one h1), the brand above it | always |
| `category`, `sub` | breadcrumb (category, then sub-category where it has a page), the family rules below, the index and spaces | `category` is a site category (else the trail goes through Συλλογές and no listing holds it) |
| `intro` (else `summary`) | head: the introduction, in ink at body size | not empty |
| `keyFacts` | head: label and value, first | any |
| `facts` | head: a count or a measure («4 χρώματα», «6 / 9 / 20 mm», «160×320 cm») as label and value; any other line as a sentence | any (kitchens: no sentences) |
| `thickness`, `applications` | head: Πάχος (when no fact line gives it), Χρήση | any |
| products whose `collection` is this record | head: their count; then the Products section: model cards (kitchens: the compositions' photographs in sequence) | any |
| `media.hero`, `portraits`, `wide`, `card` | head: one stage, the gallery with thumbnails from two photographs; captions and «Στη φωτογραφία» rows from each image | a file exists (none: the placeholder) |
| `colours`, `surfaces`, `material`, `formats` | Range: the range explorer (colour × surface, close-up, sizes with codes) | colours, surfaces and one material close-up |
| `colours`, `surfaces` | Range: the swatch group (documented, unavailable, «Κατόπιν ερωτήματος»), the surfaces listed | otherwise, when either exists |
| `colours[].group` | Range for kitchens: one paragraph naming the door types | category `kitchens` |
| `formats`, `formatLegend` | Sizes: the format matrix | rows on two or more surfaces, or rows no range explorer lists |
| (`components/prototype/collection-slots.tsx`) | Configurator | the slug has a slot (Itaca) |
| `editorial` | the editorial split | declared |
| `technical`, `downloads` | Technical data and files: the downloads beside one closed disclosure | either |
| `enquiry.types` | the one action and the enquiry band: samples where offered, else a showroom visit for kitchens, else information | always |

A record that gives no sizes, technical data, files or products shows one line saying so under its action. Family rules
come from `category` only (`model.ts`, `FAMILIES`): `tiles` calls the options «Χρώματα» and prefers samples; `kitchens`
shows door types and compositions, no fact sentences, and offers a design appointment; every other category calls them
«Φινιρίσματα» and offers information.

**The minimum for a page**: a record that passes `npm run content:check` (`lib/content/schemas/records.ts`): `id` the
file's name, `slug` unique and beginning with the brand's slug and a hyphen; `status` and `sources`; `name` as the manufacturer writes it;
`brand` naming a brand record; `summary` and `intro` in `el` and `en`; `media.card` and `media.hero` (a `src` of null shows
the placeholder); `enquiry.types`; and the lists, empty when the source gives nothing (`facts`, `keyFacts`, `colours`,
`surfaces`, `formats`, `formatLegend`, `material`, `applications`, `thickness`, `formatGroups`, `downloads`). Give it a
`category` so it joins its category, its space and the index. Each product is its own `content/products/<slug>.json`
with `collection` set to the record's id. A value the source does not give stays out (null, with a sentence in
`unknown`); a conflict between sources goes in `flags`.

## Fantini Nostromo, scraped 2026-10-07

42 articles, the series page and its gallery, 123 images, 153 PDFs (the catalogue, the technical manual, and each article's
drawing, details, assembly and spare-parts sheets), all read for text.

**Collected for the articles:** title, mounting, spout projection, flow restrictor, handle, cartridge, waste, supply lines
and inlets as printed; every finish with its article code (`50 02 E904WF`), the supplier's finish code (`02`), base material
(brass, or AISI 316/316 L stainless for the brushed finish) and RAL where printed; the part roles of all 13 two-part kits
(external and built-in piece); the pressure and flow-rate table (26 articles); 288 spare-part rows in three languages
(19 articles); the numbers printed in each drawing; certification marks; the catalogue's English description (25 articles).
**Collected for the series:** the manual's technical notes verbatim, the 11 finishes with RAL and base material, the
editorial text and 57 photographs with captions, the catalogue and technical manual.

Cross-checks that agreed: the datasheet's finishes against the web page's swatches (42 of 42), the catalogue's finish codes
against the datasheet's (28 of 28), and the bullets against each other (no value differs).

**Not printed anywhere in the sources**, so `null` with a sentence in `unknown`: weight; spout height and flexible hose
length as named values; which dimension each drawing number means (the leader lines carry that, the text layer does not);
a description for the 17 articles the catalogue does not describe.

Other limits, also recorded in `data/series.json`:

- The series' `/products` page in `NOSTROMO.txt` returns HTTP 500 on Fantini's server. Articles were found through the
  concept page and each article's "Product variants" list, so an article that neither lists is missing.
- Nostromo Small is a separate series and is not included.
- The CAD zips (2D and 3D) are listed by address only, not downloaded.
- 10 spare-part rows are printed in an irregular layout; they keep their `rawLines` and are marked `irregular`.
- The assembly instructions (24 pages, five languages, shared by a family of articles) and the catalogue's brand story are
  saved as text (`documents/text/`) but not turned into fields.
- Article `8702W259` appears in no variants list, so its page-level group is unknown; its title comes from its datasheet.

## Scavolini Poetica, scraped 2026-10-08

The Greek page, its English counterpart (`/ww/kitchens/poetica-kitchen`, found through the `hreflang="en"` link), 22
photographs, the catalogue (71 pages, in Italian, English, French, German, Spanish, Russian and Chinese; no Greek) and the
colour chart the page links (7 pages, English). robots.txt disallows only `/download/*`; nothing there is fetched, and the
catalogue comes from Scavolini's media CDN. Pages are fetched two seconds apart.

**What a kitchen "product" is.** The page and the catalogue print a kitchen as nine numbered compositions (`Poetica 1`,
`2`, `3`, `3.1`, `4`, `4.1`, `5`, `6`, `7`: island, linear, corner and U-shaped), each with a photograph, a caption and a
legend. A composition is the product; the collection record carries what is shared. There are no article codes, so a
product's `code` is null and its finish codes are the supplier's `SCAV nnnn` codes.

**Collected for the collection:** the introduction in Greek and English (the catalogue's second paragraph in English only),
the designer (`Design Vuesse`), the feature tags, the four "must-have" frame doors with the catalogue's four door
descriptions, 155 catalogue swatch cells (`SCAV` code, Italian and English name, door-type group read from the page layout)
plus the colour chart's names that no catalogue swatch matches, the chart's 34 groups verbatim, the English "Product
specifications" (61 entries: panels, structure, doors, drawers, accessories, hardware), the "to combine with" lists
(12 tables, 12 chairs, 6 stools), and the materials and warranty statements.
**Collected for each composition:** the caption, the legend rows in English (doors with `SCAV` codes, worktop with
thickness and profile, structure colour, drawers and baskets, breakfast bench), the recessed grip profile and plinth
finish, and the photograph.

**Not printed, so null with a note in `unknown`:** dimensions of any composition (the catalogue's module sizes are
drawings and are not turned into fields), appliances, lighting, tall units, door style per composition, and a legend for
compositions whose pages print none. The price statement on the page and the catalogue's "custom-sized elements" note
(cost and lead time) are deliberately not stored. The Greek page prints no caption for compositions 6 and 7 and prints the
other captions in English.

**Resolved 2026-10-08 (the client):** the web page's swatch captioned "Pecan Ash" is `SCAV996 Rovere Pecan.jpg`; the catalogue is the authority (SCAV 996 is Pecan Oak, Pecan Ash is SCAV 1029), so the caption is a supplier error and the record is no longer flagged. Legend rows for compositions 3.1 and 4.1 share a page with 3 and 4 and are split by position (`legendSplitByLayout` in
`data/catalogue.json`). The footer forbids copying the page's text and photographs: everything is review material.

Limits: the catalogue's own photographs, its modularity drawings and its recommended furniture pairings are not extracted.
