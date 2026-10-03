# Catalogue model

How the catalogue is organised, what each product family shows and which component carries it. The sitemap stays as approved on afoideli.gr; anything that would change it is listed as a proposal in the Decision register.

## Five levels

| Level | What it is | Example in this system | Shown by |
| --- | --- | --- | --- |
| Category (product type) | The approved sitemap entry and its sub-categories | Πλακάκια › Όψη πέτρας; Είδη υγιεινής › Νιπτήρες | `SiteHeader`, `CategoryTabs` |
| Brand | The manufacturer | Kronos, Florim | `type-brand-label` on every card and page |
| Collection or programme | A named range sold under one name | Pierre Vive, SensiTerre, Kover Bathroom, Kover Kitchen Outdoor | `CollectionCard`, collection page |
| Model | An individual product, decor or piece | Dave Cabinet Highline, Vestige, Mosaico 3×3 | `ModelCard`, model page |
| Variant or configuration | The exact choice inside a model or collection | Loire · Noble · 120×280 cm · 6 mm (PV001); a finish; a three-unit composition | `Swatch`, `RangeExplorer`, `FormatMatrix`, `CompositionModule` |

- Give every collection and model one canonical page. Category, brand, search and editorial routes all link to that same page; filters never create a second copy.
- Collection-first (Brands → Kronos → Pierre Vive) and type-first (Πλακάκια → Όψη πέτρας → Pierre Vive) discovery end on the same URL, and a decor reached from either route opens the same model page.
- Keep variants inside their parent. A colour, size or finish is never its own card in a category listing.

## Category rules

The eleven categories and their order are retained from afoideli.gr: Πλακάκια, Είδη υγιεινής, Μπαταρίες, Έπιπλα μπάνιου, Καθρέπτες, Καμπίνες, Wellness, Καλοριφέρ, Σκίαστρα, Κουζίνες, Παρκέ. Tile sub-categories by look are retained, with Greek labels proposed («Όψη πέτρας» for «Stone Look»). Baths stay inside Είδη υγιεινής (Μπανιέρες). Faucet sub-categories stay as they are on the live site (by brand, plus Κουζίνα, Showers and Εξωτερικές ντουζιέρες).

| Family | Listing card | Detail page modules | Facets that may apply |
| --- | --- | --- | --- |
| Tiles and surfaces | `CollectionCard` 4:5, context or material image; colour strip; facts such as «4 χρώματα · 3 επιφάνειες · 6 / 9 / 20 mm» | Intro and facts · `RangeExplorer` in the first viewport · `FormatMatrix` · decors as `ModelCard` · one `EditorialSplit` · `SpecTable` · `Downloads` · samples enquiry | Brand, look, use (floor, wall, outdoor, pool, worktop), format group (slab, tile, small, brick), thickness |
| Bath ceramics | `ModelCard` 1:1, isolated product contained; first fact is the installation («Επιτοίχιος», «Επικαθήμενος», «Επιδαπέδιος») | `Gallery` · `InfoPanel` with documented finishes · `SetScope` · `SpecTable` with W × D × H where documented · `Downloads` · contextual enquiry | Installation (the live sub-categories), brand, finish |
| Faucets | `ModelCard`: function and installation first («Αναμικτήρας νιπτήρα επιτοίχιος»), model code where supplied, number of finishes; «+ εντοιχιζόμενο σώμα» when the source says one is needed | `InfoPanel` with finishes as named options (swatches only from the manufacturer's finish images) · `SetScope` is required: visible part, concealed body, drain · `Downloads` as separate rows: technical sheet, installation manual, 2D, 3D | Function, installation, brand, finish |
| Wooden floors | `CollectionCard` for a range; facts: species or look, pattern, plank size | Range by pattern (plank, herringbone, chevron) × dimension (width × length × thickness) in `FormatMatrix` · construction (engineered or solid, wear layer) · finish (oiled, varnished) · installation (glued, floating) · `Downloads` · samples enquiry | Species or look, pattern, construction, finish |
| Kitchens | `CollectionCard` for a programme, never a SKU grid | `CompositionModule`: programme, the photographed composition, units with documented widths, height · depth, structure, fronts or cladding, what it can integrate · project enquiry | None needed at current catalogue size (19 entries) |
| Other families (furniture, mirrors, enclosures, wellness, radiators, shading) | `ModelCard` for single objects, `CollectionCard` for programmes | Only the modules their data supports | Only fields present across the set |

Rows for wooden floors describe the rules only: no parquet source document was supplied, so no parquet proof page was built.

## Facets

- Offer a facet only when the current set has at least two values for it and the data holds that field for most items. A field that exists does not make a facet.
- Combine options with OR inside a facet and AND across facets. Recount each option against the other active facets; disable options that would return nothing, but keep them visible.
- Show one result count for the set («5 συλλογές»), the active chips, «Καθαρισμός φίλτρων» and an empty state that offers a human route.
- Sort by «Προτεινόμενα» or «Αλφαβητικά (Α–Ω)». There is no price or popularity sort: the site has neither prices nor ranking data.
- Never import manufacturer-only filters: designer, «new», proprietary technologies, sustainability programmes.

## Availability and documented options

| State | Meaning | Treatment |
| --- | --- | --- |
| Documented | A source document lists this exact option | Normal swatch or row |
| Confirmed unavailable | The source states the combination does not exist | Diagonal stroke, dimmed, note «Όχι σε 120×120», `aria-disabled` |
| Unknown | The source is silent | Dashed outline, plus icon, note «Κατόπιν ερωτήματος»; selectable, and it becomes a question in the enquiry |

Never write «εξαντλημένο» or a delivery time unless the business confirms it for that product.

## Data and presentation

- Keep product content in data (the future catalogue post types, here `data/catalogue-demo.json`) and render it with the templates. Copy written for one page belongs to its record, not to a template.
- Every record names its sources. Facts the sources don't give stay out of the visitor view and go to the content register.
