# Afoi Deli website

The website of Afoi Deli Floor + Bath, an Athens distributor of tiles, bathroom fittings and kitchens with showrooms in
Peristeri and Kolonaki. It is a catalogue-and-enquiry site in Greek and English: brands, collections and products with
their technical data and downloads, the two showrooms, and enquiry forms that send an email to the shop. There are no
prices, no cart and no stock. A visitor browses by category, brand or room, keeps a list of what they like, and asks for
information, samples, a project's selections or a showroom visit. The site is built and browsable, in review, and not
launched: its content records exist, but none is published yet.

This page has two parts. The first shows what is being built and how it hangs together, for anyone. The second is for
the developer who works on it: how to run it, where things are, and what will surprise you.

## Contents

- [Part 1: What we are building](#part-1-what-we-are-building)
  - [At a glance](#at-a-glance)
  - [What it looks like](#what-it-looks-like)
  - [Scope](#scope)
  - [Aesthetic direction](#aesthetic-direction)
  - [Site map](#site-map)
  - [The catalogue](#the-catalogue)
  - [Architecture](#architecture):
    [the whole system](#the-whole-system),
    [a request's life](#a-requests-life),
    [the layers of the code](#the-layers-of-the-code),
    [the content model](#the-content-model),
    [statuses and stages](#statuses-and-stages),
    [security, languages, search, enquiries and production](#security-languages-search-enquiries-and-production)
  - [Where the catalogue comes from](#where-the-catalogue-comes-from)
  - [Workflows](#workflows):
    [adding a collection](#adding-a-collection),
    [a change proposed by an agent](#a-change-proposed-by-an-agent),
    [an enquiry, from form to inbox](#an-enquiry-from-form-to-inbox),
    [a code change, from test to merge](#a-code-change-from-test-to-merge),
    [how a decision is made](#how-a-decision-is-made)
  - [Methods](#methods)
- [Part 2: Working on it](#part-2-working-on-it)
  - [Stack](#stack)
  - [Run it](#run-it)
  - [Commands](#commands)
  - [Map of the repository](#map-of-the-repository)
  - [How a page is built](#how-a-page-is-built)
  - [Where do I change…](#where-do-i-change)
  - [Things that will surprise you](#things-that-will-surprise-you)
  - [What is not finished](#what-is-not-finished)
  - [Working agreements](#working-agreements)
  - [History](#history)

## Part 1: What we are building

### At a glance

| Topic | In short |
| --- | --- |
| **What it is** | A catalogue of the makers the business carries, with each collection's and product's technical data and files, the two showrooms, and enquiry forms that send one email to the shop. |
| **Stage** | Built and browsable in both languages; in review, not launched. All 1,247 records have the status `review`; none is `published`. |
| **Languages** | Greek at the root, English under `/en`. Every text exists in both. |
| **What a visitor does** | Browses by category, by space (bathroom, kitchen, floors and walls, outdoors), by brand or by collection; searches; keeps a list; asks for information, samples, help with a project or a showroom visit. |
| **What it does not do** | No prices, no cart, no stock, no delivery times, no discounts, no ratings. Nothing a visitor sends is kept on the server: an enquiry is one email. |
| **The catalogue** | 22 brands, 180 collections and 1,043 products, filed in 14 categories; 2 showrooms. |
| **Pages** | 2,558 pages, 1,279 in each language, as the site check (`npm run verify`) crawls a build. |
| **Tests** | 6,484 unit tests in 453 files, 29 browser test files (Playwright), and the crawl of the build. |
| **Stack** | Next.js 16 (App Router), React 19 and TypeScript; next-intl; Zod; plain CSS; the content as JSON files, with no database and no CMS; eight runtime dependencies. |
| **Where it will run** | On the owner's own server, behind a site password first and open on launch day. Today it runs on his computer; the server is not set up yet. |

### What it looks like

Screens of a production build of this repository, in Greek, at the review stage.

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/readme/home.webp" width="100%" alt="Home on a wide screen: the header over a photograph of terracotta blocks that fills the window, the five product worlds named in large type, Πλακάκια, Είδη υγιεινής, Μπαταρίες, Κουζίνες and Wellness, and two text links.">
      <br>Home: five product worlds over a photograph that fills the window.
    </td>
    <td width="50%" valign="top">
      <img src="docs/images/readme/collection-tile.webp" width="100%" alt="The page of Kronos Kore, a tile collection: the breadcrumb, the maker's photograph of Kore's colours laid one above another, then the brand line, the name Kore and the introduction.">
      <br>A tile collection, Kronos Kore: the maker's photograph opens the page.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/images/readme/product-sheet.webp" width="100%" alt="The product sheet of Fantini Nostromo 5002E904WF, a basin mixer: the title row, the mixer photographed on a stone ground, its facts beside it, the request and save links, and its finishes with their codes.">
      <br>A product sheet, Fantini Nostromo 5002E904WF: facts, one request, the finishes and their codes.
    </td>
    <td width="50%" valign="top" align="center">
      <img src="docs/images/readme/phone-menu.webp" width="180" alt="The menu open on a phone: the search field, the link to all products, and the fourteen categories, each opening in place.">
      <br>On a phone: the menu, with the search field and the fourteen categories.
    </td>
  </tr>
</table>

### Scope

**Built**, in Greek and in English, 1,279 pages each:

- **Home**: the opener with five product worlds, the categories by kind and by space, the company band with its line of
  brands, the services, the two showrooms.
- **The catalogue**: 14 category pages and the 14 sub-category pages that hold something; 4 spaces; the Collections
  index and 180 collection pages, each in the layout of its product family; 1,034 product sheets; the Brands index and 22
  brand pages. Two configurators stand inside their collection pages: Ceramica Cielo Itaca and Zucchetti Octo X.
- **Visiting and asking**: the Showrooms index and a page for each showroom; Contact, with four kinds of request
  (information, samples, a project, a showroom visit); the request band on every collection and product page; the
  saved list, kept in the visitor's browser and attached to a request on Contact; the search, from the header and the
  menu, with a results page; Credits.
- **Behind the pages**: the agent API through which an agent drafts catalogue changes for the owner to publish; the
  site password, asked by the browser's own prompt or on the site's own password page; the health address for an
  uptime check; robots and the sitemap; error and Not found pages in both languages.
- **For review only**: three demonstration products from the first design package (Highline, Backwall and Flow), and the
  component gallery at `/ds-preview`. Neither is served at the production stage.

**Deferred**, none of it linked from any page: The Material Atelier; the `/products` index and the Moodboard; paging of
long listings; a WordPress adapter (the agent API took its place). **Waiting for the owner**: the About page (his text
and photographs) and the Privacy page (its route and links exist; it shows once his notice does).

**What launch still needs.** [`docs/launch-list.md`](docs/launch-list.md) holds 113 items: 57 done, 8 replaced and 48
open, of which 27 block launch.

- **From the owner (9)**: the texts still marked `[PLACEHOLDER]`, approval of Home's draft copy and a review of the
  translated Greek; the company's and the showrooms' facts; where the Home and showroom photographs come from; the mail
  account and the receiving address; the privacy notice; the server, domain and current-site facts; the tracking ids.
- **To build (12)**: clearing what stops the records from being published, then publishing them and rewriting Credits;
  facts moved out of components into content; share tags and images; redirects from the current site's addresses;
  structured data; the privacy page and the company's identification; the consent banner with tracking; the deployment
  kit; saving each approved change to the private repository; the remaining accessibility fixes, and the manual passes
  in other browsers and with a screen reader.
- **Hosting (6)**: the server, HTTPS and rate limits at a reverse proxy, the environment and keys, backups, a speed
  measurement, and proofs on a staging server.

### Aesthetic direction

Editorial and image-led, in the spirit of Mutina, Cedit, Quadrodesign and Sant'Agostino: photographs lead and text is
short. One quiet system: ink, paper and warm stone; one typeface, Manrope; square corners; hairlines for dividers.
Colour comes from the products' photographs, not from the interface. The look is the Floor + Bath design with the first
design system's components drawn in it, and the stylesheets in `styles/` are its only source
([`docs/styling.md`](docs/styling.md); the full rules are [`CLAUDE.md`, section 3](CLAUDE.md#3-design-rules)).

**The palette.** Every colour is a custom property in [`styles/tokens.css`](styles/tokens.css), the one file that may
hold a colour value. The sheets read either the palette or the roles built on it.

| Token | Tone | What it is for |
| --- | --- | --- |
| `--paper` | warm off-white | the page's ground (`--color-surface-page`) |
| `--paper2` | a lighter paper | quiet bands, overlays, drawers, and the request band (`--color-surface-subtle`) |
| `--ink` | warm near-black | text a visitor must read, rules, the primary action, selection, the focus ring, the footer (`--color-text-primary`, `--footer-bg`) |
| `--muted`, `--muted-on-reference` | two dark warm greys | secondary text: brand labels, meta, captions (`--color-text-secondary` reads the second); both darkened from the design's own grey so that small text passes WCAG AA on paper |
| `--line` | ink at 23% | hairlines: dividers and table rows (`--color-border-subtle`) |
| `--img-contain-bg` | warm stone | the ground of isolated products, swatches and empty frames (`--color-surface-sunken`, `--card-media-bg`) |
| `--img-placeholder` | a deeper stone | the frame behind a photograph while it loads |
| `--base-stone-100` to `--base-stone-700` | four stones | control borders (`--color-border-control`), the label of a disabled control, the dots of an empty frame |
| `--base-red-700`, `--base-teal-700` | brick red, deep teal | errors and confirmations, each drawn with an icon and words (`--color-feedback-*`) |
| `--site-color-surface-request` | clay | meant for the request areas; it is defined, but a later rule draws the request band in `--paper2`, so no page shows it today |

The shades over Home's photographs and the tones on the ink footer are tokens too (`--site-fb-*`, `--line-on-ink`,
`--muted-on-ink`).

**Type.** Manrope only, self-hosted in five weights from 300 to 700 (`app/fonts.ts`).

- Running text is 15px at line height 1.55 (`--text-base`, `--leading-body`); `--layout-measure` (68ch) is the
  longest line of it.
- Headings are large and tight, with negative tracking, mostly in medium or semibold. Their sizes grow with the window
  between a floor and a ceiling: `--t-page` 62 to 132px, `--t-display` 52 to 110px, `--t-section` 39 to 70px,
  `--t-card` 21 to 31px, `--t-lead` 15 to 18px.
- Kickers, labels and text buttons are small, uppercase and tracked (`--kicker-size` 10px, `--label-size` 11px). A text
  button stands over a rule; one mark, `--fb-go-mark`, says "leads elsewhere", and «+» marks what opens in place.
- Set the type with the classes of `styles/base.css` (`type-h1`, `type-body`, `type-caption` and the rest) or the type
  tokens, never with a new literal size.

**Rhythm and frames.**

- The page's rhythm grows with the window: `--s-section` (68 to 124px) between sections, `--s-hero` (58 to 108px) under
  an opener, `--s-block` (30 to 64px) between blocks, `--s-row` (17 to 29px) between rows. The side margin is `--g`
  (18 to 50px) and the widest column `--max` (1,560px).
- The shell and the templates change at window widths (phones to 760px, the collapsed menu to 1050px, wide layouts from
  1051px); the components of `components/ui` change at their page's width, 600px and 1024px. `components/site/widths.ts`
  holds every width, and a test holds the sheets to it.
- Pictures stand in fixed frames (`--aspect-*`): collection cards 4:5, product cards 1:1, the gallery 4:5, editorial
  3:2, wide 21:9, swatches 1:1.

**Motion.** Motion confirms a change of state: hover and focus colour in 120ms (`--duration-fast`), popovers and
accordions in 200ms, drawers in 320ms, and a slow zoom of a photograph under the pointer. Nothing moves by itself but
Home's line of brands, which pauses under the pointer, on focus and by its button. No parallax, no autoplay, no reveal
on scroll.

**Imagery.** A room photograph covers its frame, on a chosen focal point. An isolated product or a drawing is contained
on the stone ground and never cropped. Colours are shown with the maker's own material images, never a painted square.
A missing image shows a dot grid labelled «Εικόνα σε αναμονή» ("Image pending"), never a stock photograph. Text over a
photograph stands on a solid band, except on Home's opener and tiles, where a shade lies under it. A caption says what
the photograph shows, by role, and alt text describes the scene and names the product.

**The rules that protect it.**

- **Greek capitals carry no accents.** Uppercase labels rely on `lang="el"`, under which the browser drops them, as
  Greek typography does.
- **Focus** is a 2px ring at a 2px offset on every interactive element: ink on paper, paper on ink and over photographs.
- **Reduced motion**: under `prefers-reduced-motion: reduce`, every duration is zero.
- **Contrast**: text and control borders meet WCAG 2.2 AA on their grounds; `tokens.css` records the measured ratios
  beside the values chosen for it.
- **Square geometry**: `--radius-none` and `--radius-xs` are both zero; one shadow, `--shadow-overlay`, for what floats.
- **Guards**: `npm run verify` fails on a colour or font family written outside `tokens.css`; unit tests fail on a width
  that `widths.ts` does not name, on a new literal type value, and on an animation without its keyframes.

### Site map

How a visitor moves between the pages. Every page carries the header (the wordmark, the search, the saved list, the
menu) and the footer (the categories, the collections and brands, the two showrooms, contact, Credits, and the
language switch «EL» / «EN»).

```mermaid
flowchart LR
  home["Home"]
  header["Header"]
  cat["Category"]
  space["Space"]
  colls["Collections"]
  brands["Brands"]
  rooms["Showrooms"]
  search["Search"]
  list["Saved list"]
  sub["Sub-category"]
  brand["Brand"]
  room["Showroom"]
  coll["Collection"]
  prod["Product"]
  contact["Contact"]
  mail["Email to the shop"]

  home --> cat
  home --> space
  home --> colls
  home --> brands
  home --> rooms
  header --> search
  header --> list
  cat --> sub
  brands --> brand
  rooms --> room
  cat --> coll
  sub --> coll
  space --> coll
  colls --> coll
  brand --> coll
  search --> coll
  coll --> prod
  search --> prod
  room --> contact
  list --> contact
  coll --> mail
  prod --> mail
  contact --> mail
```

A category page lists its collections as cards; taps, sanitary ware and bathroom furniture list their products instead,
with filters. A category that holds nothing yet offers a request about it. Every collection and product page ends with a
request band; a product sheet leads back to its collection and on to related products. Every address exists in both
languages, with the same slug:

| Page | Greek | English |
| --- | --- | --- |
| Home | `/` | `/en` |
| Category | `/categories/<category>` | `/en/categories/<category>` |
| Sub-category (tiles, sanitary ware, natural materials) | `/categories/<category>/<sub>` | `/en/categories/<category>/<sub>` |
| Space: `bathroom`, `kitchen`, `floors-walls`, `outdoor` | `/spaces/<space>` | `/en/spaces/<space>` |
| Collections index, collection | `/collections`, `/collections/<slug>` | `/en/collections`, `/en/collections/<slug>` |
| Product sheet | `/products/<slug>` | `/en/products/<slug>` |
| Brands index, brand | `/brands`, `/brands/<slug>` | `/en/brands`, `/en/brands/<slug>` |
| Showrooms index, showroom: `peristeri`, `kolonaki` | `/showrooms`, `/showrooms/<slug>` | `/en/showrooms`, `/en/showrooms/<slug>` |
| Contact, with a request chosen | `/contact`, `/contact?type=…&showroom=…&category=…#enquiry` | `/en/contact`, `/en/contact?…` |
| Search results | `/search?q=…` | `/en/search?q=…` |
| Credits | `/credits` | `/en/credits` |
| Privacy: Not found until the owner's notice exists | `/privacy` | `/en/privacy` |
| The password page: Not found unless `SITE_PASSWORD` is set | `/login`, `/login?next=…` | `/en/login`, `/en/login?next=…` |
| A kitchen composition: redirects to its place on its collection page | `/kitchens/<slug>`, `/products/<slug>` | `/en/kitchens/<slug>`, `/en/products/<slug>` |
| The component gallery, at the review stage only | `/ds-preview`, `/ds-preview/<component>` | `/en/ds-preview`, `/en/ds-preview/<component>` |

Addresses that are not pages: `/healthz` (the health check, answered before the password), `/robots.txt`,
`/sitemap.xml`, `/search/index/<version>` (the search list, fetched on first use) and `/api/agent/v1/…` (the agent API).
`/el/…` redirects to the unprefixed address. Old addresses listed in `content/site/redirects.json` lead to their new
pages. `lib/content/routes.ts` builds the records' addresses and `components/pages/nav.ts` the site's own; no other file
should build one.

### The catalogue

22 brands, 180 collections and 1,043 products. Every figure below is counted from the records in `content/`.

| Category | Κατηγορία | Collection layout | Collections | Products |
| --- | --- | --- | ---: | ---: |
| Tiles | Πλακάκια | tile | 148 | 551 |
| Natural materials | Φυσικά υλικά | tile | 1 | 0 |
| Sanitary ware | Είδη υγιεινής | fittings | 4 | 47 |
| Taps | Μπαταρίες | fittings | 6 | 256 |
| Bathroom furniture | Έπιπλα μπάνιου | fittings | 5 | 43 |
| Mirrors | Καθρέπτες | fittings | 1 | 0 |
| Shower enclosures | Καμπίνες | standard | 0 | 0 |
| Wellness | Wellness | tile | 1 | 4 |
| Radiators | Καλοριφέρ | tile | 1 | 11 |
| Kitchens | Κουζίνες | kitchen | 1 | 9 |
| Parquet | Παρκέ | tile | 1 | 0 |
| Wall panels | Πάνελ τοίχου | tile | 7 | 88 |
| Sunbreaks | Σκίαστρα | tile | 1 | 1 |
| Accessories | Αξεσουάρ | fittings | 3 | 29 |
| **14 categories** | | | **180** | **1,039** |

The categories stand in the menu's order. A product is counted under its own category: four of Itaca's fittings name
none, which makes 1,043, and 50 of Zucchetti's taps and accessories belong to no collection. Twenty-eight collections
have no product records of their own; their pages show the range, sizes and codes the collection record holds. The 9
kitchen products are Poetica's compositions, which have no page of their own. The labels «Φυσικά υλικά» and «Πάνελ
τοίχου», and 14 of the 27 sub-category labels, await the owner's confirmation.

<details>
<summary>The 27 sub-categories, and what each holds</summary>

| Category | Sub-category | Υποκατηγορία | Collections | Products |
| --- | --- | --- | ---: | ---: |
| Tiles | Concrete look | Όψη τσιμέντου | 13 | |
| Tiles | Wood look | Όψη ξύλου | 5 | |
| Tiles | Stone look | Όψη πέτρας | 34 | |
| Tiles | Marble look | Όψη μαρμάρου | 13 | |
| Tiles | Metal look | Όψη μετάλλου | 4 | |
| Tiles | Terracotta look | Όψη terracotta | 4 | |
| Tiles | Terrazzo look | Όψη terrazzo | 2 | |
| Tiles | Wallpaper look | Όψη ταπετσαρίας | 0 | |
| Tiles | Artistic surfaces | Καλλιτεχνικές επιφάνειες | 2 | |
| Tiles | Bricklane | Bricklane | 1 | |
| Tiles | Decorative | Διακοσμητικά | 4 | |
| Tiles | Patterned | Μοτίβα | 1 | |
| Natural materials | Natural terrazzo | Φυσικό terrazzo | 1 | |
| Natural materials | Surfaces | Επιφάνειες | 0 | |
| Sanitary ware | Toilets and bidets | Λεκάνες – Μπιντέ | 0 | 17 |
| Sanitary ware | Washbasins | Νιπτήρες | 1 | 27 |
| Sanitary ware | Bathtubs | Μπανιέρες | 0 | 0 |
| Taps | Antonio Lupi | Antonio Lupi | 0 | |
| Taps | Fantini | Fantini | 1 | |
| Taps | Fima | Fima | 2 | |
| Taps | Quadro | Quadro | 0 | |
| Taps | Treemme | Treemme | 1 | |
| Taps | Zucchetti | Zucchetti | 2 | |
| Taps | Nicolazzi | Nicolazzi | 0 | |
| Taps | Kitchen | Κουζίνα | 0 | |
| Taps | Showers | Ντους | 0 | |
| Taps | Outdoor showers | Εξωτερικές ντουζιέρες | 0 | |

A collection names its own sub-category; a sanitary product is filed by the words of its type line. Only the
sub-categories of tiles, sanitary ware and natural materials have pages, and only while they hold something; an empty
one is hidden from the menu. Of the 148 tile collections, 65 name no look.
</details>

**Families and layouts.** A collection's page takes the layout of its record's category (`FAMILIES` in
[`components/templates/collection/model.ts`](components/templates/collection/model.ts)); no code names a slug or a
brand.

| Layout | Families | Collections | What leads the page |
| --- | --- | ---: | --- |
| tile | tiles, natural materials, wellness, radiators, parquet, wall panels, sunbreaks | 160 | The material. An opener photograph (natural materials open on their name), a sideways row of photographs, the options as 4:5 slabs on the range band (parquet: whole planks in the widest frame), then the products. |
| fittings | taps, sanitary ware, bathroom furniture, mirrors, accessories | 19 | The products. A head with the designer and the finishes, then product cells four across, grouped by use (taps) or by piece (sanitary ware), each group showing its first eight, then «Εμφάνιση όλων (n)». |
| kitchen | kitchens | 1 | The compositions, two across, then the door types and the words. Kitchens are made to measure, so nothing is picked on the page, and the action books a design appointment. |
| standard | any category without a family; today only shower enclosures, which holds nothing | 0 | The standard sections in one order: range, sizes, products, configurations, codes, configurator, editorial, documents. |

A family also decides what the options are called («Χρώματα» for tiles, natural materials, parquet and sunbreaks,
door types for kitchens, «Φινιρίσματα» for the rest) and which request the page's one action prefers: samples for
tiles, natural materials, parquet, sunbreaks and wall panels, a design appointment for kitchens, information for the
rest. A section shows only when the record has data for it.

**Brands with records.** The Brands index lists 25 makers: the owner's seventeen in his order, then the eight others that
have records. Three of the seventeen (Quadro, Nicolazzi, Ceràmica Ferrés) have no record yet and are written by name,
without a page.

| Brand | Collections, as the records name them | Products |
| --- | --- | ---: |
| 4Design | Arch, Bark, Deco laser, Geometric cover, Milled, Quadra, Wave | 88 |
| Antonio Lupi | Collage, Street | 0 |
| Ceramica Cielo | Ares, Enjoy, Ermes, Itaca, Teseo | 40 |
| Ceramica Flaminia | APP - APPLIGHT | 13 |
| Ceramica Sant'Agostino | Lunaris | 8 |
| Decor Walther | BROWNIE, CRYSTAL, STONE | 10 |
| Effe | Yoku | 4 |
| Euval | Matheria | 0 |
| Fantini | Nostromo | 42 |
| Fima | Slide, Snap | 88 |
| Florim | Araldica, Archeologie, Ardoise, Artifact, Atmosphères, Authentic Luxe, B&W_Marble, Biotech, Buildtech/2.0, Casual Life, Cement, Chimera, Color, Compatta, Coretech, Crayons, Cromatica, Earthtech, Easy Life, Eccentric Luxe, Elemental Stone, Essential Mood, Euridice, FLORIM skin, Flowtech, Formatech, Glam Luxe, Heritage Luxe, I Filati, I Marmi, Iconic Life, Industrial, La Roche, Les Origines, Maps, Marble, Match-Up, Matières, Matrice, Metal, Mystic Luxe, Natural Stone, Nature Mood, Neutra 6.0, Oaky Life, Onyx&More, Plimatech, Policroma, Rawtech, Rêves, Rilievi, Rinascenza, Rock Salt, Segnature, Sensi, SensiColore, SensiEtna, SensiTerre, SensiVenezia, Stone, Stone Life, Stones & More 2.0, Stontech/4.0, Storie, Tesori, Timeless, Tonalia, Trav3rse Life, Walks/1.0, Wooden Tile, Woodslate Life | 364 |
| Inda | Testadura | 21 |
| Kronos | Block, Carrière du Kronos, Crush, Essence, Giant, Kore, Le Reverse, Les Bois, Materia, Metallique, Nativa, Piasentina Stone, Pierre Vive, Prima Materia, Rocks, Talco, Terra Crea, Wood Side | 72 |
| Mutina | DIN, Emisferi, Faces & Figures | 9 |
| Original Parquet | Impregnati | 0 |
| Provenza | Fornace Provenza | 6 |
| Scavolini | Poetica | 9 |
| Treemme | Aurelia | 12 |
| Tubes | TERRE | 11 |
| WOW Design | 3D Bars, Abbey Stone, Alchemist, Aqua, Aquarelle, Bejmat, Bits, Casablanca, Casbah, Colour Notes, Cottage, Crafted, Cross Cut, Drops, Ensō, Faces, Fayenza, FEZ, Gea, Glow, Grace, Gradient, Halo, Icon, London Calling, Love Affairs, Marble, Melange, Mestizaje, Micare, Nagare, Nouvelle, Potters, Pottery, Pure, Raster, Rebels, Reef, Roots, Sabil, Skin, Solid, Stardust, Stripes, Sukabumi, Sweet Bars, Terre, Tesserae, Texiture, Trencadis, Twin Peaks, Twister, Vestige, Yōko, Zellige Hexa | 93 |
| Zebis | Smile | 20 |
| Zucchetti | Octo X, Veloce | 133 |
| **22 brands** | **180 collections** | **1,043** |

### Architecture

A Next.js application with no database. The catalogue is JSON files in `content/`, read through one data layer, and
every page is rendered when it is asked for. This section is the map; [`docs/architecture.md`](docs/architecture.md) has
the detail.

#### The whole system

```mermaid
flowchart TD
  makers["Makers' pages and PDFs"]
  collect["scraping/: facts, sidecar"]
  digest["npm run digest"]
  agent["An agent"]
  api["Agent API: a changeset"]
  owner["The owner publishes"]
  content["content/: records"]
  media["public/media/: pictures, not in git"]
  piclist["generated/: the picture list"]
  store["The picture store, a Vercel Blob store"]
  subgraph server["The server, for each request"]
    proxy["proxy.ts"]
    routes["app/: routes"]
    data["lib/content"]
    views["components/pages"]
    templates["components/templates"]
    ui["components/ui"]
    styles["styles/"]
  end
  browser["The visitor's browser"]
  action["Enquiry: lib/mail"]
  inbox["The shop's inbox"]

  makers --> collect --> digest
  agent --> api --> owner
  digest --> content
  digest --> media
  owner -->|publish| content
  owner -->|publish| media
  media -->|npm run media:manifest| piclist
  media -->|npm run media:upload| store
  content --> data
  piclist --> data
  proxy --> routes --> views
  data --> views
  views --> templates --> ui --> styles
  styles -->|HTML and CSS| browser
  media -->|pictures| browser
  store -->|pictures, with MEDIA_BASE_URL| browser
  browser -->|a request| action
  action -->|one email| inbox
```

Content enters through the digest, which turns what a maker prints into records; by hand, for four collections; and,
on the server, through the agent API, whose changes only the owner can publish. Pages read the records through
`lib/content` alone. The pictures are not in git: the picture list, `generated/media-manifest.json`, names each with its
size and digest, the site holds the records to that list, and the pictures are served from `public/media/` or, with
`MEDIA_BASE_URL` set, from the picture store. An enquiry leaves the site as one email, and nothing of it is kept.

#### A request's life

```mermaid
sequenceDiagram
  autonumber
  participant B as Browser
  participant P as proxy.ts
  participant R as Route
  participant D as lib/content
  B->>P: GET /collections/kronos-kore
  alt the health address
    P-->>B: 200 or 503
  else a password is set, and not given
    P-->>B: 401, or 303 to the password page
  else an old address
    P-->>B: 308 to its page
  else a file
    P-->>B: the file
  end
  Note over P: nonce, policy, language
  P->>R: the Greek page
  Note over R: layouts: html, font, frame
  R->>D: getCollection(el, slug)
  D-->>R: a view, or null
  Note over R: template: tile layout
  R-->>B: HTML, with the nonce
```

`proxy.ts` sees every request but the agent API's. It makes the nonce and the page's Content-Security-Policy, then hands
the request to next-intl, which serves an unprefixed address as the Greek page. The layouts draw the `<html>`, the font
and the frame; the route asks the data layer for the collection and renders its template, here the tile layout. Nothing
is prebuilt: a page is rendered per request so that it can carry its own nonce. Content that fails its checks fails
every page, and `/healthz` answers 503.

#### The layers of the code

```mermaid
flowchart TD
  app["app/: routes and layouts"]
  styles["styles/: every stylesheet"]
  pages["components/pages: page wiring"]
  templates["components/templates: page templates"]
  shell["components/shell: the frame"]
  ui["components/ui: 38 components"]
  lc["@/lib/content: the data layer"]
  internals["lib/content: schemas, checks, adapters"]
  json["content/: JSON files"]
  tools["lib/agent-api and scripts/"]

  app -->|imports once| styles
  app --> pages
  pages --> templates
  templates --> shell
  templates --> ui
  shell --> ui
  pages -->|views| lc
  templates -->|views| lc
  templates -. "14 files still import it" .-> pages
  lc --> internals
  tools --> internals
  internals --> json
```

An arrow is an import. An ESLint rule holds `app/` and `components/` to `@/lib/content` and its pure helpers: never
`content/`, the schemas, the checks, the adapters or the file system. A template receives views, with every string in
the page's language and every address final, and never sees a stored record. The agent API and the command-line
scripts work below that line, with the schemas and checks themselves. The dotted arrow is the one exception still
standing: 14 template files import page wiring, and a test lets that list only shrink.

#### The content model

```mermaid
erDiagram
  BRAND ||--o{ COLLECTION : makes
  BRAND ||--o{ PRODUCT : makes
  COLLECTION |o--o{ PRODUCT : holds
  CATEGORY ||--o{ SUB_CATEGORY : has
  CATEGORY |o--o{ COLLECTION : files
  SUB_CATEGORY |o--o{ COLLECTION : files
  CATEGORY |o--o{ PRODUCT : files
  PRODUCT }o--o{ PRODUCT : related
  COLLECTION ||--o{ IMAGE : shows
  PRODUCT ||--o{ IMAGE : shows
  SHOWROOM ||--o{ IMAGE : shows
  COLLECTION ||--o{ SOURCE : names
  PRODUCT ||--o{ SOURCE : names

  SITE {
    string status
    object company
    object footer
    object enquiry
    object seo
  }
  CATEGORY {
    string id PK
    text label
  }
  SUB_CATEGORY {
    string id PK
    text label
  }
  BRAND {
    string id PK
    string name
    text summary
  }
  COLLECTION {
    string id PK
    string brand FK
    string category FK
    string sub FK
    list colours
    list formats
    object technical
  }
  PRODUCT {
    string id PK
    string brand FK
    string collection FK
    string category FK
    list finishes
    list keyFacts
  }
  SHOWROOM {
    string id PK
    list address
    list hours
  }
  IMAGE {
    string src
    text alt
    string rights
  }
  SOURCE {
    string label
    string file
    string retrieved
  }
```

Every record is one file named by its `id`, with a `slug`, a `status`, its `sources`, and may carry `unknown` (what the
sources do not give) and `flags` (where they contradict themselves). Copy is `{ "el": …, "en": … }`; names and codes are
plain strings, as the maker prints them; `null` is a value no source gives, never a guess. An option (a colour, a
finish) is documented, unavailable or unknown; an image's rights are cleared, review or none. The site record is
`content/site/settings.json` with `navigation.json`; the redirects and the search's synonyms sit beside them, and the
taxonomy is `content/taxonomy/categories.json`. The schemas are strict Zod objects in
[`lib/content/schemas/`](lib/content/schemas/), so an unknown key is refused.

#### Statuses and stages

```mermaid
stateDiagram-v2
  state "A record's status" as status {
    state "placeholder: seed copy, in test fixtures only" as placeholder
    state "review: shown with its gaps marked" as review
    state "published: served at the production stage" as published
    [*] --> review : written by the digest, an agent or by hand
    review --> published : the owner decides, the publish gates agree
  }
  state "The site's stage" as stage {
    state "review: every record, the demo products, no indexing" as rstage
    state "production: published records only" as pstage
    [*] --> rstage : the default
    rstage --> pstage : a production build
  }
```

`content/` holds no placeholder record: the content check and the agent API refuse one. At the production stage, copy
that begins with `[PLACEHOLDER]` renders nothing, and the publish gates ask each record for a source, no flags, cleared
rights on every image and no unread value. A build is made for one stage, and a server whose stage differs from its
build's refuses to start, so a review build is never served as the site. Today every record is `review`.

#### Security, languages, search, enquiries and production

- **Security.** Each page carries a Content-Security-Policy with a nonce of its own; scripts run only with it; styles,
  images and fonts come from the site itself, and with `MEDIA_BASE_URL` set the records' pictures from the picture
  store's `/media/` folder; no frames, objects or workers. Every response also takes HSTS in production, `nosniff`,
  `X-Frame-Options: DENY`, a Permissions-Policy and a strict policy for files. The site password is one of two, never
  both: the browser's own prompt (`SITE_ACCESS_PASSWORD_SHA256`, stored as its digest, checked over HTTP Basic), for the
  owner's server; or the site's own password page (`SITE_PASSWORD`, made with
  `npm run agent:keygen -- --password-page` and typed into the host's settings), for a copy on Vercel, whose right
  password opens a session of 30 days in a signed cookie. Either has a lock-out after wrong attempts, which limits no
  guessing, since every password is checked: what protects the site is a password nobody can guess. Either covers the
  site's own pages and files, not the picture store, which is public and whose addresses the committed picture list
  names. While either is on, or at the review stage, every answer of the proxy and the API carries
  `X-Robots-Tag: noindex, nofollow`; what Next.js answers before them (its `308` for a trailing or doubled slash, its
  `500`s) carries none. The agent API's keys are stored as digests too; without them, every `/api` address answers
  404.
- **Two languages.** next-intl serves Greek at the root and English under `/en`, with no language detection and no
  cookie. The interface's words are in `messages/el.json` and `messages/en.json`, 511 entries each, with the same keys
  in the same order (a test fails otherwise). A record's copy is in both languages; a string that states a fact is
  content, never a message. A maker's figures stay as printed in both languages.
- **Search.** One search list per language, fetched when a search field is first used and kept by the browser until it
  changes. The same matching runs in the browser and on the results page: accents and case folded, Greek words by
  their stem, codes by their skeleton (so a code typed on a Greek keyboard still finds it). The owner edits the synonyms
  in `content/site/synonyms.json`.
- **Enquiries.** One plain-text email per request, sent by a small SMTP client of the site's own, with limits per
  address, per network and for the site; nothing is kept. The path is drawn under
  [Workflows](#an-enquiry-from-form-to-inbox).
- **Production.** `npm run serve` keeps a front proxy on the public port and one `next start` behind it, and swaps in a
  new server after each publish ([Workflows](#a-change-proposed-by-an-agent)). The server needs Node.js 22 (22.18 or
  later), a reverse proxy in front for HTTPS and rate limits, and an uptime check on `/healthz`. None of it is set up
  yet.

### Where the catalogue comes from

Every fact the site states about a product comes from a document its maker publishes, and the repository keeps the
trail. A collection is collected into a folder of `scraping/`, as the maker prints it, and the digest turns that folder
into records and pictures.

```mermaid
flowchart TD
  list["COLLECTION.txt: addresses"]
  maker["The maker's pages and PDFs"]
  collected["collected.json: as printed"]
  files["raw/, images/, documents/"]
  sidecar["site.json: the sidecar"]
  brandfile["brand.json: brand, rights"]
  families["categories.json: fields"]
  digest["npm run digest, which refuses until every rule holds"]
  records["content/: records"]
  pictures["public/media/: pictures, not in git"]
  piclist["npm run media:manifest: the picture list"]
  check["npm run content:check"]
  store["npm run media:upload: the picture store"]
  look["A look at the page"]

  list --> maker
  maker --> collected
  maker --> files
  collected ~~~ sidecar
  files ~~~ brandfile
  files ~~~ families
  collected --> digest
  files --> digest
  sidecar --> digest
  brandfile --> digest
  families --> digest
  digest --> records
  digest --> pictures
  pictures --> piclist
  records --> check
  piclist --> check
  check --> look
  check --> store
```

The collected file holds the facts as printed and is never edited for the site. The sidecar holds what facts cannot
give: the slug, the category, the copy in both languages, which picture shows which option and the proof of it, what
stays unknown. A rerun of the digest writes the same files.

```
scraping/
  schemas/                 the families' fields (categories.json) and what is built from them
  <BRAND>/
    brand.json             the brand's name, legal name, sources and rights statement
    <COLLECTION>/
      <COLLECTION>.txt     the addresses the collector read
      data/collected.json  what the pages and documents print, as printed
      data/site.json       the sidecar (or site.<name>.json, one per record)
      raw/ images/ documents/   cached pages, photographs, documents: git-ignored
  _fetch/fetch.py          downloads the files the collectors list, politely
```

**Collected so far.** 174 collection folders under 23 brand folders. 176 collections are digested; 4 are kept by hand
until they are collected again; 4 folders have no record: three not yet, and Florim's Lapis, left out on the owner's
word of 2026-12-07.

| Folder under `scraping/` | Collections | Family | Products | How it is kept |
| --- | --- | --- | ---: | --- |
| `4DESIGN/DECORATIVES/` | 4Design Arch, Bark, Deco laser, Geometric cover, Milled, Quadra, Wave | Wall panels | 88 | digested, one sidecar per collection |
| `ANTONIO-LUPI/COLLAGE/` | Antonio Lupi Collage | Mirrors | 0 | digested |
| `ANTONIO-LUPI/STREET/` | Antonio Lupi Street | Bathroom furniture | 0 | digested |
| `CERAMICA-CIELO/ARES/` | Ceramica Cielo Ares | Bathroom furniture | 1 | digested |
| `CERAMICA-CIELO/ENJOY/` | Ceramica Cielo Enjoy | Sanitary ware | 12 | digested |
| `CERAMICA-CIELO/ERMES/` | Ceramica Cielo Ermes | Bathroom furniture | 1 | digested |
| `CERAMICA-CIELO/TESEO/` | Ceramica Cielo Teseo | Sanitary ware | 8 | digested |
| `CERAMICA-SANT-AGOSTINO/LUNARIS/` | Ceramica Sant'Agostino Lunaris | Tiles | 8 | digested |
| `DECOR-WALTHER/ACCESSORIES/` | Decor Walther BROWNIE, CRYSTAL, STONE | Accessories | 10 | digested, one sidecar per collection |
| `EFFE/YOKU/` | Effe Yoku | Wellness | 4 | digested |
| `EUVAL/MATHERIA/` | Euval Matheria | Natural materials | 0 | digested |
| `FANTINI/NOSTROMO/` | Fantini Nostromo | Taps | 42 | kept by hand: an older collector's files |
| `FIMA/SLIDE/` | Fima Slide | Taps | 59 | digested |
| `FIMA/SNAP/` | Fima Snap | Taps | 29 | digested |
| `FLAMINIA/APP/` | Ceramica Flaminia APP - APPLIGHT | Sanitary ware | 13 | digested |
| `FLORIM/ARALDICA/` | Florim Araldica | Tiles | 4 | digested |
| `FLORIM/ARCHEOLOGIE/` | Florim Archeologie | Tiles | 2 | digested |
| `FLORIM/ARDOISE/` | Florim Ardoise | Tiles | 12 | digested |
| `FLORIM/ARTIFACT/` | Florim Artifact | Tiles | 4 | digested |
| `FLORIM/ATMOSPHERES/` | Florim Atmosphères | Tiles | 5 | digested |
| `FLORIM/AUTHENTIC-LUXE/` | Florim Authentic Luxe | Tiles | 6 | digested |
| `FLORIM/BIOTECH/` | Florim Biotech | Tiles | 6 | digested |
| `FLORIM/BUILDTECH20/` | Florim Buildtech/2.0 | Tiles | 9 | digested |
| `FLORIM/BW_MARBLE/` | Florim B&W_Marble | Tiles | 10 | digested |
| `FLORIM/CASUAL-LIFE/` | Florim Casual Life | Tiles | 4 | digested |
| `FLORIM/CEMENT/` | Florim Cement | Tiles | 0 | digested |
| `FLORIM/CHIMERA/` | Florim Chimera | Tiles | 8 | digested |
| `FLORIM/COLOR/` | Florim Color | Tiles | 0 | digested |
| `FLORIM/COMPATTA/` | Florim Compatta | Tiles | 3 | digested |
| `FLORIM/CORETECH/` | Florim Coretech | Tiles | 2 | digested |
| `FLORIM/CRAYONS/` | Florim Crayons | Tiles | 0 | digested |
| `FLORIM/CROMATICA/` | Florim Cromatica | Tiles | 1 | digested |
| `FLORIM/EARTHTECH/` | Florim Earthtech | Tiles | 13 | digested |
| `FLORIM/EASY-LIFE/` | Florim Easy Life | Tiles | 5 | digested |
| `FLORIM/ECCENTRIC-LUXE/` | Florim Eccentric Luxe | Tiles | 3 | digested |
| `FLORIM/ELEMENTAL-STONE/` | Florim Elemental Stone | Tiles | 4 | digested |
| `FLORIM/ESSENTIAL-MOOD/` | Florim Essential Mood | Tiles | 3 | digested |
| `FLORIM/EURIDICE/` | Florim Euridice | Tiles | 2 | digested |
| `FLORIM/FLORIM-SKIN/` | Florim FLORIM skin | Tiles | 0 | digested |
| `FLORIM/FLOWTECH/` | Florim Flowtech | Tiles | 8 | digested |
| `FLORIM/FORMATECH/` | Florim Formatech | Tiles | 2 | digested |
| `FLORIM/GLAM-LUXE/` | Florim Glam Luxe | Tiles | 4 | digested |
| `FLORIM/HERITAGE-LUXE/` | Florim Heritage Luxe | Tiles | 6 | digested |
| `FLORIM/I-FILATI/` | Florim I Filati | Tiles | 0 | digested |
| `FLORIM/I-MARMI/` | Florim I Marmi | Tiles | 8 | digested |
| `FLORIM/ICONIC-LIFE/` | Florim Iconic Life | Tiles | 4 | digested |
| `FLORIM/INDUSTRIAL/` | Florim Industrial | Tiles | 14 | digested |
| `FLORIM/LA-ROCHE/` | Florim La Roche | Tiles | 11 | digested |
| `FLORIM/LAPIS/` | none | | | collected, sidecar written; left out of the site on the owner's word of 2026-12-07, «Leave Lapis out» |
| `FLORIM/LES-ORIGINES/` | Florim Les Origines | Tiles | 7 | digested |
| `FLORIM/MAPS/` | Florim Maps | Tiles | 4 | digested |
| `FLORIM/MARBLE/` | Florim Marble | Tiles | 0 | digested |
| `FLORIM/MATCH-UP/` | Florim Match-Up | Tiles | 15 | digested |
| `FLORIM/MATIERES/` | Florim Matières | Tiles | 12 | digested |
| `FLORIM/MATRICE/` | Florim Matrice | Tiles | 4 | digested |
| `FLORIM/METAL/` | Florim Metal | Tiles | 0 | digested |
| `FLORIM/MYSTIC-LUXE/` | Florim Mystic Luxe | Tiles | 0 | digested |
| `FLORIM/NATURAL-STONE/` | Florim Natural Stone | Tiles | 2 | digested |
| `FLORIM/NATURE-MOOD/` | Florim Nature Mood | Tiles | 7 | digested |
| `FLORIM/NEUTRA-60/` | Florim Neutra 6.0 | Tiles | 9 | digested |
| `FLORIM/OAKY-LIFE/` | Florim Oaky Life | Tiles | 3 | digested |
| `FLORIM/ONYXMORE/` | Florim Onyx&More | Tiles | 6 | digested |
| `FLORIM/PLIMATECH/` | Florim Plimatech | Tiles | 5 | digested |
| `FLORIM/POLICROMA/` | Florim Policroma | Tiles | 7 | digested |
| `FLORIM/RAWTECH/` | Florim Rawtech | Tiles | 7 | digested |
| `FLORIM/REVES/` | Florim Rêves | Tiles | 7 | digested |
| `FLORIM/RILIEVI/` | Florim Rilievi | Tiles | 3 | digested |
| `FLORIM/RINASCENZA/` | Florim Rinascenza | Tiles | 4 | digested |
| `FLORIM/ROCK-SALT/` | Florim Rock Salt | Tiles | 7 | digested |
| `FLORIM/SEGNATURE/` | Florim Segnature | Tiles | 5 | digested |
| `FLORIM/SENSI/` | Florim Sensi | Tiles | 6 | digested |
| `FLORIM/SENSICOLORE/` | Florim SensiColore | Tiles | 3 | digested |
| `FLORIM/SENSIETNA/` | Florim SensiEtna | Tiles | 0 | digested |
| `FLORIM/SENSITERRE/` | Florim SensiTerre | Tiles | 11 | digested |
| `FLORIM/SENSIVENEZIA/` | Florim SensiVenezia | Tiles | 4 | digested |
| `FLORIM/STONE-LIFE/` | Florim Stone Life | Tiles | 5 | digested |
| `FLORIM/STONE/` | Florim Stone | Tiles | 0 | digested |
| `FLORIM/STONES-MORE-20/` | Florim Stones & More 2.0 | Tiles | 9 | digested |
| `FLORIM/STONTECH40/` | Florim Stontech/4.0 | Tiles | 10 | digested |
| `FLORIM/STORIE/` | Florim Storie | Tiles | 1 | digested |
| `FLORIM/TESORI/` | Florim Tesori | Tiles | 7 | digested |
| `FLORIM/TIMELESS/` | Florim Timeless | Tiles | 4 | digested |
| `FLORIM/TONALIA/` | Florim Tonalia | Tiles | 2 | digested |
| `FLORIM/TRAV3RSE-LIFE/` | Florim Trav3rse Life | Tiles | 3 | digested |
| `FLORIM/WALKS10/` | Florim Walks/1.0 | Tiles | 6 | digested |
| `FLORIM/WOODEN-TILE/` | Florim Wooden Tile | Tiles | 9 | digested |
| `FLORIM/WOODSLATE-LIFE/` | Florim Woodslate Life | Tiles | 7 | digested |
| `INDA/TESTADURA/` | Inda Testadura | Bathroom furniture | 21 | digested |
| `KRONOS/BLOCK-2-0/` | Kronos Block | Tiles | 0 | digested |
| `KRONOS/CARRIERE-DU-KRONOS/` | Kronos Carrière du Kronos | Tiles | 8 | digested |
| `KRONOS/CRUSH/` | Kronos Crush | Tiles | 0 | digested |
| `KRONOS/ESSENCE/` | Kronos Essence | Tiles | 1 | digested |
| `KRONOS/GIANT/` | Kronos Giant | Tiles | 0 | digested |
| `KRONOS/KORE/` | Kronos Kore | Tiles | 0 | digested |
| `KRONOS/LE-REVERSE/` | Kronos Le Reverse | Tiles | 3 | digested |
| `KRONOS/LES-BOIS/` | Kronos Les Bois | Tiles | 6 | digested |
| `KRONOS/MATERIA/` | Kronos Materia | Tiles | 10 | digested |
| `KRONOS/METALLIQUE/` | Kronos Metallique | Tiles | 7 | digested |
| `KRONOS/NATIVA/` | Kronos Nativa | Tiles | 7 | digested |
| `KRONOS/PIASENTINA-STONE/` | Kronos Piasentina Stone | Tiles | 3 | digested |
| `KRONOS/PIERRE-VIVE/` | Kronos Pierre Vive | Tiles | 6 | digested |
| `KRONOS/PRIMA-MATERIA/` | Kronos Prima Materia | Tiles | 6 | digested |
| `KRONOS/ROCKS/` | Kronos Rocks | Tiles | 2 | digested |
| `KRONOS/TALCO/` | Kronos Talco | Tiles | 6 | digested |
| `KRONOS/TERRA-CREA/` | Kronos Terra Crea | Tiles | 3 | digested |
| `KRONOS/WOOD-SIDE/` | Kronos Wood Side | Tiles | 4 | digested |
| `KRONOS/FLOW/`, `KRONOS/KOVER-BATHROOM/` | none | | | collected; the source prints descriptions only, no code, size or finish |
| `MUTINA/DIN/` | Mutina DIN | Tiles | 0 | digested |
| `MUTINA/EMISFERI/` | Mutina Emisferi | Sunbreaks | 1 | digested |
| `MUTINA/FACES-FIGURES/` | Mutina Faces & Figures | Tiles | 8 | digested |
| `OPIFICIO-CERAMICO/BEAT/` | none | Natural materials | | collected, sidecar written; its sixteen files wait for the owner to save them |
| `ORIGINAL-PARQUET/IMPREGNATI/` | Original Parquet Impregnati | Parquet | 0 | digested |
| `PROVENZA/FORNACE-PROVENZA/` | Provenza Fornace Provenza | Tiles | 6 | digested |
| `SCAVOLINI/POETICA/` | Scavolini Poetica | Kitchens | 9 | kept by hand: an older collector's files |
| `TREEMME/AURELIA/` | Treemme Aurelia | Taps | 12 | digested |
| `TUBES/TERRE/` | Tubes TERRE | Radiators | 11 | digested |
| `WOW/3D-BARS/` | WOW Design 3D Bars | Tiles | 2 | digested |
| `WOW/ABBEY-STONE/` | WOW Design Abbey Stone | Tiles | 1 | digested |
| `WOW/ALCHEMIST/` | WOW Design Alchemist | Tiles | 2 | digested |
| `WOW/AQUA/` | WOW Design Aqua | Tiles | 1 | digested |
| `WOW/AQUARELLE/` | WOW Design Aquarelle | Tiles | 2 | digested |
| `WOW/BEJMAT/` | WOW Design Bejmat | Tiles | 1 | digested |
| `WOW/BITS/` | WOW Design Bits | Tiles | 1 | digested |
| `WOW/CASABLANCA/` | WOW Design Casablanca | Tiles | 3 | digested |
| `WOW/CASBAH/` | WOW Design Casbah | Tiles | 2 | digested |
| `WOW/COLOUR-NOTES/` | WOW Design Colour Notes | Tiles | 1 | digested |
| `WOW/COTTAGE/` | WOW Design Cottage | Tiles | 0 | digested |
| `WOW/CRAFTED/` | WOW Design Crafted | Tiles | 4 | digested |
| `WOW/CROSS-CUT/` | WOW Design Cross Cut | Tiles | 1 | digested |
| `WOW/DROPS/` | WOW Design Drops | Tiles | 0 | digested |
| `WOW/ENSO/` | WOW Design Ensō | Tiles | 4 | digested |
| `WOW/FACES/` | WOW Design Faces | Tiles | 5 | digested |
| `WOW/FAYENZA/` | WOW Design Fayenza | Tiles | 2 | digested |
| `WOW/FEZ/` | WOW Design FEZ | Tiles | 1 | digested |
| `WOW/GEA/` | WOW Design Gea | Tiles | 2 | digested |
| `WOW/GLOW/` | WOW Design Glow | Tiles | 2 | digested |
| `WOW/GRACE/` | WOW Design Grace | Tiles | 2 | digested |
| `WOW/GRADIENT/` | WOW Design Gradient | Tiles | 2 | digested |
| `WOW/HALO/` | WOW Design Halo | Tiles | 0 | digested |
| `WOW/ICON/` | WOW Design Icon | Tiles | 2 | digested |
| `WOW/LONDON-CALLING/` | WOW Design London Calling | Tiles | 0 | digested |
| `WOW/LOVE-AFFAIRS/` | WOW Design Love Affairs | Tiles | 0 | digested |
| `WOW/MARBLE/` | WOW Design Marble | Tiles | 1 | digested |
| `WOW/MELANGE/` | WOW Design Melange | Tiles | 0 | digested |
| `WOW/MESTIZAJE/` | WOW Design Mestizaje | Tiles | 3 | digested |
| `WOW/MICARE/` | WOW Design Micare | Tiles | 2 | digested |
| `WOW/NAGARE/` | WOW Design Nagare | Tiles | 1 | digested |
| `WOW/NOUVELLE/` | WOW Design Nouvelle | Tiles | 2 | digested |
| `WOW/POTTERS/` | WOW Design Potters | Tiles | 1 | digested |
| `WOW/POTTERY/` | WOW Design Pottery | Tiles | 2 | digested |
| `WOW/PURE/` | WOW Design Pure | Tiles | 3 | digested |
| `WOW/RASTER/` | WOW Design Raster | Tiles | 4 | digested |
| `WOW/REBELS/` | WOW Design Rebels | Tiles | 1 | digested |
| `WOW/REEF/` | WOW Design Reef | Tiles | 2 | digested |
| `WOW/ROOTS/` | WOW Design Roots | Tiles | 0 | digested |
| `WOW/SABIL/` | WOW Design Sabil | Tiles | 2 | digested |
| `WOW/SKIN/` | WOW Design Skin | Tiles | 1 | digested |
| `WOW/SOLID/` | WOW Design Solid | Tiles | 0 | digested |
| `WOW/STARDUST/` | WOW Design Stardust | Tiles | 1 | digested |
| `WOW/STRIPES/` | WOW Design Stripes | Tiles | 3 | digested |
| `WOW/SUKABUMI/` | WOW Design Sukabumi | Tiles | 1 | digested |
| `WOW/SWEET-BARS/` | WOW Design Sweet Bars | Tiles | 0 | digested |
| `WOW/TERRE/` | WOW Design Terre | Tiles | 2 | digested |
| `WOW/TESSERAE/` | WOW Design Tesserae | Tiles | 2 | digested |
| `WOW/TEXITURE/` | WOW Design Texiture | Tiles | 2 | digested |
| `WOW/TRENCADIS/` | WOW Design Trencadis | Tiles | 2 | digested |
| `WOW/TWIN-PEAKS/` | WOW Design Twin Peaks | Tiles | 4 | digested |
| `WOW/TWISTER/` | WOW Design Twister | Tiles | 3 | digested |
| `WOW/VESTIGE/` | WOW Design Vestige | Tiles | 2 | digested |
| `WOW/YOKO/` | WOW Design Yōko | Tiles | 2 | digested |
| `WOW/ZELLIGE-HEXA/` | WOW Design Zellige Hexa | Tiles | 1 | digested |
| `ZEBIS/SMILE/` | Zebis Smile | Bathroom furniture | 20 | digested |
| `ZUCCHETTI/VELOCE/` | Zucchetti Veloce | Taps | 52 | digested |
| none | Ceramica Cielo Itaca | Sanitary ware | 18 | kept by hand, with its configurator's data |
| none | Zucchetti Octo X, and 50 products in no collection | Taps, accessories | 81 | kept by hand, with its configurator's data |

A hand-kept record says so in its `unknown` list and is changed in its file, from the sources it names. Collected again
into `data/collected.json` with a sidecar, it is digested like any other.

**One schema per family.** [`scraping/schemas/categories.json`](scraping/schemas/categories.json) defines, for each of
the 14 families, the fields a product of it may state (a tap's mounting, spout projection and cartridge; a tile's look,
surface and slip resistance; a radiator's heat output), each with its Greek and English label. Thirteen families are
grounded in collected records; shower enclosures is proposed. `node scraping/schemas/build.mjs` builds the JSON Schemas,
the blank templates and the field guide from it, and [`docs/family-schemas.md`](docs/family-schemas.md) shows each
field's path from the collected file to the page.

**The rules that govern it.**

- **As printed.** Names, codes, sizes and figures are stored and shown as the maker prints them, never rounded or
  converted; a maker's decimal mark stays in both languages.
- **A source for every fact.** Each record names its documents, pages and the date they were read. The digest refuses a
  measure in the copy that the collected file does not print, a picture tied to an option without proof, and a printed
  field the record leaves out without a reason.
- **Unknown and contradicted facts.** A value no source gives is `null`, with a sentence in `unknown`. Where two sources
  disagree, the conflict goes in `flags` or the value is withheld, and a flagged record is not published: ten
  products and seven collections are flagged today.
- **Rights to pictures.** Each brand file states who cleared the maker's pictures and when (the owner's statement); a
  picture without that statement stays `review`. Downloaded photographs and documents are never committed, nor are the
  pictures the digest writes for the site: the picture list, `generated/media-manifest.json`, is, and names each with
  its size, its SHA-256 and the rights its records state.
- **Politely.** Collectors honour `robots.txt`, wait between requests to one site and fetch each file once.

The procedure, the sidecar's fields and what the digest refuses are in [`scraping/README.md`](scraping/README.md).

### Workflows

#### Adding a collection

1. Collect it: the addresses in `<COLLECTION>.txt`; what the maker's pages and documents print, as printed, in
   `data/collected.json`. Compare what two sources say about the same fact: a conflict is flagged, never chosen.
2. Write the brand's `brand.json` if the brand is new.
3. Write the sidecar, `data/site.json`: slug, category, copy in both languages, the photographs with their alt text,
   each picture tied to an option with its proof, the request types, and what stays unknown.
4. Have every picture of the list in `public/media/`: a checkout without them (a fresh clone, another computer) fetches
   them with `npm run media:pull`, since the next steps compare the list with the disk.
5. Run `npm run digest -- scraping/<BRAND>/<COLLECTION>` and fix the sidecar until the digest stops refusing.
6. Run `npm run media:manifest`, which lists the pictures the digest wrote, and `npm run content:check`, then look at
   `/collections/<slug>` at 390 and 1440 pixels wide.
7. Upload the new pictures to the picture store: double-click `upload-images.bat`, which shows what it would upload and
   what that would use of the Vercel account's month, and uploads only after you type UPLOAD and say which plan the
   account is on; or run `npm run media:upload -- --apply --plan=<hobby or pro>` with `BLOB_READ_WRITE_TOKEN` set.
8. Commit the list, `collected.json`, the sidecar, the records and the picture list (`generated/media-manifest.json`);
   never `raw/`, `images/`, `documents/` or the pictures themselves (`public/media/`).

On the server, the same records can arrive through the agent API instead, as a changeset the owner publishes.

#### A change proposed by an agent

```mermaid
sequenceDiagram
  actor A as Agent
  participant API as Agent API
  actor O as Owner
  participant S as npm run serve
  A->>API: a changeset
  A->>API: records, pictures, PDFs
  A->>API: validate, then submit
  Note over API: a draft, never served
  O->>API: agent:review
  alt publish
    O->>API: agent:publish
    Note over API: backup, write, check
    S->>API: sees the marker move
    Note over S: swaps in a new server
  else reject
    O->>API: agent:reject, a reason
  end
  opt if need be
    O->>API: agent:revert
  end
```

The agent works over HTTP with the agent key; the owner's commands run on the server and read the same drafts in the
API's data folder. A publish copies what it replaces into a backup, writes `content/` and `public/media/`, checks the
result and moves the publish marker; `npm run serve` sees the marker move, starts a second server, checks it and
switches to it between two requests. The agent key cannot publish, reject or revert, and a publish the new server
cannot serve is rolled back from its backup while the old server goes on. The owner's commands and the limits are in
[`docs/agent-api.md`](docs/agent-api.md).

#### An enquiry, from form to inbox

```mermaid
sequenceDiagram
  actor V as Visitor
  participant H as lib/mail
  participant D as lib/content
  participant O as Shop's inbox
  V->>H: a request, by a Server Action
  Note over H: limits, token, fields
  H->>D: the page, the items
  alt no mail account
    H-->>V: nothing was sent
  else a mail account
    H->>O: one email, over TLS
    H-->>V: a confirmation
  end
```

The form posts through a Server Action, with or without scripts. `lib/mail` counts the request against its limits,
checks the honeypot, the signed token and every field, and looks up the page and each attached item, so that the email
holds only the records' words. The email goes out through the mail account the owner sets, over TLS, to the shop's
address, with the visitor in `Reply-To`; without a mail account, the form says that nothing was sent. Nothing about a
request is stored on the server; the only line logged about one is a failed send's stage and reply code. The saved
list never leaves the visitor's browser until they attach it to a request.

#### A code change, from test to merge

```mermaid
flowchart TD
  start["Write the test first, then change the code"]
  subgraph one["npm run check: steps 1 to 3"]
    direction LR
    audit["audit"] --> lint["lint"] --> typecheck["typecheck"]
  end
  subgraph two["steps 4 to 6"]
    direction LR
    unit["test:coverage"] --> content["content:check"] --> ds["ds:verify"]
  end
  subgraph three["steps 7 to 9"]
    direction LR
    build["build"] --> e2e["e2e"] --> verify["verify"]
  end
  review["Code review and security review"]
  commit["A conventional commit, then the merge"]
  start --> one
  one --> two
  two --> three
  three --> review
  review --> commit
```

`npm run check` runs the nine steps in this order and stops at the first failure:

| Step | What it proves |
| --- | --- |
| `audit` | no installed package has a known vulnerability rated high or critical (it needs the network) |
| `lint` | ESLint passes, the content boundary included, and Stylelint passes on the stylesheets |
| `typecheck` | the route types and the TypeScript compiler, in strict mode, find no error |
| `test:coverage` | the unit suite passes, and each folder of server-side code keeps its coverage threshold |
| `content:check` | every record passes its schema and the integrity rules |
| `ds:verify` | the vendored first design package is unchanged, byte for byte, against its manifest |
| `build` | the production build compiles |
| `e2e` | the browser tests pass in Chromium, against that build |
| `verify` | a crawl of the build finds every record's page, no broken link, no colour or font family outside the token file, and a source for every spec value |

No continuous integration runs the gate: run it yourself before a merge. The unit suite with coverage alone takes about
seven minutes.

#### How a decision is made

1. Anything a visitor would see is the owner's to approve.
2. A page that needs something the design does not have (a colour, a type style, a spacing value, a component, a
   behaviour) does not improvise it: the gap is written down and put to him.
3. His answer is recorded in [`docs/DECISIONS.md`](docs/DECISIONS.md) in his own words, with its date; the latest entry
   on a subject prevails, and a choice that awaits his word is not decided.
4. The work is done and checked.
5. Each piece of work ends with an entry in the log: the request in his words, what changed, by commit, what was checked
   and what was not, and what is left open.
6. His standing decisions are summarised in [`CLAUDE.md`, section 7](CLAUDE.md#7-the-clients-decisions-2026-10-03); what
   launch still needs is in [`docs/launch-list.md`](docs/launch-list.md).

### Methods

**Content.** Greek first, with English carrying the same content. Names exactly as the maker writes them. No invented
specification: only what a source prints, and separate lists of colours and sizes do not prove that every combination
exists. Unknown facts stay off the page; contradictions block publication. No prices, stock, delivery times, discounts
or ratings, no promise the business has not confirmed, and no words of prestige or superlatives: the copy describes
material and use. Seed copy begins with `[PLACEHOLDER]` and is never mistaken for real copy. An option is documented,
unavailable or unknown («Κατόπιν ερωτήματος», which becomes a question in the enquiry).
[`CLAUDE.md`, section 4](CLAUDE.md#4-content-rules).

**Design.** One system, drawn from the tokens: the roles for colour, the type classes, the rhythm and the frames above.
A missing piece is listed and asked for, never improvised, and a page departs from a rule only where the rule names the
exception. [`CLAUDE.md`, section 3](CLAUDE.md#3-design-rules) and [`docs/styling.md`](docs/styling.md).

**Engineering.**

- Tests first. `vitest.config.ts` holds each folder of server-side code to a coverage threshold, against the owner's
  rule of 80%; the folders still below it are named, to be raised, and a new server-side folder without a threshold
  fails a test.
- Validation at the boundaries, with Zod: the content files, the environment, the form data, the agent API.
- Immutable data: the content is read once per server process, checked and frozen; a template receives views, never
  records.
- Small, focused files; most open by saying what they guarantee and why.
- No secrets in code: settings live in the environment (`.env.example` names them, without values), and the site keeps
  only digests of its API keys and of the browser's prompt's password; the password page's password is typed into the
  host's settings alone, never into a file.
- Code review and security review before a commit; conventional commit messages, with no attribution line.

[`CLAUDE.md`, section 2](CLAUDE.md#2-working-rules) and [section 5](CLAUDE.md#5-architecture-rules).

**Accessibility.** WCAG 2.2 AA, built into each component rather than added later: a visible focus ring everywhere;
targets of at least 44px; dialogs that hold focus and return it; the search as a combobox; a skip link; option groups
as radio groups with arrow keys; one link per card; visible labels and an error summary on forms; selected, unavailable
and unknown states each with a cue that is not colour alone; technical tables that scroll in a labelled region rather
than turn into cards. Manual passes with a screen reader, at 400% zoom and in Firefox and Safari have not been run yet.
[`CLAUDE.md`, section 6](CLAUDE.md#6-accessibility-rules).

**How a change is verified.**

| Kind | Where | What it proves |
| --- | --- | --- |
| Unit tests | `tests/` (Vitest) | the logic: schemas, integrity rules, the data layer, search, mail, security, the scripts |
| Behaviour tests | `tests/behaviour/` | interactive components driven by user events: dialogs, focus, keys, the saved list |
| Parity tests | `tests/parity/` | each ported component's markup against the original design package's own templates, in both languages |
| Guards | `tests/lint/`, `tests/site/` | the content boundary; widths from one module; no new literal type value; every animation with its keyframes; both languages' messages alike |
| Browser tests | `tests/e2e/` (29 files) | pages, families, search, enquiries, English, phones and the gallery, in Chromium against the production build |
| Content check | `npm run content:check` | every record against its schema and the integrity rules, naming the file and the field |
| Site check | `npm run verify` | a crawl of the build: every record has a page, every link leads somewhere, no stray colour or font, every spec value has a source |

When the styles were merged into one layer, the change was accepted on a before-and-after comparison in Chrome: 159
pages at four window widths and the 26 gallery pages at three, every screenshot identical, and the computed style of
every element identical too, with hover, focus and active forced on 39 pages, but for two wrappers that paint no text.
That comparison ran under reduced motion and so missed one loss, the keyframes of Home's three animations. They were
restored, a guard now holds every animation to its keyframes, and the comparison, run again with motion allowed, found
the pages identical ([`docs/styling.md`](docs/styling.md#how-this-was-checked)).

## Part 2: Working on it

### Stack

- Next.js 16.4.6: App Router, Turbopack (16's default for `dev` and `build`), and `proxy.ts`, 16's name for middleware
- React 19.3.0, TypeScript 5.9.3 in strict mode
- next-intl 4.14.9 for the two languages
- Zod 4.6.7 at the boundaries: content files, the environment, form data, the agent API
- sharp 0.35.5 behind Next.js's image optimizer
- Plain CSS, checked by Stylelint 17.16.0; ESLint 9.39.5 with `eslint-config-next`
- Vitest 5.0.3 with Testing Library and jsdom; Playwright 1.63.0
- Node.js 22, from 22.18.0 and below 23 (`engines` in `package.json`)

No Tailwind, no CSS Modules, no database, no CMS. The content is JSON files in `content/`, read through one data layer,
`lib/content`. The site has eight runtime dependencies in all.

### Run it

You need Node.js 22.18 or later (below 23) and npm.

```sh
npm ci
npm run dev
```

Open <http://localhost:3000> for Greek and <http://localhost:3000/en> for English. Pages hydrate, and a saved change
to a stylesheet or a component shows without a reload. Each page compiles on its first visit, which takes a few seconds.
Use `localhost`, not `127.0.0.1` or the machine's network address: Next.js refuses its hot-reload connection from any
other host unless that host is listed in `allowedDevOrigins` in `next.config.ts`, and none is.

Nothing else is needed. Without a `.env.local`:

- every page is browsable at the review stage: every record shows, with its `[PLACEHOLDER]` markers;
- every form works, then says that nothing was sent, since no mail account is set;
- there is no site password, and `/api` answers 404;
- the component gallery is at <http://localhost:3000/ds-preview>.

The records' pictures are not in git, so a fresh clone shows every one of them as a missing image. To see them, either
set `MEDIA_BASE_URL` in `.env.local` to the picture store's address, so that the pages take them from the store, or
fetch them into `public/media/` with `MEDIA_BASE_URL=<the store's address> npm run media:pull` (or
`-- --base=<the store's address>`). An import needs them on disk, as does the browser test of the agent API's publish
(`tests/e2e/agent-publish.spec.ts`), which `npm run check` runs.

`.env.example` names every setting the site reads, with what it does and its default. Copy what you need to `.env.local`
(git-ignored); `lib/env.ts` validates it. To try the production build: `npm run build`, then `npm run start`.

### Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The development server at <http://localhost:3000>. |
| `npm run build` | The production build. |
| `npm run start` | Serves the build on `localhost`, port 3000, for this machine only. |
| `npm run lint` | ESLint, with the content boundary, and Stylelint on `styles/**/*.css`. |
| `npm run typecheck` | Next.js's route types (`next typegen`), then `tsc --noEmit`. |
| `npm test` | The unit suite: about 6,500 Vitest tests in 453 files, about six minutes on an idle machine. |
| `npm run e2e` | Playwright on Chromium against the build. Run `npm run build` first, and `npx playwright install chromium` once; it starts its own server on port 3100. |
| `npm run content:check` | Every file in `content/` against its schema and the integrity rules, and the picture list against `public/media/` where the folder is there, in about three seconds. `-- --stage=production` adds the publish gates. |
| `npm run media:manifest` | Writes the picture list, `generated/media-manifest.json`, from `public/media/`: every picture's path, bytes, pixel size, SHA-256 and rights, in a fixed order. It writes no list that lacks a file the records name. `-- --check` only compares. Run it after an import and commit the list with the records. |
| `npm run media:upload` | Uploads the pictures the list names to the picture store, with `BLOB_READ_WRITE_TOKEN` set: a dry run unless given `-- --apply`. It uploads only what the store lacks, reads each picture back once, never deletes, and writes its report in `.media-upload/`. Every run prints the Vercel operations it used, and a dry run those an upload would use, beside a Hobby account's month (2,000 advanced and 10,000 simple operations, 1 GB); a run past them is refused unless `--plan=pro` says the account is on Pro. `upload-images.bat` runs it on the owner's computer. |
| `npm run media:pull` | Fetches from the picture store, with no token, each picture of the list that `public/media/` lacks, checked against the list before it is put in place; never replaces a file that differs, never deletes. The store is `MEDIA_BASE_URL`, or `-- --base=<its address>`; `-- --dry-run` fetches nothing. |
| `npm run verify` | After a build: every record has a page, or a redirect to one, in both languages; every internal link leads somewhere; no colour or font family is written outside the token files; every spec value has a source. Under a minute. |
| `npm run check` | The gate before a merge: `audit` (needs the network), `lint`, `typecheck`, the unit suite with coverage, `content:check`, `ds:verify`, `build`, `e2e` and `verify`, in that order, stopping at the first failure. The slowest command: the unit suite with coverage alone takes about seven minutes. |

`package.json` has a few more: `serve` and `proto` (production servers, `docs/architecture.md`), `digest`
(`scraping/README.md`), the owner's `agent:*` commands (`docs/agent-api.md`), `e2e:all` (Firefox and WebKit too),
`test:coverage`, `test:fetch`, `audit`, a photo fetcher, and `ds:verify` and `demo-assets:build` for the original
design package (`design-system/README.md`).

### Map of the repository

```
app/                  routes: [locale]/(site)/ the pages, [locale]/ds-preview/ the gallery, api/ the agent API
components/
  ui/                 the component library (classes ad-*), with its behaviour hooks in ui/behaviour/
  shell/              the frame's parts: header, menu panel, footer, breadcrumb, search picks
  templates/          page templates (classes fb-*): collection layouts by family, the product sheet, Home, brands
  pages/              what routes render: page views, listings, navigation, enquiry and search wiring, demo adapters
  site/               small shared pieces: widths, language helpers, contact links, the error page without a frame
  ds-preview/         the component gallery at /ds-preview, with its demo data
configurator-data/    the data of the two configurators (Ceramica Cielo Itaca, Zucchetti Octo X), kept by hand
content/              the catalogue: a JSON record per brand, collection, product and showroom; site/ and taxonomy/
design-system/        the two original design packages, kept for reference; the site's styles are in styles/
docs/                 the architecture, reference documents, the launch list and the decision log
generated/            the picture list, media-manifest.json: every picture of public/media/ (npm run media:manifest)
i18n/                 next-intl's routing (Greek at the root, English under /en) and message loading
lib/
  content/            the only door to content/: schemas, integrity checks, the JSON adapter, views, addresses
  agent-api/          the API an agent drafts content through, and the owner's publish
  mail/               enquiries: the form's rules, limits, the email and a small SMTP client
  search/             the site search's matching, run in the browser and on the server alike
  security/           page policy and headers, both site passwords and the session, rate limits, path checks, health
  *.ts                env.ts (the environment), format.ts (numbers), the stage guard, the gallery switch, indexing
messages/             the interface's words: el.json and en.json, with the same keys
public/               files served as they are: photographs and logos; media/, the records' pictures, is not in git
scraping/             how supplier data is collected and turned into records (scraping/README.md)
scripts/              command-line tools: content check, digest, serve, verify, the owner's agent commands
styles/               the site's stylesheets (docs/styling.md)
tests/                Vitest suites by area, and tests/e2e/ for Playwright
proxy.ts              runs before every page: health check, site password, redirects, nonce, language routing
instrumentation.ts    refuses to start a server whose stage is not its build's
next.config.ts        security headers, the image optimizer, next-intl
.env.example          every setting the site reads, without values
CLAUDE.md             the design, content and architecture rules, written for AI coding agents
review-site.bat       the owner's double-click helper on Windows: build the site and open it at localhost:3000
upload-images.bat     the owner's double-click helper on Windows: upload the pictures to the picture store
push-to-github.bat    the owner's double-click helper on Windows; it pushes his own folder's branches and fails in a fresh clone
```

### How a page is built

Follow `/collections/kronos-kore`, a tile collection (`/en/collections/kronos-kore` in English):

1. `proxy.ts` runs first, for every path but `/api`. It answers `/healthz`, asks for the site password when one is set,
   applies `content/site/redirects.json`, passes files through, makes a nonce and the page's Content-Security-Policy,
   and hands the request to next-intl, which serves an unprefixed address as the Greek page.
2. `app/[locale]/layout.tsx` (the `<html>`, the font, next-intl's provider) and `app/[locale]/(site)/layout.tsx` (the
   metadata; the frame, `components/pages/PageFrame.tsx`, with its parts from `components/shell/`) wrap the route,
   `app/[locale]/(site)/collections/[collection]/page.tsx`.
3. The route calls `loadCollectionPage(slug, locale)` in `components/pages/collection-pages.ts`, which calls
   `getCollection(locale, slug)` from `@/lib/content`: a `CollectionView`, every string in the page's language and every
   address final, or `null`, and the route answers Not found.
4. `@/lib/content` is the only door to `content/`. It reads the folder once per server process, validates every file
   with the Zod schemas in `lib/content/schemas`, runs the checks in `lib/content/integrity` and resolves records into
   views. An ESLint rule in `eslint.config.mjs` refuses any other way into `content/` from `app/` and `components/`.
5. `components/templates/collection/CollectionPage.tsx` picks the layout by family: `familyOf(category)` reads
   `FAMILIES` in `model.ts`, and `tiles` takes `tile/TileLayout.tsx`. A section renders only if the record has its data.
6. The layout is built from components of `components/ui` (`Media`, `Swatch`, `RangeExplorer`, `Button` and others) and
   its own `fb-` sections.
   Their look comes from `styles/`: the tokens, then each component's sheet, then the page's.

### Where do I change…

| What | Where |
| --- | --- |
| A colour, a spacing step, a type size | `styles/tokens.css`, the one file with colour values and font families (`docs/styling.md`). |
| One component's look | `styles/components/<component>.css`, one per component of `components/ui`, in kebab-case; the markup is in `components/ui/<Component>/`. |
| A page's layout | Home, the collection pages, the product sheet and the brand pages: the template in `components/templates/` and its sheet in `styles/pages/`. Every other page (categories, contact, showrooms, search, credits): its `*View.tsx` in `components/pages/` and its sheet in `styles/pages/`. |
| The header, menu or footer | `components/shell/Header`, `MenuPanel` and `Footer`, styled in `styles/shell/`; what they list comes from `components/pages/PageFrame.tsx`, `shell-data.ts` and `nav.ts`. |
| Interface wording | `messages/el.json` and `messages/en.json`, with the same keys in the same order (a test fails otherwise). Never a visible string in a component. Two guards watch the words: the keys under `ds` are the original design package's dictionary, and a value changed there must be recorded in `messages/register.json` or `tests/parity/dictionary.test.ts` fails; and `tests/site/visit-enquiry-wording.test.ts` holds one name per action in each language («Κλείστε ραντεβού» / "Book a visit"). A label is often shared: the product sheet's request button takes its words from the same keys as the collection head and the showroom cards. |
| A product's or a collection's content | Its record, `content/products/<slug>.json` or `content/collections/<slug>.json`. Most records are written by the digest: edit the collection's sidecar, `scraping/<BRAND>/<COLLECTION>/data/site.json`, and run `npm run digest -- scraping/<BRAND>/<COLLECTION>` (`scraping/README.md`). Four collections are kept by hand. On the server, an agent drafts changes through the agent API and the owner publishes them. Then `npm run media:manifest` when pictures changed, and `npm run content:check`. |
| Site-wide texts: the footer line, the help block, the consent line, the SEO texts | `content/site/settings.json` |
| Categories and sub-categories | `content/taxonomy/categories.json` |
| Navigation and addresses | `components/pages/nav.ts` for the site's own pages, categories and spaces; `lib/content/routes.ts` for every record's address. No other file should build a path. |
| A product family's collection layout | `FAMILIES` in `components/templates/collection/model.ts`; the layouts are registered in `CollectionPage.tsx`. |
| Search synonyms, and old addresses that lead to a new page | `content/site/synonyms.json`, `content/site/redirects.json` |

### Things that will surprise you

- **Nothing is prebuilt.** Every page is rendered for its request (`dynamic = "force-dynamic"` in
  `app/[locale]/layout.tsx`): each response carries its own Content-Security-Policy nonce, which Next.js puts on its
  inline scripts only while it renders (`lib/security/headers.ts`). `generateStaticParams` only lists slugs for tests.
- **`proxy.ts` does a lot before any page**, as the one place that sees every request, files included: health address,
  password, redirects, files, unknown dotted paths, nonce, then next-intl. Its parts are in `lib/security`.
- **Broken content stops every page.** A record that fails its schema or an integrity rule makes every page answer an
  error and `/healthz` answer 503, rather than show part of the site. `npm run content:check` names the file and field.
- **The pictures are not in git, and the site's checks never look for them on its disk.** `public/media/` is
  git-ignored. The records are held to the picture list, `generated/media-manifest.json`, which names every picture with
  its bytes, pixel size, SHA-256 and rights: a record naming a picture the list lacks fails closed, as above, even when
  the file is on disk. After an import run `npm run media:manifest` and commit the list; `npm run content:check` fails
  while the list and `public/media/` differ, so an import needs every picture on the disk (`npm run media:pull` fetches
  what a checkout lacks). With `MEDIA_BASE_URL` set, every picture's address is written in the picture store
  (`lib/media-base.ts`), which `npm run media:upload` fills, so a host without `public/media/` (Vercel) serves the
  pages; unset, the site serves `public/media/` itself, as before. The store is public: its pictures are outside the
  site password, and the site needs nothing of it but `MEDIA_BASE_URL` (do not connect it to the site's Vercel project).
  A checkout that had the pictures and moves past the commit that took them out of git loses them from its disk, as git
  deletes any file a commit removes: copy `public/media/` aside first, then put them back from that copy and check them
  with `npm run media:manifest -- --check`, or fetch them with `npm run media:pull`, which checks each against the list.
  A restore from git returns only what the commit it names tracked.
- **A hand-written SMTP client**, `lib/mail/smtp.ts`, and no mail library: the job is one plain-text message to the
  owner's own account, every path is tested against a fake server (`tests/mail/`), and no dependency is added.
- **Agents edit content through an API, and the owner publishes.** `/api/agent/v1` (`lib/agent-api`) takes drafts as
  changesets; nothing reaches `content/` or `public/media/` until the owner reviews and publishes it from the command
  line (`npm run agent:review`, `npm run agent:publish`). It adds nothing to the picture list, so a record it publishes
  may name only pictures the list already names, and its validation refuses any other. See `docs/agent-api.md`.
- **On the server, `npm run serve`, not `npm start`.** A server process reads `content/` once, so a publish needs a new
  process: `npm run serve` is a front proxy that starts a second `next start` when the publish marker moves, checks it
  and switches to it between two requests (`scripts/serve.ts`).
- **Two stages, three statuses.** `SITE_STAGE=review`, the default, serves every record with its placeholders, the demo
  products and the gallery, and keeps search engines out; `production` serves `published` records only, without
  placeholder copy, and needs `SITE_URL`. Records are `placeholder`, `review` or `published`; today all are `review`.
  A build is made for one stage: so that a review build is never served as the site, a server whose `SITE_STAGE` or
  `DS_PREVIEW` is not its build's refuses to start (`lib/stage-guard.ts`).
- **Three demonstration products**, Highline, Backwall and Flow, come from the first design package's demo data, not
  from records; the owner keeps them at the review stage until launch (`components/pages/demo-catalogue.ts`).
- **A component gallery at `/ds-preview`**: the first design package's 24 component previews, rebuilt from
  `components/ui`, and an overlays page. Development and review only, since its demo shows review-only images.
- **Every text in both languages**, Greek at the root and English under `/en`. A record's copy fields are
  `{ "el": …, "en": … }` and an integrity rule refuses an empty side; the interface's words are in `messages/`. A string
  that states a fact belongs in `content/`, never in `messages/` or a component. A slug is the same in both languages.
- **Three class prefixes, one design.** `ad-` is a component of `components/ui`; `fb-` is a part of a page template
  or of the chrome; `site-` is a piece the site adds to one of them. The chrome and some templates also use the
  design's own unprefixed classes (`shell`, `kicker`, `hbtn`). Each has one stylesheet (`docs/styling.md`).
- **A large test suite, of several kinds.** Unit tests; behaviour tests (`tests/behaviour/`: components in jsdom, driven
  by user events); parity tests (`tests/parity/`: each ported component's markup against the original design package's
  own templates, run from its `bundle.js`); browser tests (`tests/e2e/`, 29 Playwright specs on the production build);
  and the site check, `npm run verify`, which crawls a running build. `docs/architecture.md` maps the folders.
- **Scripts are TypeScript run by Node itself**, `node scripts/<name>.ts` with no build step: Node strips the types from
  22.18 on. Hence the `engines` range, and the `.ts` extension on the relative imports of `lib/` and `scripts/`.
- **Comments say why, at length.** Most files open with what they guarantee and why they are as they are. Where a
  comment says "by the owner's decision", the behaviour is deliberate: `docs/DECISIONS.md` has the decision.
- **No continuous integration.** Nothing runs `npm run check` on GitHub; run it yourself before a merge.

### What is not finished

`docs/launch-list.md` is the one list of what launch still needs: of its 113 items, 48 are open and 27 of those block
launch. Rough edges found while the repository was prepared for handoff are listed at the end of `docs/architecture.md`
and of `docs/styling.md`. In short:

- **Only the owner can supply:** the site-wide texts still marked `[PLACEHOLDER]` and his approval of Home's draft
  copy; a review of the Greek that agents translated; the company's and the showrooms' facts (founding year, ΑΦΜ,
  ΓΕΜΗ); where the Home, showroom and wordmark photographs come from, and the logo as vector files; the mail account
  that sends the enquiries and the address that receives them; the privacy notice and the consent sentence; the server,
  domain, DNS and mail facts and the current site's addresses; the Google and Meta tag ids for tracking.
- **Still to build:** publishing the records once what stops it is cleared (seventeen records whose sources contradict
  themselves, twenty-six empty technical cells, a skirting whose catalogue prints no thickness, the placeholder texts of the
  site record and the two showroom records), then
  rewriting `/credits`; moving the facts that still sit in components into content records; redirects from the current
  site's addresses (the mechanism is `content/site/redirects.json`); share tags and images, and the company's
  structured data; the privacy page and the company's identification in the footer; the consent banner with Google and
  Meta tracking; the deployment kit (service, reverse-proxy template, release script, runbook) and the saving of each
  approved change to the private repository; the remaining accessibility fixes; a manual pass in Firefox and Safari
  (desktop and iOS), with a screen reader and at 400% zoom, none of which has been run.
- **Hosting:** the site will run on the owner's own server, which must run Node.js 22 (22.18 or later). Nothing is set
  up yet: provisioning, HTTPS and rate limits at a reverse proxy, the environment and keys, backups and log rotation, a
  speed measurement and the staging proofs (real mail, a publish and a revert over HTTPS, a restore) are all open.

### Working agreements

- Tests first. `vitest.config.ts` holds each folder of server-side code to a coverage threshold.
- `npm run check` passes before a merge.
- Conventional commit messages (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`), with no co-author or attribution line.
- The design and content rules live in `CLAUDE.md`, written as rules for AI coding agents and holding the owner's
  standing decisions. Decisions are logged in `docs/DECISIONS.md`: look there before changing what one settled.

### History

The site was built between October and November 2026 by AI coding agents (Claude) working under the owner's direction.
That is why the repository carries rules for agents (`CLAUDE.md`) and a decision log kept as the work went
(`docs/DECISIONS.md`). The first plan, the brief and the agents' reports are in `docs/history/`.
