# Architecture

How the application works, for someone about to change it. Read the root `README.md` first: it has the map of the
repository and the commands. Every path here is from the repository's root.

## Request lifecycle

Every request but `/api/…` goes through `proxy.ts` (Next.js 16's name for middleware) before any route; its `matcher`
is `/((?!api(?:/|$)).*)`. In order, it:

1. answers `/healthz` before the password, so that an uptime check needs none: `200 ok` when this server process can
   serve its pages, else `503` and one line of why (`lib/security/health.ts`);
2. checks the site password, the one of the two that is set (`docs/agent-api.md`, "The site password"): with
   `SITE_ACCESS_PASSWORD_SHA256`, `401` with a Basic challenge, or `429` for an address locked out
   (`lib/security/site-gate.ts`); with `SITE_PASSWORD`, the password page's gate (`lib/security/password-gate.ts`):
   without a session, a page answers `303` to `/login` or `/en/login` with where to come back to, anything else `401`,
   while the password page, Next.js's scripts and styles (`/_next/static/chunks/`), the fonts and the logo lockups it
   shows, and `robots.txt` go on (the build's other media, the catalogue's imported photographs among them, need a
   session); a `POST` to the password page is read here, its password checked, and answered `303`, on with the
   session's cookie or back to the page;
3. sends an old address to its new page with a `308`, from `content/site/redirects.json` (`lib/content/redirects.ts`);
4. passes a file of `public/` or of the build (`/_next/…`) on untouched, but answers `400` to a file path written with
   escapes and to an optimizer request for anything but the site's own images, and the picture store's when
   `MEDIA_BASE_URL` is set (`lib/security/paths.ts`, `images.ts`);
5. answers any other dotted path (`/favicon.ico`, `/.env.local`) with a plain `404`, rendering nothing;
6. makes a nonce and the page's Content-Security-Policy (`lib/security/headers.ts`), answers `400` to a path next-intl
   could not decode, sets the policy on the request (Next.js reads the nonce there and puts it on every script it
   renders), hands the request to next-intl's middleware, and sets the policy on the response.

While the site may not be indexed (the build's stage is review, or either password is on, `lib/indexing.ts`), every
answer `proxy.ts` makes or lets through carries `X-Robots-Tag: noindex, nofollow`, and so does every answer of the agent
API (`lib/agent-api/index.ts`), which the proxy does not see. What Next.js or Node.js answers before either runs carries
none: Next.js's `308` for a trailing or doubled slash or a backslash, its `500` to `TRACE`, the `500` of every request
while the server's environment is invalid (its start hook, `instrumentation.ts`, refuses it, `/healthz` included), and
Node.js's `400` or `431` to a request it cannot read (`docs/agent-api.md`, "The site password").

next-intl (`i18n/routing.ts`) serves Greek at the root and English under `/en`. It rewrites `/collections/x` to the
`el` locale internally and redirects `/el/…` to the unprefixed address; it detects no language and sets no cookie.

Every response, files included, also takes the headers of `headers()` in `next.config.ts` (`securityHeaderRules`):
HSTS in production, `nosniff`, `X-Frame-Options: DENY`, the cross-origin policies, a `Permissions-Policy`, a strict
policy for files, `Content-Disposition: attachment` for PDFs. Under `next dev` only, the page policy adds
`'unsafe-eval'` and inline styles for the error overlay, and the escape check admits next dev's chunk names (`%5B`,
`%5D`, `%40`).

### Rendering per request

`app/[locale]/layout.tsx` exports `dynamic = "force-dynamic"`: every page is rendered when it is asked for, and nothing
is prebuilt. A page's React payload rides in inline scripts, which the policy runs only with the response's nonce, and
Next.js writes the nonce only while it renders: a prerendered page would never hydrate. Against a local production
server on 2026-11-19, time to first byte went from 3–5 ms to 8–18 ms; pages are `Cache-Control: private, no-store`. A
dynamic route's `generateStaticParams` only lists its known slugs, for tests; no route exports `dynamicParams`
(`tests/app/route-exports.test.ts`), and an unknown slug's own lookup answers Not found.

### Layouts, errors and the stage guard

- `app/[locale]/layout.tsx`: `<html lang>`, the Manrope font (`app/fonts.ts`), next-intl's provider, the toast, and
  the showrooms' phones for the error page.
- `app/[locale]/(site)/layout.tsx`: the metadata and the frame, `components/pages/PageFrame.tsx`, which loads the
  menu's and footer's data and renders `components/shell/` around the page. The gallery, `app/[locale]/ds-preview/`,
  has no frame.
- `(site)/[...rest]/page.tsx` catches every unknown address, so that `not-found.tsx` renders inside the frame; errors
  show in it (`(site)/error.tsx`), without it (`app/[locale]/error.tsx`) or alone (`app/global-error.tsx`).
- `instrumentation.ts` runs `assertBuiltStage` (`lib/stage-guard.ts`) as the server starts, and the locale layout on
  every page: `next.config.ts` writes `SITE_STAGE`, `DS_PREVIEW` and `MEDIA_BASE_URL` into the build, and a server whose
  values differ stops, so that a review build is never served as the production site, nor a build that shows its
  pictures from one place by a server that has them in another.

The stylesheets are imported once, in order, through `styles/index.css` (`docs/styling.md`).

## The content model

`content/` is the only data store: one JSON file per record, both languages inside.

| Folder | Today | What a record is |
| --- | --- | --- |
| `content/brands/` | 22 | a maker: name, legal name, web site, summary, logo |
| `content/collections/` | 180 | a collection: facts, colours, surfaces, formats, technical table, media, downloads |
| `content/products/` | 1,043 | a product: type, finishes, formats, key facts, technical table, gallery, downloads |
| `content/showrooms/` | 2 | Peristeri and Kolonaki: address, phones, hours, photographs |
| `content/site/` | 4 files | `settings.json` (company, footer, help block, consent, SEO), `navigation.json`, `redirects.json`, `synonyms.json` |
| `content/taxonomy/` | 1 file | `categories.json`: the 14 categories and their sub-categories |
| `content/pages/` | none | optional page records (Home, About, Privacy, the indexes): a page's record, once written, gives it what it holds |

Every record has `id` (its file's name), `slug`, `status` and `sources` (where each fact comes from), and may have
`order`, `unknown` (what its sources do not give), `flags` (where they contradict themselves) and `seo`. Copy is
`{ "el": …, "en": … }`; names and codes are plain strings; what a maker prints is never rounded or converted. A `null`
is a value no source gives, never a guess. The schemas are Zod strict objects in `lib/content/schemas/`, so an unknown
key is refused; the stored types are inferred from them.

### Statuses and stages

A record is `placeholder`, `review` or `published`; `SITE_STAGE` decides what is served.

- **review** (the default): every record, `[PLACEHOLDER]` copy shown as such, the demo products and the gallery.
  `robots.txt` disallows everything and the sitemap is empty (`lib/indexing.ts`).
- **production**: `published` records only. Copy that begins with `[PLACEHOLDER]` renders nothing and an emptied block
  is left out (`lib/content/placeholder-copy.ts`). `SITE_URL` is required; pages are indexable with both passwords off.

Today every record is `review`; `content/` holds no placeholder record (those are fixtures, `tests/fixtures/seed/`).

### Integrity checks

`lib/content/integrity/index.ts` runs these on files that passed their schemas:

- `identity.ts`: a file's name is its `id`; slugs are unique per type, and a collection's or product's slug begins with
  its brand's. `references.ts`: every reference resolves; a product's brand is its collection's.
- `keys.ts`: the keys inside a record name its own options and surfaces; with `separate.ts`, a product's articles sold
  separately stand in groups of their own and name no size's code or photograph. `files.ts`: every image, swatch and
  download is a file of the picture list, and an image's stored size is the one the list gives its file (Pictures,
  below); the site never looks for the file on its disk.
- `parity.ts`: both languages are non-empty, and `[PLACEHOLDER]` stands in both or in neither.
- `placeholders.ts`, `redirects.ts`, `synonyms.ts`: placeholder copy is marked; a redirect is one hop and never takes
  the address of a page the site serves; a synonyms group leads to words the records hold.
- `gates.ts`: at every stage, a placeholder record holds no measured value and a swatch is an image, never a colour. At
  the production stage, a published record names a source, has no `flags`, has cleared rights on every image, holds no
  `null` in a declared row and references no hidden record, and the site record is published.

`npm run content:check` runs the schemas and these checks without a build, prints the problems by file and field, and
exits 1 on any; it also refuses a placeholder record. Where `public/media/` is on disk it also holds the picture list to
it, file by file, and to the rights the records state. Today it passes (1,252 files). With `-- --stage=production` it
stops at the unpublished site record; with every record marked published, it finds 47 problems: the 19 the launch list
names, and the Florim import's five flagged collections and 23 null technical cells.

### What the templates receive

`lib/content/index.ts`, imported as `@/lib/content` and marked `server-only`, is the data layer. On first use it
creates the JSON adapter (`lib/content/sources/json.ts`), which reads `content/` once per server process, validates it,
runs the checks of the stage and freezes the result; `lib/content/resolve/` turns records into views. Content that
fails its checks fails every call, so every page answers an error and `/healthz` 503: the site fails closed.

Every function is async and takes the language first: `getCollection(locale, slug)` gives a `CollectionView`, or
`null` when no record has the slug or the stage hides it; `listCollections(locale, query?)` gives a
`List<CollectionCard>`; `getSite`, `getPage`, `listBrands`, `getProduct`, `getSearchIndex`, `listSlugs` and the rest
follow suit (types in `lib/content/views.ts`). In a view every string is in the page's language, numbers are formatted
(`lib/format.ts`), references are cards, addresses are final, and an image declared without a file is `null`, drawn as
the placeholder frame. A template never sees a stored record, another record's id or a file path.

The ESLint rule in `eslint.config.mjs` holds `app/` and `components/` to `@/lib/content` and its pure helpers
(`constants.ts`, `routes.ts`, `taxonomy.ts`): never `content/`, the schemas, the checks, the adapters or the file
system. `tests/lint/boundaries.test.ts` proves each form of import is refused.

## How content gets in

**The digest**, for 176 of the 180 collections. A collector reads a maker's pages and documents into
`scraping/<BRAND>/<COLLECTION>/data/collected.json`, exactly as printed. A hand-written sidecar, `data/site.json`, says
what only words can: the slug, the category, the copy in both languages, which image shows which option (with proof),
the request types, what stays unknown. `npm run digest -- scraping/<BRAND>/<COLLECTION>` maps the two with the brand's
`brand.json` and the families' fields (`scraping/schemas/categories.json`), checks the result against the site's
schemas, and writes the records and the pictures (WebP, under `public/media/<brand>/`); a rerun writes the same files.
`npm run media:manifest` then lists the pictures in the picture list, which is committed with the records, and
`npm run media:upload` puts them in the picture store (Pictures, below). The mapping is `scripts/lib/digest/`.
`scraping/README.md` is the procedure; `docs/family-schemas.md` lists each family's fields.

**The agent API**, for changes on the server (`lib/agent-api`, `docs/agent-api.md`). An agent with the agent key drafts
a changeset of records, photographs and PDFs over `/api/agent/v1`, validates it against the site and submits it. The
owner reviews it from the command line (`npm run agent:review -- <id>` shows every value as it was and will be, every
file and every address), then publishes, rejects or later reverts it (`agent:publish`, `agent:reject`, `agent:revert`).
A publish writes `content/` and `public/media/`, keeps a backup and an audit line in the data folder (`.agent-data/`)
and moves the publish marker. It adds nothing to the picture list, so its records may name only pictures the list
already names, and its validation refuses any other (`docs/agent-api.md`, Pictures).

**Four collections are kept by hand**: Fantini Nostromo, Scavolini Poetica, Ceramica Cielo Itaca and Zucchetti Octo X,
with Zucchetti's accessories, which belong to no collection. Their importers are deleted, and each record says so in
its `unknown`: change them in their files, from the sources they name. The configurators' data,
`configurator-data/itaca.json` and `octo-x.json`, is kept by hand with them.

**Three demonstration products**, Highline, Backwall and Flow, are no records: they come from the first design
package's demo data through `components/pages/demo-catalogue.ts` and `components/ds-preview/demo/`, at the review stage
only, until launch. `demo-catalogue.ts` lists what to delete then; making its `demoShown()` answer `false` hides them.

## Pictures

Git holds the records, the code and a list of the pictures; the pictures themselves, the files of `public/media/` that
the records name, are not in git (`.gitignore`). The rest of `public/` (the brands' and the site's logos and the
category, landing and showroom photographs: 34 files) stays in git and is served by the site itself.

**The picture list**, `generated/media-manifest.json`, names every picture of `public/media/` (JPEG, PNG, WebP, AVIF,
GIF and PDF) with its path, bytes, pixel size (`null` for a PDF), SHA-256 and the rights the records give it, one entry
a line in the order of the paths, so that writing it again from the same files gives the same bytes.
`npm run media:manifest` writes it from `public/media/` (`scripts/media-manifest.ts`, `scripts/lib/media/`), but writes
no list that lacks a file the records name, and `-- --check` only compares; it is committed with the records.
`lib/content/sources/media-manifest.ts` reads it, and refuses a list out of order, with a path twice or with an unknown
key. The JSON adapter and the health check read it beside `content/`, once per server process, and integrity rule 4 asks
it, never the disk, whether a file exists and its size: a record that names a picture the list lacks fails, even when
the file is on the server's disk. `npm run content:check` reads the list in the same way and, where `public/media/`
holds the pictures, compares the two file by file (bytes, pixel size, SHA-256) and the list's rights with the records',
and fails on any difference until the list is written again; a missing or empty `public/media/` is no copy of the
pictures, and only the rights are compared.

**A disk that lacks them**, a fresh clone or another computer, gets them from the store: `npm run media:pull`
(`scripts/media-pull.ts`, `scripts/lib/media/pull.ts`) fetches each picture of the list that `public/media/` lacks from
`MEDIA_BASE_URL` or `--base`, with no token, since the store is public. Each file is checked against the list, its bytes
and SHA-256, before it is put in place: written under a hidden temporary name beside its place, then given its name with
a hard link, which fails where a file already has it. A file on the disk with other bytes is named and never replaced,
and nothing is deleted. Requests run six at a time, each with a 60-second limit, tried again on a passing fault, and
three files failed by the network in a row stop the run; a rerun fetches what is still missing. An import needs every
picture on the disk, since `npm run media:manifest` and `npm run content:check` compare the list with it: pull them
first.

**Where the pages take them from** is one setting, `MEDIA_BASE_URL` (`lib/media-base.ts`). Unset, every address is the
records' own path, `/media/<brand>/<folder>/<file>`, served by the site from `public/media/`, and the pages are the
same, byte for byte, as before the setting existed. Set, it is the picture store's origin,
`https://<store id>.public.blob.vercel-storage.com`, and every address under `/media/` is written in the store: the
views' images, swatches, material pictures and downloads, and the cards' finishes (`pictureAddress`,
`lib/content/resolve/common.ts`), the configurators' (`pictureAddresses()` from `@/lib/content`), and through them the
search results' thumbnails, the structured data and the saved list. The value must be an `https` origin written exactly
so: lower case, no path, query, user or trailing slash. `next.config.ts` refuses another and writes it into the build,
which derives from it the image optimizer's one remote pattern (that host, `/media/**`, over HTTPS, no query, no
redirect followed), the proxy's check of optimizer requests and the page policy's `img-src`, which names the store's
`/media/` folder alone; `lib/env.ts` validates it again on the server, which fails closed on a bad value without
repeating it, and the stage guard stops a server whose value is not its build's. The store is public: with the setting,
the records' pictures are outside the site password, and their addresses are predictable, every one of them named in
the committed list.

**The picture store** is one public Vercel Blob store whose paths are the repository's: `public/media/x/y.webp` is
`media/x/y.webp` there, at `<MEDIA_BASE_URL>/media/x/y.webp`. The site needs nothing of it but its address: it is not
connected to the site's Vercel project, which would add write credentials to the project. `npm run media:upload`
(`scripts/media-upload.ts`, `scripts/lib/media/upload.ts`) fills it with the official `@vercel/blob` client and the
store's write token, `BLOB_READ_WRITE_TOKEN`, from its own environment: the site never reads the token, and nothing
named `NEXT_PUBLIC_` holds it. It lists the store page by page and compares by path and size; a dry run unless given
`--apply`; it then uploads only what the store lacks (public, the path as given with no random suffix, the type by the
file's extension, kept a year by caches), reads each upload back once, at its public address (its bytes against the
list's SHA-256, its type and cache rule from the same answer), and reports a picture the store holds at another size,
or with other bytes when read back, as a conflict, replaced only with `--overwrite-changed`. It never deletes: what the
store holds and the list does not is only listed.

Vercel counts each request as an operation: a put or a list is an advanced one, a read of an address its network has not
kept a simple one. A Hobby account includes 2,000 advanced and 10,000 simple operations a month and 1 GB of storage,
and Vercel blocks a store for 30 days past any of them; the whole list, sent and read back, is about 4,950 advanced and
4,945 simple operations. Every run therefore prints the operations it used and, for a dry run, those an upload would use
and the store's size after it, beside Hobby's allowances, with a warning past them; a run that sends or reads and would
go past them is refused unless `--plan=pro` states that the account is on Pro. `--plan` also sets the pace: Hobby's 10
advanced and 15 simple operations a second, under its 15 and 20; Pro's 50 and 80 when none is stated. The client's own
retries are turned off (`VERCEL_BLOB_RETRIES=0`) and every call has a 60-second limit, so that the command's own tries
alone run: a refusal for the rate or a passing fault up to six times, after the wait the store names; a request the
network fails twice; and three files failed by the network in a row stop the run. An answer that holds for the whole
store stops it at once, with what it means and what to do: a public upload to a private store (a store's access cannot
be changed, so a new Public store and its token are needed), a refused token, a store that does not exist or one
suspended; the first file is sent alone, so such an answer comes before a second is sent. No call of the library tells a
dry run whether a store is public, so a private store shows only at the first upload. A journal in `.media-upload/` lets
an interrupted run take up where it stopped, and each run's report (JSON and a summary) is written there too,
git-ignored. It exits 1 on a failure and 2 on a conflict. `upload-images.bat` runs it on the owner's computer from a
token file outside the repository: a dry run first, then the upload only after he types UPLOAD and says which plan the
account is on, `--plan=pro` only when he types PRO; when the store itself refused the upload, its closing line does not
tell him to run it again as it is.

## Pages and templates

| Address | Route file under `app/[locale]/(site)/` | Rendered by |
| --- | --- | --- |
| `/` | `page.tsx` | `components/templates/home/HomePage.tsx` |
| `/brands`, `/brands/<slug>` | `brands/page.tsx`, `brands/[brand]/page.tsx` | `components/pages/BrandViews.tsx`, `BrandRecordView.tsx` |
| `/collections`, `/collections/<slug>` | `collections/…` | `components/pages/CollectionsView.tsx`; `components/templates/collection/` |
| `/products/<slug>` | `products/[product]/page.tsx` | `components/templates/product/ProductSheet.tsx` |
| `/categories/<id>`, `/categories/<id>/<sub>` | `categories/…` | `components/pages/CategoryViews.tsx`, `ProductListing.tsx` |
| `/spaces/<space>` | `spaces/[space]/page.tsx` | `components/pages/SpaceView.tsx` |
| `/showrooms`, `/showrooms/<slug>`, `/contact` | `showrooms/…`, `contact/page.tsx` | `components/pages/ShowroomViews.tsx`, `ContactView.tsx` |
| `/search?q=` | `search/page.tsx` | `components/pages/SearchResultsView.tsx` |
| `/credits`, `/privacy` | `credits/page.tsx`, `privacy/page.tsx` | `CreditsView.tsx`; `PrivacyView.tsx`, Not found until the notice exists |
| `/kitchens/<slug>` | `kitchens/[kitchen]/page.tsx` | redirects only |

A route file reads its language (`pageLocale`), calls `setRequestLocale`, loads its data through `components/pages/`
(loaders such as `collection-pages.ts` and `product-pages.ts`) and renders a view or a template; its `generateMetadata`
gives the title, the canonical address and the language versions (`components/pages/page-titles.ts`).

`components/pages/` holds what the routes render: page views (`*View.tsx`, `*Views.tsx`), loaders, listings, the frame
(`PageFrame.tsx`, `FrameNav.tsx`), navigation (`nav.ts`, `trails.ts`, `shell-data.ts`), the enquiry and search wiring,
the configurators, the server's translator (`messages.ts`) and the demo adapters. `components/templates/` holds the
templates: `collection/`, `product/`, `home/`, `brand/`, `detail/`, `PageHero.tsx`, `SectionHeading.tsx`. A template
names no slug and no brand, so a new JSON record adds its page, its cards and its search entry with no code.

### A collection's layout, by family

`components/templates/collection/CollectionPage.tsx` renders one of four layouts, chosen by the record's `category`:

```ts
// components/templates/collection/model.ts
export type CollectionLayout = "standard" | "tile" | "fittings" | "kitchen";

const FAMILIES: Readonly<Partial<Record<string, Family>>> = {
  tiles: { ...DEFAULT_FAMILY, layout: "tile", options: "colours", prefers: "samples" },
  taps: { ...DEFAULT_FAMILY, layout: "fittings" },
  sanitary: { ...DEFAULT_FAMILY, layout: "fittings", groups: "pieces", pictureless: "lines", headSplit: PHONE_UP },
  // … accessories, radiators, wellness, kitchens, natural-materials, parquet, shading, wall-panels, furniture, mirrors
};
```

A `Family` says how a family shows what its records hold: the layout, cards or a kitchen's compositions, colours or
finishes or door types, the request the main action prefers, how products are grouped, whether a photograph opens the
page, and a few framing choices, each explained in `model.ts`. A category with no entry takes `DEFAULT_FAMILY` and the
standard layout. Today 160 collections take the tile layout, 19 the fittings layout and one the kitchen layout.

A section renders only when the record has data for it, in its layout's order (`TILE_SECTION_ORDER`,
`FITTINGS_SECTION_ORDER` and `KITCHEN_SECTION_ORDER` in the layouts' own `model.ts`; the standard layout's is `SECTION_ORDER`: range, sizes, products,
configurations, codes, configurator, editorial, documents). To add a layout, add a member to `CollectionLayout`, a
family that names it, and its entry in `LAYOUTS` in `CollectionPage.tsx`. The one per-collection code is
`components/pages/collection-slots.tsx`, which gives Itaca and Octo X their configurators.

### The product sheet

Every product's page is `components/templates/product/ProductSheet.tsx`: the title row; the photograph stage beside a
column of facts, the one action and the options; then the technical data in one disclosure beside the files, the
related products and the enquiry band. `sheetPlan` in `model.ts` decides which blocks show. The stage and the finishes
share one selection (`components/site/FinishLink.tsx`). The articles sold separately that a product takes (a handle, a
rosette: `separate: true` on its option) are not among its finishes: the data layer gives them apart
(`separateOptions`, `lib/content/resolve/finishes.ts`), so that no card, listing filter or search counts them, and the
sheet draws each of their groups after the finishes as a swatch group with a choice of its own, which never moves the
stage or the finish. A kitchen composition has no page: its address redirects to its place on its collection's page
(`components/pages/compositions.ts`), and Octo X's leads to its configurator.

## The component library

`components/ui/` holds 38 components ported from the first design package (`design-system/vendor/components/` and the
templates of its `bundle.js`): their elements, `ad-*` classes, ARIA and behaviour, in React, each exported from its
folder's `index.ts`. A component takes view data (`components/ui/types.ts`): strings already in the page's language,
final addresses, formatted numbers. It never sees a record.

The behaviour hooks are in `components/ui/behaviour/`: `useDisclosure`, `usePopoverGroup`, `useDrawer` (dialogs that
hold focus and return it), `useEscapeLayer`, `useFocusAfterRender`, `useRovingRadioGroup`, the toast, and the saved
list, kept in the visitor's `localStorage` (`afoideli:saved-list:v1`). State lives in `hidden` and `aria-*` attributes.

The parity tests (`tests/parity/`) load the package's own `bundle.js` in jsdom, run its templates and compare their
normalised markup with each React component's output, in both languages. The gallery, `/ds-preview` and
`/en/ds-preview` (`components/ds-preview/`), rebuilds the package's 24 component previews and an overlays page; it is
on in development and at the review stage, never at the production stage (`DS_PREVIEW`, `lib/preview.ts`).

Each component's stylesheet is `styles/components/<component>.css`, in kebab-case.

## Enquiries

The form is `components/ui/EnquiryForm/`: given `live` props, the site's form, which sends (`LiveEnquiryForm.tsx`);
without them, the gallery's demonstration. `components/pages/EnquirySection.tsx` places it at `#enquiry` on the detail
pages, and `ContactView.tsx` its own; `enquiry-live.ts` gives it the Server Action, a signed token dated at render, the
language and whether this server can send. Its action goes through `useActionState`, so it also posts without scripts.

`sendEnquiry` (`components/pages/enquiry-action.ts`, `"use server"`) hands the request to `handleEnquiry` in
`lib/mail/enquiry.ts`, which in order: counts it against its address's limits; reads it with the form's rules
(`lib/mail/request.ts`); checks the honeypot, the token and every field; refuses a form sent under 3 seconds after the
page was written, and gives a new token to one over a day old or signed with another key; looks the page and each
attached item up in the content, so the email holds only the records' words; says that nothing was sent when no mail
is set; checks the network's and the site's limits; and sends one email.

- **Mail.** `lib/mail/smtp.ts` is a small SMTP client: TLS verified at 1.2 or later, STARTTLS required when asked for,
  credentials never sent without TLS, a time limit on every reply and on the whole exchange. No library: the job is one
  plain-text message to one account, every path runs against a fake server (`tests/fixtures/fake-smtp.ts`), and no
  library can log an address. The email goes from `ENQUIRY_FROM` to `ENQUIRY_TO` (up to five addresses), the visitor's
  address in `Reply-To` and in no other header.
- **Limits** (`lib/mail/limits.ts`): per client address, 5 requests in 10 minutes and 20 a day; per network, 10 emails
  an hour and 30 a day; for the site, 30 an hour and 150 a day. They live in memory, per server process. The address
  is the last `X-Forwarded-For` entry (`lib/security/client-address.ts`), which `npm run serve` sets.
- **Token** (`lib/mail/form-token.ts`): the time the form was written, signed with HMAC-SHA256, and nothing about the
  visitor. With `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` set, the key is derived from it by HKDF-SHA256 under a label of its
  own, never that key itself, so every server process, every Vercel instance and every release that shares the setting
  takes the others' forms; unset, each process makes a random key of its own, and a form written by another one is
  answered as open too long. A token sends one message per server process: the spent tokens live in memory, like the
  limits, and a fresh token is one page load away, so the limits are what bound sending.
- **Kept:** nothing about a request is stored on the server, and the only line logged about one is a failed send's
  stage and reply code. The saved list stays in the visitor's browser. An action's body is capped at 256 kB
  (`next.config.ts`); `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` keeps the action's id across builds, and the token's key
  across processes and releases.

## Search

Each language has one search document, the list the header's and the menu's fields match against, served by
`app/[locale]/(site)/search/index/[version]/route.ts` at `/search/index/<version>` and made once per server process
(`components/pages/site-search.ts`). Its version is a hash of what it holds, so a publish gives it a new address and the
browser may keep it for a year. A field loads it when first used (`components/shell/SearchPicks/`); no page carries it.

Matching is `lib/search/match.ts`, pure, run in the browser for the picks and on the server for the results page,
`/search?q=` (`components/pages/search-results.ts`), so the two agree. A result holds every word of the query in its
folded words: no accents, lower case, final sigma read as sigma (`text.ts`). Greek words match by their stem
(`forms.ts`); codes by their skeleton, so a Latin-looking Greek capital or a code typed on a Greek keyboard still finds
it (`letters.ts`); a product is also found by its own finishes, never an article sold separately, and its category
(`words.ts`). The synonyms are content, `content/site/synonyms.json`, which the owner edits; `npm run content:check`
holds every group to a word the records hold and every word to one group.

## Internationalisation

- next-intl 4: `i18n/routing.ts` (Greek by default, English prefixed, no detection, no cookie); `i18n/request.ts` loads
  `messages/<locale>.json`.
- `messages/el.json` and `messages/en.json` hold the interface's words in three namespaces: `ds` (the first design
  package's dictionary), `tpl` (its templates' words) and `site` (the rest), with the same keys in the same order and
  the same arguments in both (`tests/site/messages-languages.test.ts`). Components read them with `useTranslations`;
  other server code uses `siteTranslator` (`components/pages/messages.ts`), which throws on a missing key.
- Records carry both languages in every copy field. A string that states a fact is content, never a message.
- `lib/content/routes.ts` builds every record's address, Greek unprefixed and English under `/en`, the same slug in
  both; `components/pages/nav.ts` builds the site's own pages' through it. Each page names its language versions.
- `lib/format.ts` writes the site's own numbers with a decimal comma in Greek and a point in English; a maker's value
  is shown as printed in both; a unit joins its figure with a non-breaking space.

## Security

- **Page policy** (`lib/security/headers.ts`): a 16-byte nonce per response; scripts only with it (`'strict-dynamic'`);
  styles and images from the site itself, and images from the picture store's `/media/` folder when `MEDIA_BASE_URL` is
  set; no frames, objects or workers; forms post only to the site. No other host is admitted: a third-party tag needs
  its host added here. `tests/security/headers.test.ts` holds the policy.
- **Site password**, one of two, never both (`docs/agent-api.md`, "The site password"), over the site's pages and files
  alike; `/api` and `/healthz` are outside it. The browser's own prompt (`lib/security/site-gate.ts`), for the owner's
  server: the SHA-256 of a password made with `npm run agent:keygen -- --site-password`, checked over HTTP Basic in
  constant time (`lib/security/secrets.ts`). The password page (`lib/security/password-gate.ts`), for a copy on Vercel:
  `SITE_PASSWORD`, a password made with `npm run agent:keygen -- --password-page`, asked for on `/login` and
  `/en/login` (`app/[locale]/login/page.tsx`), whose plain form the proxy reads (`login-form.ts`); a right password
  opens a session of 30 days in a cookie holding a signed, stateless token (`session-token.ts`, `session-cookie.ts`),
  ended for everyone by a change of the password. With `MEDIA_BASE_URL` set, the records' pictures are not the site's
  files but the public picture store's, outside either password: their addresses are predictable, and the committed
  picture list names every one (Pictures). Wrong passwords and wrong API keys meet a lock-out
  (`lib/security/rate-limit.ts`), kept in memory like every limit, and a wrong site password waits a second; neither
  limits guessing, on one server process or on many, since every password and key is checked and a right one always
  passes, at once. What protects them is that nobody can guess them: each is random, made by `npm run agent:keygen`.
  On Vercel, a rate-limit rule of its Firewall on `POST /login` and `POST /en/login` is the one thing that can slow
  guessing.
- **Paths** (`lib/security/paths.ts`): escapes in a file's path, dotted paths that name no file and paths next-intl
  would decode badly are answered before Next.js reads them. The image optimizer serves only the site's image folders,
  and the picture store's `/media/` when `MEDIA_BASE_URL` is set, never an SVG, at the widths the pages ask for
  (`lib/security/images.ts`; `images.remotePatterns` in `next.config.ts` admits that one host and path, over HTTPS, and
  `images.maximumRedirects` is 0, so that no redirect leads it elsewhere).
- **The agent API's keys** (`lib/agent-api/auth.ts`): `Authorization: Bearer <key>` only. The environment holds the
  digests of the agent key and the owner key, never the keys; with neither, every `/api` address answers 404. The agent
  key cannot publish, reject or revert. `docs/agent-api.md` has the limits.

## Running in production

```sh
npm run build    # with the server's environment: SITE_STAGE, DS_PREVIEW and MEDIA_BASE_URL are written into the build
npm run serve    # or npm run start, for a site whose content never changes on the server
```

`npm run start` is `next start -H localhost`: port 3000, this machine only. `npm run proto` builds and starts it in one
command, and `review-site.bat` does the same on the owner's computer, installing the packages first when needed.
`npm run serve` (`scripts/serve.ts`) puts a front proxy on port 3000 and runs one `next start` on `localhost`, port
3001 or 3002 (`--port`, `--backends`, `--host`, `--poll`, `--tunnel`). About once a second it reads the publish marker,
`publish-marker.json` in the data folder. When the marker moves, it checks the content, starts a second process, asks
it for Home, a sample of pages and every address the publish touched, switches to it between two requests and stops
the old one. A publish the new process cannot serve is rolled back from its backup while the old process goes on.
`tests/scripts/serve-main.test.ts` and `tests/e2e/agent-publish.spec.ts` hold this.

`.env.example` lists every setting; `lib/env.ts` validates them and never repeats a secret in an error.

| Setting | What it does |
| --- | --- |
| `SITE_URL` | the site's origin; required at the production stage, for absolute canonical, hreflang and sitemap addresses |
| `SITE_STAGE`, `CONTENT_SOURCE` | `review` (default) or `production`; `json`, the one adapter |
| `DS_PREVIEW` | the gallery: on by default at the review stage, never at the production stage |
| `MEDIA_BASE_URL` | the picture store's origin, from which every picture's address is written; unset, the site serves `public/media/` itself (Pictures) |
| `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` | Next.js's key for the Server Action's id: the same for every build; the enquiry form's token key is derived from it (Enquiries) |
| `AGENT_API_KEY_SHA256`, `OWNER_API_KEY_SHA256`; `AGENT_DATA_DIR` | the agent API's key digests (`npm run agent:keygen`), without which the API is off; its data folder, by default `.agent-data/` |
| `SITE_ACCESS_PASSWORD_SHA256` | the digest of the password the browser asks for itself (HTTP Basic); unset, no such prompt |
| `SITE_PASSWORD` | the password page's password, as typed into the host's settings (12 to 256 characters); unset, no password page; never with the one above |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURITY`, `SMTP_USER`, `SMTP_PASSWORD` | the mail account; with no `SMTP_HOST` nothing is sent |
| `ENQUIRY_FROM`, `ENQUIRY_TO` | the sending address and the receiving ones, required with `SMTP_HOST` |

The owner's server needs Node.js 22.18 or later (below 23) and the project folder with its packages and a build;
`content/` and `public/media/` writable by the server, since a publish writes them; the data folder backed up with the
project, since without it no publish can be reverted; HTTPS at a reverse proxy on the same machine, with
`npm run serve -- --tunnel --host=127.0.0.1` behind it and the proxy passing the visitor's `Host`, appending their
address to `X-Forwarded-For` (otherwise every visitor counts as one address, and five enquiries close the form to
everyone for ten minutes) and setting `X-Forwarded-Proto` (otherwise the password page's cookie is not `Secure`); rate
limits at that edge; an uptime check on `/healthz`. None of it is set up, and the
deployment kit (service unit, proxy template, release script, runbook) is not written: `docs/launch-list.md`, Hosting.

The build's file traces (its `.nft.json` files) name, for every page and for the proxy, all of `content/` and the
picture list, `generated/media-manifest.json`, and none of `public/media/`'s pictures: the content check the pages run
on their first read (integrity rule 4) reads the pictures' sizes from the list. On Vercel, where a function holds only
what its traces name (and `outputFileTracingIncludes` adds) and `public/media/` is not in the repository, the site
therefore passes its check, and its pictures come from the picture store: upload them first
(`npm run media:upload -- --apply`, with `--plan` as the account's plan), then set `MEDIA_BASE_URL` to the store's
origin, which the upload's report gives, for the build and the server alike (a Vercel environment variable is read by
both). A build there without it stops (`VERCEL=1`, which Vercel sets, and no `MEDIA_BASE_URL`), since it would show no
picture. Never give the site `BLOB_READ_WRITE_TOKEN`, which only the upload needs, and do not connect the store to the
site's Vercel project, which would add write credentials to it: the site needs only `MEDIA_BASE_URL`. `next start` in
the project folder, on the owner's server and in `review-site.bat`, serves `public/media/` itself while `MEDIA_BASE_URL`
is unset. The agent API's route still traces three of `public/media/`'s files through its store, and its store needs a
disk it can write (`docs/agent-api.md`, Pictures): on Vercel it stays off. A standalone package never copies `public/`
(Next.js asks for it to be copied beside it), and the brands' logos and the photographs of the other folders of
`public/` are served from there.

On Vercel, also set `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` among the project's environment variables. Without it each
deployment makes its own action ids, so a form opened before a deployment cannot be sent after it, and each instance
signs the forms' tokens with a key of its own, so a form sent to an instance other than the one that wrote it is
answered «Η φόρμα ήταν ανοιχτή πολλή ώρα.» ("The form was open for a long time."); with it, every instance of every
deployment takes them (Enquiries, Token). Two more things hold there. What the site keeps in memory holds per
instance: the enquiry limits, the spent tokens and the lock-outs of the password and the API's keys, which each
instance counts alone and a new one starts from zero. And the agent API, with either key digest set, answers `500` on
every `/api` request, since its store makes its data folder and `public/media/` before it answers anything and a
function's disk is read-only: keep `AGENT_API_KEY_SHA256` and `OWNER_API_KEY_SHA256` unset there, and it answers
`404`.

## Testing

| Folder | What it covers |
| --- | --- |
| `tests/agent-api/` | the agent API: changesets, validation, publish, revert, the store, limits, disk faults |
| `tests/app/` | route files and their exports, metadata, the sitemap and robots, fonts, `next.config.ts`, the gallery |
| `tests/behaviour/` | interactive components in jsdom, driven by user events: dialogs, focus, keys, the saved list, toasts |
| `tests/components/` | logic inside single components: the enquiry form's validation, the filter bar, the search index |
| `tests/content/` | the schemas, the integrity checks, the content API and views, and rules held on given records |
| `tests/e2e/` | 29 Playwright specs on the production build: pages, families, search, enquiry, English, phones, the gallery, the password page |
| `tests/lib/`, `tests/mail/` | the environment, formatter, stage guard and gallery switch; the enquiry pipeline, SMTP client and limits |
| `tests/lint/` | the ESLint content boundary, and the literal type values the stylesheets may hold |
| `tests/pages/`, `tests/templates/`, `tests/shell/` | the code of `components/pages/`, `components/templates/` and `components/shell/` |
| `tests/parity/` | the ported components' markup against the first design package's own templates, and its dictionary |
| `tests/scripts/` | the command-line scripts: digest, serve, verify, content check, the owner's commands, key generation |
| `tests/search/`, `tests/security/` | search matching; the proxy, headers, both passwords and the session, rate limits, paths, health, X-Robots-Tag |
| `tests/site/` | rules across the site: both languages' messages, widths, contact links, page language |
| `tests/fixtures/`, `tests/vitest/` | seed content, a fake SMTP server, the design package's loader; the suite's own setup |

Run one file, a folder in watch mode, or one browser spec:

```sh
npx vitest run tests/content/routes.test.ts
npx vitest tests/search
npm run build && npx playwright test tests/e2e/home.spec.ts --project=chromium
```

Vitest's global setup reads and checks `content/` once per run, for every test file (`tests/vitest/content-snapshot*`).
Playwright starts `next start` on port 3100, ignoring the passwords and API keys of `.env.local`.

`npm run check` is the gate: `audit`, `lint`, `typecheck`, `test:coverage`, `content:check`, `ds:verify` (the vendored
package against its manifest), `build`, `e2e` and `verify`. `test:coverage` holds each folder of server-side code (the
proxy, the start hook, `lib/`, the API's route, `i18n/`, the scripts, the enquiry action) to its threshold in
`vitest.config.ts`, and `tests/vitest/gate.test.ts` fails when a new server-side folder has none. `verify` crawls a
running build: every record has a page (or a redirect to one) in both languages, every internal link and anchor
resolves, no colour or font family is written outside the token files, and every spec value has a source.

## Known rough edges

- `components/templates/` and `components/pages/` import each other: 14 template files import `components/pages/`, and
  `tests/templates/template-imports.test.ts` lists them and lets the list only shrink.
- `components/ui/SiteHeader`, `Footer`, `MobileNav`, `Search`, `InfoPanel`, `CompositionModule` and `BackLink`: drawn
  only by the gallery. The site's header, menu, footer and search are in `components/shell/`, which still takes
  `LanguageLinks` from `ui/Footer`; `components/pages/` takes the types `ProductsPanelGroup` from `ui/SiteHeader` and
  `SearchEntry` from `ui/Search`.
- `components/templates/home/HomePage.tsx`: the one template that loads data itself (`getSite`, `listShowrooms`,
  `listBrandMarks`) and helpers from `components/pages/`; the other templates receive a view.
- `components/pages/poetica-editorial.ts`: named after one collection, it holds the kitchen family's rules, and three
  collection templates import it.
- `components/templates/collection/StandardLayout.tsx`: no record takes it today. Every category in use has a family of
  its own; `enclosures`, the one category without, has no record.
- `content/site/navigation.json`: the menu and footer are built in `components/pages/shell-data.ts` and `nav.ts`, not
  from it; its lists reach the site view, which no page reads, and its labels name pages that records link to.
- `app/[locale]/(site)/kitchens/[kitchen]/page.tsx`: a route that only redirects.
- `components/pages/site-pages.ts` and `lib/content/integrity/redirects.ts` write `/categories/…` paths themselves,
  outside `lib/content/routes.ts` and `nav.ts`.
- `components/pages/brands.ts`, `category-brands.ts`, `categories.ts` and Home's company and service lines in
  `messages/`: facts held outside `content/` (brand names, alt texts), on the launch list to move.
- `lib/showroom-photos.ts`: the showroom photographs are files found by name in `public/showrooms/`, outside the
  records and their rights check.
- `components/pages/demo-*.ts`, `cards.ts`, `shown-links.ts` and `components/ds-preview/demo/`: review-only demo code
  wired into the listings, the search and the product route until launch. Only tests import `demo/props/save-button.ts`.
- `vitest.config.ts`: coverage thresholds below the owner's 80% for `app/api`, `i18n`, `scripts/*.ts`,
  `scripts/lib/verify` and the branches of `scripts/lib/*.ts`, set at what each measured.
- `playwright.config.ts`: Firefox and WebKit projects that the gate never runs.
- `components/pages/collection-pages.ts`: `openIssues` is always an empty list, so the template's `OpenIssues` block
  never renders.
- `components/ui/Downloads/Downloads.tsx` copies `DOWNLOAD_TYPES` of `lib/content/constants.ts` by hand, and
  `components/ui/Search/search-text.ts` repeats the text folding of `lib/search/text.ts` for the gallery's search panel.
- Strings that still carry the project's history, because they are data or messages and not comments: the rights
  statements `scripts/lib/rights.ts` writes into cleared images' records, the `(S-03)` note
  `scripts/lib/digest/products.ts` writes into a record's `unknown` list, the proofs in `scripts/lib/digest/words.ts`,
  the error message at `scripts/content-check.ts` ("checklist step 4") and the photo fetcher's user agent
  (`AfoiDeliPrototype/1.0`).
- `tests/parity/attributes.ts` takes the `data-*` attributes that parity ignores from the original package's
  `bundle.css`, so it also ignores attributes the site's own stylesheets select on (`data-cutout`, `data-light`,
  `data-ground`, `data-active`, `data-trim`, `data-ready`, `data-paused`, `data-contain`).
- `scripts/verify.ts` does not count `instrumentation.ts` among the build's sources when it decides whether the build is
  out of date.
- The styles have their own list: `docs/styling.md`, "Known rough edges".
