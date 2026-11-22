# Round 17 — launch readiness (read-only)

Coder, technical review. Directory `/home/claude/wt/readiness`, branch `round-17/readiness` at `bbebb23`. Nothing in the
repository was changed (`git status` clean at the end). The list is `docs/round-17/readiness.json`: 54
items, R-01 to R-54.

## The list in numbers

| Class | Items | Block launch | Do not |
| --- | --- | --- | --- |
| BUILD | 26 (3 of them are this round's work in progress: R-16, R-23, R-28) | 18 | 8 |
| OWNER DECISION | 13 | 7 | 6 |
| OWNER INPUT | 11 | 9 | 2 |
| HOSTING | 4 | 4 | 0 |
| **All** | **54** | **38** | **16** |

Sizes: 36 S, 14 M, 4 L (S is up to half a day of one agent, M one to two days, L three days or more; for owner items, the
owner's effort). The three items with the longest lead time are not code: R-01 (manufacturers' permissions), R-24/R-25
(how enquiries are sent, and the mail account) and R-43 (the server and domain facts).

Five findings that shape everything else:

1. **The production stage has never served a page.** With `SITE_STAGE=production` every page answers 500 (the site record
   is `review`). Fixing that on a copy of `content/` in `/tmp` exposed two more layers (navigation, then Home's page record
   pointing at seed placeholders). No record in `content/` is `published`. (R-17, R-15)
2. **Much of the site bypasses the stage.** Pages built from the design system's demo data, the taps and sanitary
   listings (from `prototype-data/`), the brand list and the search are code lists. At the production stage they still
   render, with supplier photographs, and the taps listing's 62 cards all link to 404s. (R-10, R-11, R-12)
3. **Three controls do not do what they say:** the enquiry form never sends (and says so), the saved list's «Αίτημα για τις
   επιλογές» reaches a Contact form with nothing attached, and the search finds none of the 150 product records. (R-24 to
   R-27, R-12)
4. **Nothing can be indexed:** robots and `noindex` are fixed, no sitemap, no canonical, hreflang or description, and
   `SITE_URL` is read by nothing. (R-29, R-30)
5. **Supplier imagery:** 912 image references have rights `review`. Publishing needs `cleared`, which means a written
   permission from each manufacturer. Files under `public/media` are served to anyone whatever the stage, so an uncleared
   brand's files must not be on the launch server. (R-01, R-08, R-15)

## Decisions the owner must take, in this order

1. **Do we open the site to everyone on day one, or first put it on the real server behind the password?** (R-39)
   A: password-protected staging on the real domain first, open on launch day. B: public from the first deployment.
   C: password for good. **Recommended: A.** It proves HTTPS, publishing, backups and email before anyone else sees the site.
2. **If some manufacturers have not given photo permission by launch day, what happens?** (R-08)
   A: launch with only the brands that said yes; the others stay hidden. B: wait for all. C: launch all, with empty
   picture frames where permission is missing. **Recommended: A**, keeping the password on until at least one brand per
   product family is cleared.
3. **The products that exist only as sample data from the design system** (Pierre Vive, SensiTerre, Dave Cabinet Highline
   and Backwall, Flow, six Pierre Vive decors, Kover Kitchen Outdoor, and the Florim page): drop them, remake them as proper
   records from the makers' documents, or keep them? (R-10) **Recommended: drop them now**, and remake properly any line
   the business really sells.
4. **How should enquiries reach you?** (R-24) A: by email to your inbox through your mail provider, nothing kept on the
   server. B: email plus a copy kept on the server for a set time. C: no form at launch, only email and phones.
   **Recommended: A.** Then we need the receiving address and a sending account (R-25).
5. **After launch, where do catalogue changes happen?** (R-44) A: on the server, through the agent, with every approved
   change also saved to the private code repository. B: on the server, with backups as the only history. C: in the
   repository only, with the agent switched off on the server. **Recommended: A.** It keeps one history and an off-site
   copy, and code updates cannot overwrite a publish. (You approve uploads from the server's command line; a browser
   screen for that is possible later.)
6. **Moodboard at launch?** (R-18) Today every page links to a "not in the prototype yet" page. A: remove the link, build
   Moodboard later. B: build it now (needs projects, photographs and texts). **Recommended: A.**
7. **Categories that have no collection yet** (mirrors, enclosures, shading, parquet, and bathroom furniture once the
   sample products go): A: short "ask us" pages, no photograph until one with rights exists. B: the same with the maker's
   photograph once permitted. C: hide them until a collection exists. **Recommended: A.** Also: keep the label «Σκίαστρα»
   or call it celosías?
8. **An About page?** (R-19) A: not at launch; the company band on Home and the showroom pages carry the company.
   B: build it now from your text and photographs. **Recommended: A.**
9. **Where does the Octo X configurator belong?** (R-21) A: on the Octo X collection page, as Itaca's is. B: a link from
   that page to its own page. C: drop it. **Recommended: A.**
10. **Visitor statistics?** (R-32) A: none in the pages; read visits from the server's logs, no cookie banner needed.
    B: a cookie-free statistics script. C: Google Analytics, which needs a consent banner. **Recommended: A**, plus Google
    Search Console.
11. **Showroom details for search engines (structured data)?** (R-33) A: yes, once the showroom facts are confirmed.
    B: not now. **Recommended: A.**
12. **Accept the technical choices recorded as waiting for your word?** (R-42: pages built per visit, the agent's entry
    point inside the site, the password rules, image limits, round 14's button wording, Manrope as the typeface.)
    **Recommended: accept.**
13. **Which documents describe the site now?** (R-53) A: leave the project rules file as it is and add a current-state
    section to the plan. B: allow one rewrite of the rules file to the site as built, then freeze it. C: leave both.
    **Recommended: B**, after the designer's list is approved.

## Inputs only the owner can supply

- [ ] Written permission (an email is enough) from each manufacturer or its Greek agent to show its product photographs and
      logo on the site, with full-resolution files: Zucchetti, Fantini, Ceramica Cielo, Kronos, Scavolini; Antonio Lupi,
      Inda, Tubes, Ceràmica Ferrés, Euval, Effe, Original Parquet (category photographs); every brand of this round's import;
      Florim if SensiTerre stays. (R-01)
- [ ] Where the four Home photographs and the two showroom photographs come from; whether the wordmark image is the
      official logo, and the logo as vector files. (R-02)
- [ ] A favicon (a square mark from the logo's designer), or "launch without one". (R-54)
- [ ] Showroom addresses, phones, opening hours and email confirmed; each showroom's short introduction and description, in
      Greek and English. (R-03)
- [ ] Company: exact legal name in Greek and English, founding year, ΑΦΜ, ΓΕΜΗ number, registered office; what your
      accountant or lawyer says must appear on the site. (R-03)
- [ ] Approval or rewrite of Home's draft texts, including the promises in them (samples, delivery, consultation in both
      showrooms), and whether tile collections offer samples. (R-05)
- [ ] The texts still marked [PLACEHOLDER]: the help block under listings, the site description for search engines, the
      footer line. (R-04)
- [ ] A review of the Greek that agents translated (Kronos, parts of Scavolini Poetica, the Zucchetti and Cielo drafts,
      this round's imports). (R-06)
- [ ] Which product is right in two contradictory records: ZOX379 (bidet or basin mixer?), Cielo 347 (WC or bidet?). (R-09)
- [ ] The enquiry recipient address(es), the mail provider and an account the site may send from, DNS access for its
      SPF and DKIM records. (R-25)
- [ ] The privacy notice and the consent sentence for the form, in Greek and English, from you or your lawyer. (R-34)
- [ ] Server: operating system, CPU, memory, disk, what else runs on it, who administers it and how we get access. (R-43)
- [ ] Domain: which address, who manages DNS, where the current site is hosted and whether the new site replaces it,
      the mail provider of info@afoideli.gr, the current site's address list (or Search Console access), where backups go. (R-43)

## Proposed sequence after this wave

**Wave A, now, in parallel, no owner input** (separate directories; R-07 waits for the English branch to merge, since both
touch the same components):

| Block | Items | Size |
| --- | --- | --- |
| Catalogue from records: listings, brand pages, counts and filters by category; search from `getSearchIndex` (demo entries left until decision 3) | R-11, R-12 | L |
| Production stage and indexing: stage guard, production stage serving with a test, robots and sitemap, canonical and hreflang, error pages, the redirect mechanism | R-40, R-17, R-29, R-30, R-22, R-31 (mechanism) | L |
| Visitor-facing fixes and gates: saved list to Contact, the WCAG fixes, seed into fixtures, `npm run check` and `verify` green | R-27, R-36, R-14, R-50, R-51 | M |
| Deployment kit draft and agent API leftovers (values filled in after R-43) | R-45, R-41 | M |
| After the English merge: facts and copy from components into content records | R-07 | M |

**Wave B, after decisions 1 to 9 and the inputs they name:** drop or remake the demo products (R-10, then R-38's chunk;
M), the page decisions (R-18, R-19, R-20, R-21; S each), enquiry sending once R-24, R-25 and R-34 are in (R-26, M), the
privacy page (R-35, S), Fantini if the import left it (R-13, S). The designer's approved punch list is its own block here
(size unknown until approved).

**Wave C, after permissions and texts:** publish the cleared records, keep uncleared files off the server, rewrite the
credits page (R-15, M); fill the records with the approved texts and reviewed Greek (R-04, R-05, R-06); the manual
accessibility and cross-browser passes on the final pages, on a machine with Firefox and WebKit (R-37, M).

**Wave D, the server:** provision, proxy, HTTPS, limits, environment, backups (R-46 to R-49) with the kit of R-45;
staging behind the password; the staging checklist (a publish and revert over HTTPS, a restart during a publish, a
restore, a load test); then DNS, Search Console, redirects live, password off.

Critical path: R-01 permissions → R-08 → R-15 → launch. Second: R-24 → R-25 → R-26. Third: R-43 → R-45 → R-46 to R-49.

## Deployment outline (own server)

In order. **Repo** = the repository can ship it (R-45). **Admin** = only the server's administrator can do it.

1. **Facts first** (R-43): operating system, size, other services on 80/443, administrator and access, domain and DNS host,
   mail provider (its MX, SPF and DKIM must survive any DNS change), backup destination.
2. **Runtime** (Admin, R-46): Node 22, version 22.18.0 or a later 22 (`engines` >=22.18.0 <23: every command of the
   owner's is `node scripts/<name>.ts`, which Node 22 runs without a flag from 22.18.0 and refuses before it, CD-05;
   Node 22 support ends April 2027, plan Node 24), git, an
   unprivileged service user, `npm ci` (dev dependencies are needed for `next build`; sharp installs a prebuilt binary
   where one exists for the platform), clock sync, automatic security updates, firewall open on 22, 80, 443 only.
   Size: at least 2 vCPU, 4 GB RAM, 20 GB free disk (measured: one server process 380 to 410 MB, two during a publish
   switch; `node_modules` 751 MB, `.next` 135 MB, optimizer cache up to 500 MB).
3. **Layout** (Repo script, Admin runs it): releases in their own folders; `content/`, `public/media/`, the agent data
   folder and the environment file in a shared folder outside every release (R-44 option A). Proven on this machine in
   wave 8 (CD-04, CD-14; `tests/e2e/agent-publish.spec.ts`): with `content/` and `public/media` links into the shared
   folder, Next.js serves the photographs through the link, directly and through the image optimizer, and the agent's
   uploads, publishes and reverts work there. Still to see on staging: the server's own file system and its front proxy,
   with a release that holds its own copy of the code (the test's release reaches the checkout's code through links).
4. **Build** (Repo script): `npm ci`, then `npm run build` with the production environment (`SITE_STAGE=production`,
   `DS_PREVIEW=off`, `SITE_URL`, and `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`, step 7), then `npm run content:check --
   --stage=production`. The same environment must reach the service (R-40 adds the guard): the build reads the shared
   environment file, as `.env.local` linked into the release or loaded into the build's environment. Without the key
   each release in a new folder makes one of its own, the enquiry form's action changes its id, and a form a visitor
   opened before the release cannot be sent after it (CD-07); with it the id stays the same from release to release.
5. **Process supervisor** (Repo unit file, Admin installs): systemd runs `npm run serve -- --port=3000 --host=127.0.0.1
   --tunnel` as the service user, `Restart=on-failure`, `TimeoutStopSec` above serve's 30 s drain, `EnvironmentFile`
   mode 600. `npm run serve` itself supervises the two `next start` processes and shows publishes without a rebuild.
   Without `--host` the front listens on every interface; without `--tunnel` behind a local proxy every visitor shares
   the proxy's address for the password and API limits.
6. **Reverse proxy and HTTPS** (Repo template, Admin installs): nginx (or Caddy) on 80/443, a Let's Encrypt certificate and
   renewal, http to https and one canonical host, `proxy_pass` to 127.0.0.1:3000 appending `X-Forwarded-For`, body limit
   1 MB except 41 MB on the agent's media upload path, no shared cache while the password is on, HSTS `includeSubDomains`
   only once every subdomain has HTTPS.
7. **Environment, keys, password** (Admin, R-48): on the server, `npm run agent:keygen` (two keys, shown once: the agent
   key to the agent, the owner key to the owner's password manager), `npm run agent:keygen -- --site-password` for the
   staging period, the digests and `SITE_URL`, `SITE_STAGE`, `DS_PREVIEW`, `AGENT_DATA_DIR`, later the mail settings, in
   the environment file; and `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY`, 32 random bytes in base64 made once with
   `node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"`, the same for every build and never
   changed without reason (a change breaks, once, every form open at that moment; `lib/env.ts` refuses a key of the
   wrong form and never prints it). Never in git.
8. **Rate limits at the edge** (Repo template, Admin tunes): a strict zone for `/api`, a looser one for pages; the site
   password's and the API's own guards limit no guessing (docs/agent-api.md, Limits).
9. **Backups** (Repo script, Admin schedules and stores): daily, off-site, of the shared folder (content, media, agent data
   with its publish backups and audit log, environment file); one tested restore; a backup before each release.
10. **Logs** (Admin): the service's output in the journal, the proxy's logs rotated. The agent API's audit log rotates
    itself (wave 8, CD-17): when the next line would take `audit.jsonl` past 16 MB it is renamed and a new one begins, and
    the newest 32 renamed files are kept, about 528 MB in all (`docs/agent-api.md`); no stop, rename and start is needed.
    The backups of step 9 take it with the agent data.
11. **Updates** (Repo release script, Admin runs): monthly `npm audit` and Next.js patch releases through a new release;
    operating system updates automatic; Node 24 before April 2027.
12. **Health and launch** (Repo health check; Admin monitors): an uptime check of `https://<domain>/healthz` every
    minute, alerting the owner on any answer but 200 (CD-06). It needs no password and says no more than up or down:
    200 «ok» only when the server can serve its pages (its environment valid, the stage its build's, its content passing
    its check, as the pages' loader finds it), else 503 and one line of why; no answer means the server is down. The
    server keeps refusing bad content: one record that fails its check makes every page an error page until it is fixed.
    **Runbook:** before every restart, and after any hand edit, restore or digest on the server, run
    `npm run content:check -- --stage=production` and restart only when it prints no problems. When the alert fires,
    read the service's log (`journalctl -u <service> -n 100`: the line «health: the server answers no page: …» names
    what failed and what to do), run the same check, fix the file it names or restore it from the last backup, check
    again, restart the service, and confirm that `/healthz` answers 200. Then the staging checklist; then DNS, Search
    Console with the sitemap, redirects, password off.

## Where the questions in the task were answered

**Demo data and code lists** (point 2): what depends on each, and what launch needs.

| Module | Pages and addresses that depend on it | Launch needs |
| --- | --- | --- |
| `components/ds-preview/demo/*` via `demo-collection-view.ts`, `demo-product-view.ts`, `KitchenView.tsx`, `BrandViews.tsx`, `cards.ts`, `shown-links.ts` | `/collections/pierre-vive`, `/collections/sensiterre`, `/products/dave-cabinet-highline`, `-backwall`, `/products/flow`, six `/products/pierre-vive-*`, `/kitchens/kover-kitchen-outdoor`, `/brands/kronos` (demo-built), `/brands/florim` | Removal (404) or sourced records (R-10) |
| `nav.ts` (`COLLECTION_IDS`, `BRAND_IDS`, `RECORD_BRAND_IDS`, `SEARCH_TARGETS`, category labels from the demo taxonomy) | every page (menu, footer, trails, titles), brand routes, search | Lists from records; labels from `content/taxonomy` (R-11, R-12) |
| `catalogue.ts` ← `prototype-data/catalogue.json`; `TapsListing.tsx`, `SanitaryListing.tsx` | `/categories/taps` (62 Zucchetti cards), `/categories/sanitary` and its three sub-pages | Listings from records (R-11) |
| `categories.ts`, `category-brands.ts`, `brands.ts`, `spaces.ts` | Home categories and counts, brand line and "17 Brands", `/brands`, every `/categories/*`, `/spaces/*`, `/credits` | Brand records, record-driven categories; photographs with rights (R-11, R-01, R-20) |
| `octo-x-view.ts`, `product-slots.tsx` ← `prototype-data/octo-x.json`; `collection-slots.tsx`, configurator ← `itaca.json` | `/products/zucchetti-octo-x` (not linked), the Itaca collection page's configurator | Decision R-21; configurator data checked against records (R-11) |
| `demo/search.ts` via `Shell.tsx` | the header and menu search on every page | `getSearchIndex` (R-12) |
| `demo/props/enquiry-form.ts` via `enquiry-consent.ts`, `EnquirySection.tsx`, `ContactView.tsx` | every enquiry form | Real props and sending (R-26) |
| `demo/facets.ts` | Πλακάκια's filters (fixed brands, looks, thicknesses) | Facets from the records' values (R-11) |
| `NotYetView.tsx` (`/soon`) | Moodboard in the menu and the footer of all 182 crawled pages | Removal (R-18) |

**[PLACEHOLDER] on the site**: the help block on 29 pages (R-04); 17 Fantini summaries and 26 Fantini tables (R-13); two
showroom pages (R-03). In records only: the site record's footer line and SEO texts (R-04). The seed (3 brands, 6
collections, 18 products, 8 pages, 4 stories): seed collection and product pages answer 200 by address, unlinked; Home's
page record points at five seed collections (R-14, R-17).

**Records with flags, long unknown lists, rights review**: 2 flagged (R-09). `unknown` entries: taps products 358 in 104
records (at most 9 each), kitchens 67 in 9, sanitary 50 in 14, uncategorised products 38 in 23; collections: Poetica 12,
the three Kronos 16, Nostromo 3, Itaca 1. Rights `review`: 912 references (Zucchetti 740, Fantini 86, Cielo 55, Scavolini
21, Kronos 10), plus the category photographs and logo files. What "review material" means for launch is R-01, R-08 and
R-15: no permission, no publication, and the files themselves stay off the server.

**Search, saved list, filters**: the search holds the demo index (R-12). The saved list keeps id, name, image and page in
the browser and works across pages, but nothing reads it on Contact (R-27). Filters: listings offer only facets with two
values or more; Πλακάκια's options are the demo's fixed lists (R-11).

**Old open points** (DECISIONS.md, every round) and where they went. Settled, with the round that settled them:
1.3's three (by 1.5); 1.4's font proof (1.5); 1.5's `npm audit` (round 16; 0 vulnerabilities today); 1.6's search
placeholder and hint (round 13's search names no demo product), plural count (1.9), behaviour hooks and legend (1.7);
1.7's step 3 points (steps 3 and 4, merged before the prototype), footer year (round 16, per-request rendering), Media
`sizes` (round 9); 1.8's first two points and the real-browser run (1.9); the «Στη φωτογραφία» rows leading to `#` (round
11); the credits page for CC-licensed photographs (round 11, then round 12 replaced those photographs); the product page
draft's open choices (the owner chose it, round 14); Octo X's redirect (round 15); where to host (the owner, 2026-11-20).
Obsolete with the Floor + Bath rebuild (round 13): step 2 pieces on `wip/step-2`, the system search panel's no-results
wording, round 9's featured collections and four tiles. Development-only or tooling with no launch effect: the preview
route's review leftovers (1.10), `openHydrated`, untyped messages, `register.json`, test timing notes.
Still open, with their item: consent wording (1.6 → R-34); `lib/env.ts` reading the stage at run time (1.10 → R-40); the
two filter defects below 364px and iOS rendering (1.5, 1.8, 1.10 → R-37); sending (1.7, 1.9, prototype → R-24 to R-26);
`verify` check 1 (prototype → R-51); flags and Greek review (2026-10-04 → R-09, R-06); logos and showroom photographs
(round 7 → R-01, R-02); Moodboard, About, assist, footer line, showroom texts, Fantini summaries and listing (round 11 →
R-18, R-19, R-04, R-03, R-13, R-11); «Σκίαστρα» and the seven categories (round 12 → R-20, R-16); round 13's departures,
authority, logos, restyled sections, check 3 (→ R-23, R-53, R-01, R-51); round 14's confirmations, collections, search,
Kore's strip, Giant's samples, other browsers (→ R-42, R-16, R-12, R-01, R-05, R-37); round 15's ground of the colours band,
configurator, groups by type or `use`, soft heroes, Kore strip on short windows, demo chunk, search, the second review's
five points (→ R-23, R-21, R-16, R-01, R-23, R-38, R-12, R-36 and R-11); round 16's hosting list, optimizer window,
PDF and audit-log points, browser review screen, departures (→ R-45 to R-49, R-41, R-44, R-42). SITE_PLAN.md 5 was
settled by DECISIONS S1 (every default applies) except its "to be confirmed before launch" rows (R-03) and Privacy (R-34).
SITE_PLAN.md 6: category pages were built in the prototype rounds; kitchen compositions became Poetica's editorial page
(Kover → R-10); Moodboard stories R-18; sending R-24 to R-26; structured data R-33; cookie banner, Privacy, Cookies R-32,
R-34, R-35; redirects R-31; deployment R-43 to R-49; The Material Atelier stays deferred by the owner's instruction, and the
WordPress adapter is not needed for launch (the agent API took its place). SITE_PLAN.md 7: favicon R-54; photographs R-01,
R-02; sourced content R-16, R-10, R-11; copy R-04, R-05, R-28; legal texts, recipient, address R-34, R-25, R-43; showroom
hours and Manrope R-03, R-42; brand logos R-01.

## 1. What I did

Read-only inventory; no commit. Read `BRIEF.md`, all 555 lines of `DECISIONS.md`, `SITE_PLAN.md` 1.1 to 1.3, 2.8 to
2.11, 3.6, 4.3 to 4.6, 5 to 7, `CLAUDE.md`, all of `docs/agent-api.md`, `.env.example`, `lib/env.ts`, `lib/preview.ts`,
`next.config.ts`, `proxy.ts`, `scripts/serve.ts` and its front proxy, `lib/content` (api, index, routes, context), the
`components/prototype` modules, the Floor + Bath Home and header, the enquiry form and saved list. Counted records,
statuses, flags, `unknown` entries and image rights with Python over `content/`.

## 2. How I checked it

- `npm run lint`: pass. `npm run typecheck`: pass. `npm run content:check`: "207 files, no problems (stage: review)".
  `npm run content:check -- --stage=production`: exit 1, "1 problem in 1 file … site/settings.json … (gate-published)".
  `npm run build`: pass, 26 s, 4 Turbopack warnings (dynamic filesystem access in `lib/content/sources/files.ts` traces the
  whole project). `npm run audit`: "found 0 vulnerabilities". The unit suite was not rerun, as instructed.
- `npm run verify`: 2 of 4 checks fail. Check 1: 189 records × 2 languages, 201 addresses without a page (189 English,
  3 seed brands, 9 Poetica compositions). Check 2 ok (8,314 links on 225 pages). Check 3: Floor + Bath CSS literals,
  `public/brands/scavolini.svg`, a test fixture. Check 4 ok (1,517 spec values).
- Playwright in Chrome (`channel: "chrome"`, my own config in `/tmp`, server on 3400): `global-styles.spec.ts`,
  `home.spec.ts`, `product-finishes.spec.ts`: 15 passed, 3 failed (`global-styles.spec.ts` :96 en, :122, :209).
- `tests/crawl/crawl-links.mjs` against 3400: OK.
- My own crawl from Home over the server's HTML: 182 pages, all 200; placeholders, links to `/soon`, metadata per page.
- Chrome probes: header search for 14 record and demo names; save ZOX5515 → drawer → Contact; kicker link styles; focus
  indicators on the first 40 tab stops of four pages at 390 and 1440 (no gap confirmed: the card links draw their ring on
  the card; one swatch crop was inconclusive).
- axe-core 4.13 (wcag2a, 2aa, 21a, 21aa, 22aa) on 19 pages at 390 and 1440: one violation (target-size, 2 nodes,
  `/products/zucchetti-octo-x` at 1440).
- Transfer weights at 390 and 1440 on five pages; 200-request load samples, 8 concurrent, on three pages; server memory.
- Production stage: my server restarted with `SITE_STAGE=production` (500 everywhere), then a `/tmp/readiness-prod`
  overlay (symlinks to the worktree, a copy of `content/` edited in the copy only) to pass the site record, the page and
  showroom records, then Kore and its brand: demo pages 200, `/categories/taps` 62 links all 404, `/brands/zucchetti` 200
  with an empty main, `/ds-preview` 200.
- Screenshots in `/home/claude/round17/shots/readiness/`, 13 pages at 1440 and 390 (no horizontal overflow on any). Looked
  at: `/en` and `/privacy` (1440), `/soon` (1440), `/showrooms/peristeri` (1440), the seed collection (1440), Highline
  (1440), Home (1440 and 390), and two focus crops.

## 3. Not verified

Firefox, WebKit and iOS Safari (not on this machine). The full unit suite and the rest of the e2e suite (preview-route
specs, overlays). Anything on a real host: HTTPS, nginx or Caddy in front of `npm run serve`, `--tunnel` behind a local
proxy, Next.js serving `public/media` through a symlink, email delivery. WCAG 2.4.11 (round 15's covered focus) was not
re-measured; screen readers, 400% zoom and 320px were not run. The other 18 screenshots were captured and measured but not
looked at. Whether Π.Δ. 131/2003 applies as I read it (a lawyer's question). The truth of Home's claims and the quality of
the translated Greek. The current afoideli.gr site's addresses (not fetched: no network from the shell, and I did not send
the owner's domain to a third-party crawler). Load figures come from a 2-CPU machine shared with three agents: indicative only.

## 4. Choices I made on the owner's behalf

- Counted SITE_PLAN.md 5's defaults as settled by DECISIONS S1, except the rows the plan itself marks "to be confirmed before launch".
- Marked the Greek translation review (R-06) as blocking, because the records' own `unknown` lists say it awaits review.
- Marked redirects (R-31) as blocking on the assumption that the new site replaces www.afoideli.gr; R-43 asks.
- Treated "Password when hosted" (round 16) and "public launch" (this round) as an open decision (R-39), not as settled.
- Ran the production-stage experiment on a `/tmp` overlay rather than not at all; the repository was not touched.
- Ran axe-core from its copy already in `node_modules` (a transitive dependency); nothing was installed.

## 5. Questions for the owner

The thirteen decisions above, in that order, each with its options and recommendation (R-39, R-08, R-10, R-24, R-44,
R-18, R-20, R-19, R-21, R-32, R-33, R-42, R-53).

## 6. Found outside my task (left alone)

- **For the import task:** its new wellness and radiators records will not show on `/categories/wellness` or
  `/categories/radiators` (both always render the empty view); "accessories" is not a category in `nav.ts`, so its records
  join no space, index or menu; Πλακάκια's filters offer only Kronos and Florim, stone and terracotta, and six fixed
  thicknesses, so a Mutina tile or a new thickness cannot be filtered. 19 Zucchetti accessories already have pages that
  nothing links to.
- **For the English task:** `tests/crawl/crawl-links.mjs` asserts there is no EN link; `global-styles.spec.ts`'s en case;
  `verify` check 1; 321 Greek literals in 60 site component files.
- `components/ds/Shortlist/Shortlist.tsx:9` says Contact reads the saved list; it does not (R-27).
- The front proxy always sends `x-forwarded-proto: http` (`scripts/lib/serve/front-proxy.ts:116`). Harmless today, since
  every redirect is relative, but wrong behind HTTPS if code ever builds an absolute address from the request.
- `useEffectEvent` is still called outside Effects (`components/ds/Drawer/drawer-targets.ts:46`,
  `components/ds/EnquiryForm/prefill.ts:23`; 1.9 Open): a React upgrade could break the drawers and prefill.
- `scripts/verify.ts` `classifyHref` still has 1.8's blind spot for `/\host` and tab-split addresses.
- The menu panel renders its links only when open, so `/spaces/*` are reachable by no server-rendered link (R-29 covers it
  with the sitemap).
- next-intl still has no time zone (1.6 Open); harmless while no page formats a date.

## 7. For DECISIONS.md

## Launch readiness inventory (round 17, 2026-11-20)

**The request.** The owner wants the site finished for deployment on his own server, in Greek and English. A read-only
review listed everything between `master` (`bbebb23`) and a public launch: `docs/round-17/readiness.json`,
54 items (26 to build, 13 decisions, 11 inputs only the owner has, 4 for the server's administrator; 38 block launch).

**What the review found.**
- The production stage has never served a page: with `SITE_STAGE=production` every page answers 500, since the site record is
  `review`; behind it, `navigation.json` points at placeholder page records and Home's page record at seed collections. No
  page renders the page records, `navigation.json` or the Moodboard stories. No record is `published`.
- The pages built from the design system's demo data, the taps and sanitary listings (`prototype-data/`), the brand list
  and the search are code lists outside the stage: at the production stage they still render, and the taps listing's 62
  cards link to 404s. Only Πλακάκια lists records by category; wellness and radiators always show the empty view.
- The search holds the demo index and finds none of the 150 product records. The saved list's request link reaches a
  Contact form with nothing attached. The enquiry form never sends.
- robots and `noindex` are fixed; there is no sitemap, canonical, hreflang, description or `metadataBase`; `SITE_URL` is
  validated and read by nothing.
- The preview route's switch is the build's while the content's stage is the server's: a build made without `SITE_STAGE`
  and served with it keeps `/ds-preview` on (1.10's open point, still open).
- 912 image references have rights `review`; public files are served whatever the stage.
- `npm run check` cannot pass: `global-styles.spec.ts` fails 3 tests (Greek-only `/en`, Floor + Bath padding, a page whose
  animations never end). `npm run verify` fails checks 1 and 3, as round 16 said.
- WCAG: the product page kicker's brand link is told apart by colour only (2.6:1); the Octo X configurator's caption links
  are 17px tall. axe-core found nothing else on 19 pages.

**Checks.** lint, typecheck, `content:check` (207 files), build, `npm audit` (0) pass; `verify` 2 of 4; Chrome e2e of three
specs 15 passed, 3 failed; axe-core on 19 pages at 390 and 1440. Not run: Firefox, WebKit, the unit suite (passed an hour
earlier), anything on a real host.

**Open.** The thirteen decisions of the list, in the order of the report; the owner's inputs (permissions, facts, texts,
legal texts, server and domain facts); the deployment outline in the report.
