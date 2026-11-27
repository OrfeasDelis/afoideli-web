# Afoi Deli website

The website of Afoi Deli Floor + Bath, an Athens distributor of tiles, bathroom fittings and kitchens with showrooms in
Peristeri and Kolonaki. It is a catalogue-and-enquiry site in Greek and English: brands, collections and products with
their technical data and downloads, the two showrooms, and enquiry forms that send an email to the shop. There are no
prices, no cart and no stock. A visitor browses by category, brand or room, keeps a list of what they like, and asks for
information, samples, a project's selections or a showroom visit. The site is built and browsable, in review, and not
launched: its content records exist, but none is published yet.

## Stack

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

## Run it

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

`.env.example` names every setting the site reads, with what it does and its default. Copy what you need to `.env.local`
(git-ignored); `lib/env.ts` validates it. To try the production build: `npm run build`, then `npm run start`.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The development server at <http://localhost:3000>. |
| `npm run build` | The production build. |
| `npm run start` | Serves the build on `localhost`, port 3000, for this machine only. |
| `npm run lint` | ESLint, with the content boundary, and Stylelint on `styles/**/*.css`. |
| `npm run typecheck` | Next.js's route types (`next typegen`), then `tsc --noEmit`. |
| `npm test` | The unit suite: about 5,560 Vitest tests in 411 files, about six minutes on an idle machine. |
| `npm run e2e` | Playwright on Chromium against the build. Run `npm run build` first, and `npx playwright install chromium` once; it starts its own server on port 3100. |
| `npm run content:check` | Every file in `content/` against its schema and the integrity rules, in about a second. `-- --stage=production` adds the publish gates. |
| `npm run verify` | After a build: every record has a page, or a redirect to one, in both languages; every internal link leads somewhere; no colour or font family is written outside the token files; every spec value has a source. Under a minute. |
| `npm run check` | The gate before a merge: `audit` (needs the network), `lint`, `typecheck`, the unit suite with coverage, `content:check`, `ds:verify`, `build`, `e2e` and `verify`, in that order, stopping at the first failure. The slowest command: the unit suite with coverage alone takes about seven minutes. |

`package.json` has a few more: `serve` and `proto` (production servers, `docs/architecture.md`), `digest`
(`scraping/README.md`), the owner's `agent:*` commands (`docs/agent-api.md`), `e2e:all` (Firefox and WebKit too),
`test:coverage`, `test:fetch`, `audit`, a photo fetcher, and `ds:verify` and `demo-assets:build` for the original
design package (`design-system/README.md`).

## Map of the repository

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
i18n/                 next-intl's routing (Greek at the root, English under /en) and message loading
lib/
  content/            the only door to content/: schemas, integrity checks, the JSON adapter, views, addresses
  agent-api/          the API an agent drafts content through, and the owner's publish
  mail/               enquiries: the form's rules, limits, the email and a small SMTP client
  search/             the site search's matching, run in the browser and on the server alike
  security/           page policy and headers, site password, rate limits, path checks, health check
  *.ts                env.ts (the environment), format.ts (numbers), the stage guard, the gallery switch, indexing
messages/             the interface's words: el.json and en.json, with the same keys
public/               files served as they are: photographs, documents and logos (media/ holds the records' own)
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
push-to-github.bat    the owner's double-click helper on Windows; it pushes his own folder's branches and fails in a fresh clone
```

## How a page is built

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

## Where do I change…

| What | Where |
| --- | --- |
| A colour, a spacing step, a type size | `styles/tokens.css`, the one file with colour values and font families (`docs/styling.md`). |
| One component's look | `styles/components/<component>.css`, one per component of `components/ui`, in kebab-case; the markup is in `components/ui/<Component>/`. |
| A page's layout | Home, the collection pages, the product sheet and the brand pages: the template in `components/templates/` and its sheet in `styles/pages/`. Every other page (categories, contact, showrooms, search, credits): its `*View.tsx` in `components/pages/` and its sheet in `styles/pages/`. |
| The header, menu or footer | `components/shell/Header`, `MenuPanel` and `Footer`, styled in `styles/shell/`; what they list comes from `components/pages/PageFrame.tsx`, `shell-data.ts` and `nav.ts`. |
| Interface wording | `messages/el.json` and `messages/en.json`, with the same keys in the same order (a test fails otherwise). Never a visible string in a component. Two guards watch the words: the keys under `ds` are the original design package's dictionary, and a value changed there must be recorded in `messages/register.json` or `tests/parity/dictionary.test.ts` fails; and `tests/site/visit-enquiry-wording.test.ts` holds one name per action in each language («Κλείστε ραντεβού» / "Book a visit"). A label is often shared: the product sheet's request button takes its words from the same keys as the collection head and the showroom cards. |
| A product's or a collection's content | Its record, `content/products/<slug>.json` or `content/collections/<slug>.json`. Most records are written by the digest: edit the collection's sidecar, `scraping/<BRAND>/<COLLECTION>/data/site.json`, and run `npm run digest -- scraping/<BRAND>/<COLLECTION>` (`scraping/README.md`). Four collections are kept by hand. On the server, an agent drafts changes through the agent API and the owner publishes them. Then `npm run content:check`. |
| Site-wide texts: the footer line, the help block, the consent line, the SEO texts | `content/site/settings.json` |
| Categories and sub-categories | `content/taxonomy/categories.json` |
| Navigation and addresses | `components/pages/nav.ts` for the site's own pages, categories and spaces; `lib/content/routes.ts` for every record's address. No other file should build a path. |
| A product family's collection layout | `FAMILIES` in `components/templates/collection/model.ts`; the layouts are registered in `CollectionPage.tsx`. |
| Search synonyms, and old addresses that lead to a new page | `content/site/synonyms.json`, `content/site/redirects.json` |

## Things that will surprise you

- **Nothing is prebuilt.** Every page is rendered for its request (`dynamic = "force-dynamic"` in
  `app/[locale]/layout.tsx`): each response carries its own Content-Security-Policy nonce, which Next.js puts on its
  inline scripts only while it renders (`lib/security/headers.ts`). `generateStaticParams` only lists slugs for tests.
- **`proxy.ts` does a lot before any page**, as the one place that sees every request, files included: health address,
  password, redirects, files, unknown dotted paths, nonce, then next-intl. Its parts are in `lib/security`.
- **Broken content stops every page.** A record that fails its schema or an integrity rule makes every page answer an
  error and `/healthz` answer 503, rather than show part of the site. `npm run content:check` names the file and field.
- **A hand-written SMTP client**, `lib/mail/smtp.ts`, and no mail library: the job is one plain-text message to the
  owner's own account, every path is tested against a fake server (`tests/mail/`), and no dependency is added.
- **Agents edit content through an API, and the owner publishes.** `/api/agent/v1` (`lib/agent-api`) takes drafts as
  changesets; nothing reaches `content/` or `public/media/` until the owner reviews and publishes it from the command
  line (`npm run agent:review`, `npm run agent:publish`). See `docs/agent-api.md`.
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
  own templates, run from its `bundle.js`); browser tests (`tests/e2e/`, 25 Playwright specs on the production build);
  and the site check, `npm run verify`, which crawls a running build. `docs/architecture.md` maps the folders.
- **Scripts are TypeScript run by Node itself**, `node scripts/<name>.ts` with no build step: Node strips the types from
  22.18 on. Hence the `engines` range, and the `.ts` extension on the relative imports of `lib/` and `scripts/`.
- **Comments say why, at length.** Most files open with what they guarantee and why they are as they are. Where a
  comment says "by the owner's decision", the behaviour is deliberate: `docs/DECISIONS.md` has the decision.
- **No continuous integration.** Nothing runs `npm run check` on GitHub; run it yourself before a merge.

## What is not finished

`docs/launch-list.md` is the one list of what launch still needs: of its 113 items, 48 are open and 27 of those block
launch. Rough edges found while the repository was prepared for handoff are listed at the end of `docs/architecture.md`
and of `docs/styling.md`; two of them a visitor can see (the breadcrumb's «…» button, and the phone filter button on a
desktop). In short:

- **Only the owner can supply:** the site-wide texts still marked `[PLACEHOLDER]` and his approval of Home's draft
  copy; a review of the Greek that agents translated; the company's and the showrooms' facts (founding year, ΑΦΜ,
  ΓΕΜΗ); where the Home, showroom and wordmark photographs come from, and the logo as vector files; the mail account
  that sends the enquiries and the address that receives them; the privacy notice and the consent sentence; the server,
  domain, DNS and mail facts and the current site's addresses; the Google and Meta tag ids for tracking.
- **Still to build:** publishing the records once what stops it is cleared (eight records whose sources contradict
  themselves, two empty technical cells, the placeholder texts of the site record and the two showroom records), then
  rewriting `/credits`; moving the facts that still sit in components into content records; redirects from the current
  site's addresses (the mechanism is `content/site/redirects.json`); share tags and images, and the company's
  structured data; the privacy page and the company's identification in the footer; the consent banner with Google and
  Meta tracking; the deployment kit (service, reverse-proxy template, release script, runbook) and the saving of each
  approved change to the private repository; the remaining accessibility fixes; a manual pass in Firefox and Safari
  (desktop and iOS), with a screen reader and at 400% zoom, none of which has been run.
- **Hosting:** the site will run on the owner's own server, which must run Node.js 22 (22.18 or later). Nothing is set
  up yet: provisioning, HTTPS and rate limits at a reverse proxy, the environment and keys, backups and log rotation, a
  speed measurement and the staging proofs (real mail, a publish and a revert over HTTPS, a restore) are all open.

## Working agreements

- Tests first. `vitest.config.ts` holds each folder of server-side code to a coverage threshold.
- `npm run check` passes before a merge.
- Conventional commit messages (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`), with no co-author or attribution line.
- The design and content rules live in `CLAUDE.md`, written as rules for AI coding agents and holding the owner's
  standing decisions. Decisions are logged in `docs/DECISIONS.md`: look there before changing what one settled.

## History

The site was built between October and November 2026 by AI coding agents (Claude) working under the owner's direction.
That is why the repository carries rules for agents (`CLAUDE.md`) and a decision log kept as the work went
(`docs/DECISIONS.md`). The first plan, the brief and the agents' reports are in `docs/history/`.
