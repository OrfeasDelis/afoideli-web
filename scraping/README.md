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
    POETICA.txt                  empty: no address to scrape yet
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
