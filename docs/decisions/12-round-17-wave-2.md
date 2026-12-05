## Round 17: finalization toward deployment, wave 2 (2026-11-21)

**What wave 2 is.** The owner answered all 61 points of the review page on 2026-11-20 (`docs/round-17/owner-answers.md`) and wrote "Go". Wave 2 builds what he approved: the records work his answers ask for, the designer's punch list, the catalogue from records with a production stage, enquiries by email, and layouts for the five families that had none. The orchestrator is Fable 5.2; every coder, designer and reviewer is Opus at max effort, each on its own branch and worktree, with a shared brief. Nothing is pushed: the work reaches the owner's folder as the local branch `round-17/finalize`, and nothing goes to `main` without his approval.

**The merges.** `314d86a` (Records, the punch list, Catalogue), `574621c` (family layouts), `9a236d1` (Enquiries, after an independent security review and a re-check of its fixes). The track reports are in `docs/round-17/` (`w2-records.md`, `w2-design.md`, `w2-catalogue.md`, `w2-families.md`, `w2-enquiries.md`, `review-enquiries.md`); each lists what it did not verify and the choices it made for the owner.

**Checks at `9a236d1` (the orchestrator's own run).** Type check, eslint and stylelint, `content:check` (249 files), vitest (282 files, 4,374 passed, 8 skipped) and the production build pass. End-to-end in Chrome: 291 passed and 2 skipped, plus the 53 controls tests, none failed. `npm run verify` passes 3 of 4: check 3 still lists colour literals in `styles/floor-bath/home.css`, `restyle-catalogue.css` and `restyle-forms.css`. Not run by anyone: Firefox and WebKit (not installed on the work machine), a screen reader, a real mail server, a real host, and the production stage, which the content does not yet allow (no record is `published`).

### Records the owner's answers ask for (round 17, wave 2)

Branch `round-17/w2-records`, twelve commits.

- **S-01.** Decor Walther is three collections, `decor-walther-brownie`, `-stone` and `-crystal`: a sidecar may select its products from a shared collected file and a folder may hold several sidecars (`data/site.<name>.json`). The old address redirects to the accessories category in both languages.
- **S-03.** A product whose maker prints no description has `summary: null`, with the reason first in `unknown`. The page shows no summary line and uses the type as its description.
- **S-04.** A product record may list `use` (basin, bidet, shower, bath, kitchen) as its maker's type line names them. The fittings page puts it in each listed group and reads the type line only when the record lists none. Octo X's bath-shower mixers stand under both shower and bathtub.
- **S-05.** A sidecar may state a code the owner confirmed against the printed sheet: the code, the sheet (one of the product's files), its page and the date. The record cites it as a source. Mechanism only: no TERRE value is set until the owner gives one.
- **Blanks.** A technical cell the source prints empty is stored as `""` and shown empty. `null` stays "not read", which is unknown. DIN's nine «Value required» cells are printed blanks.
- **Multi-colour decors.** A decor row that prints two or three of the collection's colours joined by a hyphen, with one code, is one finish named as printed.
- **Brand records** for Kronos and Florim are written from `brand.json` alone (`npm run digest -- --brand`).
- **Aurelia's finishes.** A sidecar may list finishes a collected document prints and the page does not (`printedFinishes`), each proved in the document's text. Aurelia lists the catalogue's ten. The page's «12 finishes» against the catalogue's ten is open (below).
- **Image rights.** `rights: "cleared"` requires `rightsSource`. The makers' photographs in 208 records are cleared on the owner's statement of 2026-11-20 (D-02, I-01: every maker has given permission). Home's and the showrooms' photographs are not covered, and no record is published by this.
- **Withheld codes.** A code two sources disagree on is withheld (not shown, the reason in `unknown`), not flagged, so the rest of the collection can be published. Pierre Vive withholds PV042, PV057, Mosaico 3x3 and Close; SensiTerre withholds the brick. Both sidecars were written and dry-run only: their files were not yet on the machine.

**Open.** Nostromo's and Octo X's `use` lists and Nostromo's null summaries were set by hand, and the old importer (`import:scraped`) would undo them: those records should move to the digest. In review, a technical row named by its norm shows «[PLACEHOLDER]» under the label. The Credits page still calls supplier photographs review material.

### The punch list built (round 17, wave 2)

Branch `round-17/w2-design`, 24 commits, one per item, each checked at 390, 1024 and 1440 against the audit's own measurements, in both languages. Built as the owner answered: A-03 (two columns from 761px), A-04 (the sheet's packshots multiplied onto the ground), A-05 (the action under the facts, not held), A-07 (four across; each group of products shows eight, then «Εμφάνιση όλων»), A-08, A-09, A-10, A-11, A-12, A-14, A-15, A-17 («Ανά είδος / Ανά χώρο» back on Home), A-18, A-19, A-21, A-23, A-24, A-25, A-26, A-28, D-09 (Octo X's configurator on its collection page) and D-14, and the doubled «cm».

- **D-14 and A-18 by measurement.** A swatch picture is laid on the page's ground only when the part the chip shows is a cut-out: three plain corners of white or nothing, and an object clearly darker at the centre, or a sibling that is one. A blanket blend would tint full-bleed materials; DIN's «White» would turn paper-coloured. Kore's slabs now sit on the band. Giant, Glam Luxe, DIN and TERRE keep their colours in the framed chip, which is the owner's own fallback. The test runs in the browser after each picture loads; without script, chips stay as the system draws them.
- **A-23.** One mark for "leads elsewhere", drawn from one property (`--fb-go-mark`) through one component (`Go`), so it can be swapped in one place. «+» only on buttons that open in place. The owner asked whether the arrow could become a tile or tap mark: four candidates of the site's own were drawn for his pick; the designer recommends «A · Tile corner».
- **Measured, before → after.** Taps listing at 1440: 15,948 → 5,843px. Brands at 390: 9,937 → 3,239px. Poetica at 1440: 9,824 → 6,884px. No visible text under 10px.

**Open.** The mark's pick. "First eight" per collection, as the owner worded A-07, needs a change in `TapsListing.tsx` and `SanitaryListing.tsx`; it is applied per group of products for now. `next dev` does not hydrate behind the proxy (`proxy.ts` answers 400 to chunk names holding `%5B`); agents test production builds.

### The catalogue from records, and a production stage (round 17, wave 2)

Branch `round-17/w2-catalogue`.

- **The catalogue reads the records and the taxonomy.** Listings, counts, filters (a facet needs two values), brand pages, the menu, trails and search come from `content/`; a published record appears everywhere and a hidden one nowhere, with no code. The design system's demo pages are served from one module (`demo-catalogue.ts`), in review only; removing them is one change, named in its header.
- **Retired and moved.** Kover Kitchen Outdoor is retired (A-22: 308 to the kitchens category). The seed moved to `tests/fixtures/seed/`. Brands with a record that are not on the owner's seventeen follow his seventeen (S-02).
- **Build and server stage must agree.** A server whose stage or preview switch differs from its build's refuses to run (500 everywhere, the reason in its log). At production, placeholder copy renders nothing.
- **What production needs.** The site record published with its ten placeholder strings written; per record: status `published`, no flags (four have one), rights cleared, no null technical cell, no placeholder copy (66 strings in products, 44 in showrooms), no reference to a hidden record.
- **Indexing.** Pages are indexable only at production with the password off: robots.txt, `/sitemap.xml` (every served page, both languages, alternates) and index/noindex follow `lib/indexing.ts`. Descriptions come from the record, else the site.
- **Errors and redirects.** Error pages exist in both languages. `content/site/redirects.json` is applied by `proxy.ts` before routing, behind the password; `content:check` refuses duplicates, loops, chains, `#` and addresses the site serves.
- **D-06.** The Moodboard link is removed.
- **D-07.** Empty sub-categories (Terrazzo included) leave the menu, footer and tabs, and their pages answer Not found until their first record. Home lists full entries first, then empty ones, each opening `/contact?type=info&category=<id>`. Empty main categories stay in the menu and footer: the owner's answer named Home only.
- **D-11.** A published showroom's page carries schema.org `Store` data from the record's facts as written, without hours, postal code or geo.

**The orchestrator's fix at the merge.** Octo X's product address redirects to `#configurator` on its collection page only after the page's own lookup, so a held-back Octo X answers Not found there as its collection page does.

**Open.** Open Graph and share images (R-30's remainder). `lib/showroom-photos.ts` shows showroom photographs from a code list outside the rights gate. A 404 under `/_next/static/` is served without the content security policy (`proxy.ts`, older than this round).

### Layouts for sanitary ware, accessories, radiators, wellness and kitchens: drafts (round 17, wave 2)

Branch `round-17/w2-families`, 13 commits. A collection's layout is chosen by its record's category through `FAMILIES`.

- Sanitary ware and accessories take the fittings layout. Sanitary products are grouped by piece; an accessories series stands in one grid with its still life in the head.
- Radiators and wellness take the tile layout.
- Kitchens take their own layout: compositions, door types, the collection's words, photographs.
- A product or group without a photograph is a line of names, never an empty frame.
- The product sheet gains, from data alone: bullets; finishes chosen part by part when the maker names them as pairs; a code pattern with its unfilled slots marked; a versions table.
- The sanitary and accessories head stands in two columns from 761px; taps keep 1051px.
- Tile and tap pages are unchanged.

**These are drafts.** Every family page is taller than on the standard template; Itaca is 8,756px at 1440 and 13,084px at 390. The owner signs them off on the page "Afoi Deli family layouts" (seven families: the five drafts, and tiles and taps as they stand after the punch list), with the designer's five questions: small product groups, the names of the finish choices, Poetica's hero, long pages, where companion pieces are listed.

### Enquiries by email (round 17, wave 2)

Branch `round-17/w2-enquiries`.

- **Sending (D-04).** Every form of the site sends one email, through the owner's mail account, to the addresses in `ENQUIRY_TO`. The visitor's address is the Reply-To. Nothing about a request is kept, and no log line holds a word of it. The settings come from the environment (`lib/env.ts`, `.env.example`); without `SMTP_HOST`, every form says that nothing is sent. "Sent" only after the mail server accepts the message; otherwise the form says so, with both showrooms' phones and the email address. The client is the site's own (`lib/mail/smtp.ts`, no new package): TLS verified, STARTTLS required when set, password sign-in only.
- **The boundary.** The server checks the form's own rules and refuses a request rather than repairing it. No visitor value reaches a header but the validated Reply-To; recipients come only from the settings. A honeypot, and a signed token that refuses a form sent within 3 s or kept over 24 h. It works without scripts.
- **The saved list.** Contact attaches each saved item as a chip, and the email lists each item with its page.
- **A-06.** On record pages the band shows what the request is about and the four types; the fields open on a choice, in CSS.
- **Contact.** Each showroom is listed once (A-27). Contact reads its preset from its address (type, showroom, category: D-07), and the email names the category from the taxonomy.
- **Consent and Privacy.** The consent sentence is the site record's, marked `[PLACEHOLDER]` until the owner's arrives. The Privacy page has no record, and so no page, until his notice exists: Catalogue's rule that `content/` holds no placeholder record removed the placeholder one. The route, the footer link and the consent link are built and tested.

**The security review (`37c1ac4`): merge after fixes.** A separate agent read the branch and attacked the running site with a mail server of its own, behind `npm run serve`, a reverse proxy and the site password. What held: no visitor value reaches a header or the envelope (114 crafted requests); recipients and sender come only from the settings; TLS is verified and never skipped; nothing about a request is on disk, in a log, a page, the bundle or an error page; the password covers the action. Seven findings and three notes.

**The fixes (`7083356`…`df2bf3e`).**
- The email writes only the site's own words for the page and every attached item, looked up on the server by kind and address; an item that names no record is answered as such. A product named by a code reads with its brand and collection («Fantini Nostromo 24028436»).
- A token sends one message; each network (IPv4 /24, IPv6 /48) has 10 requests an hour and 30 a day, beside 5 per 10 minutes and 20 a day per address and 30 an hour and 150 a day for the site.
- Certificate checks are written out, so `NODE_TLS_REJECT_UNAUTHORIZED=0` no longer turns them off; the real TLS connection is tested against local servers.
- The action refuses anything but form data; action bodies stop at 256 kB; a sent message waits 2 s at most for the server's goodbye; a message the server took without answering is reported as possibly sent; one-line fields refuse invisible characters.
- Behind a reverse proxy on the same machine the site runs as `npm run serve -- --tunnel --host=127.0.0.1`, with the proxy passing Host and appending X-Forwarded-For (`docs/agent-api.md`); without `--tunnel` every visitor counts as this machine, and the server now says so once.

**The re-check (`df2bf3e`): merge.** The reviewer reran every demonstration on production builds of the review stage: all findings closed, findings 1 and 3 as far as the design allows. No visitor word reaches the email outside the five typed fields. Four small follow-ups are being built on `round-17/w3-enquiries`: the page's path as a hidden field so the no-script form does not depend on the Referer; attached items listed once; a configurator query refused when the data lacks a value; the per-network window counting only valid requests (as built, ten junk requests close the form for a whole /24).

**The orchestrator's choices, not yet the owner's word.** Single-use tokens and the per-network limit (the review's Q2, option b) and items resolved from the site's records (Q3, option b) were taken on the reviewer's recommendation. What remains and is the owner's to accept: without a CAPTCHA, a determined sender can put 30 messages an hour and 150 a day into the inbox, after which the form answers «busy» to everyone for the rest of that window; it takes three networks an hour and one page load per message.

**Open.** The sending account and its provider (the hand-written client stays only if the provider takes a password or app password over SMTP; Microsoft 365 or Google Workspace with OAuth only means replacing the transport); SPF and DKIM for the sending domain; the owner's consent sentence and privacy notice; the reviewer's 13-point staging checklist; `--tunnel` to be renamed with the deployment kit; the production stage to be checked once records are published.

### The download on the owner's computer (2026-11-21)

Neither the work machine nor the owner's sandbox reaches the makers' sites, so the collectors wrote download lists and the owner ran `scraping\_fetch\run-fetch.bat` himself (13:04 to 13:17). `fetch.py` is a standard-library downloader: https only, targets only under `scraping/`, never overwrites, honours robots.txt, one request per host every 1.5 s, images and PDFs only. Of 536 lines: 518 saved, 5 already there, 13 refused. The 13 are Treemme's file host, which answers robots.txt with 403; `fetch.py` reads any error but 404 and 410 as closed, deliberately. So Aurelia's twelve product photographs and Treemme's logo come from Treemme or not at all. The files (363 MB: Pierre Vive, SensiTerre, card pictures for Itaca, Enjoy and TERRE, larger openers for Nostromo and Octo X, Kore & More and Crush photographs, 15 logo files) were checked by type and are being turned into records on `round-17/w3-records`.

### Open after wave 2

- **From the owner.** The fill-in page (88 fields: showrooms, company, texts, enquiries, the records with contradictions, TERRE's codes, the language switch's place, the mark, About, server and domain) and the files in `owner-inputs/` (permissions, the logo as vectors, a favicon, the privacy notice, About's photographs) are untouched. The family layouts await his sign-off. Whether Highline, Backwall and Flow launch: they are held back until Kronos sends data.
- **From the makers.** Kronos: PV042 and PV057, Kover Bathroom's and Flow's data, Crush and Giant photographs. Florim: SensiTerre's brick size. Treemme: Aurelia's photographs, a vector logo, and whether Aurelia has ten finishes or twelve. Tubes: TERRE cut-outs and what NIS and NNO stand for.
- **To build.** The records from the download and the removal of the two sample collections they replace; the owner's family-layout answers; the About page (D-08, needs his text); the deployment kit for his server (needs the server's facts); the colour literals of `verify` check 3 moved into tokens; share images; one rewrite of `CLAUDE.md`, then frozen (D-13), after the punch list is settled.

