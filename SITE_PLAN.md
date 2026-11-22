# Afoi Deli website — site plan, first iteration

**Status: for your review. No code has been written.** Dated 2026-10-03.

The brief asks for four things and they are sections 1 to 4:

1. [Sitemap and URLs](#1-sitemap-and-urls)
2. [The brand / collection / product schema](#2-the-brand--collection--product-schema)
3. [Components mapped to the design system](#3-components-mapped-to-the-design-system)
4. [Build checklist](#4-build-checklist), beginning with turning the design system's tokens, fonts and components into code

Sections 5 to 7 hold what you still need to decide or supply: [open questions](#5-open-questions), [deferred work](#6-deferred), [missing inputs](#7-inputs-still-missing). [Appendix A](#appendix-a--where-each-line-of-the-brief-is-answered) maps each line of the brief to its answer. The design and content rules are in `CLAUDE.md`.

## 0. Basis

### 0.1 Gate

Nothing in section 4 starts until you approve this file and `CLAUDE.md`. Every open question in section 5 and every deviation in 3.8 states the default that applies if you approve without comment.

### 0.2 What this plan is built from

| Source | What it is | How it is used |
| --- | --- | --- |
| `AFOI-DELI-First-Iteration-Brief.md` | The contract | Every line is traced in Appendix A |
| Design system, `claude.ai/artifact/5tF3ffSAT6ZmbkqmSmoJtb` (saved 2026-10-03 11:52 UTC) | Brand book, `tokens.json`, five Manrope files, 24 components and 5 proof layouts, `bundle.css`, `bundle.js`, `index.d.ts`, demo dataset, decision register | The only source of colour, type, spacing and components |
| Layout reference, `claude.ai/artifact/4LoB54HMpCL67SZKFTuHYG` (saved with your marks 2026-10-03 13:02 UTC) | Nine artboards: Home, Collection and Product in directions A, B and C | Page structure and section order. Your marks: 17 ticks on 16 sections (one ticked twice) and one X, on seven artboards. Collection C and Product C carry none. |
| `reference/` (53 files) | 21 earlier Afoi Deli concept mock-ups, 27 manufacturer screenshots (Florim, Mutina, Ceramica Cielo, Zucchetti, Sant'Agostino, Fantini), three photographs, two logo PNGs | Evidence of patterns only. No file carries a drawn mark. None is used as an asset: publication rights are unknown, and the logo comes from the design system. Cedit and Quadrodesign are named in the brief but are not in the folder. |
| Package registries and official documentation, read 2026-10-03 | Next.js 16.3.8, next-intl 4.14.9, Zod 4.6.5 | Section 4. Versions are confirmed again at install. |

Two facts about the design system shape everything in section 4. It ships as HTML-string templates (`AfoiDeli.tpl.*`) with one stylesheet and one behaviour script: nothing is React. And `tokens.css` is not a file in the system: it is generated from `tokens.json`.

### 0.3 Your answers (2026-10-03)

| Question | Your answer | Effect |
| --- | --- | --- |
| Languages (the brief's "to confirm") | "Greek + English, Greek at root" | Greek at `/…`, English at `/en/…`; every copy field carries both languages |
| Home opening | "B · Full-bleed image" | Full-width photograph with a caption band, then a centred statement with two actions |
| Product top | "A · Title row, then images" | Title row, then the image stage with thumbnails and caption |
| The X on Collection A | "Use B's version, drop A's" | Downloads beside one collapsible technical table, on a light ground. Your answer keeps ink bands available elsewhere; no page in this iteration uses one outside the footer, because no ticked section does (my proposal). |
| The Material Atelier | "Ignore it for now" | No page, no navigation entry; see section 6 |
| Depth of Inspiration and Showrooms | "Showroom detail pages too" | `/showrooms` plus a page each for Peristeri and Kolonaki; the inspiration page stays one page |
| Pieces the design system lacks | "Approve in SITE_PLAN.md" | The artifact stays unchanged. Section 3.5 is the specification; the pieces are built as site-level components from existing tokens and classes only. |
| Navigation | "Home page, Brands, Collections, Products, Contact, Moodboard, Showrooms" | Section 1.2. The order, the Home item, the two new index pages and the meaning of "Moodboard" are my readings; each is an open question in section 5. |

### 0.4 Order of authority

1. The brief and your answers.
2. The design system, for every colour, typeface, spacing value and component.
3. The layout reference, for page structure and section order: the artboards you picked and the sections you ticked. Where a ticked section uses a value the system does not have, the value is replaced by the nearest token (3.7) or the piece is specified in 3.5. Nothing is improvised.
4. This plan.

## 1. Sitemap and URLs

### 1.1 Pages

English is `/en` followed by the Greek path. Every page exists in both languages.

| Page | Path | Template | Data function | Seed pages |
| --- | --- | --- | --- | --- |
| Home | `/` | `home` | `getPage("home")` | 1 |
| Brands | `/brands` | `brands-index` | `listBrands` | 1 |
| Brand | `/brands/[brand]` | `brand` | `getBrand` | 3 |
| Collections | `/collections` | `collections-index` | `listCollections` | 1 |
| Collection | `/collections/[collection]` | `collection` | `getCollection` | 6 |
| Products | `/products` | `products-index` | `listProducts` | 1 |
| Product | `/products/[product]` | `product` | `getProduct` | 18 |
| Moodboard | `/moodboard` | `moodboard` | `getPage("moodboard")`, `listStories` | 1 |
| Showrooms | `/showrooms` | `showrooms-index` | `listShowrooms` | 1 |
| Showroom | `/showrooms/peristeri`, `/showrooms/kolonaki` | `showroom` | `getShowroom` | 2 |
| About | `/about` | `about` | `getPage("about")` | 1 |
| Contact | `/contact` | `contact` | `getPage("contact")` | 1 |
| Not found | any unmatched path, in the language of its prefix | `not-found` | interface dictionary, `getSite` | |
| Sitemap, robots | `/sitemap.xml`, `/robots.txt` | | `listRoutes` | |
| Design-system preview | `/ds-preview/…` | | the vendored demo data | review builds only; not a site page |

That is 37 pages per language, 74 in all.

How the brief's page list maps: Home, Brands index, Brand, Collection, Product, About and Contact are as listed. "Inspiration / projects" is the Moodboard page. "Showrooms: Peristeri and Kolonaki" is an index and two pages. "The Material Atelier" is deferred at your instruction. The Collections index and the Products index are not in the brief: they come from your navigation.

### 1.2 Navigation

**Header** (system `SiteHeader`). The logo is the Home link: the Greek lockup on Greek pages, the Latin lockup on English pages. Six text items, in the order you gave. Your seventh, "Home page", is carried by the logo; that is my reading (section 5):

| | Greek | English | Path | Shown as current on |
| --- | --- | --- | --- | --- |
| 1 | Brands | Brands | `/brands` | Brands, Brand |
| 2 | Συλλογές | Collections | `/collections` | Collections, Collection |
| 3 | Προϊόντα | Products | `/products` | Products, Product |
| 4 | Επικοινωνία | Contact | `/contact` | Contact |
| 5 | Moodboard | Moodboard | `/moodboard` | Moodboard |
| 6 | Showrooms | Showrooms | `/showrooms` | Showrooms, Showroom |

Tools kept from the system's header: search, `EL / EN` (the same page in the other language), the saved list with its count, and the menu button below 1024px. Changed from the system's header: «Προϊόντα» is a plain link, the products panel with its eleven categories is not rendered, and «Εταιρεία» leaves the header.

**Mobile navigation** (system `MobileNav`): the six links as flat rows, `EL / EN`, and one phone link per showroom.

**Footer** (system `Footer`): the paper logo and a footer line, `[PLACEHOLDER]` in both languages (the design system's own line states a founding year that you have not confirmed, so it is not carried over; section 5); a catalogue column (Brands, Συλλογές, Προϊόντα); a company column (Εταιρεία, which is the About page, then Moodboard, Showrooms, Επικοινωνία); both showrooms (name linking to its page, address, phones, hours); a bottom line with the year and company name, `EL / EN`, and `www.afoideli.gr` under its rule. Left out of the system's footer: the category links (no category pages), Facebook and Instagram (no verified addresses), Privacy and Cookies (no pages; see section 5).

### 1.3 URL rules

- **Form**: lowercase, hyphens, no trailing slash. The same Latin path in both languages.
- **Slugs**: `^[a-z0-9]+(-[a-z0-9]+)*$`, at most 64 characters, one per record for both languages, unique per record type. Collection and product slugs begin with the brand slug and a hyphen, so they are unique without nesting and the brand is visible in the address. Slugs are stored in content, never derived when a page is requested, and frozen once published; a later change needs a redirect entry.
- **Ids**: every record also has an immutable `id` (its file name), used by references and the saved list. It equals the slug when the record is created.
- **Language routing**: next-intl with the default language unprefixed (`localePrefix: "as-needed"`), browser detection off and the language cookie off, so `/` is always Greek and no visitor is redirected by language. `/el/…` redirects to the unprefixed path.
- **Language switch**: one function, `switchLocalePath(pathname, locale)`, serves the header switch, canonical and hreflang. Query and hash are dropped.
- **Canonical and hreflang**: every page has an absolute self-referencing canonical without query, and `hreflang` entries for `el`, `en` and `x-default` (the Greek address). They come from the page's data and are repeated in the sitemap by the same function.
- **Enquiry links**: a page about one record (brand, collection, product, showroom) carries its own form at `#enquiry`, and its actions are `href="#enquiry"` links that also set the request type. Every other page links to `/contact?type=<info|samples|project|showroom>&showroom=<id>#enquiry`. Product context never travels in an address: it comes from the page or the saved list.
- **Review stage** (this iteration): every page is `noindex, nofollow`, `robots.txt` disallows everything and the sitemap is empty. Publishing is a later switch (2.8).
- **Reserved, no route in this iteration**: `/material-atelier`, category routes, `/moodboard/[story]` (story ids are the future slugs), `/privacy`, `/cookies`, `/search`.
- **Old addresses**: the live site's indexed addresses have not been inventoried. Redirects are a launch task (section 6).

## 2. The brand / collection / product schema

### 2.1 Principles

- **One record per file, both languages inside.** Copy is `Localized`, with Greek and English both required. `Text` allows a plain string only for what is written one way in both languages: names as the manufacturer writes them, codes, and values as printed.
- **The design system's contracts come first.** Types keep the names and shapes of `components/index.d.ts` wherever the system has a type (Brand, Collection, Model, Option, FormatRow, TechTable, Download, SetScope, Source, Showroom). What is added or changed is listed in 2.7.
- **One adapter.** `lib/content` turns stored records into the props the ported components take: language resolved, references resolved, numbers formatted. Templates never see a stored record.
- **Hierarchy lives in fields, not folders.** A product names its brand and its collection, so moving a product never moves a file or an address.

### 2.2 Shared types

```ts
type Locale = "el" | "en";
type Id = string;                               // immutable; equals the file name
type Localized = { el: string; en: string };    // copy: both required, both non-empty
type Text = string | Localized;                 // plain string only for names, codes and values as printed
type Status = "placeholder" | "review" | "published";

interface Source { label: string; file: string | null; url?: string; page?: string; retrieved?: string } // retrieved: YYYY-MM-DD
interface Meta {
  id: Id; slug: string; status: Status; sources: Source[];
  order?: number;                               // listing order only
  unknown?: string[]; flags?: string[];         // content register: what sources lack or contradict; never rendered
  seo?: { title?: Localized; description?: Localized };
}

type EntityType = "brand" | "collection" | "product" | "showroom" | "story";
interface EntityRef { type: EntityType; id: Id }
type PageKey = "home" | "brands" | "collections" | "products" | "moodboard" | "showrooms" | "about" | "contact";
type LinkTarget = { page: PageKey } | EntityRef | { external: string };
type EnquiryType = "info" | "samples" | "project" | "showroom";   // the system's four request types
interface Action { label: Localized; target: LinkTarget; enquiry?: EnquiryType; showroom?: Id }

interface ImageRef {
  src: string | null;                           // null renders the system's dot-grid placeholder and its label, «Εικόνα σε αναμονή» / "Image pending"
  width: number | null; height: number | null;  // pixel size of the file; required when src is set
  alt: Localized; caption?: Localized;
  position?: string;                            // object-position for cover crops
  rights: "cleared" | "review" | "none";
  shown?: { role: string; product: string; size: string | null; ref?: EntityRef }[];  // «Στη φωτογραφία», by role
}
interface Option {                              // a colour or a finish
  id: string; name: Text;
  swatch: string | null;                        // the manufacturer's material image, or null; never a colour value
  status: "documented" | "unavailable" | "unknown";
  note?: Localized;
}
interface ProductOption extends Option {        // a product's finish (3.6, item 13)
  image?: number;                               // the position of its photograph in the product's gallery; none shows no photograph
}
interface Surface { id: string; name: string; desc?: Localized; thickness: number[] }
interface MaterialImage { src: string | null; swatch: string | null }
interface FormatRow {
  format: string;                               // the size label exactly as the supplier prints it
  thickness: number | null;                     // millimetres
  codes: Record<string, string | null>;         // option id -> supplier code
  grip?: boolean; label?: string; note?: Localized;
}
interface FormatLegend { badge: string; meaning: Localized }  // what a row's label or badge means, as the source states it
interface SpecRow { label: Localized; value: Text | null }
interface TechTable {
  columns: string[]; source: Localized;         // the source line is required
  rows: { label: Localized; norm: string | null; values: (Text | null)[]; span?: boolean }[];
}
interface Download {
  label: Text; type: "PDF" | "DWG" | "DXF" | "3DS" | "ZIP";
  sizeBytes: number | null; languages: string[]; source: string;
  status: "available" | "request"; file: string | null;   // a request-only document has no file
}
interface SetScope { included: Localized[]; separate: Localized[]; shown: Localized[] }
interface EditorialBlock { eyebrow?: Localized; title: Localized; body: Localized; image: ImageRef; link?: Action }
```

### 2.3 Brand

`Brand extends Meta`.

| Field | Type | Required | Both languages | Read by |
| --- | --- | --- | --- | --- |
| `id`, `slug`, `status`, `sources` | see `Meta` | yes | | addresses, references, stage gate |
| `name` | `string` | yes | written one way | every place the brand is named: card labels, title row label lines, the brand title |
| `legal` | `string` | no | written one way | brand page, caption line under the eyebrow |
| `website` | `string` | no | | brand page, external link |
| `summary` | `Localized` | yes | yes | Brands index tile, search result line |
| `body` | `Localized[]` | no | yes | brand title row: the introduction, one or two short paragraphs |
| `editorial` | `EditorialBlock` | no | yes | brand page editorial split |
| `media.card` | `ImageRef` | no | alt | Brands index tile |
| `media.hero` | `ImageRef` | no | alt, caption | brand page wide photograph |
| `order` | `number` | no | | listing order |
| `seo` | `{ title?, description? }` | no | yes | page metadata |

### 2.4 Collection

`Collection extends Meta`.

| Field | Type | Required | Both languages | Read by |
| --- | --- | --- | --- | --- |
| `id`, `slug`, `status`, `sources` | see `Meta` | yes | | addresses, references, stage gate |
| `name` | `string` | yes | written one way | card, title row, page title |
| `brand` | `Id` | yes | | card brand label, title row label line, back link |
| `category`, `sub` | `string \| null` | no | | not rendered or routed in this iteration; checked against `taxonomy/categories.json` |
| `summary` | `Localized` | yes | yes | card line |
| `intro` | `Localized` | yes | yes | title row introduction, two sentences at most |
| `facts` | `Localized[]` | yes, may be empty | yes | card facts line, title row facts |
| `keyFacts` | `SpecRow[]` | yes, may be empty | labels | Home wide feature, when the collection is its subject |
| `colours` | `Option[]` | yes, may be empty | notes | range: colour swatches; card swatch strip |
| `surfaces` | `Surface[]` | yes, may be empty | descriptions | range: surface list |
| `formats` | `Record<string, FormatRow[]>` keyed by surface id (`"_"` when there are no surfaces) | yes, may be empty | notes | range: size list; format matrix |
| `formatLegend` | `FormatLegend[]` | yes, may be empty | meanings | range: the legend under the size list |
| `material` | `Record<string, Record<string, MaterialImage>>`, colour id then surface id (`"_"` when there are no surfaces) | yes, may be empty | | range: close-up and swatch for each pair |
| `applications` | list of `floor`, `wall`, `outdoor`, `pool`, `worktop` | yes, may be empty | | filters, when a listing has enough values |
| `thickness` | `number[]` | yes, may be empty | | filters, later |
| `formatGroups` | list of `slab`, `tile`, `small`, `brick` | yes, may be empty | | filters, later |
| `media.card` | `ImageRef` | yes | alt | collection card |
| `media.hero` | `ImageRef` | yes | alt, caption | wide photograph under the title row |
| `media.portraits` | `[ImageRef, ImageRef]` | no | alt, caption | application photographs |
| `media.wide` | `ImageRef` | no | alt, caption | application photographs |
| `editorial` | `EditorialBlock` | no | yes | editorial split |
| `technical` | `TechTable` | no | labels | technical disclosure |
| `downloads` | `Download[]` | yes, may be empty | labels | downloads |
| `enquiry.types` | `EnquiryType[]` | yes | | which requests the page offers |

### 2.5 Product

`Product extends Meta`. This is the design system's `Model`. The five things the brief names are in bold.

| Field | Type | Required | Both languages | Read by |
| --- | --- | --- | --- | --- |
| `id`, `slug`, `status`, `sources` | see `Meta` | yes | | addresses, references, stage gate |
| `name` | `string` | yes | written one way | card, title row, page title |
| `brand` | `Id` | yes | | card brand label, title row label line; back link when there is no collection |
| `collection` | `Id \| null` | yes | | title row caption line, back link |
| `category` | `string \| null` | no | | as Collection |
| `type` | `Localized` | yes | yes | function line on the card |
| `summary` | `Localized` | yes | yes | title row, one sentence |
| `features` | `Localized[]` | no | yes | finishes section, feature list |
| **`formats`** | `FormatRow[]` | yes, may be empty | notes | **Formats**: the product formats list |
| `formatLegend` | `FormatLegend[]` | yes, may be empty | meanings | **Formats**: the legend under the formats list |
| **`finishes`** | `ProductOption[]` | yes, may be empty | names, notes | **Finishes**: the swatch group, or the system's segmented control when the supplier gives no material images |
| **`keyFacts`** | `SpecRow[]` | yes, may be empty | labels | **Specs**: key facts |
| `technical` | `TechTable` | no | labels | **Specs**: technical disclosure |
| `scope` | `SetScope` | no | yes | what is included, sold separately, shown in the photograph |
| **`downloads`** | `Download[]` | yes, may be empty | labels | **Downloads** |
| **`enquiry.types`** | `EnquiryType[]` | yes | | **the two actions**: `samples` gives "Request a sample", `showroom` gives "Book a showroom visit" |
| `gallery` | `ImageRef[]` | yes, may be empty | alt, caption | image stage |
| `media.card` | `ImageRef` | yes | alt | product card |
| `media.pair` | `[ImageRef, ImageRef]` | no | alt, caption | asymmetric image pair |
| `media.wide` | `ImageRef` | no | alt, caption | photograph after the statement |
| `detail` | `{ statement: Localized; body: Localized; image: ImageRef }` | no | yes | «Η λεπτομέρεια» split |
| `statement` | `Localized` | no | yes | centred statement |
| `imageMode` | `"context" \| "isolated"` | yes | | cover or contain, on the card and the stage |
| `related` | `EntityRef[]` | no | | related products |

Following the design system's catalogue model, a colour, a size or a finish is never a product. Products are models, decors and pieces; their variants stay inside them.

### 2.6 Other records

```ts
interface Showroom extends Meta {
  name: Localized;
  address: { el: string[]; en: string[] };      // lines, as in the system's type
  phones: string[]; email: string;
  hours: { days: Localized; daysShort?: Localized; time: Localized }[];
  maps: string;                                 // the link «Οδηγίες» opens
  geo: { lat: number; lng: number } | null;
  intro?: Localized; description?: Localized[];
  media: { card?: ImageRef; hero?: ImageRef; portraits?: [ImageRef, ImageRef]; wide?: ImageRef };  // portraits and wide feed the photograph set, as on Collection
}
interface MoodboardStory extends Meta {
  eyebrow?: Localized; title: Localized; body: Localized;
  image: ImageRef; wide?: ImageRef;
  related: EntityRef[];                         // the story's «Στη φωτογραφία» list when image.shown is absent
  credits?: { role: Localized; name: string }[]; // a caption line under the story; only when supplied, never invented
}

interface PageBase { key: PageKey; status: Status; sources: Source[]; flags?: string[];
                     title: Localized; intro?: Localized;
                     seo: { title: Localized; description: Localized } }
interface HomePage extends PageBase {           // fixed keys, not a page builder; title is the centred statement
  opener: { image: ImageRef; caption: Localized; link?: Action };
  lead?: Localized;
  actions: { primary: Action; secondary: Action };
  tiles: { title: Localized; link?: Action;     // exactly five items
           items: { label: Localized; caption: Localized; image: ImageRef; target: LinkTarget }[] };
  collections: { title: Localized; items: Id[] };
  feature: { title: Localized; subject: EntityRef; image: ImageRef; caption: Localized }; // lead and facts come from the subject
  showrooms: { title: Localized };
}
interface AboutPage extends PageBase { opener?: ImageRef; blocks: EditorialBlock[]; facts: SpecRow[] }
interface ContactPage extends PageBase { enquiry: { defaultType: EnquiryType } }
// brands, collections, products, moodboard, showrooms: PageBase only; their items come from records

interface Site {
  status: Status; sources: Source[];
  company: { name: Localized; since: number | null; email: string; web: string; vat: string | null; gemi: string | null };
  navigation: { header: NavItem[]; footer: { title: Localized; items: NavItem[] }[] };
  footer: { line: Localized; social: { label: string; url: string }[] };
  assist: { title: Localized; body: Localized };  // the help block under listings; content, not interface
  seo: { titleTemplate: Localized; description: Localized; image: ImageRef | null };
}
interface NavItem { id: string; label: Localized; target: LinkTarget }
interface Category { id: string; label: Localized; proposed?: boolean;
                     subs: { id: string; label: Localized; proposed?: boolean }[] }
```

`Site` is stored in two files: `site/settings.json` holds every key except `navigation`, and `site/navigation.json` holds `navigation`. `site/redirects.json` is a list of `{ from, to }` pairs, validated and unused in this iteration.

Which section reads each of these fields (their types, and whether they are required or in both languages, are in the declarations above):

| Record and field | Read by |
| --- | --- |
| `Showroom.name`, `address`, `phones`, `email`, `hours`, `maps` | `ShowroomCard` on Home, Showrooms, Showroom, About and Contact; the footer; the phone links in the mobile navigation; the form's showroom choice |
| `Showroom.hours[].daysShort` | the footer's short hours |
| `Showroom.intro` | Showroom title row |
| `Showroom.description` | Showroom, the text beside the card |
| `Showroom.media.card` | Showrooms, the photograph above each card |
| `Showroom.media.hero` | Showroom, wide photograph |
| `Showroom.media.portraits`, `media.wide` | Showroom, photograph set |
| `Showroom.geo` | nothing in this iteration: there is no map |
| `MoodboardStory.eyebrow`, `title`, `body`, `image` | Moodboard, one editorial split per story |
| `MoodboardStory.wide` | Moodboard, the optional wide photograph after a story |
| `MoodboardStory.related`, `credits` | Moodboard, the «Στη φωτογραφία» list and the credit line |
| `PageBase.title`, `intro` | the page intro of every page without an artboard; on Home, `title` is the centred statement |
| `PageBase.seo` | page metadata |
| `HomePage.opener` | Home, opener figure |
| `HomePage.lead`, `actions` | Home, statement |
| `HomePage.tiles` | Home, entry tiles |
| `HomePage.collections` | Home, collections grid |
| `HomePage.feature` | Home, wide feature |
| `HomePage.showrooms` | Home, the showrooms heading |
| `AboutPage.opener`, `blocks`, `facts` | About: wide photograph, editorial splits, sourced facts |
| `ContactPage.enquiry.defaultType` | Contact form: the request type when the address names none |
| `Site.company` | footer bottom line; the contact list on Contact |
| `Site.navigation` | header, mobile navigation, footer columns |
| `Site.footer` | footer line and social links |
| `Site.assist` | assist block |
| `Site.seo` | default metadata |

### 2.7 Where these types differ from the design system's `index.d.ts`

1. `Localized` requires English (optional in the system) so that parity can be checked. Paired lists (`facts`, scope items) are `Localized[]`, so an entry cannot exist in one language only.
2. `Model` is stored as `Product`. The system's free-text `programme` becomes `collection: Id | null`. The system's `Programme` (kitchen compositions) is deferred with kitchen pages.
3. `Collection.decors` is not embedded: products point to their collection, and the collection page lists them.
4. `Colour` merges into `Option`. `Option.name` and `Download.label` are `Text`, so a name written one way is stored once. `Surface.image` is dropped: the close-up comes from `material`.
5. `Model.format`, `thickness` and `codes` become `formats: FormatRow[]`; `Model.image` becomes `media.card`; `Model.media` is renamed `imageMode`, because `media` is the image map as on `Collection`.
6. `Image` becomes `ImageRef`: `src` may be null, pixel size and `rights` are added, and `shown` rows are objects so that a row can link to its product.
7. `Download` stores `sizeBytes`, `languages` and `file` in place of the pre-formatted `size`, `lang` and `url`, because the decimal separator differs by language. The data layer restores the system's shape.
8. `Showroom.hours` is `{ days, time }` in place of `{ el, en, t, tEn? }`.
9. `FormatRow.thickness` may be null and `TechTable.source` is required.
10. New, with no system contract: `Meta`, the Brand fields beyond `id`, `name` and `legal`, `MoodboardStory`, page records, `Site`, `EditorialBlock`, `LinkTarget`.
11. `Source` adds `url`, `page` and `retrieved`, and its `file` may be null.
12. The system's `kind` field is dropped: the record's folder says what it is.
13. Optional system fields that the templates branch on are required. The lists may be empty: on Collection `surfaces`, `formats`, `material`, `applications`, `thickness`, `formatGroups` and `downloads`; on Product `keyFacts`, `finishes`, `gallery` and `downloads`; and `Surface.thickness`. `Collection.intro` and `Product.summary` are required copy. `Collection.category` may be null.
14. An unknown value is null, not omitted: `FormatRow.codes`, `MaterialImage`, a technical row's `norm` and `values`, a key fact's `value`. `FormatRow.note` and `TechTable.source` are `Localized`. `Download.type` is the closed list.
15. `Category` uses `label` and `proposed` in place of `el`, `en` and the system's asterisk marker.
16. `Showroom` adds `geo`, `intro`, `description`, `media` and `hours[].daysShort`.
17. `FormatLegend` is new: the system keeps the legend's text in its interface dictionary.
18. `flags` are never rendered. The system shows a contradicted value, marked for checking, in drafts; here a flagged record is not published until the conflict is resolved.

### 2.8 "Never invent specs", as rules the build enforces

**Schemas.** One strict Zod schema per stored type; unknown keys fail. A broken file stops the build with the file name and the field path.

**Integrity pass.** It collects every problem and fails once:

1. The file name equals `id`. Slugs match the format, are unique per type, and collection and product slugs begin with the brand slug.
2. Every `brand`, `collection`, `category`, `EntityRef`, navigation target and `related` entry resolves. A product's brand equals its collection's brand.
3. `FormatRow.codes` keys are option ids of the same record: colours on a collection, finishes on a product. `formats` keys and the inner keys of `material` are surface ids of the same record, or the single key `"_"` when it has no surfaces; the outer keys of `material` are colour ids. Every `FormatRow.label` is a `badge` in the record's `formatLegend`. Every technical row has as many values as there are columns.
4. A non-null `src`, `swatch` or `file` exists under `public/`, and an `ImageRef`'s `width` and `height` match the file. A download with status `available` has a file and a size; with status `request` it has neither.
5. Parity: every `Localized` has non-empty Greek and English, and either both carry `[PLACEHOLDER]` or neither does.

**Placeholders.** Copy means every `Localized` or `Text` content field. A string that is not a confirmed fact begins with the literal `[PLACEHOLDER] ` and names its slot and limit, for example `[PLACEHOLDER] Collection introduction, two sentences at most`. It never imitates real copy. A record that contains one has status `placeholder` or `review`. A missing image is `src: null`, never a stand-in file.

**Gates.**

- A `placeholder` record holds no measured value: `thickness`, `sizeBytes`, `since`, `geo` and every numeric list are null or empty. A number there is an error. (Image pixel sizes and `order` are not measured facts.)
- A `published` record holds no `[PLACEHOLDER]`, names at least one source, has no `flags`, has `rights: "cleared"` on every image with a file, and has no null inside a declared row.
- Always: a `swatch` is an image path (colour values are rejected). Values in `keyFacts`, `technical` and `formats` are stored as the supplier prints them, never rounded or converted.

**Rendering.** A section renders when its record declares it: a non-empty list or a present object. In a review build a null value inside a declared row shows as `[PLACEHOLDER]`. In a production build only published records are served.

**Stages.** `SITE_STAGE=review` (the default, and the only stage in this iteration): everything renders and nothing is indexable. `SITE_STAGE=production`: the data layer serves only `published` records, and a published record that references a hidden one fails the check.

**`npm run content:check`** runs the schemas and the integrity pass without a build, prints problems grouped by file and exits with an error. `--stage=production` adds the publish gates. It runs before every build. Each rule has a unit test with a failing fixture, written first.

### 2.9 Files

```
content/
  site/settings.json          company, footer line, assist block, defaults for metadata
  site/navigation.json        header items, footer groups
  site/redirects.json         old address -> new address (empty for now)
  taxonomy/categories.json    the system's eleven categories and their sub-categories
  pages/<PageKey>.json        home, brands, collections, products, moodboard, showrooms, about, contact
  brands/<id>.json            3 files
  collections/<id>.json       6 files
  products/<id>.json          18 files
  showrooms/<id>.json         peristeri, kolonaki
  moodboard/<id>.json         stories
messages/el.json, en.json     interface strings only; never content
public/media/<type>/<id>/     images (empty in the seed)
public/downloads/<brand-id>/  supplier documents (empty in the seed)
```

Directories are flat per type, like the addresses and like the post types a WordPress source would have.

### 2.10 Seed content

Every brand, collection, product, story and page record in the seed has status `placeholder`, an empty `sources` list, null in every measured field and null in every image. The two showroom records, the site record and the category list are the exceptions described below; the first two are also in section 5. Nothing is copied from the design system's supplier data into the site's content: its rights and its availability through Afoi Deli are unconfirmed. That dataset is used only by the component tests and the preview route.

- **Brands (3)**: `brand-a`, `brand-b`, `brand-c`, named `[PLACEHOLDER] Brand A` and so on.
- **Collections (6)**, two per brand: `brand-a-collection-1`, `brand-a-collection-2`, and likewise for b and c. Each exercises a different state of the collection template:
  - a-1: every section. Colours, surfaces, format rows for more than one surface (so the format matrix renders), a format legend, key facts (read by the Home wide feature, whose subject it is), technical table, two downloads, both photograph slots, an editorial block.
  - a-2: required fields only, the thinnest page.
  - b-1: colours without surfaces.
  - b-2: a technical table and downloads only: the files and technical data section alone.
  - c-1: nine colours with long names, to exercise the "show all" control.
  - c-2: photographs and an editorial block only.
- **Products (18)**, three per collection: `brand-a-product-1` to `brand-a-product-6`, and likewise for b and c. Each collection holds one of each profile:
  - **Complete**: every section present. Format rows, finishes, key facts, a technical table, scope and downloads are declared with `[PLACEHOLDER]` labels, and each value that would be a fact is null, so it shows as `[PLACEHOLDER]`. Gallery slots, detail, statement, image pair and wide photograph are present with null images. Related products are set.
  - **Partial**: finishes as names only, a few key facts, one download, one gallery slot, an image pair.
  - **Bare**: required fields only.
- Every option in the seed has status `unknown`: a placeholder cannot claim that a source documents it. The documented and unavailable states are shown on the preview route with the system's own demo data.
- Every download in the seed is request-only and has no file.
- **Showrooms (2)**: `peristeri` and `kolonaki`, status `review`. Address, phones, email, hours and map link are the values the design system recorded from afoideli.gr on 2026-10-03, with that source named; coordinates null; introduction and description `[PLACEHOLDER]`. See section 5 for the alternative.
- **Site**: company name, email and web address from the same source, status `review`; founding year, VAT and registry numbers null; footer line and assist text `[PLACEHOLDER]`; no social links. The navigation labels are the ones in 1.2. See section 5.
- **Taxonomy**: `taxonomy/categories.json` holds the design system's eleven categories and sub-categories with the system's own Greek and English labels. They are the system's vocabulary, not supplier data and not copy, and nothing renders them in this iteration.
- **Pages and Moodboard**: eight page records and four stories, all copy `[PLACEHOLDER]` in both languages. The five home tiles point at the five sections (section 5).

### 2.11 The data layer, `lib/content`

Templates import `@/lib/content` and nothing else for content. Client components may also import the pure `@/lib/content/routes`.

```ts
type List<T> = { items: T[]; total: number };
type ListQuery = { brand?: Id; collection?: Id; category?: string; sort?: "recommended" | "az" };

getSite(locale): Promise<SiteView>
getPage<K extends PageKey>(locale, key: K): Promise<PageView<K>>
listBrands(locale, q?): Promise<List<BrandCard>>             getBrand(locale, slug): Promise<BrandView | null>
listCollections(locale, q?): Promise<List<CollectionCard>>   getCollection(locale, slug): Promise<CollectionView | null>
listProducts(locale, q?): Promise<List<ProductCard>>         getProduct(locale, slug): Promise<ProductView | null>
listShowrooms(locale): Promise<List<ShowroomView>>           getShowroom(locale, slug): Promise<ShowroomView | null>
listStories(locale): Promise<List<StoryView>>
getSearchIndex(locale): Promise<SearchEntry[]>               // brands, collections, products: name, meta line, href, thumbnail
listSlugs(type): Promise<string[]>                           // for generateStaticParams
listRoutes(): Promise<RouteEntry[]>                          // for the sitemap
```

- **Every function is async, every function that returns copy takes the language first, and a record that does not exist comes back as `null`.** The page then calls `notFound()`. This holds today with JSON and tomorrow with a network source.
- **View models** carry the design system's prop names with every `Localized` already a string, numbers formatted for the language, references resolved one level deep to cards, and a final `href`. Page views add `alternates` (`el`, `en`, `x-default`) and `seo`. A template never sees a stored type, another record's id, a file path or a language branch.
- **Source and adapters.** A `ContentSource` interface (`site()`, `page(key)`, `all(type)`, `bySlug(type, slug)`) returns stored records. `sources/json.ts` reads `content/**` once, validates and freezes. `sources/memory.ts` serves fixtures to tests. `sources/wordpress.ts` comes later. Pure resolvers turn a record and a language into a view, so every adapter yields identical views.
- **Addresses in one place.** `routes.ts` is pure: `pathFor(type, slug, locale)` and `switchLocalePath(pathname, locale)`. It adds the `/en` prefix, the `#enquiry` anchor and the contact query. Views carry final hrefs and components pass them to `next/link`; no component builds a path.
- **Boundary.** `import "server-only"` sits in `lib/content/index.ts` alone, so the schemas and checks also run from the command line and in tests. A lint rule forbids importing `content/**`, the adapters, the schemas or `node:fs` from `app/**` and `components/**`; a test repeats the check.
- **Caching** stays inside the layer. Files under `app/` export only the page component, `generateStaticParams` and `generateMetadata`.

### 2.12 Later: WordPress

Post types `brand`, `collection`, `product`, `showroom` and `moodboard_story`; a taxonomy for `category`; pages keyed by `PageKey`; an options page and menus for `Site`. Field groups mirror the stored types: repeaters for `formats`, `finishes`, `keyFacts`, technical rows, `downloads`, `sources` and `facts`; relationship fields for `brand`, `collection` and `related`. WordPress translation plugins keep one post per language, linked as a group; the adapter merges the Greek and English posts into one stored record and runs the same schemas and integrity pass. Templates do not change because they import functions and view types only, every function is already async and language-first, views hold final hrefs, and copy is plain paragraphs. The choice of plugin changes only the adapter.

## 3. Components mapped to the design system

### 3.1 How to read this section

- **[S]** a system component: it has a README in the design system.
- **[H]** a system helper: a class, a template or a pattern of the proof pages that exists in `bundle.css` or `bundle.js` but has no README.
- **[M-n]** a missing piece, specified in 3.5.
- **✓** a section you ticked. Sections without a tick say where they come from.

The brief's rule governs the whole section: every colour, typeface, spacing value and component comes from the design system; what is missing is listed here, not improvised. Under your answer, 3.5 is the approved specification for each missing piece once you approve this plan.

### 3.2 Where each of your marks lands

| Artboard | Marked | Lands in |
| --- | --- | --- |
| Home A ✓ | «Κουζίνες»: wide photograph, caption, lead text and facts | Home, wide feature [M-9] |
| Home B ✓ | «Πλακάκια ανά όψη»: header with link, five 4:5 tiles | Home, five entry tiles [M-3, M-5] |
| Home C ✓ | «Συλλογές και προγράμματα»: header with count, collection cards | Home, collections grid [M-3, S] |
| Collection A ✓ | Title row placed before the photograph | Collection, title row [M-4] |
| Collection A ✓ | Colour picker with material swatches and names | Collection, range [M-6] |
| Collection A ✓ | «Διακοσμητικά και ψηφιδωτά» cards | Collection, its products [S] |
| Collection A ✗ | Ink band with technical table and files | Not used |
| Collection A ✓ | Samples request band on warm stone | Collection, samples band [S] |
| Collection B ✓ | Surface list with close-up and sizes | Collection, range [M-6] |
| Collection B ✓ | Application photographs: two portraits and one wide | Collection, photographs [M-10] |
| Collection B ✓ | «Διακοσμητικά και ψηφιδωτά» tiles | Collection, its products (merged with A's) [S] |
| Collection B ✓✓ | Technical data folded beside the files | Collection and Product, downloads and technical data [S, M-8] |
| Product A ✓ | Large light name and its title row | Product, title row [M-4] |
| Product A ✓ | «Η λεπτομέρεια»: photograph beside a statement | Product, detail split [S] |
| Product B ✓ | Centred title under the opening photograph | Not carried over: you chose A's title row |
| Product B ✓ | Asymmetric image pair | Product, image pair [M-7] |
| Product B ✓ | Centred statement into a full-width photograph | Product, statement and photograph [M-2, H] |

### 3.3 Page compositions

Every page is `.ad-page` > skip link, `SiteHeader` [S], `main` with the section rhythm [M-11], `Footer` [S]; the mobile navigation, search and saved-list drawers and the toast are [S]. All content sits in `.ad-wrap` [H], except the Home opener. A section renders only when its record declares it. Each view has one primary action.

**Home**

1. Opener photograph with caption band [M-1]. Your answer (direction B).
2. Centred statement, the page's `h1`, with two actions [M-2]. Your answer (direction B). The actions are authored in the page record; in the seed the primary leads to Contact with the showroom request preset and the secondary to Products.
3. Five entry tiles: header with an arrow link [M-3], five tiles across [M-5]. Home B ✓.
4. Collections: header with a count [M-3], `CollectionCard` [S] in `.ad-grid--collections` [H]. Home C ✓. The artboard drew four across; the system's grid is three.
5. Wide feature, titled by its content [M-9]. Home A ✓. Its subject is one collection or product chosen in the page record.
6. Showrooms: the system's section head [H], two `ShowroomCard` [S] in `.ad-showrooms` [H]. In all three artboards, unticked.

**Collection**

1. Back link to the brand [H]. System rule: one back link, no breadcrumbs.
2. Title row [M-4]: brand, collection name, introduction, facts, «Ζητήστε δείγματα» (primary), save. Collection A ✓.
3. Page index [H, `.ad-pagenav`]: anchors to the range, the products and the files. Added, because the range no longer opens the page.
4. Wide photograph with caption [H, `.ad-media--wide` with `.ad-figcaption`], inside the page width. Artboard A, unticked.
5. Range [M-6]: colour swatches (Collection A ✓) with the surface list, close-up and sizes (Collection B ✓).
6. Format matrix, `FormatMatrix` [S]. Added: the system pairs it with the range. Rendered only when the record has size rows for two or more surfaces.
7. Application photographs [M-10]. Collection B ✓.
8. The collection's products: the system's section head [H], `ModelCard` [S] in `.ad-grid--models` [H]. Collection A ✓ and B ✓. The artboards drew four and six across; the system's grid is three.
9. One `EditorialSplit` [S], optional. Artboard A, unticked. It comes after the range, as the system requires.
10. Files and technical data: `Downloads` [S] beside the technical table of `SpecTable` [S] inside a disclosure [M-8], on a white ground. Collection B ✓✓.
11. Samples band: `.ad-section.ad-section--subtle` and `.ad-enquiry` [H], copy on the left, `EnquiryForm` [S] on the right with the samples request preset and the colour and surface chosen in the range attached. Collection A ✓. This is the page's `#enquiry` form.

**Product**

1. Back link to the collection, or to the brand when the product has no collection [H].
2. Title row [M-4]: brand with the collection as caption, product name, one-sentence summary, «Ζητήστε δείγματα» (primary) and «Ραντεβού σε showroom» (secondary). Product A ✓ and your answer. The second action is added to meet the brief; the system allows one primary action per view, so it is a secondary button.
3. Image stage with thumbnails, counter and caption [M-13], then the «Στη φωτογραφία» list [H, `.ad-shown`] when the first image has one. Your answer.
4. Page index [H]: anchors to finishes, formats, specifications and files. Added, so the brief's four modules are one step from the top.
5. Finishes, formats, specifications. `.ad-cols` [H]: on the left the finishes as a `Swatch` group [S], or as the system's segmented control [H, `.ad-segmented`] when the supplier gives no material images, then the features [H, `.ad-features`], the save button and the system's availability note (`Feedback` [S]), then the formats list [M-12]; on the right the key facts of `SpecTable` [S] and `SetScope` [S] when sourced. These come before the story, as the system requires on catalogue pages.
6. «Η λεπτομέρεια»: `EditorialSplit` [S] with its 4:5 image option. Product A ✓.
7. Asymmetric image pair [M-7]. Product B ✓.
8. Centred statement [M-2], then a wide photograph with caption [H] inside the page width. Product B ✓.
9. Files and technical data: `Downloads` [S] beside the disclosure [M-8].
10. Enquiry band [H, `.ad-section.ad-section--subtle` with `.ad-enquiry`; S]: the form, with the request type preset by the action used and the product attached. This is the page's `#enquiry` form.
11. Related products: the system's section head [H], `ModelCard` grid [S]. Both artboards, unticked.

The system's labels for the two actions are «Ζητήστε δείγματα» / "Request samples" and «Ραντεβού σε showroom» / "Book a showroom visit". The brief writes "Request a sample"; the system's wording is used unless you prefer the brief's.

**Pages without an artboard.** Composed from system components and helpers, reusing the pieces of 3.5. No new pattern is introduced for them.

- **Brands**: page intro [H: `.ad-stack` with `.ad-h1` and one `.ad-muted.ad-measure` sentence, as on the system's category page] → count line [H, `.ad-listhead` with `.ad-resultcount`] → entry tiles [M-5] in `.ad-grid--collections`, three across → assist block [H, `.ad-assist`].
- **Brand**: back link to Brands [H] → title row [M-4] with «Ζητήστε πληροφορίες για {brand}» → wide photograph with caption [H] → collections: header with a count [M-3], `CollectionCard` grid [S] → one `EditorialSplit` [S], optional → products: header with a link [M-3], `ModelCard` grid [S] → enquiry band with `EnquiryForm` [S], information request preset.
- **Collections**: page intro [H] → `FilterBar` [S] (facet: brand; sort; count; chips; empty state) → `CollectionCard` grid [S] → assist block [H]. This is the system's category proof without `CategoryTabs`.
- **Products**: page intro [H] → `FilterBar` [S] (facets: brand, collection) → `ModelCard` grid [S] → assist block [H].
- **Moodboard**: page intro [H] → stories as `EditorialSplit` [S], alternating its normal and reverse forms, each ending in a «Στη φωτογραφία» list [H] that links to the exact collections or products; an optional wide photograph with caption [H] after a story → assist block [H]. The system's README names Moodboard as the place for several editorial splits.
- **Showrooms**: page intro [H] → `.ad-showrooms` [H]: for each showroom a 3:2 photograph [H, `.ad-media--3x2`], a `ShowroomCard` [S] and an arrow link to its page. «Κλείστε ραντεβού» leads to Contact with that showroom preset.
- **Showroom**: back link to Showrooms [H] → title row [M-4] with «Κλείστε ραντεβού» → wide photograph with caption [H] → `.ad-cols` [H]: `ShowroomCard` [S] on five columns, description in `.ad-body-lg` on six → photograph set [M-10] → enquiry band with `EnquiryForm` [S], showroom request and this showroom preset → the other showroom's card under the system's section head.
- **About**: page intro [H] → wide photograph with caption [H] → two or three `EditorialSplit` [S], alternating → sourced facts as `SpecTable` key facts [S], only if sourced → two `ShowroomCard` [S] → assist block [H].
- **Contact**: page intro [H] → `.ad-enquiry` [H]: on the left `.ad-contactlist` [H]; on the right `EnquiryForm` [S], request type from the address, information by default → two `ShowroomCard` [S].
- **Not found**: page intro [H] → `.ad-btnrow` [H] with a primary button to Home and a secondary to Products → assist block [H].

`FilterBar` follows the system's rule: a facet is offered only when the listing holds at least two values for it. The assist block's text comes from content (`Site.assist`), not from the system's dictionary, because the system's text contains a claim no source supports.

### 3.4 The design system's 24 components

| Component | Used on | Server or client | Notes |
| --- | --- | --- | --- |
| `Button` | every page | server; client inside toggles | labels from the dictionary |
| `CategoryTabs` | not used: no category pages | server | ported at the end of step 1.7 |
| `CollectionCard` | Home, Brand, Collections | server, with a client save toggle | |
| `CompositionModule` | not used: kitchen pages are deferred | server | ported at the end of step 1.7 |
| `Downloads` | Collection, Product | server | |
| `EditorialSplit` | Collection, Product, Brand, Moodboard, About | server | deviation 8 in 3.8 |
| `EnquiryForm` | Brand, Collection, Product, Showroom, Contact | client | demo mode |
| `Feedback` | forms, saved list, availability notes | notices server, toast client | |
| `FilterBar` | Collections, Products | client | |
| `Footer` | every page | server | content from `Site` |
| `FormatMatrix` | Collection, when the record has it | server | |
| `Gallery` | Product, on the wide stage [M-13] | client | |
| `InfoPanel` | not used as a panel | server | its heading moves to the title row; its contents appear in the finishes section |
| `Logo` | header, footer, mobile navigation | server | lockup by language and ground |
| `MobileNav` | every page | client | |
| `ModelCard` | Brand, Collection, Product, Products | server, with a client save toggle | |
| `RangeExplorer` | not used as built (deviation 11) | client | its swatches, size list and badges are reused by the range selector [M-6] |
| `Search` | every page | client | fed by `getSearchIndex` |
| `SetScope` | Product, when sourced | server | |
| `Shortlist` (the saved list) | every page | client | |
| `ShowroomCard` | Home, Showrooms, Showroom, About, Contact | server | |
| `SiteHeader` | every page | server shell with client parts | no products panel |
| `SpecTable` | Home feature, Collection, Product, About | server | key facts and technical table |
| `Swatch` | Collection range, Product finishes, card strips | group client, strip server | |

`Cover` and the five proof layouts are reference material, not site components. `bundle.js` is the reference for markup and behaviour: it is ported to React and never loaded by the site. All 24 are ported in step 1 of the checklist, including the two no page uses yet (`CategoryTabs`, `CompositionModule`) and the two whose parts are reused but which are not rendered as built (`InfoPanel`, `RangeExplorer`), because the brief puts tokens, fonts and components first.

### 3.5 Missing pieces: specifications

All of them live in `components/site`, with one stylesheet, `styles/site.css`, loaded after `bundle.css`. Every colour, spacing, radius, border, shadow, duration and ratio value in it is a `var(--token)`, or a `calc()` of tokens. Text styles come from existing `.ad-*` and `.type-*` classes in the markup. The only queries are `@container page` at 600 and 1024px. Every class it defines begins `site-`. `bundle.css` is never edited.

**M-1 Opener figure.** Home opener.
- Structure: `figure.site-bleed`, a direct child of `main` and outside `.ad-wrap`, so it spans `.ad-page` to the window edge. Inside it `.ad-media.ad-media--wide` > `img`, then `figcaption.ad-wrap` with `.ad-caption` naming the products by role on the left and an optional `.ad-arrowlink` on the right.
- Values: the caption row is flex, wrapping, space-between, centred; gap `space-2` between rows and `space-6` between columns; padding-top `space-3`.
- Widths: the frame follows the system class: 4:5 below 1024px, `aspect-wide` from 1024px.
- Accessibility: no text on the image. Alt text describes the scene and names the product. The image loads eagerly. With no photograph, `.ad-media--empty` shows the dot grid and the system's label, «Εικόνα σε αναμονή» or "Image pending".
- New CSS: `.site-bleed` and its caption row.
- Open point: between 600 and 1023px a full-width 4:5 frame is very tall. The only other landscape token is `aspect-editorial` (3:2), whose stated use is editorial image-and-text modules, so the system class is used as it is (section 5).

**M-2 Statement.** Home, Product.
- Structure: inside `.ad-wrap` > `.ad-cols`, one block `.site-statement` on columns 4 to 9 from 1024px and full width below, its children centred. In order: `.ad-eyebrow` (required, because the system's lead rule never stands alone; its word is an interface string for the page type); the statement in `.ad-display`, an `h1` on Home and a `p` on Product; an optional `.ad-body-lg.ad-muted` line; an optional centred `.ad-btnrow` with one `.ad-btn--primary` and one `.ad-btn--secondary`.
- Values: gap `space-6`. On Home the block has padding-block `space-32` from 1024px (the token's stated use is editorial openers), `space-section` from 600px and `space-section-sm` below, in place of the section gap. On Product it takes the ordinary section rhythm and nothing more.
- New CSS: `.site-statement`: the column placement (`grid-column: 4 / span 6` on the system's twelve columns; the system's own start classes cover columns 6 to 9), the centring, and the Home padding.
- One per page. Deviation 5 in 3.8.

**M-3 Section header with link or count.** Home, Brand.
- Structure: `div.site-headrow` with `h2.ad-h2` on the left and, on the right, either `.ad-resultcount` or `.ad-arrowlink`. The section is labelled by its `h2`.
- Values: flex, wrapping, space-between, bottom-aligned; gap `space-4`; padding-bottom `space-4`; a bottom `border-hairline` in `color-border-subtle`; margin-bottom `space-8`.
- Use: only where a link or count sits on the right. Everywhere else the system's own section head applies: eyebrow with lead rule, then `h2.ad-h2`.
- Home B drew no hairline and Home C drew one; the hairline is kept in both.

**M-4 Title row.** Collection, Product, Brand, Showroom.
- Structure: `.ad-cols.site-titlerow` with three cells: `.ad-span-3` holding the label line and one `.ad-caption` line; `.ad-span-5` holding the `h1`; `.ad-span-4` holding `.ad-body-lg`, an optional `.ad-facts` list and `.ad-btnrow`.
- Label line: on Collection and Product it is the manufacturer in `.ad-brand-label`, the system's style for that line, with no lead rule. On Brand and Showroom it is the page-type word in `.ad-eyebrow`.
- Contents: Collection: brand | collection name | introduction, facts, «Ζητήστε δείγματα», save. Product: brand, with the collection as caption | product name | summary, «Ζητήστε δείγματα», «Ραντεβού σε showroom». Brand: the word Brand, with the legal name as caption | brand name | introduction, «Ζητήστε πληροφορίες για {brand}». Showroom: the word Showroom | showroom name | introduction, «Κλείστε ραντεβού».
- Type: the name is `.ad-display` on Collection and Product and `.ad-h1` on Brand and Showroom (deviation 1 in 3.8). A long name wraps inside its cell with `overflow-wrap: anywhere` and `hyphens: auto`, as `.ad-card__name` does.
- Values: cells bottom-aligned; padding-top `space-8`, padding-bottom `space-10`; row gap `space-4` when the cells stack below 1024px.
- Buttons: on Product the primary is `.ad-btn--primary.ad-btn--lg`, the size the system's `InfoPanel` gives a model's main action. On Collection, Brand and Showroom it is `.ad-btn--primary` at the default size, as on the system's collection page. The others are `.ad-btn--secondary`. On Collection the save is the system's secondary save button with `aria-pressed` and its label swap.
- New CSS: `.site-titlerow`: alignment, padding, wrapping.

**M-5 Entry tile and the five-across row.** Home, Brands.
- Structure: the system card reduced to three parts: `.ad-card` > `.ad-card__media` > `.ad-media.ad-media--4x5` > `img`; then `.ad-card__body` holding `.ad-card__name` > `a`, the link stretched over the card, and one `.ad-card__type` line. No save toggle, facts or swatches.
- Grid on Brands: `.ad-grid.ad-grid--collections`, the system's one, two and three across.
- Grid on Home: `.ad-grid.ad-grid--models.site-grid--five`: two across below 1024px, as the system's model grid; five across from 1024px, by setting the system grid's own column-count property inside `@container page (min-width: 1024px)`. Gaps are the system grid's. Exactly five tiles. The count of five is not a token (the layout tokens hold 12, 8 and 4): it is the layout decision in deviation 2.
- New CSS: `.site-grid--five`. Deviation 2 in 3.8.

**M-6 Range selector.** Collection.
- Structure: `.ad-cols` with three `.ad-span-4` cells from 1024px.
  - Cell 1: the colours as the system's large swatch group (`.ad-optiongroup`, `.ad-swatches`, `.ad-swatch--lg`), with its check badge and its legend repeating the choice. Under it the surface list: a `radiogroup` whose rows are full-width `role="radio"` buttons, each with the surface name in `.ad-h3` and one `.ad-body-sm.ad-muted` line giving the description and thicknesses as recorded.
  - Cell 2: `figure` with `.ad-media.ad-media--1x1` and `.ad-figcaption`: the material close-up for the chosen colour and surface.
  - Cell 3: the system's `.ad-formatlist` rows with `.ad-badge` and code; the legend in `.ad-legend`, the class the system uses under `FormatMatrix`; a `.ad-btn--secondary` «Ζητήστε δείγματα» that carries the chosen colour and surface into the form; and a `.ad-btn--ghost` save.
- Values: a surface row has padding-block `space-4` and a top `border-hairline` in `color-border-subtle`. The checked row has a top `border-strong` in `color-border-strong`, with its top padding reduced by the difference, a `calc()` of the three tokens, so nothing moves.
- Behaviour: roving tabindex; arrow keys move and select. A surface the chosen colour lacks is `aria-disabled` with a written note. The selection updates the image, the size list, a `role="status"` line and what the form receives.
- Widths: below 1024px the cells stack in order.
- Content: the legend and the meaning of each badge come from the record's `formatLegend`, not from the interface dictionary.
- New CSS: the surface list rows.
- It replaces `.ad-explorer` and its segmented control on this page. The four-column size table drawn in the artboards becomes the system's size list. Deviation 11 in 3.8.

**M-7 Asymmetric image pair.** Product.
- Structure: `.ad-cols` with bottom-aligned cells: `figure.ad-span-7` holding `.ad-media.ad-media--4x5`, `figure.ad-span-5` holding `.ad-media.ad-media--1x1`, each with `.ad-figcaption`. Stacks below 1024px.
- New CSS: the bottom alignment. An editorial module, never placed inside a catalogue grid.

**M-8 Disclosure.** Collection, Product.
- Structure: `.ad-accordion` > one `div`, the item (the stylesheet draws the item's bottom hairline on that `div`) > an `h3` containing `.ad-accordion__btn` with `aria-expanded`, `aria-controls` and the chevron-down icon, then `.ad-accordion__panel` carrying the `hidden` attribute and holding `.ad-tablewrap` > `.ad-table.ad-table--tech` with its source line. The `h3` is added by this plan, so that the disclosure has a heading; the system's item has the button directly in the `div`. Closed by default.
- Layout: `.ad-cols`, `Downloads` on `.ad-span-4`, the disclosure on `.ad-span-7.ad-start-6`.
- No new CSS. Deviation 9 in 3.8.

**M-9 Wide feature.** Home.
- Structure: the section header [M-3]; a `figure` inside `.ad-wrap` with `.ad-media.ad-media--wide` and `.ad-figcaption`; then `.ad-cols` with the lead in `.ad-body-lg.ad-span-6` and, on `.ad-span-5.ad-start-8`, the facts as `.ad-specs` and an `.ad-arrowlink` to the subject.
- Content: lead and facts are read from the subject record, so nothing is written twice and no fact is invented.
- No new CSS.

**M-10 Photograph set.** Collection, Showroom.
- Structure: `.ad-pair` holding two `figure`s with `.ad-media.ad-media--4x5` and captions by role, then one `figure` with `.ad-media.ad-media--wide` and its caption. The section has a heading for assistive technology only (`.ad-sr`).
- Values: vertical gap `space-6`. `.ad-pair` stays two across on phones, as in the system.
- New CSS: the vertical gap.

**M-11 Section rhythm.** Every page.
- `main.site-main > * + *` has margin-top `space-section-sm`, and `space-section` from 600px. `main` has padding-top `space-8` unless the opener figure comes first.
- A band carries both `.ad-section` and `.ad-section--subtle`: the first supplies the band's inner padding, the second only its ground. `.ad-section` is used on bands only; on a plain section it would double the gap.
- The system's proof pages set their spacing with inline styles and no class. `.ad-stack` is not used on `main`: its gap property would be inherited by every stack inside.
- The same is true of three patterns of the proof pages. Each gets a site class that carries the proof pages' value as a token: the section head (`.site-sechead`, on the stack holding the eyebrow and `h2.ad-h2`: gap `space-3`, margin-bottom `space-8`); the page intro (`.site-pageintro`: gap `space-2`, margin-bottom `space-6`); and the page index (`.site-pagenav`: margin-top `space-6`).

**M-12 Product formats list.** Product.
- The system's `.ad-formatlist` rows, with the legend in `.ad-legend`. The system has this list only inside the collection range; using it on a product page is the addition. Legend text from the record's `formatLegend`. No new CSS.

**M-13 Wide image stage.** Product.
- Structure and behaviour: the system `Gallery` unchanged: stage, previous and next, counter, thumbnails as buttons with `aria-current`, caption, arrow keys, polite announcements.
- One modifier, `.site-gallery--wide`, sets the stage ratio to `aspect-wide` from 1024px. Below that the system's `aspect-gallery` applies.
- A context photograph covers the stage with a chosen position, as the system's stage always does. The system's gallery has no contain variant, so a second modifier, `.site-gallery--contain`, is used when `imageMode` is `isolated`: the image is contained on `card-media-bg` and never cropped. The inset the system gives contained card images is a literal 8% in `bundle.css`, not a token; `space-8` is used as the padding here (section 5).
- New CSS: the two modifiers. The contain modifier's padding is the one property in `site.css` set on a system element that the system rule does not already set; the guard in 4.1 lists it. Deviation 7 in 3.8.

### 3.6 Gaps that are not visual

1. **Six header items.** The system defines five and a products panel. Six may not fit between 1024px and about 1100px; this is an estimate, since the fonts have not been measured in place. Section 5 holds the rule.
2. **Two product actions against one primary action per view.** Settled above: one primary, one secondary.
3. **Sending enquiries.** The system's form never sends and says so. No recipient, spam protection or consent wording has been supplied.
4. **Privacy and Cookies.** The system's footer and the form's consent line link to them. No pages and no texts exist. The links are left out by default (section 5).
5. **Map.** None in the system and no coordinates in the data. The showroom card's directions link is used.
6. **Favicon.** Not supplied, and the logo rules forbid deriving one. None ships.
7. **Error page.** None in the system. `app/[locale]/error.tsx`, a client component: the Not found page's intro and button row with its own interface strings, without the assist block.
8. **Interface strings the system's dictionary lacks**: the navigation labels Συλλογές / Collections, the Not found and error copy, the statement eyebrows, section titles.
9. **Dictionary strings that carry facts.** The system's dictionary and templates include text that states facts about one supplier's products or about the business: the assist text ("more than 70 European manufacturers"), the size-list legend and badge meanings, the search placeholder naming demo products, an availability note that mentions delivery time where the brand book's wording does not. Each is either moved into content or marked for your confirmation (step 1.6).
10. **Long-form text.** The system has no prose styles. Copy is plain paragraphs, and About is built from editorial splits.
11. **Brand logos.** None supplied and no usage rules. Brands appear in type.
12. **Behaviour the bundle leaves undefined**, and two helpers below the system's own target size: see 3.9.
13. **A finish that changes the product image.** Approved on 2026-10-04 and built as described here (`components/site`: `FinishLink`, `LinkedGallery`, `LinkedFinishes`; the rule in `finish-link.ts`; the `Gallery` takes an optional `current` and `onCurrentChange`, and left alone behaves as the system's does). On a Product, choosing a finish should show that finish's photograph on the gallery stage, and choosing a thumbnail should select the finish it shows. The system's `Swatch` group and `Gallery` keep separate state, and the stored `Option` had no link to an image, so neither existed. Now: an optional `image` on a product's finish (`ProductOption`), the position of its photograph in that product's `gallery` (integrity rule 3 checks that it is in range, and the placeholder gate lets it through, since it is a position and not a measurement); a client provider that owns the one selection and hands it to the system's two components, whose markup is unchanged; a finish without a photograph leaves the stage as it is and says so in a `role="status"` line that is on the page from the start, so the state has a cue that is not colour. A photograph the record declares without a file has no frame in the gallery, and the positions are moved up to match. The Product page (`components/site/ProductPage.tsx`) is the first template built from a record. Cielo's per-colour renders are in its configurator, which forbids crawlers, so a Cielo finish has a photograph only where the main site's caption names it.

### 3.7 Normalisation rules

The artboards were drawn with values the system does not have. They are translated once, by these rules.

1. **Type.** One `.ad-*` or `.type-*` style per text. Fluid `clamp()` sizes, unitless line heights and the artboards' letter-spacing become the system's stepped pairs (full size from 600px, the `-sm` style below). The 28px headings and the 40px light statement in «Η λεπτομέρεια» become `type-h2`; 20/26 at weight 500 becomes `type-h3`; 18/28 becomes `type-body-lg`; 13/18 becomes `type-caption`. One `h1` per page.
2. **Width and margins.** Everything sits in `.ad-wrap` (1440px; margins 16, 32, 40px). Only the Home opener leaves it. A `max-width` in characters becomes `layout-measure` or a column span.
3. **Breakpoints.** The container `page` at 600 and 1024px only. `auto-fill`, `minmax()` and flex-basis layouts become fixed columns per breakpoint.
4. **Grids.** `.ad-cols` with the existing spans (3 to 8, and 12) and starts (6 to 9). Flex ratios snap to the nearest pair: 1.2:1 and 1.3:1 become 7 and 5; 1:1.4 becomes 4 and 7; the three-part title row becomes 3, 5 and 4. Card grids are the system's: 4:5 cards one, two and three across; 1:1 cards two, two and three across. No grid mixes card sizes. The Home entry tiles are the one exception (deviation 2).
5. **Gaps.** A reused class keeps its own gaps. Elsewhere: columns use the gutter tokens, card rows `space-card-row`; 6px becomes `space-2`; 10 and 14px become `space-3`; 20px becomes `space-5`; 56px becomes `space-12`. Sections use `space-section` and `space-section-sm`, once.
6. **Ratios.** 5:4, 4:3, 16:9 and fluid heights become tokens: full-width images `.ad-media--wide` (21:9 from 1024px, 4:5 below); split images 3:2, or 4:5 for the detail split; portraits 4:5; close-ups and product cards 1:1.
7. **Numbering and the lead rule.** Numerals and chapter rails go. Sections are titled by content. The lead rule appears only with an eyebrow, once per section. The manufacturer line that the title-row artboards drew as an eyebrow with a lead rule becomes the system's `.ad-brand-label`, without the rule.
8. **Alignment.** Left. Centred only inside a statement. Text bottom-aligns in splits and title rows.
9. **Grounds and lines.** White and `.ad-section--subtle`. No ink band in page content in this iteration: the footer is the only ink ground (section 5). Hex values become colour roles; 1px ink rules become `border-rule` or `border-hairline`.
10. **Buttons.** `.ad-btn` variants; one primary per view; the rest secondary, ghost or `.ad-arrowlink`. Links are underlined. A single-choice set is a radio group. Targets are at least `size-touch`.
11. **Artboard copy and product facts are not content.** They illustrated the layouts and are not carried into the seed.

### 3.8 Deviations from the design system

Each is a place where the plan knowingly departs from a rule in the system. Say no to any of them and the system's rule applies.

| # | System rule | Plan | Basis | Default |
| --- | --- | --- | --- | --- |
| 1 | Collection and model names use `type-h1`; `type-display` is for rare page-level statements | The name in the title row is set in `.ad-display` | Ticks on Collection A and Product A | Applied on Collection and Product. Brand and Showroom keep `.ad-h1` unless you say yes; I recommend yes, so that the four pages open alike. |
| 2 | 4:5 cards run three, two and one across; 1:1 cards three, two and two | Five 4:5 entry tiles across from 1024px, and two across below, including below 600px where 4:5 cards are one across | Tick on Home B | Applied |
| 3 | The collection range begins in the first desktop view | The title row and the photograph come first | Tick on Collection A | Applied, with a page index |
| 4 | Five header sections and a products panel | Six sections, no products panel | Your navigation, read as six text items plus the logo for Home (section 5); no category pages in the brief | Applied |
| 5 | No centred text exists in the system: every heading and text block in `bundle.css` and the proof layouts is left-aligned (an observed default, not a written rule) | Centred statement | Your answer (Home); tick on Product B | Applied on Home and Product only |
| 6 | Content stays within the 1440px page width | The opener photograph runs to the window edge | Your answer (Home) | Applied on the Home opener only |
| 7 | The model gallery is 4:5 on seven columns beside an info column; `aspect-wide` is for editorial and composition images; the Gallery README asks that the first image's crop stay stable across devices | A full-width stage at `aspect-wide` from 1024px and 4:5 below, so the first image is cropped differently above and below 1024px; the info column's contents move below the stage | Your answer (Product top) for a wide stage after the title row. The 21:9 ratio and moving the info column's contents are my translation into the system's tokens. | Applied. The alternative is the system's gallery and info column. |
| 8 | `EditorialSplit`: a 3:2 image, at most one per collection page, more on Moodboard | The detail split uses the 4:5 image option; splits also appear on Brand and About | Tick on Product A; Brand and About are my composition | Applied. On Brand and About it is the only image-and-text module the system has. |
| 9 | The accordion appears only inside the filter sheet and the mobile navigation | The same class as a page-level disclosure | Ticks on Collection B | Applied |
| 10 | `tokens.css` carries the `@font-face` rules and names the family Manrope | Fonts load through `next/font/local`; `--font-sans` names the loaded face, then the system's fallbacks | Framework font loading: preload and a metric-matched fallback | Applied. The alternative is the system's plain `@font-face` rules. |
| 11 | Tile collection pages use `RangeExplorer`: a 4:5 material close-up on seven of twelve columns, beside the colour swatches, a segmented surface control and the size list | The range selector [M-6]: three columns of four, a 1:1 close-up, the surfaces as a list of radio rows | Ticks on Collection A (colour picker) and Collection B (surface list with close-up and sizes) | Applied. The alternative is the system's `RangeExplorer` as built. |

### 3.9 Behaviour the bundle leaves undefined

| Behaviour | Decision |
| --- | --- |
| Mobile navigation, saved list, filter sheet, and search on phones | As the system: a dialog; focus moves in, stays in, and returns to the opener; Escape and the scrim close it. Search itself is the system's combobox at every width. Added: the page behind does not scroll and is inert while one is open. |
| Saved list storage | Browser storage under one key, holding the system's `SavedItem` plus the item's address. Read after the page loads. Every access is guarded, and the list works in memory when storage is blocked. |
| Saved list into the form | The list's «Αίτημα για τις επιλογές» leads to Contact; the form reads the list in the browser and shows each item as a removable chip. A product never travels in an address. |
| Enquiry actions | One provider per page. An action is an `href="#enquiry"` link that also sets the request type and what is attached, then moves focus to the form's title. Without scripting it is still a working anchor. |
| Contact prefill | `type` and `showroom` are read in the browser against fixed lists, inside one suspended client part, so the page stays static. Unknown values are ignored. |
| Filtering on the two index pages | In the browser, over the fully rendered list. Any of the chosen values within a facet, all facets together. No state in the address. No pagination in this iteration. |
| Current navigation item and language switch | From the path with the language prefix removed. The switch keeps the same page. |
| Fixed drawers and the toast | `.ad-page` is a query container, which can make fixed elements position against the page rather than the window. This is tested in step 1.5 with a static fixture and again in step 1.9 with the ported components; a failure is recorded as a defect of the system, not patched in `bundle.css`. |
| Two helpers below the target size | The links of `.ad-pagenav` and `.ad-contactlist` have a 36px minimum height in `bundle.css`, against the system's own `size-touch` rule. A `site-` class on each helper raises them to `size-touch`. This is recorded as a defect of the system; `bundle.css` is not patched. |

## 4. Build checklist

> **State on 2026-11-20 (round 18).** This section is the plan of 2026-10-03, kept as the record of what was planned. The checklist ran to step 1.10 and steps 3 and 4; on 2026-10-04 the client replaced the rest with a prototype built in rounds, which `DECISIONS.md` records. Where this section and the site differ, the site is described by `CLAUDE.md` 5 and 8: Next.js is 16.4.6 (4.1 names 16.3.8), every page is rendered for its request and none is prebuilt (4.1, Caching and Hosting; step 6's "prerenders"), the site's pages carry the Floor + Bath layer after the three global stylesheets (4.1, Styling), the layout of 4.2 gained `components/floor-bath`, `components/prototype`, `styles/floor-bath/`, `lib/agent-api`, `lib/security`, `prototype-data/` and `scraping/`, and `lib/enquiry`, `lib/seo.ts`, `app/sitemap.ts` and `error.tsx` were never written.
>
> **Added 2026-11-22.** Round 17 has since built what this note and 4.6 call open or unwritten: English under `/en`, sending enquiries (`lib/mail`), `app/sitemap.ts`, `app/robots.ts` and the error pages. `docs/round-17/launch-list.md` is the list of what launch still needs.

Nothing below starts until this plan is approved (0.1).

### 4.1 Decisions the checklist assumes

| Area | Choice | Reason |
| --- | --- | --- |
| Framework | Next.js 16.3.8, pinned exactly; App Router; strict TypeScript; Node 22 | The brief. Three security releases appeared in the six weeks before 2026-10-03, so the version is pinned and patch upgrades are planned. |
| Scaffold | Written by hand, not with `create-next-app` | The folder is not empty and holds the project's own `CLAUDE.md`; the scaffold tool adds Tailwind and its own agent files by default. |
| Styling | No Tailwind, no CSS Modules. Three global stylesheets in this order: generated `tokens.css`, the system's `bundle.css` unchanged, `styles/site.css` | The design system is the only source of style. Its rules cross component boundaries and its query container must keep its name. |
| Guard on site CSS | Stylelint on `styles/site.css`: every class it defines begins `site-`; a selector may name an `.ad-*` class only inside a `site-` class, and only to set a property the system rule already sets, with one listed exception: the padding of the contained image in `.site-gallery--contain` (M-13); no font size, line height, weight, letter-spacing, family or text-transform; colours, spacing, radii, shadows, border widths, stacking order, durations and ratios are `var(--token)` or a `calc()` whose operands are all tokens; bare integers are allowed only in `grid-column` and in the system grid's own column count; no hex, `rgb()`, `hsl()` or `clamp()`; only `@container page` at the system's two widths; no disable comments | "Don't invent styles" becomes a check that fails the build |
| Tokens | `scripts/build-tokens.ts` writes `design-system/generated/tokens.css`: the 121 tokens as custom properties plus `--font-sans`, aliases kept as `var()`, and the 21 `.type-*` classes | `tokens.css` is not shipped by the system; `tokens.json` is the source of truth |
| Fonts | `next/font/local` with the five Manrope files; its variable is set on `<html>`; `--font-sans` names it, then the system's fallbacks; `font-display: swap` (the system names none) | Preload and a metric-matched fallback. Deviation 10 in 3.8. |
| Components | Every system template is ported to a typed React component with the same elements, classes and ARIA. Server components by default; small client components for behaviour only. `bundle.js` is not loaded. | Fidelity to the system inside the framework |
| Languages | next-intl 4.14.9; `el` default and `en`; default language unprefixed; detection, language cookie and alternate-link header off; `proxy.ts` at the root; messages hold interface strings only | Greek at the root, as you chose |
| Addresses | Built only by `lib/content/routes.ts`; views carry final hrefs; components use plain `next/link` | One authority for every address |
| Caching | `cacheComponents` off. Files under `app/` export only the page component, `generateStaticParams` and `generateMetadata`. An unknown slug returns `null` and the page calls `notFound()`. | The cache model stays inside `lib/content`, so changing the content source later does not touch templates |
| Typed routes | Off in this iteration | Hrefs come from content; route tests and a link crawl cover integrity |
| Validation | Zod 4.6.5 for content, environment and enquiry input | One schema library at every boundary |
| Images | `next/image` with explicit width and height as the direct child of `.ad-media`; a missing image renders `.ad-media--empty`. Swatch and material paths carry no stored size: they fill their fixed-ratio frame, with the colour and surface names as alt text. | The system's rules need the image as a direct child |
| Forms | A Server Action with `useActionState`; one sender interface whose only implementation is the demo sender; the language is passed as a bound argument | The system's form is a demonstration by design |
| Tests | Vitest with Testing Library and jsdom; Playwright on Chromium, Firefox and WebKit against a production build | Async pages cannot be unit-tested, so each has an end-to-end test |
| Hosting | A Node server runtime; never a static export; nothing is deployed in this iteration | Greek at the root needs request rewriting |

### 4.2 Project layout

```
app/
  fonts.ts                       the single next/font/local definition
  sitemap.ts, robots.ts
  [locale]/layout.tsx            html lang, font variable, the three stylesheets, body > div.ad-page
  [locale]/page.tsx              home
  [locale]/brands/  collections/  products/  moodboard/  showrooms/  about/  contact/
  [locale]/ds-preview/           development and review only: the system's previews, and /ds-preview/site
  [locale]/[...rest]/page.tsx, not-found.tsx, error.tsx
components/
  ds/                            the React port, one folder per system component
  ds/behaviour/                  client hooks: disclosure, drawer, radio group, saved list, toast
  site/                          the missing pieces of 3.5
design-system/
  vendor/                        an unmodified copy of the artifact, with MANIFEST.json
  generated/tokens.css           script output, never edited
styles/site.css                  the only hand-written stylesheet
lib/
  content/                       index.ts, routes.ts, source.ts, views.ts, schemas/, sources/, resolve/, integrity/
  enquiry/                       schema, action, sender interface, demo sender
  seo.ts, format.ts, env.ts
content/                         see 2.9
messages/                        el.json, en.json
i18n/                            routing.ts, request.ts, navigation.ts (only the pathname hook without the language prefix)
proxy.ts
public/media/  public/downloads/  public/logos/
scripts/                         build-tokens.ts, ds-sync.ts, ds-verify.ts, content-check.ts
tests/                           parity/, e2e/, fixtures/
```

### 4.3 Environment

| Variable | Values | Purpose |
| --- | --- | --- |
| `SITE_URL` | the site's address | Absolute canonical, hreflang and sitemap entries |
| `SITE_STAGE` | `review` (default), `production` | See 2.8 |
| `CONTENT_SOURCE` | `json` | Which adapter serves content |
| `DS_PREVIEW` | on in development and review builds | The preview route |

### 4.4 The checklist

**1. Turn the design system's tokens, fonts and components into code.**

| Step | Does | Needs | Done when |
| --- | --- | --- | --- |
| 1.1 Fetch the artifact | Copies the design system into `design-system/vendor` unchanged: the text files (`tokens.json`, the handoff token snapshot, `bundle.css`, `bundle.js`, `index.d.ts`, READMEs, previews, the demo dataset, the licence, the brand book and its numbered documents); the five Manrope files; from the asset store the four logo files and master, the 27 icons and the review-only images, with a table mapping each image id in the demo data to its file. It runs as a standalone script and becomes `scripts/ds-sync.ts` in 1.2. | Approval | Every file named by `tokens.json` and by the Logos and Icons READMEs is present. A script confirms each font covers Greek and has tabular figures. `MANIFEST.json` records the artifact, its save time and a hash per file. **If any font or logo cannot be retrieved, stop and ask**; the PNGs in `reference/` are not a substitute. |
| 1.2 Minimum scaffold | By hand: `package.json` with Next.js 16.3.8, React, next-intl 4.14.9, Zod 4.6.5, strict TypeScript, ESLint, Stylelint, Vitest, Playwright; the sync and manifest scripts as npm scripts; the language-routing skeleton (`i18n/routing.ts`, `proxy.ts`, `app/[locale]/layout.tsx` with `html lang` and `body > div.ad-page`); `.gitignore`, `.gitattributes` | 1.1 | Lint, type check and the production build pass on the empty shell, and the manifest check confirms the vendored files; `/` and `/en` return the shell; the project's `CLAUDE.md` is untouched. `npm run check` grows with each later step until it matches step 11. |
| 1.3 Tokens | `scripts/build-tokens.ts`, test first | 1.2 | Tests prove: 121 custom properties plus `--font-sans`; aliases kept as `var()`, with a failure on an unknown reference or a cycle; 21 `.type-*` classes with exact values; every custom property `bundle.css` reads is defined |
| 1.4 Fonts | `app/fonts.ts` | 1.3 | Its five entries match `tokens.json`; the font variable is on `<html>`; a unit test proves `--font-sans` resolves to that variable |
| 1.5 Global styles | Imports the three stylesheets once, in order; the `.ad-page` shell as a direct child of `<body>` | 1.4 | The vendored files match the manifest; body margin is zero; container rules switch at 600 and 1024px; in three browsers Greek and Latin text inside `.ad-page` renders in Manrope at weights 300 to 700; a static fixture with the vendored drawer and toast markup stays fixed to the window on a scrolled page in three browsers |
| 1.6 Parity harness and dictionary | Runs the vendored `bundle.js` in jsdom and compares each template's markup with the React output; ports the system's dictionary to `messages/` | 1.2 | Every template renders in the harness in both languages. Every dictionary and template string is classified as interface or as carrying a fact; the second kind is moved into content or marked for your confirmation (3.6, item 9). |
| 1.7 Static components | Icon, media frame, eyebrow, section head, back link, arrow link, page index, shown list, assist; `Logo`, `Button`, `Feedback`, `CollectionCard`, `ModelCard`, `SpecTable`, `FormatMatrix`, `Downloads`, `SetScope`, `EditorialSplit`, `ShowroomCard`, `Footer`; then `CategoryTabs` and `CompositionModule`. Server markup only: the cards' save toggle, their swatch strip and the toast are wired in 1.9. | 1.5, 1.6 | Each passes parity in both languages, including the system's stress cases: long Greek names, a missing image, isolated and context images |
| 1.8 Behaviour hooks | Disclosure, popover group, drawer, roving radio group, saved-list store, toast; test first, from the keyboard table in the system's accessibility document | 1.2 | Tests prove focus trap and return, the order in which Escape closes things, arrow keys skipping disabled options, and live regions present before their text changes |
| 1.9 Interactive components | `Swatch`, `Shortlist`, `SiteHeader`, `MobileNav`, `Gallery`, `InfoPanel`, `RangeExplorer`, `Search`, `FilterBar`, `EnquiryForm`; the save toggle on the two cards, their swatch strip and the toast | 1.7, 1.8 | Initial markup passes parity; behaviour tests pass; state is carried only by `hidden`, `aria-*` and `data-count`, as the stylesheet expects; the ported drawers and toast stay fixed to the window on a scrolled page in three browsers (3.9) |
| 1.10 Preview route | `/ds-preview/[component]`, reproducing the system's own previews on the vendored demo data; not indexable; when `DS_PREVIEW` is off the route answers Not found, and `listRoutes` never includes it | 1.9 | Each preview shows no console error and no horizontal overflow at 390, 768 and 1440; every difference from the system is recorded in this file |

Steps 1.6 and 1.10 are supporting steps I propose, so that fidelity to the system can be shown rather than asserted.

**2. Build the approved missing pieces.** The thirteen pieces of 3.5, in `components/site`, with their classes in `styles/site.css`.
- Needs: 1, and the specification in 3.5 as approved.
- Done when: the Stylelint guard passes with no disable comment; each piece appears on `/ds-preview/site` at three widths, shown once with the system's review-only images; anything that turns out to need a value with no token is added to 3.5 and brought back to you, not coded.

**3. Content schema and data layer.** The Zod schemas, the async language-first functions of 2.11, the JSON adapter, `content:check`.
- Needs: 1.2.
- Done when: unit coverage is at least 80%; a broken fixture fails with its file name and field; an unknown slug returns `null`; the lint rule blocks any import of `content/`, the adapters, the schemas or `node:fs` from `app/**` and `components/**`.

**4. Seed content.** The records of 2.10.
- Needs: 3.
- Done when: `content:check` passes; a test proves that every copy string in brand, collection, product, story and page records carries `[PLACEHOLDER]` and that no measured field in them holds a value; the only strings without it are the category labels of `taxonomy/categories.json`, the navigation labels of 1.2, and the showroom and company values of section 5, the last two each in a record with status `review` and a named source.

**5. Languages and app shell.** Navigation from content; header, mobile navigation, search, saved list, footer and toast in the layout; the language switch; the Not found and error pages in both languages.
- Needs: 1, 3, 4.
- Done when: every navigation item resolves in both languages; the switch stays on the same page; `html lang` and the logo lockup match the language; no link to The Material Atelier exists; the header shows no overflow at 1024, 1100 and 1280px in both languages (otherwise the rule in section 5 applies); `/` and `/en` load with no hydration error, and the build output shows them and the Not found page as prerendered; a thrown error in a fixture route shows the error page.

**6. Catalogue templates.** Brands, brand, collections, collection, products, product. One template per page type, generated from the content files with `generateStaticParams`.
- Needs: 2 to 5.
- Done when: the build prerenders 3 brand, 6 collection and 18 product pages in each language, in the section order of 3.3; a test adds one JSON file and gets a new page with no code change; an unknown slug answers with status 404.

**7. Editorial pages.** Home, Moodboard, Showrooms, the two showroom pages, About, Contact.
- Needs: 2 to 5.
- Done when: each renders from content only, in the section order of 3.3, with one `h1` and no ink band in page content.

**8. Enquiry flows.** The schema, the Server Action, the demo sender; actions preset the request type and attach the record; saved-list items attach on Contact.
- Needs: 1.9, 6, 7.
- Done when: an empty submit moves focus to the error summary; a valid submit shows the system's notice «Δοκιμαστική λειτουργία: το αίτημα ΔΕΝ στάλθηκε» with what would have been sent; a test proves nothing is sent, logged or stored; the security review has passed.

**9. Metadata.** `metadataBase`, per-page metadata, canonical and hreflang, `sitemap.ts`, `robots.ts`.
- Needs: 6, 7.
- Done when: in the review stage every page is `noindex, nofollow`, robots disallow everything and the sitemap is empty; with a published fixture, hreflang is reciprocal on every route and the sitemap lists each route in both languages; no price or offer markup exists anywhere.

**10. Accessibility and responsive checks.** Automated accessibility and keyboard passes on every template at 390, 768 and 1440px; zoom to 400%; reduced motion. By hand, because the system lists them as untested: screen readers on Product and Contact, 320px reflow, high-contrast mode.
- Needs: 5 to 8.
- Done when: no automated violation remains; no page scrolls sideways; the longest seed name at display size does not overflow at 1024px in either language; findings are fixed or logged in this file.

**11. Tests and review gates.** Following your standing engineering rules.
- Needs: all of the above.
- Done when: `npm run check` passes (lint, type check, unit tests with at least 80% coverage, `content:check`, the manifest check, end-to-end tests, the production build); code review and security review show no critical or high finding; commits follow the conventional format.

**12. Review build.** A local production build with the preview route enabled; the route list, the placeholder inventory and the remaining open items are handed over.
- Needs: 11.
- Done when: the build has no error; its content routes match 1.1, with the preview route and the catch-all listed separately in the hand-over; and work stops for your review. No deployment.

### 4.5 To confirm when dependencies are installed

These could not be verified from documentation alone: the React version Next.js 16.3.8 resolves to; next-intl's static rendering through `next/root-params` (the fallback is `setRequestLocale` in every layout and page); the exact name of Zod 4's strict object helper; that the metadata type accepts `x-default`; how `next/image` sits inside `.ad-media`; that `content/**` is traced into the server output, since an unknown slug is rendered on demand; and whether the experimental global Not found page is needed for addresses that match no language.

Before the first commit: `git status` currently prints warnings for 23 links under `.claude/skills` that do not resolve. Removing them is your call; `CLAUDE.md` already ranks those generic skills below the design system.

### 4.6 Progress

One box per checklist item, ticked in the commit that completes it. The decisions taken along the way are in `DECISIONS.md`.

Steps 3 and 4 were merged on 2026-10-04 and are ticked here since round 18. Step 2 was parked on a branch and steps 5 to 12 were not run as written: from 2026-10-04 the site was built as a prototype in rounds (`DECISIONS.md`, "Prototype" onwards), which covers most of what steps 5 to 9 describe by other means and leaves English, sending enquiries, the sitemap and the three-browser accessibility pass open.

- [x] 1.1 Fetch the artifact
- [x] 1.2 Minimum scaffold
- [x] 1.3 Tokens
- [x] 1.4 Fonts
- [x] 1.5 Global styles
- [x] 1.6 Parity harness and dictionary
- [x] 1.7 Static components
- [x] 1.8 Behaviour hooks
- [x] 1.9 Interactive components
- [x] 1.10 Preview route
- [ ] 2. Build the approved missing pieces.
- [x] 3. Content schema and data layer.
- [x] 4. Seed content.
- [ ] 5. Languages and app shell.
- [ ] 6. Catalogue templates.
- [ ] 7. Editorial pages.
- [ ] 8. Enquiry flows.
- [ ] 9. Metadata.
- [ ] 10. Accessibility and responsive checks.
- [ ] 11. Tests and review gates.
- [ ] 12. Review build.

### 4.7 Differences from the system found in step 1.10

The preview route (`/ds-preview`, in English `/en/ds-preview`) reproduces the design system's own previews of its 24 components (`design-system/vendor/components/<Name>/preview.html`) with the ported components and the vendored demo data; Cover and the five proof layouts are reference material and are not reproduced (3.4). These are its differences from the system's previews. The differences of the dictionary and of the ports themselves are in `DECISIONS.md` 1.6 to 1.9 and apply here too. Besides them, each page names what its preview names, in the same order: the titles of its demonstrations, the labels of its states and of its frames (`tests/app/ds-preview-outline.test.tsx`).

**Throughout**

| Difference | Why |
| --- | --- |
| One language per page: every cell renders in the page's language, Greek at `/ds-preview/<name>`, English at `/en/ds-preview/<name>`. The cells the system's Greek previews show in English (CollectionCard, Downloads, EditorialSplit, EnquiryForm, Footer, InfoPanel, SiteHeader, SpecTable) show in the page's language, and a title that names a language names the page's. | A page has one language: the components take their words from the page's messages, and the logo follows the page's language. |
| The components' words come from messages and the demo's values in the page's language. The previews' own copy (titles, state labels, legends, captions, sample facts and selections) stays as written, in English or Greek, on both pages. | No English exists for the previews' own copy, and the route does not write any. |
| Each page opens with a link to the index, the component's name as the page's one `h1` and the subtitle of the system's preview card; `/ds-preview` lists every page by the cards' groups. Where a component writes the title of a page of its own, the preview writes it as a paragraph styled `.ad-h1`: InfoPanel's two panels name Highline so (the panel's preview option `heading`), and MobileNav's phones title their page so. | The system shows each preview inside a titled card of its gallery. `CLAUDE.md`, section 3: one `h1` per page. |
| A gap written in pixels between blocks is the spacing token of that size (56px is `space-12` plus `space-2`). | No literal spacing in the site's code. |
| A frame (the 390px phones of FilterBar and MobileNav) keeps its width up to the window's: where its column is narrower, as at a 390px window, whose column is 342px, it takes the page's side margins (`space-6`), as much on each side, and spans the window; in a row of frames it does not shrink. Narrow pages (390, 358 and 768px) keep their width up to their column's (`max-width: 100%`). Columns of `.ad-cols` take `min-width: 0`. A grid the preview fixes at two or four columns (an inline `--ad-cols`) becomes the page's twelve columns from 1024px (spans of 6 or 3) and one cell a row below. | No preview may scroll sideways at 390, 768 or 1440px; at 390px the fixed frames and grids would push the page past the window (see the defects of the system below). A phone narrowed to its column showed 340px of page where the system's 390px frame shows 388px, and the FilterBar phone's sheet then scrolled sideways inside it (FilterBar, below). `tests/e2e/ds-preview.spec.ts` fails on any box that cuts off or scrolls sideways content wider than itself, outside the containers built to scroll sideways, and checks where the phones' frames lie at 390 and 768px. |
| Images are the vendored files through static imports (`design-system/generated/demo-assets.ts`, from `MANIFEST.json`) and `next/image`, never the asset store's `/_blob/<id>`. The Kore & More journal is served the same way: `next.config.ts` emits an imported `*.pdf` as an asset. | Nothing is copied into `public/`, and every link of the route resolves. |
| What a preview's script does as it loads runs once the page has hydrated: items saved (CollectionCard, Shortlist), a control clicked open (SiteHeader, FilterBar). Every item the route saves, by a preview's script or by a save toggle (the cards, InfoPanel, RangeExplorer, Shortlist), links to `#` and shows its image at the address its vendored file is served at; the saved list drops it when the next page loads. While a visit moves between previews by their links the list stays, and a preview's own items take the place of any saved under the same ids. | The site's saved list keeps only paths of the site (3.9), and the image optimizer refuses the asset store's addresses; the system's previews each start with an empty list. |
| The header's count is the visitor's saved list (none on a first visit), where the MobileNav and SiteHeader previews write 1 and 2. | The count is read after the page loads (`DECISIONS.md` 1.9). |
| Units in the previews' own copy take a non-breaking space (decor facts, the table of trims, the saved selections, the attached products, the print sizes in the Logo caption). | `CLAUDE.md`, section 4. |
| The enquiry actions do nothing, where the system's raise its demo toast («Δοκιμαστικό: εδώ ανοίγει η φόρμα αιτήματος…», `bundle.js` line 781): Downloads' «Αίτημα», InfoPanel's «Ζητήστε πληροφορίες για Highline» and «Ραντεβού σε showroom», RangeExplorer's «Ζητήστε δείγματα», CompositionModule's «Συζητήστε το έργο σας», ShowroomCard's «Κλείστε ραντεβού» and the Shortlist drawer's «Αίτημα για τις επιλογές». Each is the system's button without the toast, or a link to `#`. A caption next to each (on Shortlist, the preview's own paragraph about the drawer) names it as the page labels it, in the page's language, and says that here it does nothing, as for every other control that does nothing on its page (FilterBar's «Εμφάνιση 24 ακόμη», CompositionModule's save button, and those of the next row). | No preview has an enquiry form, and step 8 wires the actions. `CLAUDE.md`, section 4: every control works or states its limitation next to it (`tests/app/ds-preview-captions.test.tsx`). |
| Controls that only show a state, or that open a drawer the page does not hold or already shows open, do nothing, as in the system's previews: the Button preview's buttons, specimens of their states; the headers' «Λίστα επιλογών» and «Μενού» on the SiteHeader preview and in the MobileNav preview's phones, but for the live phone's «Μενού»; the Swatch preview's states row, each swatch alone in a group of its own; and «Φίλτρα» in the FilterBar preview's phone, whose sheet it shows open. A caption next to them, which the system's previews do not have, names them as the page labels them and says that here they do nothing. | `CLAUDE.md`, section 4. `tests/app/ds-preview-captions.test.tsx` checks the captions of the controls listed; `tests/e2e/ds-preview-controls.spec.ts` acts on every control of every page, in both languages at 390 and 1440px, and requires each one that changes nothing to have such a caption. |
| Links the previews point at `#` are followed when clicked, where the system's previews cancel the click (`bundle.js` line 788) and, on CategoryTabs, mark the tab clicked as current (line 791). | The route adds no script to its links; on the site a tab is current by the page's address. |

**By preview**

| Preview | Differences |
| --- | --- |
| Button | Labels are the dictionary's words in the page's language; the shortened «Προσθήκη στη λίστα» and the sentence around the inline link stay Greek. The row on ink wraps. A caption under each of the first three rows names its buttons and says that, with no form, item, file or drawer behind them, here they do nothing (above). |
| CategoryTabs | The tile sub-categories are named in the page's language; «Όλα», the washbasin types and the lists' names stay as written. |
| CollectionCard | The states row and the language row use the twelve columns. |
| CompositionModule | Neither action works: «Συζητήστε το έργο σας» is an enquiry action (above), and «Προσθήκη στη λίστα επιλογών» is server markup while kitchen pages are deferred (`DECISIONS.md` 1.9), where the system's saves the programme. The caption under the module says that here neither does anything. |
| Downloads | The caption's second sentence says that «Αίτημα» does nothing on this page, in place of the preview's promise of a prefilled enquiry. The caption names both buttons as the page labels them: «Download» and «Request» on the English page. |
| EditorialSplit | The reverse split, which the system renders in English, is in the page's language: on the Greek page its «Στη φωτογραφία» list («Τοίχος», «Χείλος πισίνας», «Δάπεδο») and its image's alt («Πισίνα με τοίχο και χείλος σε Kore Forest») are Greek, where the system shows "In this image", "Wall", "Pool edge", "Floor" and "Pool with Kore Forest wall and pool edge". Its eyebrow, title and body, which the preview writes in English only, read in English on both pages, as the system's `L()` reads them. Its title names the page's language, where the preview's says "English". |
| EnquiryForm | The error state and the demo submission are not submitted as the page loads, which would move focus; a caption under each says what to submit. The second and third forms are titled «Αίτημα» / "Enquiry" in the page's language. |
| Feedback | Unknown availability shows the site's sentence (`ds.availability`), without the delivery time, which awaits the client's confirmation (`DECISIONS.md` 1.6). |
| FilterBar | The listing footer for long lists (a static count, a progress bar, «Εμφάνιση 24 ακόμη» and a caption quoting afoideli.gr's live count) is the preview's own markup: pagination is deferred (section 6) and no port draws it. Its button loads nothing, so the caption adds that here it does nothing. The listings keep the system grid's columns; the empty state has no paragraph (`DECISIONS.md` 1.9). A caption under the phone says that its «Φίλτρα» has nothing to open while the sheet is open, and opens it again once the sheet is closed (above). At a 390px window the phone's frame keeps its 390px by taking the page's margins (Throughout): narrowed to its column's 342px, the Greek sheet's panel scrolled sideways and cut off «Εμφάνιση (4)» at the frame's edge, and in WebKit the filter bar's row ran past the frame too, where the system's 390px frame shows both whole (see the defects of the system below). |
| Footer | Both footers are in the page's language, the titles naming it. |
| FormatMatrix | The table of decors and trims is the preview's own markup, the trims named in the page's language; the decor the demo flags keeps «έλεγχος». |
| Gallery | None besides the above. |
| InfoPanel | Both panels are in the page's language. Their availability line is the site's sentence (`ds.availability`), «Η διαθεσιμότητα επιβεβαιώνεται με το αίτημά σας.» / "Availability is confirmed with your request.", where the preview's panels write the system's «Η διαθεσιμότητα και ο χρόνος παράδοσης επιβεβαιώνονται με το αίτημά σας.» / "Availability and lead time are confirmed with your enquiry.": the delivery time awaits the client's confirmation (`DECISIONS.md` 1.6), as in Feedback. A caption under each panel says that its two enquiry actions do nothing here (above). Each panel names Highline in a paragraph styled `.ad-h1`, where the system's panels write an `h1`, so that the page keeps one `h1` (above). |
| Logo | Each page shows its own language's two lockups (the Logo port follows the page's language). The clear space's X is measured on that lockup's own proportions, where the preview measures every lockup by the Greek one's. The guide lines take `color-feedback-error`, where the preview names `base-red-700`. The stretched and the recoloured misuse cells are left out: `CLAUDE.md` forbids stretching or recolouring the logo. |
| MobileNav | The phones' page title is a paragraph styled `.ad-h1`, so the page keeps one `h1`; their back link names the tile category in the page's language. The live navigation is in its preview form (inline), which is not modal: Escape leaves it open, and its close button and scrim close it (`DECISIONS.md` 1.8). A caption under the phones says that the live phone's «Μενού» opens its navigation, and that «Μενού» in the closed and the open phone and «Λίστα επιλογών» in all three do nothing here (above). |
| ModelCard | The decors row and the states row use the twelve columns. |
| RangeExplorer | A caption under the explorer says that «Ζητήστε δείγματα» does nothing here (above). |
| Search | On the English page the first query is «stone». The loading state is the preview's own markup: the site's search is local. The empty field shows no hint (`DECISIONS.md` 1.9). |
| SetScope | None. |
| Shortlist | The three save toggles work as the system's do: «Not saved» and «Focus» save Pierre Vive and Kore, under the preview's ids `demo1` and `demo3`, into the drawer beside them, and «Saved» is Highline's, pressed once the page has saved its three items and let go when Highline is removed. The items of «Not saved» and «Focus» name a kind (collection) and a page (`#`), which the preview's leave out, since the site's saved list keeps both. The three saved items' selections are composed from the demo in the page's language. «Αίτημα για τις επιλογές» leads to `#`, and the preview's paragraph says that here it does nothing, in place of its promise of a prefilled enquiry. The drawer is the visitor's saved list, so the three come after what it already holds: of the route's own items, only what the visit saved on other previews before reaching this one by the route's links, since a page loaded anew drops them all. |
| ShowroomCard | A caption under the cards says that «Κλείστε ραντεβού» does nothing here (above). |
| SiteHeader | The products panel opens by a click once the page has loaded. The English row is in the page's language and lockup. A caption under each header says that its «Λίστα επιλογών» and «Μενού» do nothing here, since the page holds no saved list or mobile navigation for them to open (above). |
| SpecTable | The English cell is in the page's language. |
| Swatch | The unknown option's note is `ds.onRequest` in the page's language. The group of names is the plain segmented control (`DECISIONS.md` 1.9), and its caption follows the group, outside its fieldset. A caption under the states row says that its swatches, each alone in a group of its own, do nothing here, and that the groups below are live (above). |

**Defects of the system found here.**

- `bundle.css` leaves the minimum width of an `.ad-cols` column automatic, so below 1024px a fixed-width element, or a table that does not wrap, inside a column widens the grid's one track past the window (the FilterBar preview's 390px phone, the FormatMatrix preview's table of decors and trims). The previews give their columns `min-width: 0`; the pages that put a wide table in a column (Collection and Product, 3.3) are checked in step 10.
- The filter sheet's foot keeps its two buttons on one row (`tpl.filterSheet`'s inline `flex-wrap: nowrap`, `bundle.js` line 326), and a button never wraps its label (`.ad-btn`, `bundle.css` line 109), so the foot needs a sheet 364px wide in Greek with a one-digit count («Καθαρισμός φίλτρων» 197px and «Εμφάνιση (4)» 143px; 262px in English), in Chromium, Firefox and WebKit alike. In a narrower sheet the panel scrolls sideways and «Εμφάνιση (n)» is cut off at its edge. The site's sheet spans the window, so phones narrower than 364px inherit it: a 360px phone by 4px, step 10's 320px reflow check by 44px.
- Below 600px `bundle.css` keeps «Φίλτρα» and the sort select on one row (`.ad-filterbar`, `flex-wrap: nowrap`, line 251). Chromium and Firefox narrow the select to the room left; WebKit keeps its field 194px wide in Greek (152px in English), so there the row needs 331px (282px in English), a 363px window with the page's 16px margins (`layout-margin-sm`): narrower phones in Safari inherit it, step 10's 320px check among them.

## 5. Open questions

Each row gives the default that applies if you approve without comment.

| Question | Default |
| --- | --- |
| Navigation order | Yours: Brands · Collections · Products · Contact · Moodboard · Showrooms. I would put Contact last, as the system's header does. |
| "Home page" in the navigation | The logo is the Home link, as in the system's header; no separate text item. |
| Collections and Products in the navigation | Two new index pages, `/collections` and `/products`, which are not in the brief's page list. |
| Moodboard | The brief's "Inspiration / projects" page, under the name the live site and the design system use: one page at `/moodboard`. |
| About | Kept as a page, since the brief lists it; linked from the footer. |
| Greek labels | Brands · Συλλογές · Προϊόντα · Επικοινωνία · Moodboard · Showrooms. The footer's catalogue column is titled «Προϊόντα», the system's word. |
| What the five home tiles lead to | The five sections: Brands, Collections, Products, Moodboard, Showrooms. The tiles are authored content and can point at categories later. |
| Showroom addresses, phones, hours | The values the design system recorded from afoideli.gr, with status "review", to be confirmed before launch. The Kriezotou showroom is named Κολωνάκι, as in the brief. Alternative: `[PLACEHOLDER]`. |
| Company name, email, founding year and footer line | Name, email and web address as the design system recorded them from afoideli.gr, with status "review". Founding year null and footer line `[PLACEHOLDER]` until you supply them. Alternative: the system's line «Δάπεδα, μπάνια και κουζίνες από το 1986.», whose year the design system read on afoideli.gr. |
| Privacy and Cookies pages | Not built. The system's footer and consent line link to them, so those links are left out and listed in 3.6. Say yes to add two placeholder pages. |
| Judging layouts without photographs | Seed pages show the placeholder. `/ds-preview/site`, which is outside the sitemap and the 37 pages and answers Not found unless `DS_PREVIEW` is on, shows each new piece once with the system's review-only images. It is the only place an image that is not a placeholder appears. |
| Search and the saved list in the header | Kept, as in the system's header: search over brands, collections and products; the saved list feeds the enquiry form. |
| Six header items between 1024 and about 1100px | Measured in step 5. If they do not fit, the gaps between items tighten using spacing tokens (from `space-8` to `space-6`, then `space-5`). If they still do not fit, I stop and ask. No breakpoint is added. |
| "Request a sample" on a product that cannot be sampled | When the record does not offer samples, the primary action becomes «Ζητήστε πληροφορίες για {name}» / "Ask about {name}"; the showroom visit stays. |
| Wording of the sample action | The system's «Ζητήστε δείγματα» / "Request samples". Alternative: the brief's "Request a sample". |
| Components no page uses yet (`CategoryTabs`, `CompositionModule`), or uses only in part (`InfoPanel`, `RangeExplorer`) | Ported in step 1 anyway, the first two at the end of step 1.7, because the brief puts tokens, fonts and components first. |
| Hosting | A Node server runtime. Greek at the root needs request rewriting, which a static export cannot do. |
| Ink bands outside the footer | None in this iteration, because no ticked section uses one. Your answer keeps them available for a rare editorial pause; say so and one can be added. |
| Home opener between 600 and 1023px | The system's 4:5 frame at full width, which is very tall. A shorter frame there would first need a new ratio in the design system. |
| Isolated product images on the wide stage | Contained and never cropped, with `space-8` padding in place of the system's 8% inset, which is a literal and not a token. |

The deviations from the design system, each with its own default, are in 3.8.

## 6. Deferred

- **The Material Atelier**: no page and no navigation entry, at your instruction. Its address is reserved.
- **Category pages and the products panel**: the system's eleven categories are kept as an optional field on collections and products, so type-first pages can be added without touching content.
- **Kitchen composition pages** (`CompositionModule`) and the system's `Programme` type.
- **Moodboard story pages**, pagination and an A to Z brand index.
- **Sending enquiries**: recipient, spam protection, consent wording, a booking date picker.
- **The WordPress adapter** (2.12) and on-demand revalidation.
- **Structured data**. The showroom hours it would publish are still to be confirmed.
- **Cookie banner, Privacy and Cookies pages** (section 5).
- **Redirects from the live site's addresses.**
- **Deployment.**

## 7. Inputs still missing

- A favicon or compact mark. The logo rules forbid deriving one.
- Photography with publication rights: products, the two showrooms, Moodboard stories, the home opener. Supplier imagery in the design system is review material only.
- Real content with its source documents: brands, collections, products, and the catalogues their specifications come from.
- Greek and English copy for every page.
- Legal texts, the enquiry recipient, and the site's address.
- Confirmation of the showroom hours, and of Manrope as the identity's typeface (the decision register marks it a visual match).
- Brand logos and the rules for using them, if brands are to be shown by logo.

## Appendix A — where each line of the brief is answered

| The brief says | Answered in |
| --- | --- |
| Plan the first iteration. Don't write code yet. | This file and `CLAUDE.md` are the only output. Gate: 0.1. |
| Read the design system. Turning its tokens, fonts and components into code must be the first item in the build checklist. | 0.2; step 1 of 4.4 |
| Use this design system for every color, typeface, spacing value and component. Don't invent styles; if something is missing, list it instead of improvising. | 3.1, 3.5 to 3.8; the Stylelint guard in 4.1; `CLAUDE.md` |
| Reference material is in `reference/`. | 0.2 |
| Follow the artboards I picked. The elements and sections with a drawn checkmark are the ones I liked the most. | 3.2, 3.3 |
| Layouts should be editorial and image-led, in the spirit of Mutina, Cedit, Quadrodesign and Sant'Agostino. | 3.3 and 3.5: the opener, the wide feature, the photograph set, the image stage, the image pair; `CLAUDE.md` design rules |
| Framework: Next.js, using App Router and TypeScript. | 4.1 |
| All content in local JSON behind one data layer (`lib/content`), so it can later point at headless WordPress without touching templates. | 2.9, 2.11, 2.12 |
| Product pages: data-driven, one template per page type, generated from content files and never hand-written. | 1.1 (template column); step 6 of 4.4 |
| Seed content: 3 brands × 2 collections × 3 products, all copy marked `[PLACEHOLDER]`. | 2.10 |
| Never invent specs. | 2.8 |
| Pages: Home; Brands index; Brand; Collection; Product with formats, finishes, specs, downloads, "Request a sample" and "Book a showroom visit"; Inspiration / projects; Showrooms: Peristeri and Kolonaki; The Material Atelier; About; Contact. | 1.1; Product in 2.5 and 3.3; The Material Atelier in section 6 |
| Languages. To confirm: Greek + English? | 0.3, 1.3 |
| `SITE_PLAN.md` with sitemap and URLs; the brand / collection / product schema; components mapped to the design system; a numbered build checklist. | Sections 1, 2, 3, 4 |
| Put the design and content rules into `CLAUDE.md`. | `CLAUDE.md` |
| Then stop for my review. | 0.1; this iteration ends with these two files |
