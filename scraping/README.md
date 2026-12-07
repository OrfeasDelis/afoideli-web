# Supplier scraping and the collection schemas

Each supplier collection has a folder `scraping/<BRAND>/<COLLECTION>/` holding a list file (`<COLLECTION>.txt`, one URL per
line). Everything scraped from it is saved beside the list. The schemas in `schemas/` define one record format per product
category, so every supplier is collected the same way and a collected record maps onto a site record.

The photographs, documents and cached pages a collector downloads are not committed: `raw/`, `images/` and `documents/`
are git-ignored. The collected data, the sidecars and the schemas are. The pictures the digest writes for the site, in
`public/media/`, are not committed either: the picture list, `generated/media-manifest.json`, is, naming each picture
with its bytes, pixel size and SHA-256 and the rights its brand file states (`rights`, below: cleared on the owner's
statement of 2026-11-20, D-02 and I-01), and the pictures go to the picture store, from which the site shows them
(`docs/architecture.md`, Pictures).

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
  <BRAND>/
    brand.json                   the brand file the digest reads (below)
    <COLLECTION>/
      <COLLECTION>.txt           the list: the addresses the collector read
      data/collected.json        what the pages and documents print, as printed (below)
      data/site.json             the sidecar: what the facts cannot give (or data/site.<name>.json, one per record)
      raw/  images/  documents/  cached pages, photographs and swatches, documents and their extracted text (git-ignored)
  FANTINI/NOSTROMO/, SCAVOLINI/POETICA/
                                 an older collector's files (the list, scrape.py, extract_pdfs.py, data/ as printed) and a
                                 generated `* SCHEMA.txt`: not the form the digest reads; the records made from them are
                                 kept by hand (below)
  _fetch/fetch.py                downloads the files the collectors' manifests list (_fetch/manifest-*.jsonl), politely
```

A collection is added by collecting it into `data/collected.json` and digesting it: **Adding a collection**, at the end
of "From `collected.json` to a site record" below, is the one procedure.

## Changing a schema

Edit `schemas/categories.json` (or `schemas/model.mjs` for fields every record shares), then run
`node scraping/schemas/build.mjs`. Never edit `generated/`, `templates/`, `FIELDS.md` or the `* SCHEMA.txt` files by hand.

A category marked `proposed` in `categories.json` has no supplier data behind it yet: its first real record should confirm
or change its fields before they are relied on.

## What the collection page shows from a record

Every `/collections/<slug>` page is one template (`components/templates/collection/`), built from the site record
`content/collections/<slug>.json` alone. A valid record adds its page, its breadcrumb, its card in its space, on its
category's page and on the Collections index, and its entry in the header's search, with no code. Its brand record adds
the brand's page (`/brands/<slug>`), which lists the collection, and the brand's place in the Brands index, after the
owner's seventeen (S-02, round 17). The sections keep one order; a section renders only when the record has data for it.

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
| `colours[].group`, the same on every option | the range's heading and legend, the card's count: the source's own word for the options (Giant: «Υφές») | any other family |
| `formats`, `formatLegend` | Sizes: the format matrix | rows on two or more surfaces, or rows no range explorer lists |
| (`components/pages/collection-slots.tsx`) | Configurator | the slug has a slot (Itaca, and Octo X inside its collection page, D-09) |
| `editorial` | the editorial split | declared |
| `technical`, `downloads` | Technical data and files: the downloads beside one closed disclosure | either |
| `enquiry.types` | the one action and the enquiry band: samples where offered, else a showroom visit for kitchens, else information | always |

Under its action a record without products names, in one line, what the page does not show because the source does not
give it: the options, sizes, codes, technical data or files, only those absent (sizes stated in a key fact count as
shown); a record that shows them all, or whose products carry them, says nothing. Family rules
come from `category` only (`model.ts`, `FAMILIES`): `tiles` calls the options «Χρώματα» and prefers samples; `kitchens`
shows door types and compositions, no fact sentences, and offers a design appointment; every other category calls them
«Φινιρίσματα» and offers information.

**The minimum for a page**: a record that passes `npm run content:check` (`lib/content/schemas/records.ts`): `id` the
file's name, `slug` unique and beginning with the brand's slug and a hyphen; `status` and `sources`; `name` as the manufacturer writes it;
`brand` naming a brand record; `summary` and `intro` in `el` and `en`; `media.card` (a `src` of null shows the placeholder;
`media.hero` is left out where the source prints no opening photograph); `enquiry.types`; and the lists, empty when the source gives nothing (`facts`, `keyFacts`, `colours`,
`surfaces`, `formats`, `formatLegend`, `material`, `applications`, `thickness`, `formatGroups`, `downloads`). Give it a
`category` so it joins its category's page, its space and the index. Each product is its own `content/products/<slug>.json`
with `collection` set to the record's id. A value the source does not give stays out (null, with a sentence in
`unknown`); a conflict between sources goes in `flags`.

## From `collected.json` to a site record

The digest step turns a collection folder into the site's records with no code per supplier:
`scripts/digest-collected.ts`, a thin shell around the pure, tested mapping in `scripts/lib/digest/`.

**Four collections are not digested.** Fantini Nostromo, Scavolini Poetica, Ceramica Cielo Itaca and Zucchetti Octo X
(with Zucchetti's accessories, drafted from the same catalogue) are kept by hand until they are collected again, the
owner's answer to RD-04 (round 17, wave 8), and each record says so in its `unknown`. The importers that first wrote them,
`import:scraped` and `import:configurators`, are deleted; the configurators' data, `configurator-data/itaca.json` and
`octo-x.json`, is kept by hand with them. A change to them is made in their files, from the sources they name; collected
again into `data/collected.json` with a sidecar, a collection is digested like any other.

**The inputs.** Two, plus one per brand, plus two the digest reads for every collection:

- `data/collected.json`: the facts, as the collector read them (fields in `schemas/FIELDS.md`). Never edited for the site:
  a value that is wrong against the source is corrected in the sidecar (`fixes`) or reported, not rewritten. A file path
  written as an absolute path through the collection folder (a collector's other machine) is read as the part after the
  folder; any other absolute path is refused. An application may be a plain string (`"wall/table top"`) or `{ text, sourceUrl }`,
  and so may a product's printed feature (`"Low lead"`); a product's own table, `technical`, is a list of rows. Any other
  form of the two is refused. A document, the collection's or a product's, may carry `retrieved`, the day its file was
  downloaded and read, written YYYY-MM-DD (any other form is refused): every source written for it takes that day before
  its product's and the collection's.
- A product whose shown facts are read from a document (a net weight from its technical sheet, a note printed on it)
  names the pages in `cites`: `["ASLAI_ASLAISF_ASMTL_ASMTE.pdf#page=2"]`, each a document page of one of the product's
  own documents or, failing that, of the collection's (Ceramica Cielo Teseo's sheets; Fima's PDFs, held as collection
  documents so that they are not offered for download). A document supplied by hand, which `collected.json` holds with
  no file and no address so that it is neither copied nor offered (the owner's price lists of Fima), is cited by its
  title (`"ΓΕΝΙΚΟΣ ΤΙΜΟΚΑΤΑΛΟΓΟΣ 2026.pdf#page=92"`), and its source line, the product's and the collection's, names
  no file. Each document cited joins the product's sources once, with
  its title, file, address, the pages cited and its `retrieved` day (`scripts/lib/digest/cites.ts`). Once a product
  cites, each spec or feature it shows whose `sourceUrl` is a document page («file.pdf#page=n») must be among its
  cites; a cite that is not a document page, or names a document neither holds, is refused, and so is a cite whose name
  two documents or more answer to (two lists supplied by hand under one title, a title that is another document's file
  name, two files of one name in other folders), naming each; one document listed twice, on the product and on the
  collection, is one. Without `cites` nothing changes. The collection's copy may draw on document pages its facts do not
  cite (a count of articles read off a price list's blocks): `collection.cites` names them, each a page of one of the
  collection's documents, and they join the pages its source line names; any other is refused. The collection's
  source line gives a document the pages of the one name it answers to (its file's name, or the title of one supplied
  by hand; a document with an address and no file answers to none); a page reference, of a fact or of the copy, whose
  name two collection documents answer to is refused.
- A product whose source says what is sold separately or required (a different handle ordered as its own article, a
  built-in part with its code) lists it in `separate`: `[{ text, sourceUrl }]`, each a printed text, a label with its
  printed code where the source prints them apart («Built-in part: RB 20»). Shown where the sidecar's
  `products.separate` asks, as the record's `scope.separate` (the product sheet's «Πωλείται χωριστά ή απαιτείται»), each
  once, white space aside; a part that is a shown feature's very line (white space and letter case aside) is refused, so that
  neither list hides it, while a feature that only mentions a part («Supplied without RB 20») stands beside it. Any other key of a
  part is a printed field: `leftOut` names it (`products[].separate[].printed`).
- `data/site.json`, the sidecar, hand-written: only what the facts cannot give.
- `<BRAND>/brand.json`, once per brand folder: the brand's slug, its name as the maker writes it, its legal name, web
  site, the `status` of every record of the brand (`review` until rights and copy are confirmed), its summary in both
  languages, its sources (each may carry `retrieved`, the date it was read; a collection's digest dates an undated one by
  its own retrieval), and `documents`: a document's file name and its one copy in the brand folder, for collections
  that cite it without holding it (`"KoreMore.pdf": "CRUSH/documents/KoreMore.pdf"`). A collection's digest writes the
  brand record only when there is none; after the brand file is rewritten, `npm run digest -- --brand scraping/<BRAND>`
  rewrites the record from it alone (every source then carries `retrieved`). `rights`, `{ "source": <who states the maker's permission, and when> }`, has the digest write the brand's pictures `cleared`, naming that source (a picture without a file stays `review`); without it they are `review`. Every brand file names the owner's statement of 2026-11-20 (D-02, I-01); `node scripts/clear-image-rights.ts` applied it to the records already written. A drawing cut from one of the maker's data sheets (a picture of kind `drawing` read from a PDF) names `rights.drawings` instead, the owner's answer of 2026-11-22 that such drawings are covered by his statement (`OWNER_DRAWINGS_STATEMENT` in `scripts/lib/rights.ts`), and stays `review` where the brand file does not state it; Treemme's states it, for Aurelia's twelve drawings.
- `schemas/categories.json`: each family's fields, onto which a product's printed labels land (`products.specs` below).
- The extracted text of each collected document (`textFile`): a correction of a technical value must be printed there or
  in `collected.json`.

**The sidecar's fields** (validated by `SiteSidecarSchema` in `scripts/lib/digest/schemas.ts`; an unknown key is refused):

| Field | What it holds |
| --- | --- |
| `slug` | the record's slug: the brand's slug, a hyphen, the collection (`kronos-kore`) |
| `category`, `sub` | a site category and sub-category of `content/taxonomy/categories.json` (`sub` may be null) |
| `name` | `use` and a `note`: the record's name when the collected one carries the collector's remark; it must be printed in `collected.json` (the name, the introduction or the features) |
| `select` | `by` and `value`: when one `collected.json` holds several collections (Decor Walther's three series), the record takes the products whose key `by` holds `value`, and `name.use` may be that value. Each record then has its own sidecar, `data/site.<name>.json`, and `npm run digest` makes one record per sidecar; a folder keeps either `site.json` or `site.<name>.json` files, not both |
| `options` | which collected list is the record's options: `colours` (with the collected surfaces), `surfaces` (a range the source names by surface or texture, no surfaces of its own) or `finishes` (a product family); default colours, or finishes when only finishes are collected |
| `coloursBySurface` | `true` when each collected colour is one colour in one surface, named by that surface's `codeKey` («White Matt» with `"{colour} Matt"`): the record's colours are the names the code keys wrap, each with a material image per surface |
| `optionsGroup` | the source's own word for the options when it is not the family's, both languages (`{ "el": "Υφές", "en": "Textures" }`) |
| `optionNames` | the Greek of a printed option or finish name that describes it in English, by the name as printed (`{ "gloss white": "Λευκό γυαλιστερό" }`, Ceramica Cielo Enjoy, the owner's answer to CN-13): on Greek pages the collection's option and each product's finish of that name read in Greek, on English pages as printed; a colour's own name is not listed and stays as printed, and a sentence in `unknown` names the names translated. A name `collected.json` does not print is refused |
| `copy` | `summary` (one line) and `intro` (two sentences at most) in `el` and `en`, `source` (the document and pages the English comes from) and `greek`: `translated` adds the sentence to `unknown` that marks the Greek for the owner's review |
| `facts`, `keyFacts` | lines and label–value rows that only words can state («6 χρώματα»); sizes, thicknesses, decors and the designer come from the facts. A key fact whose value is written as printed, one string, may carry `words: true`: on Greek pages its words read in Greek through the site's word list (`scripts/lib/digest/words.ts`), its figures, units and marks as printed (4Design's sizes); the mark on a value written in two languages is refused |
| `glossary` | the Greek of each printed English string the record shows: a product's type, description and file titles, a technical row's label, a decor's surface; a printed value (a key fact's, a technical cell's) takes the glossary's Greek only when the glossary has it exactly, else it is shown as printed, but for a technical cell or column heading, whose words take the site's word list's Greek (below) |
| `surfaces` | one entry per collected surface (but those only decors print): its `name` there, the record's `id`, an optional `label` and `desc`, and `codeKey`, how the code table names a colour in it (`"{colour}"`, `"{colour} Groove"`) |
| `optionImages` | an image tied to an option, with the `proof` of the tie (where the source prints the option's name against the image); with `surfaces` it is also the material image of each pair. Every tie `collected.json` makes (a swatch) needs one, of the same image |
| `untied` | an image `collected.json` ties to an option that no proof backs, with the `note` why: the option shows no image |
| `applications` | each collected application text (`from`) and the site uses it states (`as`, possibly `[]`) |
| `formatGroups`, `roles` | the site's format groups; each printed caption role and the system's role key (`"POOL EDGE": "poolEdge"`) |
| `media` | `card`, `hero` (left out where the source prints no opening photograph: Euval Matheria), optional `portraits` (two) and `wide`: a collected image `file` (the collection's or a product's), its `alt` in both languages, an optional `position`, `fixes` (`printed` text of its caption shown as `use`, a value printed elsewhere, with a `note`), `caption: "none"` when the printed caption is a title or a file name, not «ROLE: product size» rows, and `shows` (`{ "name", "proof" }`: what the picture shows, named as `collected.json` prints it, «83.10 KOREN», with the proof that ties it; it becomes the picture's caption in both languages) |
| `downloads` | collected documents offered on request, with their label |
| `withheld` | printed codes the record does not show until a conflict between sources is settled, each `{ "code", "note" }`: its cell is left out, a size row or decor family left with no code is dropped, and the note goes to the record's `unknown`; a code no size or decor row prints is refused |
| `withheldFormats` | size rows printed without codes that the record does not show until a conflict between the maker's own sources is settled (Original Parquet Impregnati's JUMBO SPINA 45° and SUPERDOGHE 260, round 17, wave 5): each by the row's printed `name`, with the conflict in its `note`, which goes to `unknown`; a name no size row prints is refused |
| `withheldLists` | collected lists withheld whole while their own sources disagree (4Design's three finish lists, round 17, wave 5): `finishes`, `surfaces` or `sizes`, each holding the conflict, which goes to `unknown`; the record shows none of that list's entries, and a list `collected.json` does not print is refused |
| `brandWide` | lists `collected.json` prints for the maker's whole range that no source ties to this collection (Euval's general sizes, thicknesses and surfaces beside Matheria's colours, round 17, wave 5): `surfaces` or `sizes`, each holding the reason, which goes to `unknown`; the record shows none of that list's entries, and a list `collected.json` does not print is refused |
| `printedFinishes` | finishes a collected document prints and the page does not: `document` (one of `collected.json`'s, with its extracted text), `page`, and `finishes`, each a printed `code` and `name`, which that text must print; they become the collection's finishes (no picture is tied to them), and the document's page is one of its sources; refused beside finishes `collected.json` prints |
| `sizeWords` | `true` where the printed sizes hold English words (Impregnati: «width», «length»): on Greek pages those words read in Greek, matched whole, in each size row's format and the sizes key fact, their Greek the site's one word list's (`scripts/lib/digest/words.ts`, the list the technical tables use); the figures, units, punctuation, marks and a format's name stay as printed, English pages keep the printed text, and a sentence in `unknown` names the words. Without it every size is one printed string. An opt-in where no size row prints a listed word, or a size that still holds an English word (but its units), is refused: add the word, with where it is printed, to the list. It does not touch a real size's note |
| `sizeFact` | `false` where the record states no «Μέγεθος/Μεγέθη» key fact, because the band's sizes tab lists the formats by name and the key fact would repeat them as one long line (Impregnati); default `true`; refused for a record that prints no size |
| `thickness` | `use` and a `note`: the one thickness the record states where its size rows print one thickness in forms that differ only by the format legend's marks («mm. 15 (nobile 4 mm.)*» beside «mm. 15 (nobile 4 mm.)»); `use` is one of the printed forms, each row keeps its own, and the note, saying which sources print which, goes to `unknown`. A form no row prints, a thickness printed one way, or forms that differ by more than a mark are refused |
| `technical` | the technical table: its `source` line in both languages; `columns`, each a printed `heading`, the row key holding its `value` and the `rows` it takes (by another key's values, such as `{ "sheet": ["6 mm", "both"] }`; `""` takes a row that prints none under that key; a row `collected.json` prints in one cell across several columns of a page lists them, `"column": ["MATTE", "CANNETÉ", "GRIP"]`, and stands in each column that names one of them: Florim SensiTerre's 9 mm page, one column per surface, round 17, wave 9); `fixes` (a row's `field` that prints `printed` shown as `use`, which `collected.json` or a document's text prints, with a `note`); `leaveOut` (rows not shown, with a `note`); `blanks` (cells the source prints empty, or for which a sheet prints no such row, by row `label` (and its `norm`, where two rows share a label) and `column` heading, with a `note` saying where: kept as `""` and shown empty, where a cell nobody read stays `null`, unknown; the owner's answer of 2026-11-23, «Show blank cells as empty»: a value cell is `null` only where `leaveOut` names a printed value the record does not show, which keeps it from being published); `unreadNorms` (rows whose norm the source prints and no one has read into `collected.json`, by `label` (and `rows`), with a `note` saying where it is printed: the norm stays `null`, unknown, «[PLACEHOLDER]» in review, and the record cannot be published, so say so in `unknown`; every other row `collected.json` prints without a norm, or names by its norm, prints none and holds `""`, which shows no norm and passes the publishing gate) |
| `configurations` | a sheet's configurations, which `collected.json` prints one per row as `collection.configurations` (Antonio Lupi Street): `source`, the line under the table in both languages; `complete`, false while rows are still unread, with a `note` saying which; `columns`, each the row key holding its `value` and its `label` in both languages, in the order shown, and `words: true` where the column's cells read in Greek on Greek pages through the site's word list (figures and codes as printed, the English page the printed text; Street's article column, «prof.» as «βάθος», round 17, wave 8), refused on a column none of whose cells prints a listed word; `fixes`, a cell the maker misprinted («WHITINN WALLS») shown as the maker's own words printed under the same column on another row, the `note` to `unknown`. A column no row prints is refused |
| `codes` | the model codes a maker prints only in photograph captions, which `collected.json` lists as `collection.models` (each a code and its pictures), and the builds its sheet prints, `collection.versions` (Antonio Lupi Collage, round 17, wave 5), required when `collection.models` lists any: `source` and an optional `note` in both languages; `photos: "pending"`, each code's photographs shown as empty frames while they are not on file, captioned as printed (else by the code); `builds`, each by its printed `version`, with its `name` and its `facts` in both languages, every measure in them printed in `collected.json` |
| `charts` | the colour charts a maker prints as pictures, which `collected.json` lists as `collection.materialCharts`: each a `name`, its `file` (one of the collection's images) and `readFromPicture`, the `headings` and `codes` read from the picture, as printed (Zebis Smile, round 17, wave 6). Every chart, each by its `file`, with the record's `id` for it, its `alt` in both languages and its `caption`: the printed headings in sentence case, the Greek the chart's own and the English the headings the collected options print over the chart's codes, each checked letter for letter against the print. Every code a chart prints is an option of the record, on one chart only, and the option names its chart; the charts stand in the order of the options they print, and the record's `unknown` says how the captions were set |
| `decorProducts` | decors printed with codes become products of the collection: `by`, the decor rows' key that names a product (`"family"`), each product's type line in `types`, `imageMode`, `proof`, how each row's own photograph shows that row, and `shared`, the families whose rows all print one drawing of the piece (it becomes the product's picture, tied to no finish), each with the reason; `variants`, the families whose rows name no colour of the collection but a variant of the family's own (Ceramica Sant'Agostino Lunaris: «Lunaris Deco 01 60120», each code printed across two colour rows), each with its variant `names`, every one printed in a row of the family that the record shows (its withheld rows aside), and the `proof`, where the source names them: each finish is named by the variant its row prints, and the proof goes to the product's `unknown`. A row's colour, as its variant, is read in its name as whole words: «01» is printed in «Lunaris Deco 01 60120», not in its «60120», and «Motivo 1» is not printed in «Motivo 12»; `untied`, `[{ code, image, note }]`: a row whose photograph, seen, shows another row (the page prints another card's photograph on its card: WOW Design's Raster Grid M Off White and Nouvelle Vague Old White), by the row's printed code and the image collected.json ties it to: its finish shows no picture, as a row printed without one, the picture is written only for the rows that keep it, and the note goes to the product's `unknown`; a code no row the record shows prints, an image the row is not printed with, or a code named twice is refused. A decor's alt text names the row's colour, then its surface where the family prints more than one and the colour's printed name does not already hold it («Talc Matt» in Matt) |
| `decorLines` | the lead of a decor line printed without codes, `one` and `other` in both languages (default «Διακοσμητικό», «Διακοσμητικά»; Mutina's special pieces: «Ειδικό τεμάχιο») |
| `variantProducts` | a line whose patterns the page prints as variants (4Design, round 17, wave 5): each variant of the selected products' list `from` becomes a product of the record, named as printed, with its picture, the line's printed specs, the values of its sheet that `sheetSpecs` names (by dotted path, with the label each is shown under) and its sheet as its file; `lineFields` and `variantFields` give the reason for every printed field of the line, and of a variant (its sheet's as `sheet.<key>`), that no product carries; `unknown` goes to every such product. The line itself becomes no product: its own pictures and files become the collection's |
| `products` | `imageMode` of the product records (`isolated` or `context`), required when products are collected; `slugPrefix`, the slug the products' addresses start with when not the collection's (kept when a collection is split); `imageKinds`, the collected kinds of photograph a product shows (default all); `specs`, every printed label of the products' specs: `{ "key": <a field of the family in categories.json>, "label"?: <the label shown, when not the field's>, "words"?: true }` (with `words`, its values read on Greek pages through the site's word list, figures and units as printed: 4Design's mill spacing) or `{ "leaveOut": <reason> }`; `typeLines`, by a type line `collected.json` prints in capitals: the line set in sentence case in both languages, its English the printed words, its Greek the glossary's (`sentence-case.ts` checks both against the print; Inda Testadura); `finishSamples`, `true` where each finish's own picture (an item's `finishImages`) is a sample of its material rather than the product in that finish (Inda Testadura, round 17, wave 6): the finish takes the picture as its swatch as well and keeps it as its photograph, and each such picture is one `collected.json` marks as a swatch; `englishDescription`, where a product whose description is printed in Greek (`descriptionLang` `"el"`: Zebis) prints its English, a dotted path on the product to a text or a list of printed lines: the summary is the Greek and that English, as printed; `uses`, by printed type line as collected.json prints it: the uses that line names (`basin`, `bidet`, `shower`, `bath`, `kitchen`; each must be a word of the line), which every product of that line lists, so the fittings page puts it in each group (a line not given lists none, and the page groups it by its words); `items`, by printed code (else name): `type` (part of the printed type line), `use` (the product's own uses, in place of its line's), `alts` (by picture file: the alt text written once the picture was seen), `captions` (by picture file: `{ "shows": [{ "role": Copy, "product": <printed code> }], "proof" }`, the products a picture it shows holds, each by its role and its code, which must be a product of `collected.json` that the picture's file name prints, the role's English words of that product's printed type line; the picture's caption reads «role: name» for each, joined by « · », in both languages: Flaminia App's seats, the owner's «captioned by role», round 17, wave 8), `finishImages` (`[{ finish, image, proof }]`: a finish tied to a picture it shows), `untied` (`[{ image, note }]`: a picture collected.json gives the product that, seen, does not show it: not shown or written, the note in the product's `unknown`), `ownFinishes` (the reason its finishes are its own, though named like options of the collection: none takes an option's picture as its swatch), `imageMode` (the product's own, when its pictures are not like its collection's other products'), `related` (`[{ product, proof }]`: by printed code or name, the products of the same file a source says go with it; the record lists them as related products), `finishParts` (`{ "names": [Copy…], "proof" }`: the name of each part of its combined finishes, «A / B», in the parts' order, each printed in its type line, description or spec labels, with where the source says what the part is; the product sheet's legend shows them in place of «Επιλογή n»), `summary` (whole printed sentences of the description, and their Greek; or the type line the record shows, in the sentence case `typeLines` sets for it where it is printed in capitals: Fima Slide's F5809X1, whose block's sentence is its group's label), `sentenceCase` (a description printed in capitals, set in sentence case in each language, checked letter for letter against the print; `collected.json` keeps the capitals), `withheldCodes` (`[{ code, note }]`: codes the description prints that its sentence case leaves out until a conflict between the maker's sources is settled, each printed there; the note goes to the product's `unknown`: Zebis SMILE 120, CN-08), `withheldFeatures` (`[{ feature, note }]`: printed features the record does not show while the maker's sources disagree about them, each as printed, where `products.features` shows the features, and refused while the product still shows its words elsewhere: in a shown feature, a part sold separately, the summary, the name, the type line, a key fact (its label and value read as one line, «Spout» «160 mm») or an alt text, in English only (the Greek is not read), each compared as runs of letters and of digits after folding compatibility forms (NFKC), removing invisible format characters and setting letter case aside, the withheld feature's runs side by side and in order in the place's: «Spout: 160 mm», «Spout 160mm» and «SPOUT (160 mm)» print «spout 160 mm», «Spout 160 mm» does not print «60 mm», and the same words in another order («160 mm spout») are not caught: Fima Slide's spouts, printed 160 mm in the price list and 150 mm in the magazine; the note goes to the product's `unknown`), `slug`, `card`, `leaveOut` (labels), `code` (`{ "leaveOut": <reason> }` for a printed code the collector read short or wrong: not shown, and the reason goes to the product's `unknown`; or `{ "confirmed": { "code", "document", "page", "date" } }` for a code the owner confirmed against the printed sheet, S-05: `document` is one of the product's printed files, `date` the confirmation's, YYYY-MM-DD; the code is shown in place of the collected one and the confirmation is one of the record's sources), `unknown`, `flags`; `leaveOut`, `[{ product, note }]`: a collected product the record leaves out whole by the editor's decision (Fima Slide's F5081/5N, on the owner's word of 2026-12-05), by its printed code or name, with the note saying why, which goes to the collection's `unknown` (`scripts/lib/digest/left-out-products.ts`): the digest drops it before the record is made, so that no product record, picture, card, list or count holds it, and a rerun removes the record and pictures it wrote before; `collected.json` keeps it as printed, and a product leaves the record by no other key. Refused: a name no collected product of the record has; a code or name that more than one product prints (a name two products print, a name that is another product's code): name the product by a code or name that only it prints; the same product named twice (by its code and by its name too); every product left out; a left-out product whose code (else its name) a kept product prints as its own code or name, whose mentions could not be told from the kept one's; a note that holds no letter or digit (empty, «-», a zero-width space); a left-out product that the sidecar still names (its own `items` entry, a `related` list, a caption's `shows`, a `finishGroups.withheld` entry, a product table's `products`, a picture's `shows.name`, or any value holding one of its own pictures, a file that no product the record keeps, no option and no collection picture lists; the message says where a kept product prints the same key); and one that anything the digest writes still names but its note: its code (else its name) as a whole code, no letter, digit, slash or hyphen of a longer code beside it («F5811» is not named by «F5811/5»), its address, or its own pictures, in a shown product's text or part sold separately, a related list, a caption, the copy, a note or a picture to write. The address checked is the one the digest gives a product without an `items` entry (the collection's slug, or `products.slugPrefix`, a hyphen, and its code, else its name, as an address), and none where a kept product has that address (Zebis's «SMILE 100Ε», whose own address came from its `items` slug, which goes with the product); a kept product's printed code or name that holds the mark («RV 900 S», «Rivo basin with shelf» beside «RV 900», «Rivo basin») is read as no mention of it. Not caught: the code in another case («rv 900») or with a letter after it («RV 900CR», Fima's «F5081/5NCS»), the maker's page address of the product, and its name where it has a code; `documentTitles`, a file's collected title that carries the collector's remark and the part of it the file is offered under; `technical`, each product's own technical table, from the rows its entry prints under `technical` (a tap's flow rate at each pressure, read from its technical sheet: Zucchetti Veloce), in the form and by the rules of the collection's `technical` above (columns, source line, `fixes`, `leaveOut`, `blanks`, `unreadNorms`), each entry of the last four naming the products whose sheets it is for (`products`, by printed code, else name), each product's rows on their own, a product that prints none, or whose rows are all left out, showing none, and the document and pages its rows cite («ZVE546.pdf#page=5»), with the document's address, joining the product's sources; `features: true`, each product's printed features (the attributes its page prints, «Water Saving», «Low lead»: Veloce), each once, shown as its features with the glossary's Greek, but one whose words its summary already prints, whole and case aside. Without either, the printed table or features stop the digest until `leftOut` names them; with either, a sidecar that asks for what no product prints is refused; `finishGroups`, `{ headings, withheld }`, where each product's page prints its finishes in groups (`products[].finishGroups`: Ceramica Cielo's «Ceramic washbasin finishes», «Laquered cabinet finishes», «Wooden cabinet finishes», one colour printed in two of them): each printed heading with its Greek (`el`) and an `id`; the record lists each finish once in every group that prints it, in the printed order, its id the group's before its own and its group the heading as printed, so that the product sheet shows one option group per printed group (`scripts/lib/digest/finish-groups.ts`); `withheld`, `[{ product, heading, finish, note }]`, a finish kept off one group while the maker's sources disagree (a page and its technical sheet), the note to the product's `unknown`. A printed heading with no entry, an entry no product prints, one id for two headings, a group naming a finish the product does not list, or a finish printed in no group is refused; without it, the printed groups stop the digest until `leftOut` names them; `finishSwatches`, `[{ finish, image, proof }]`: the picture of a product finish that is no option of the collection (a finish some products print and the collection's list does not, shown by a picture of its own), by its printed name, an image `collected.json` lists: every product finish of that name takes it as its swatch, and it is written once, in the collection's folder (`scripts/lib/digest/finish-swatches.ts`); a finish no product prints, one the collection lists (it takes `optionImages`), a finish named twice or with white space at its ends, an image `collected.json` does not list, or any entry while the collection's own options are withheld (`withheldLists`) is refused; `separate: true`, each product's printed parts sold separately or required (`products[].separate`), each once, shown as its `scope.separate` with the glossary's Greek, but one whose words its summary already prints; a sidecar that asks for it where no product prints a part is refused, and without it the printed parts stop the digest until `leftOut` names them; `separateGroups`, by the printed part that heads each group (the block's sentence, Fima Slide's «To have a different handle order separately article F1420_ _»), `{ id, el, articles: [{ part, name, code, picture?: { image, proof } }] }`: parts sold separately that are articles a visitor picks, as lists of their own (Slide's handles and rosettes, the owner's word of 2026-12-05): the group's id, the heading's Greek, and its articles, each by its part's printed text, the name and the code that text prints, and the picture its own page names, an image `collected.json` lists, with the proof. On a product that prints the heading and one of its articles at least, each article is an option after the product's own finishes, which do not change: its id the group's before its name's, its name with the glossary's Greek (a name that is its code stays the code, with no note), its code as its note, its picture as its swatch (written once, in the collection's folder), `status` `documented`, its group the heading's Greek and the heading as the product prints it, and `separate: true`, an article sold separately, which cards, counts, the finish filter and the search do not read; the heading and the articles leave the product's `scope.separate`, so that the page states each once (a product left with no other part has no such list), and a product that prints the heading and no article keeps the heading among its parts and gets no group (`scripts/lib/digest/separate-groups.ts`). With `separate: true`. Refused: a heading no product prints, or named twice (white space aside); two groups with one id or one Greek; an article no product prints, named twice, whose code another article has, that heads a group, whose name or code its part does not print, or whose picture `collected.json` does not list, or ties to another article or to none (the code its entry names in `option`, which `leftOut` accounts for: Fima's option pictures); a product that prints an article without its group's heading; an article named as one of the product's finishes, or a group labelled as the product's own finishes (a group holds articles or finishes, not both); two options of a product with one id; another part of the product that names an article's code it shows (a code with a slash or hyphen after it is another code: «RH 10 LS/2»), a shown feature that is the very line of one of its parts, a group's too, and a summary that states the heading or an article of a group it shows (the page would state it twice: give the product another summary, as its type line) |
| `products.cardFacts` | the family's fields whose key facts each product's card states, because they tell the record's products apart (`["finishThickness", "millSpacing"]`, 4Design's Arch): each product's card facts are its key facts on those fields, «label: value» in both languages, in the key facts' order, in the system's facts line under the card's type line; a product that states none of them has none. A field the family lacks, one no product states, or one every product states alike is refused |
| `leftOut` | each printed field of `collected.json` the record does not show, by path (`"collection.year"`, `"products[].versions"`), with the reason |
| `enquiry`, `unknown`, `flags` | the request types; sentences on what the source does not give; conflicts that change what a visitor reads (a flagged record is not published) |
| `notes` | for the next person: how a value was read or why a photograph was left out; never written to the record |

An example, shortened from `KRONOS/KORE/data/site.json`:

```json
{
  "slug": "kronos-kore",
  "category": "tiles",
  "sub": "bricklane",
  "copy": { "summary": { "el": "Ολόσωμο γρες …", "en": "Full-body stoneware …" }, "intro": { "el": "…", "en": "…" }, "source": "KoreMore.pdf, PDF pages 4, 5 and 7", "greek": "translated" },
  "facts": [{ "el": "6 χρώματα", "en": "6 colours" }],
  "glossary": { "glossy glaze": "γυαλιστερό σμάλτο" },
  "surfaces": [
    { "name": "natural finish", "id": "natural", "label": "Natural finish", "codeKey": "{colour}" },
    { "name": "GROOVE", "id": "groove", "codeKey": "{colour} Groove" }
  ],
  "optionImages": [{ "option": "Kaolin", "image": "images/kore-p8-2.jpeg", "surfaces": ["natural finish", "GROOVE"], "proof": "PDF page 8: …" }],
  "applications": [{ "from": "FLOOR (caption)", "as": ["floor"] }],
  "roles": { "FLOOR": "floor" },
  "media": { "card": { "file": "images/kore-p2-1.jpeg", "alt": { "el": "…", "en": "…" } }, "hero": { "file": "images/kore-p4-1.jpeg", "alt": { "el": "…", "en": "…" } } },
  "enquiry": ["samples", "info"],
  "unknown": ["Designer and year are not printed: …"]
}
```

**What the record gets from the facts.** The name; the options, named as printed, each with the image the sidecar proves
and its printed code as a note; the surfaces with the thicknesses their rows print; one size row per surface with the
printed size, the thickness in mm and the code of each option in that surface (only codes the table prints: a combination
the source does not code is not written); the material images the sidecar proves; the thicknesses; a «Μέγεθος» key fact;
the decors printed without codes as one printed line each (names, shared size line, real size, colours, surface); the
decors printed with codes as products of the collection (one per family, a finish per row named by the collection's colour
the row prints, or by the variant it prints where the sidecar gives the family `variants`, its code in the one size row,
its photograph the row's own; a size whose rows print no thickness keeps it `null`, unknown, «[PLACEHOLDER]» in review,
which keeps the product from being published, and the product's `unknown` says so); the technical table, in the sidecar's
columns, one row per printed label with its norm (`""` where it prints none, `null` where `unreadNorms` names it), equal
values spanning the columns, the words its cells and headings print
(«Value required», «and», «Matt», «su rete / on net», «prof.» …) in Greek on the Greek page through the site's one word list,
`scripts/lib/digest/words.ts`, the one list the sizes use too (figures, units, classes, codes, norms and names as printed; each word with where
it is printed; the record's `unknown` names the words translated); the designer; the sources (the
document, the pages read, the date; the web page); each chosen photograph fitted inside 1600 px under its own file name in
`public/media/<brand>/<collection>/` (a product's in `public/media/<brand>/<product>/`), its «Στη φωτογραφία» rows its
printed caption, its rights its brand file's (`cleared`, naming the statement, where the brand file states it; else
`review`); each picture once: one that several records show, or that two collected files hold to the pixel (their
decoded pixels as shown and their colour profile, whatever else their metadata holds), is written
once, in the folder those records share, else in the collection's, and every record names that file (RD-14,
`scripts/lib/digest/share.ts`: the paths change, the pictures and their sizes do not); for a product
family, one product record per collected product (type, description and file titles through the glossary; each labelled
spec on its family's field, in the family's order; a spec printed without a label is left out and named in `unknown`;
translated Greek marked in `unknown` for the owner's review; its own technical table and its printed features, where the sidecar's `products.technical` and `products.features` show them, `scripts/lib/digest/product-extras.ts`).

**The command.** `npm run digest -- scraping/<BRAND>/<COLLECTION>`, then `npm run media:manifest` and
`npm run content:check`, on a checkout that holds every picture of the list (`npm run media:pull`). Everything is read,
mapped and checked against the site's schemas, and every picture against `collected.json`, before anything is written;
the collection record is rewritten, the brand record written only if it does not exist yet. A rerun writes the same files
and removes the pictures and product records of this collection that it no longer produces, and a product's picture
folder it leaves empty. Two different pictures that would be written under one name are refused: give one of the
collected files another name.

**What it refuses**, naming the file and the field: a value of the wrong form in any of the three files; a category, sub or
slug the site does not have; a code whose label names no option × surface (check `codeKey`); a thickness not printed in
mm (no unit is converted); a size row without a thickness; an option image for an option or file that does not exist, or
that contradicts the collector's swatch; a swatch `collected.json` ties to an option with no proof and not in `untied`;
a collected surface (but one only decors print) or application with no sidecar entry, or an entry with no collected
counterpart; a printed English string with no Greek in the glossary; an introduction of more than two sentences; prestige
wording («premium», «πολυτελ…», «exclusive»), in the sidecar's copy or in a printed description shown as a summary; a
measure in the copy that `collected.json` does not print; a caption role with no system role, or a caption with no role
not marked `caption: "none"`; a correction whose `printed` text is not in the caption or whose `use` is not printed
elsewhere; an absolute path outside the collection folder, an image path not in `collected.json`, or a file whose pixel
size differs from it; a technical table with no `technical` in the sidecar, a row no column takes, two values for one
cell, a technical correction the sources do not print; a decor printed with codes without `decorProducts`, a decor row
that names no colour of the collection (nor a variant its family is given) as whole words, or prints no code, two rows of
a family that land on one finish (one colour or variant in one surface, printed twice or in two sizes), a variant no row
of its family that the record shows prints, or a family in `variants` that no decor row prints, or whose every row is
withheld; a product's printed label with no entry in `products.specs`, or one sent to a field its family does not have,
or two values under one label; a `products.technical` or `products.features` that no product prints (where
`collected.json` holds no products too), an entry of `products.technical` that names a product printing no table, and a
row of a product's table that cites a document the product does not hold; a product type or summary the source
does not print; a `products.leaveOut` entry that names no collected product, a product named twice, every product left
out, or a left-out product that the sidecar or the records still name; a `products.separateGroups` group or article the
products do not print as given, an article's picture `collected.json` ties to another article or to none, or one that
would put an article among a product's finishes or state it twice on its page; and a printed field of `collected.json` the
record does not show that `leftOut` does not name (or an entry of `leftOut` that names nothing printed).

**Adding a collection**

1. Collect it: the addresses in `<COLLECTION>.txt`; what the pages and the maker's documents print, as printed, in
   `data/collected.json` beside the list, with the images and documents (git-ignored). Collect politely: honour
   robots.txt, wait between requests to one site, fetch each file once. Read the data sheets too, and compare what two
   sources print about the same fact: a conflict goes to the sidecar's `flags` (or `withheld`), never into a choice.
2. Read the collector's `notes` and the source pages it names; decide what is printed and what is not.
3. If the brand folder has no `brand.json`, write it.
4. Write `data/site.json`: slug, category and sub, the copy (English selected from the source, Greek translated), the
   options' mode and any `optionsGroup`, the surfaces with their code keys, the uses, the photographs with their alt text,
   the request types, and `unknown` for what the source does not give.
5. Tie an image to an option only with proof (where the source prints the name against the image); record the proof.
6. Have every picture of the list in `public/media/` before the digest: the steps after it compare the list with the
   disk, and refuse a list without a file the records name. A checkout that lacks them (a fresh clone, another computer,
   a cloud session) fetches them from the picture store with `npm run media:pull -- --base=<the store's address>` (or
   with `MEDIA_BASE_URL` set); `npm run media:pull -- --dry-run` says what is missing.
7. `npm run digest -- scraping/<BRAND>/<COLLECTION>`; fix the sidecar until it stops refusing.
8. `npm run media:manifest`, which writes the picture list again from `public/media/` with the pictures the digest wrote
   (and without those it removed); then `npm run content:check`, which holds the records to the list and the list to
   `public/media/`; then look at `/collections/<slug>` at 390 and 1440 px.
9. Upload the pictures to the picture store: double-click `upload-images.bat` (it reads the store's token from a file
   outside the repository, shows what it would upload and what that would use of the Vercel account's month, and uploads
   only after you type UPLOAD and say which plan the account is on), or run `npm run media:upload` (a dry run) and then
   `npm run media:upload -- --apply --plan=<hobby or pro>`, with `BLOB_READ_WRITE_TOKEN` set. A Hobby account includes
   2,000 advanced and 10,000 simple operations a month and 1 GB of storage, and Vercel blocks the store for 30 days past
   them, so a run that would go past them is refused unless `--plan=pro` says the account is on Pro. It uploads only
   what the store lacks, reads every upload back, never deletes, and says what failed or differs; run it again until it
   ends with no failure. Its report is in `.media-upload/`.
10. Commit the sidecars, `collected.json`, the list file, the records and the picture list
    (`generated/media-manifest.json`), together; never `raw/`, `images/`, `documents/` or `public/media/`. A site built
    with `MEDIA_BASE_URL` shows a picture only once it is in the store: upload before you push.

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
