# One launch list (round 17, wave 7, 2026-11-22)

Reconciles `docs/round-17/readiness.json` (R-01 to R-54), `docs/round-17/punch-list.json` (A-01 to A-30), every wave's
Open section of `DECISIONS.md`, and its entry of 22 November 16:25, against the code at `88210ff`. «done» names its commit or
the check that shows it; «replaced» names the later decision; «open» says what is left. Evidence paths marked
`prod-sim/` and `crawl` are in `/home/claude/round17/audit7/consistency/`.

**Totals:** 113 items: 48 done, 58 open, 7 replaced. **29 open items block launch.**

## The owner's inputs (16: 14 open, 0 done, 2 replaced)

| Id | Item | Status | Blocks launch | Evidence | Left to do |
| --- | --- | --- | --- | --- | --- |
| A-29 | Photographs for Crush and Giant from Kronos | open |  | The owner was to ask Kronos; on 2026-11-22 he said "No emails to the makers for now". Paused. |  |
| L-06 | The Google and Meta account or tag ids for the tracking | open | yes | Not supplied; the 16:25 entry: «Which platforms … decides the tags; until he says, nothing is added to a page». He named both at 16:30; the ids are still needed for L-01. |  |
| N-11 | Maker questions (paused by the owner) | open |  | Kronos: PV042 and PV057, Kover Bathroom and Flow data, Crush and Giant photographs; Florim: the SensiTerre brick; Treemme: Aurelia's photographs, a vector logo, ten or twelve finishes; Scavolini: a captioned opener of 2,400px (wave 4); Antonio Lupi: Street's and Collage's photographs (wave 5). The owner, 2026-11-22: "No emails to the makers for now". |  |
| N-14 | Files the owner still has to save | open |  | Beat's sixteen files (refused by the downloader), Flaminia's two seats' nine files (manifest-w6-structure.jsonl), Antonio Lupi's held-back photographs (wave 6 Open). |  |
| R-02 | Origin of the Home, showroom and wordmark images; the logo as vector files | open | yes | I-02: "He has it" (owner-answers.md), not supplied. public/floor-bath/landing-*.jpg, public/showrooms/*.webp and the PNG wordmark have no source or rights line; lib/showroom-photos.ts serves the showroom photographs from a code list outside the rights gate (wave 2 Open, unchanged). | The owner sends the files and says where each photograph comes from. |
| R-03 | Showroom and company facts confirmed; founding year, ΑΦΜ, ΓΕΜΗ | open | yes | I-04, I-05 not supplied. Simulated production gate (every record published in a scratch copy): showrooms/peristeri.json and kolonaki.json each hold [PLACEHOLDER] in 22 places (prod-sim/result.txt). | Owner's facts; then the records are written and published. |
| R-04 | The site-wide texts still marked [PLACEHOLDER] | open | yes | I-07 not supplied. site/settings.json holds 12 placeholders (footer line, help block, SEO texts; prod-sim/result.txt). The help block shows on 27 listing pages per language in review (crawl of :3412). | Owner's texts in Greek and English. |
| R-05 | Approve or rewrite Home's draft copy and its service promises | open | yes | I-06 not supplied. Home still says «Και τα δύο showrooms προσφέρουν συμβουλευτική, δείγματα και άμεση πρόσβαση σε ολόκληρη τη βιβλιοθήκη προϊόντων» and «Παραγγελία και παράδοση μαζί με την ομάδα του έργου» (crawl of / on :3412), promises CLAUDE.md 4 forbids until confirmed. |  |
| R-06 | A review of the Greek that agents translated | open | yes | I-08 not supplied; records still mark their Greek as awaiting review in unknown (e.g. the sidecars' greek: translated). |  |
| R-09 | Records whose sources contradict themselves | open |  | I-09: "He has it (the answers were not typed)". Now nine flagged records, not two: Cielo 347, Decor Walther BROWNIE AWB, Inda Creta, Kona, Panarea 45 and 50, Treemme RWIT 2C03 CC 50, Zebis SMILE 120, Zucchetti ZOX379 (simulated production gate refuses each: prod-sim/result.txt). | Each stays unpublished until the owner or the maker settles it; the rest of its collection can publish. |
| R-25 | Enquiry recipient and the sending account | open | yes | I-10 not supplied; SMTP_* and ENQUIRY_* are empty in .env.example by design; without SMTP_HOST every form says nothing was sent. | Owner's address(es), provider, account; DNS access for SPF and DKIM. |
| R-34 | Privacy notice and the consent sentence | open | yes | I-11 not supplied. The consent line «[PLACEHOLDER] Συμφωνώ …» shows on 428 Greek and 428 English pages in review (crawl of :3412). |  |
| R-43 | Server, domain, DNS, mail and old-site facts | open | yes | I-12, I-13: "He will get it". The 16:25 entry adds: who hosts the current site and whether that server runs Node. |  |
| R-54 | A favicon | open |  | I-03: "He has it", not supplied; no favicon or icon file exists in app/ or public/ (ls). |  |
| A-20 | A favicon | replaced |  | Merged into I-03, which is R-54 here (open). |  |
| R-01 | Written permission to publish the makers' photographs and logos | replaced |  | Replaced by the owner's statement (D-02, I-01, 2026-11-20; Zebis, Opificio Ceramico, 4Design 2026-11-21; drawings 2026-11-22). All 1,796 image references with a file in content/ are rights "cleared" with a rightsSource (python count over content/). The written permissions themselves never reached the repository (DECISIONS wave 1: "None of the items he has was typed or attached"). | What the statement does not cover stays open: N-03 (category photographs) and R-02 (Home, showrooms, wordmark). |

## The owner's decisions (22: 10 open, 9 done, 3 replaced)

| Id | Item | Status | Blocks launch | Evidence | Left to do |
| --- | --- | --- | --- | --- | --- |
| N-02 | The language switch's place | open |  | Wave 1 orchestrator's choice: the footer until the owner answers; on the fill-in page (wave 2 Open), never answered. |  |
| N-03 | Photographs outside the records: category photographs | open | yes | public/categories/credits.json marks all six «review». Home shows them for Καθρέπτες, Wellness, Καλοριφέρ, Παρκέ, Σκίαστρα and Καμπίνες, though five of those categories now hold records with cleared photographs (components/prototype/categories.ts photographOf: the web photograph wins in the default branch). The same six stand on /credits and /categories/enclosures. | CN-04: the records' own photographs where a category holds records, the round 12 photograph only for Καμπίνες. |
| N-04 | The decimal mark inside printed values | open |  | Wave 1 Open, never answered. English pages show «Specific gravity 2.600 kg/m³» (Euval Matheria) and 229 decimal commas; Greek pages show 12 decimal points («Πλάτος 11.5 cm», Decor Walther); Nostromo's English tables mix «0,5» headers with «2.34» cells (crawl of :3412). | CN-05. |
| N-07 | What the owner reviews is not what launches | open |  | In review the demo draws /brands/kronos and /brands/florim (BrandView, app/[locale]/(site)/brands/[brand]/page.tsx:40) and Home's Tiles and Bathroom furniture tiles (st-configurations, highline-5); at production the record pages and first-record photographs replace them (demo-catalogue.ts). | CN-07. |
| N-12 | «Σκίαστρα» or celosías, and its English name | open |  | Round 12 Open and R-20's sub-question, never answered. The English site says «Celosias» (content/taxonomy/categories.json:260); the owner's own list and the approval page say «Sunbreaks». |  |
| N-13 | The owner's pick of a mark for «leads elsewhere» | open |  | Wave 2 Open: four candidates drawn; designer recommends «A · Tile corner»; unanswered. |  |
| N-17 | The owner's open layout questions of wave 6 | open |  | Whether his rule for Greek words covers 4Design's size lines and mill spacing, Street's «prof.» and Testadura's type lines in capitals; whether a colour chart opens at full size; whether collection listings stand two across on a phone; whether a seat's page shows the room photographs it appears in; whether Kronos Crush is filed under «Όψη terrazzo»; the order of the taps row (DECISIONS wave 6 Open). |  |
| N-19 | Wave 1 orchestrator's choices still awaiting the owner | open |  | DIN's «6 ειδικά τεμάχια» as a fact (the two-word count rule); supplier values shown as printed in both languages (see N-04); the downloader reading a 401 or 403 robots.txt as closed. |  |
| R-19 | About page and the Products index | open |  | D-08: build About now (needs his text and photographs); paused with deployment (wave 4). The /products index stays deferred; the footer's «Όλα τα προϊόντα» leads to Home's categories. | Owner's About text and photographs, then a build (S). |
| R-53 | Which documents describe the site | open |  | D-13: one rewrite of CLAUDE.md, then freeze. Not done; CLAUDE.md is GitHub's text of 2026-11-20 and is untrue in the places this audit lists (CN-01). A corrected text is drafted as CLAUDE.proposed.md. |  |
| A-02 | Empty categories and sub-categories | replaced |  | Merged into D-07 by the owner's answers; built c4acc82. |  |
| A-13 | Link the Octo X configurator | replaced |  | Merged into D-09; built a93a2c0. |  |
| R-32 | Analytics | replaced |  | D-10 ("None in the pages … No banner") replaced on 2026-11-22, 16:25 by tracking with a consent banner, Google and Meta (DECISIONS last entry). The build is L-01. |  |
| R-08 | What launches if some brands' permissions arrive late | done |  | Decided D-02: launch all, empty frames where missing; "Every brand has said yes already". |  |
| R-10 | The products that existed only as design-system demo data | done |  | D-03: Pierre Vive and SensiTerre are their makers' records (41472b0); Kover retired (cf9fbb5, A-22); Highline, Backwall and Flow come off at launch (owner 2026-11-22; tests/prototype/sample-pages-production.test.tsx holds the production stage to none of them). Kronos and Florim brand records exist (c98ec87); the demo still draws /brands/kronos and /brands/florim in review (see N-07). |  |
| R-18 | Moodboard at launch | done |  | D-06, 3ebc42f; no page links to /soon or Moodboard (crawl of :3412; /soon and /moodboard answer 404). |  |
| R-20 | Categories with no collection yet | done |  | D-07, c4acc82: empty subs hidden (e.g. /categories/natural-materials/surfaces and /categories/tiles/wood answer 404); Home lists Καμπίνες last, opening /contact?type=info&category=enclosures. The label question («Σκίαστρα» or celosías) is still open: N-12. |  |
| R-21 | Where the Octo X configurator lives | done |  | D-09, a93a2c0; /products/zucchetti-octo-x answers 308 to /collections/zucchetti-octo-x#configurator. |  |
| R-24 | How enquiries reach the business | done |  | D-04: email to his inbox, nothing kept. |  |
| R-39 | Public launch or the password first | done |  | D-01: password first, open on launch day. |  |
| R-42 | Confirm the choices awaiting the owner's word | done |  | D-12: accepted. |  |
| R-44 | Where catalogue changes happen after launch | done |  | D-05: on the server through the agent, each approved change also saved to the private repository. The saving is not built: see N-05. |  |

## Build (69: 28 open, 39 done, 2 replaced)

| Id | Item | Status | Blocks launch | Evidence | Left to do |
| --- | --- | --- | --- | --- | --- |
| A-07 | Listings four across, first eight then «Εμφάνιση όλων» | open |  | Four across and the fold per group built (54c5652). The owner worded it per collection; the listings fold per product group (taps: «Εμφάνιση όλων (57)», «(37)», «(12)» on /categories/taps), and the furniture listing (43 products) has no fold (crawl of :3412). Wave 2 Open, unchanged. | Owner: per group as built, or per collection as he wrote it (CN-14). |
| L-01 | Tracking with a consent banner, Google and Meta | open | yes | Not built (DECISIONS 16:25 and 16:30). The tag loads only after consent; refusal as plain as acceptance; the CSP names each host; a sent enquiry is the event; the Cookies page and the privacy notice name what is set. | Owner: the Google and Meta account or tag ids. Then: banner, tags, CSP, Cookies page (with R-34, R-35). |
| L-05 | Scale: pictures out of git, paging, search on the server | open |  | Not launch items for 34 collections (16:25). Measured here: content/ 3.4 MB of JSON; the largest record (Poetica) sits far inside the agent API's caps (155 of 2,000 list items, 26 of 200 keys, 7 of 16 levels, 1,338 of 25,000 values). |  |
| N-01 | The content gate: what stops publishing today's records | open | yes | Every record marked published in a scratch copy, then content:check --stage=production: 33 problems in 14 files (prod-sim/result.txt): the site record (12 placeholders) and the two showrooms (22 each), the nine flagged records (R-09), Florim SensiTerre's technical table with 16 null cells and Glam Luxe's with 2 null cells and 3 unread norms. SensiTerre's 16 nulls are on no wave's Open list (wave 6 names only Glam Luxe's three norms). | Records: read SensiTerre's and Glam Luxe's sheets for those cells; owner: R-03, R-04, R-09, R-34. |
| N-05 | D-05's saving of each approved change to the private repository | open | yes | Not built: nothing in lib/agent-api, scripts/agent-owner.ts or scripts/lib/serve commits or pushes (grep for git, spawn, execFile). | Part of R-45's release design. |
| N-06 | Nostromo and Octo X still come from the old importer | open |  | Wave 2 Open, unchanged: their use lists (40 of 42 Nostromo records) were set by hand, and scripts/lib/scraped/ has no notion of use, so npm run import:scraped would drop them; the same importer converts decimal points (translate.ts decimalComma). | Move them to the digest. |
| N-08 | Showroom photographs from a code list outside the rights gate | open |  | Wave 2 Open, unchanged: lib/showroom-photos.ts. |  |
| N-09 | A 404 under /_next/static/ without a Content-Security-Policy | open |  | Wave 2 Open, unchanged: curl -I :3412/_next/static/chunks/nothing-here.js answers 404 with no content-security-policy header; a missing page's 404 carries one. |  |
| N-10 | next dev does not hydrate | open |  | Wave 2 Open, unchanged: proxy.ts:75 answers 400 to any file path holding «%» (curl :3412/_next/static/chunks/app/%5Blocale%5D/page.js → 400); next dev's chunk names hold %5B. Not run under next dev by this lens. | CN-17. |
| N-15 | Pages to read again with the basic proxy | open |  | Inda's series page, Caravaggio, Giglio and Leonardo, 4Design's finishes page, Street's Italian page (wave 5 and 6 Open; their data is marked readVia). |  |
| N-16 | Records' leftovers named in wave 6 | open |  | DIN's and Emisferi's real-size notes; Mutina's «Sp» and «min» as printed until Mutina confirms; Poetica's 20 «Στη φωτογραφία» roles held in Greek only (wave 1 Open; 20 of 20 roles are one plain string). |  |
| N-18 | Known defects named in wave 6 | open |  | Opening a technical table at 390px widens the page; tests/agent-api/media.test.ts can time out at 5 s under load (wave 6 Known). |  |
| N-20 | Continuous integration and a visual comparison | open |  | Round 18 Open, never closed: «No continuous integration runs npm run check; no test compares how a page looks.» Still true: no workflow file in the repository (git ls-files: no .github/). |  |
| N-21 | The chip of a saved tile colour repeats its colour and surface | open |  | Wave 3 Open, never mentioned again. Not checked by this lens. |  |
| N-22 | A kind on each gallery picture; Street's row ids | open |  | Wave 5 Open; wave 6 built Street's column order but names neither of these. Not checked by this lens. |  |
| R-07 | Facts and copy out of components into content records | open | yes | Words moved to messages in wave 1 (no Greek literal in components), but the facts did not move to content: Home's company band, services and showroom lines are messages (site.home.*), the category photographs' alt texts are in components/prototype/categories.ts (WEB_PHOTOS), the owner's seventeen brand names in brands.ts (NAMES) and the brands per category in category-brands.ts. | After R-05: give the site record (or page records) fields for them, with a source. |
| R-15 | Publish the cleared records; keep uncleared files off the server; rewrite /credits | open | yes | No record is published (content:check --stage=production: "1 problem in 1 file", the site record). /credits still says «τα δικαιώματα δημοσίευσης δεν έχουν επιβεβαιωθεί» and lists six photographs «για τις κατηγορίες χωρίς καταχωρισμένα προϊόντα», five of whose categories now hold records (crawl of /credits). | After R-03, R-04, R-34 and the content gate (N-01, R-09): publish; rewrite Credits. |
| R-30 | Canonical, hreflang, descriptions and share images | open | yes | Canonical, alternates and descriptions built (wave 1, 2383e1b). Open Graph tags and share images not built (wave 2 Open; on the launch list by the owner's word of 2026-11-22, 16:25). | Build OG tags; a share image only from a photograph whose rights are cleared. |
| R-31 | Redirects from the current site's addresses | open | yes | Mechanism built (559c4cf): content/site/redirects.json applied by proxy.ts, 14 entries today, every target answers 200 (curl :3412). The entries for www.afoideli.gr's addresses wait for R-43. |  |
| R-33 | Structured data | open | yes | Showrooms' Store data built (63d34be, D-11), production stage only. Company data added to the launch list on 2026-11-22, 16:25; not built. | After R-03. On the launch list since the owner's word of 2026-11-22, 16:25. |
| R-35 | Privacy page, footer links, company identification | open | yes | Route and links built (5ab5c00); /privacy answers 404 until the notice exists. The company's identification in the footer waits for R-03. |  |
| R-36 | The WCAG 2.2 AA failures the pages showed | open | yes | The sheet kicker's brand link is underlined (bbf3e5b, A-19). Not checked by this lens: the configurator's 17px caption links and the sticky section links over a focused cell (lens C's). |  |
| R-37 | Manual accessibility and cross-browser passes | open | yes | Never run: Firefox, WebKit, iOS Safari, a screen reader, 400% zoom (every wave's Not verified; not installed on the work machine). | Needs another machine or real devices. |
| R-38 | The demo chunk, the wordmark request and font preloads | open |  | The wordmark is still requested at w=1920 for a ~130px logo (HTML of /products/zucchetti-zox5515 on :3412). The demo chunk and the fonts were not re-measured here. |  |
| R-41 | Agent API leftovers: audit-log rotation, per-file PDF consent | open |  | Not built: no rotation in lib/agent-api; one acceptPdfActions covers every PDF of a changeset (lib/agent-api/publish.ts:84). |  |
| R-45 | The deployment kit: unit, proxy template, release script, runbook | open | yes | Not built; paused by the owner (2026-11-21) and still paused (16:25 entry). Wave 2 Open adds: rename --tunnel; the security reviewer's 13-point staging checklist. | Needs R-43's facts. |
| R-50 | npm run check passes | open | yes | The three stale e2e failures are fixed (f7e6eae; Chrome suite 417 passed, 2 skipped on 495ae08). npm run check as one command has never passed anywhere: its e2e step runs Playwright's Chromium, Firefox and WebKit (playwright.config.ts), and Firefox and WebKit exist on no machine that ran it. | Run it once on a machine with the three browsers, or give the release script a Chrome-only gate the owner accepts. |
| R-52 | End-to-end tests for what visitors use | open |  | Now 13 specs on the site's own pages (enquiry, english, families, furniture-mirrors, punch-list, similar-phones, …). No end-to-end run of the production stage (only unit tests: sample-pages-production.test.tsx, production-stage.test.tsx). |  |
| L-02 | Link previews (Open Graph tags and share images) | replaced |  | The same work as R-30's remainder (the 16:25 entry says so); counted there. |  |
| L-03 | Company data for search engines | replaced |  | The same work as R-33's remainder; counted there. |  |
| A-01 | Hide «[PLACEHOLDER]» copy from visitors (at the production stage) | done |  | 5595bc9 (commit message names A-01). |  |
| A-03 | Two columns from 761px | done |  | e7b01b4 (commit message names A-03). |  |
| A-04 | Zucchetti packshots multiplied onto the ground | done |  | c762a37 (commit message names A-04). |  |
| A-05 | The action under the facts, not held | done |  | 468a6b8 (commit message names A-05). |  |
| A-06 | A compact enquiry band | done |  | 2493f9e (commit message names A-06). |  |
| A-08 | Poetica two across | done |  | 8877225 (commit message names A-08). |  |
| A-09 | Tile split openers: facts in the first view | done |  | 53a86c3 (commit message names A-09). |  |
| A-10 | Brands index cards by content | done |  | 0ad7dc7 (commit message names A-10). |  |
| A-11 | Home: one section step | done |  | 6fa5fec (commit message names A-11). |  |
| A-12 | Index pages take the collection pages' head row | done |  | 0e12a36 (commit message names A-12). |  |
| A-14 | Itaca's unavailable options readable | done |  | a276a3d (commit message names A-14). |  |
| A-15 | Wide openers no wider than their file; larger tap heroes | done |  | bbae5ea, 4955603 (commit message names A-15). |  |
| A-16 | Ceramica Cielo's product images on the cards | done |  | 56ad725 (commit message names A-16). |  |
| A-17 | «Ανά είδος / Ανά χώρο» over Home's tiles | done |  | 08d4df7 (commit message names A-17). |  |
| A-18 | Finish swatches on the ground, in columns | done |  | 2505dfc (commit message names A-18). |  |
| A-19 | Underline the sheet kicker's links | done |  | bbf3e5b (commit message names A-19). |  |
| A-21 | Horizontal cards for one or two similar collections | done |  | 4ff2e18 (commit message names A-21). |  |
| A-22 | Retire the Kover page | done |  | cf9fbb5 (commit message names A-22). |  |
| A-23 | One mark for links, «+» for what opens in place | done |  | f27f91c, 4dfa2af. The owner's pick of a tile or tap mark in place of «↗» is open: N-13. |  |
| A-24 | No visible text under 10px | done |  | 4f2e379 (commit message names A-24). |  |
| A-25 | One hairline above the breadcrumb | done |  | ab9fb00 (commit message names A-25). |  |
| A-26 | Balanced footer statement | done |  | bd8712c (commit message names A-26). |  |
| A-27 | Contact lists each showroom once | done |  | e6f7e76 (commit message names A-27). |  |
| A-28 | Phones load photographs and logos at their size | done |  | 052c0b9 (commit message names A-28). |  |
| A-30 | No Permissions-Policy warning | done |  | 1770a14 (commit message names A-30). |  |
| R-11 | Category pages, brand pages and listings from records | done |  | 7ef4f74 (R-11, R-12), 1650d56; every category page reads its records (crawl: 14 category pages, 3 listing patterns). |  |
| R-12 | The header search from the records | done |  | 7ef4f74, 1650d56 (search-index.ts composed in Shell.tsx). |  |
| R-13 | Fantini Nostromo publishable | done |  | S-03 null summaries (1d2874b); the simulated production gate names no Nostromo record (prod-sim/result.txt). |  |
| R-14 | The placeholder seed out of the live content | done |  | c9954cf; tests/content/seed-fixtures.test.ts. |  |
| R-16 | Collection import and family schemas (round 17 work) | done |  | Waves 1 to 6: 34 collections, 371 products, 18 brands; generated schema files current (regenerated in scratch: identical). |  |
| R-17 | The production stage serves the site | done |  | Mechanism and test: 8ef65a3 (production stage over a copy with records published). The real content cannot pass yet: see N-01. |  |
| R-22 | Error pages in both languages | done |  | c728d7d; app/global-error.tsx, app/[locale]/error.tsx, app/[locale]/(site)/error.tsx. |  |
| R-23 | Aesthetic audit | done |  | Punch list approved 2026-11-20 and built in wave 2 (24 commits). |  |
| R-26 | Send enquiries | done |  | b5fb96b, cd51d43, wave 3 follow-ups; two security reviews. Never run against a real mail server (every wave's Not verified). | Prove it on staging with the real account (H-04). |
| R-27 | Attach the saved list on Contact | done |  | 248b1e5; tests/e2e/enquiry.spec.ts «the saved list reaches the request». |  |
| R-28 | English pages | done |  | Round 17 wave 1; crawl of :3412: 459 English pages answer 200 and 9 answer 308, as many as in Greek; /en/privacy answers 404 until the notice exists, as /privacy does, and nothing links either. |  |
| R-29 | Indexing switch, robots and the sitemap | done |  | 2383e1b; in review robots.txt disallows all and /sitemap.xml is an empty urlset (curl :3412). |  |
| R-40 | Refuse to run when build and runtime stages differ | done |  | ea63bf2, 338d99a, d7a2efa. |  |
| R-51 | npm run verify up to date | done |  | 7155d99; verify 4 of 4 at 495ae08 (DECISIONS wave 6; not rerun by this lens). |  |

## Hosting (6: 6 open, 0 done, 0 replaced)

| Id | Item | Status | Blocks launch | Evidence | Left to do |
| --- | --- | --- | --- | --- | --- |
| H-04 | Staging proofs: HTTPS, a real mail server, a publish and revert over HTTPS, a restart during a publish, a restore | open | yes | Every wave's Not verified: no real host, no real mail server, no production stage with real content. |  |
| L-04 | A speed measurement on the staging server | open | yes | Added to the staging checklist (16:25); no staging server exists. |  |
| R-46 | Provision the server | open | yes | Not started; needs R-43. |  |
| R-47 | Reverse proxy, HTTPS and rate limits at the edge | open | yes | Not started. Includes the POST limit the orchestrator chose for the form (wave 3) and the /api limits (docs/agent-api.md, Limits). |  |
| R-48 | Environment, keys and the site password on the server | open | yes | Not started. |  |
| R-49 | Backups, log rotation and updates | open | yes | Not started; the audit log is never rotated in code (R-41). |  |

## What blocks launch, by who moves it first

The owner's inputs unblock most of the build; the hosting items wait for R-43's facts.

- **The owner's inputs:** R-02 Origin of the Home, showroom and wordmark images; the logo as vector files; R-03 Showroom and company facts confirmed; founding year, ΑΦΜ, ΓΕΜΗ; R-04 The site-wide texts still marked [PLACEHOLDER]; R-05 Approve or rewrite Home's draft copy and its service promises; R-06 A review of the Greek that agents translated; R-25 Enquiry recipient and the sending account; R-34 Privacy notice and the consent sentence; R-43 Server, domain, DNS, mail and old-site facts; L-06 The Google and Meta account or tag ids for the tracking.
- **The owner's decisions:** N-03 Photographs outside the records: category photographs.
- **Build:** R-07 Facts and copy out of components into content records; R-15 Publish the cleared records; keep uncleared files off the server; rewrite /credits; R-30 Canonical, hreflang, descriptions and share images; R-31 Redirects from the current site's addresses; R-33 Structured data; R-35 Privacy page, footer links, company identification; R-36 The WCAG 2.2 AA failures the pages showed; R-37 Manual accessibility and cross-browser passes; R-45 The deployment kit: unit, proxy template, release script, runbook; R-50 npm run check passes; N-01 The content gate: what stops publishing today's records; N-05 D-05's saving of each approved change to the private repository; L-01 Tracking with a consent banner, Google and Meta.
- **Hosting:** R-46 Provision the server; R-47 Reverse proxy, HTTPS and rate limits at the edge; R-48 Environment, keys and the site password on the server; R-49 Backups, log rotation and updates; L-04 A speed measurement on the staging server; H-04 Staging proofs: HTTPS, a real mail server, a publish and revert over HTTPS, a restart during a publish, a restore.
