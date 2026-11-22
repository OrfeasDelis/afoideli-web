# Wave 8 · Search: the frame's cost and the search

Branch `round-17/w8-search` in `/home/claude/wt/w2-catalogue`, from `c7015f2`, six commits, nothing pushed. Port 3423
(stopped). Screenshots `/home/claude/round17/shots/w8/search-*.png`, labelled in `views-search.json` there. Scratch
scripts, benches and raw numbers in `/home/claude/round17/w8-search/` (`data/`, `logs/`, `scripts/`, `bench/`). The
ten-times copies were built outside the repository and deleted after measuring; `.next/cache` deleted.

## 1. What I did

| Finding / decision | Commit | Settled |
| --- | --- | --- |
| CD-01 frame recomputed from the whole catalogue on every page | `aa38dee` | Yes. The frame's catalogue (sub-categories that hold something; the search's address) is computed once per server process and language (`components/prototype/frame-data.ts`, used by `Shell.tsx`). The content layer keeps its lists, collection views and search index once computed, deep-frozen, bounded (`MAX_REMEMBERED` 4,096; nothing kept for a slug/list the catalogue does not hold). A collection's products come from one grouping made at load (`Catalog.productsByCollection`), not a pass over every product. Taxonomy labels mapped once per folder and language. Nothing a visitor sees changes. |
| RD-02, CD-02, BR-09 search list in every page | `8f59645` | Yes, as answered. No page carries the list. One document per language (`lib/search/document.ts`), made once per process, served at `/search/index/<version>` and `/en/search/index/<version>` (`app/[locale]/(site)/search/index/[version]/route.ts`). The header's and menu's fields load it on first focus/typing, one request per visit (`components/floor-bath/SearchPicks/search-loader.ts`, `use-search-document.ts`). Server-search seam left, not built (below). |
| BR-02 no visible «no results», 8 of 67, no results page | `c5e4bf8`, `a88d496`, `90e29db` | Yes, as answered: visible «Δεν βρέθηκαν αποτελέσματα» line (it is also the polite status line); true count announced and shown on a last option «Δείτε όλα τα αποτελέσματα» + count when matches exceed the 8 picks; results page `/search?q=…` with every match. The two `fix` commits: one region named «Brands» on the page, and the no-results visit link underlined (`ad-link`). |
| BR-03 everyday Greek | `ae89e0a` | Yes, as answered: word forms, look-alike letters, wrong keyboard layout, and `content/site/synonyms.json` with schema + integrity rule run by `content:check`. |

How it works:
- **Caching** (`lib/search/response.ts`): version = 64-bit FNV-1a of the document JSON; a publish (new process, other content) gives a new address. Current version: `Cache-Control: public, max-age=31536000, immutable` + `ETag`; `If-None-Match` → 304. With `SITE_ACCESS_PASSWORD_SHA256` set: `private, …` so no shared cache serves it past the password. An older version's address gets the current document with `no-cache`. No cookie; same body whoever asks (tested with other cookies, Accept-Language, Authorization). The route runs the stage guard first (route handlers run no layout). At production the document holds the published records only, no demo page (tested on the published copy fixture, both languages, through the route).
- **Document content**: kind, name, line, page, extra words (no thumbnail: picks show none), plus that language's synonym groups.
- **Matching** (`lib/search/match.ts`, the same function in the browser and on the server, so picks and results page agree): every word must be found. Ordinary word → its stem (`lib/search/forms.ts`: Modern Greek nominal endings, ≥3 letters kept, the ι of -ια/-ιο kept so «χρώμιο» ≠ «χρώμα»; English plural -s/-ies) plus the stems of its synonym group (same stem, or from 3 letters a prefix of a group stem). Code (word with digits, or mixed Greek+Latin) → skeleton: Greek capitals that look Latin read as Latin, × as x (`lib/search/letters.ts`). A word that finds nothing is retried as typed on the other Greek-keyboard layout, kept only if that finds something.
- **Loading UX**: before the document arrives Enter opens the results page (server search); if it cannot load, the only option is «Δείτε όλα τα αποτελέσματα» (no count). The menu panel's field loads on focus, not when the menu opens.
- **Results page** (`components/prototype/SearchResultsView.tsx`, `search-results.ts`, `app/[locale]/(site)/search/page.tsx`): page hero (breadcrumb, kicker «132 αποτελέσματα για «νιπτήρας»», one h1 «Αναζήτηση»), GET form of the system's field + primary button in the hero deck (works without scripts), then Brands (brand directory cells), Συλλογές (collection cards), Προϊόντα (model cards), headed as brand pages head theirs, each group first eight then «Εμφάνιση όλων (n)». Empty query: form only. Nothing found: the first system's own search wording (`tpl.searchPanel.noResults/noResultsHelp`) with its underlined link to Contact. `noindex, nofollow`; canonical `/search`. Query: first `q`, trimmed, ≤100 characters.
- **Synonyms** (`content/site/synonyms.json`; `SynonymsSchema` in `lib/content/schemas/site.ts`; rule `lib/content/integrity/synonyms.ts`; reader `lib/content/synonyms.ts`, once per process like the taxonomy; file optional): per language, groups of 2–12 single lower-case words. content:check refuses a group none of whose words (any form) the records or categories of that language write, and a word in two groups. First list, each group led by a word the records/categories write — Greek: μπαταρία/βρύση · καθρέπτης/καθρέφτης · λεκάνη/τουαλέτα · νιπτήρας/λαβομάνο · καλοριφέρ/θερμαντικό · ντους/ντουζ · πλακάκι/πλακίδιο · παρκέ/ξυλοπάτωμα. English: tap/faucet/mixer · washbasin/basin/sink · wc/toilet · bathtub/tub · radiator/heater.
- **Server-search seam** (past ~100 collections): the server already answers any query from the one document (`searchResults` → `findAll`); the fields consume a `PickState {status, answer: {total, entries}}` (`search-picks.ts`). A route returning `searchAnswer(prepared, q, 8)` and a hook filling the same `PickState` instead of `useSearchDocument` is the whole change. Not built.

## Measurements (review stage, production builds, this shared 2-CPU machine; load noted)

**Contact HTML** (Greek): before 232,019 B (40,314 gzip -9; 42,550 on the wire) → after 81,718 B (19,158; 20,849). English Contact 192,761 → 67,683. Home 279,539 → 129,238; Collections 387,139 → 237,020; Credits 237,952 → 87,833. Ten-times catalogue: Contact 1,392,524 B (63,147 gzip; 69,829 wire) → 82,003 B (19,188; 20,847) — the page no longer grows with the catalogue.

**Frame's catalogue work per page** (bench with React's per-request cache emulated, before and after interleaved, load 2.6–4.7; `data/frame-bench.txt`): 1x before median 24.2 / 11.1 ms (two rounds) → after 0.03–0.04 ms. 10x before 207.7 / 189.0 ms → after 0.03–0.04 ms. First page of a process (reads content/, unchanged in kind): before 0.55–0.79 s (1x), 4.5–6.0 s (10x); after 0.84–1.08 s (1x, includes making the document and its hash), 3.5–5.6 s (10x); first English page after it 24–39 ms (1x), 193–414 ms (10x).

**Server page timings** (`data/timings-*.txt`, page-timings.mjs: 15 sequential, 40 at 4 concurrent): Contact 1x 37 ms → 29 ms median (noise level). Contact 10x 722 ms median, 1.3 pages/s → 39–44 ms, 21.5–22.4 pages/s. Collections index 10x 1,341 ms → 177–308 ms (its listing work also became cheaper; its own 1.5 MB HTML of cards is the Catalogue track's). Collection page 10x 444 → 137–182 ms; product page 339 → 91–119 ms; brands index 263 → 79–84 ms. Before-10x was measured at load 5–7, after-10x at load 3–4.5: ratios indicative.

**Index size and growth**: before, inside every page: 426 entries, 140,054 B JSON (~150 KB escaped in flight data), ~339 B per entry, re-sent on every page view (10x: 1,223,420 B). After, one cached file per language: el 110,925 B (16,271 gzip; 16,278 on the wire), en 85,601 B (13,468 gzip); 10x el 956,439 B (39,180 on the wire — understated, clones repeat), en 745,931 B. Growth ≈ 265 B (el) / 207 B (en) per entry, paid once per visitor per catalogue version. Preparing it (server CPU, a phone is slower): 1x 3–10 ms (one 118 ms outlier under load), 10x 24–158 ms; one keystroke 0.1–2.2 ms.

**Queries** (Chrome, header search at 1440; screenshots `search-before-*` / `search-after-*`):

| Query | Before: shown / true matches | After: shown / true count |
| --- | --- | --- |
| «κουζίνα» | nothing on screen / 0 | 2 picks / 2 (Scavolini, Poetica) |
| «βρύσες» | nothing / 0 | 8 + «Δείτε όλα τα αποτελέσματα 73» / 73 |
| «καθρέφτης» | nothing / 0 | 8 + all / 25 |
| «έπιπλο μπάνιου» | nothing / 0 | 8 + all / 26 |
| ZOX5515 typed in Greek (ΖΟΧ5515) | nothing / 0 | the product / 1 |
| «Smile 100E», Latin E | nothing / 0 | SMILE 100Ε / 1 |
| «νιπτήρας» | 8 shown, «8 αποτελέσματα», of 67 | 8 + all, «132 αποτελέσματα» (forms νιπτήρα/νιπτήρες now count) |

Offline on the same document: «μπαταρία» 65→73, «ξύλο» 0→11, «zucchetti» 83→83, English "faucet" 0→83, "basin" 131→133, "kitchen" 2→2; still 0: «χρώμιο» (finish names are not searched) and «πλακάκια μπάνιου» (no tile record is filed under bathroom).

**Results page at scale**: «νιπτήρας» at 10x renders every match: 5,353,129 B HTML (120,500 B gzip), 0.46–0.63 s.

## 2. How I checked it

Tests first for each change (each new test run red, then green): `tests/content/api-memo.test.ts`, taxonomy memo test, `tests/prototype/frame-data.test.ts` (second page asks the content layer nothing), `tests/search/{document,match,forms,letters}.test.ts`, `tests/app/search-index-route.test.ts` (caching, 304, stale version, password → private, no cookie, same body for any visitor, 404 locale, stage guard refuses), `tests/prototype/production-search.test.ts` (production: exactly the published records, both languages, via route), `tests/floor-bath/search-loader.test.ts` and `search-picks.test.tsx` (one fetch per visit, nothing before use, visible none line, true count, see-all option by arrows+Enter, fallbacks), `tests/prototype/search-results.test.tsx` (every match once, groups, first eight + «Εμφάνιση όλων», form without scripts, brands region, nothing-found wording and underlined link, empty query, English, metadata noindex, query reading), `tests/prototype/search-greek.test.ts` (the review's queries on the real document, expectations derived from the document/taxonomy, no record named), `tests/content/synonyms.test.ts`, `tests/e2e/search.spec.ts`.

Final runs, after the last commit `90e29db` (heavy ones under the lock): `npm run lint` pass; `npm run typecheck` pass; `npx tsc` after the last change pass; whole unit suite **344 files, 4,991 passed, 8 skipped**; `content:check` **430 files, no problems** (review); `npm run build` pass; `npm run verify` **4 of 4** (846 record pages, 38,374 links on 898 pages); Chrome suite (own config, channel chrome, projects chromium + controls) **423 passed, 2 skipped**, including my 6 search specs. Pages looked at: picks for the seven queries at 1440; Contact no-results at 1440; menu search at 390 (picks and none); results page first screen at 1440 and 390 (el), 1440 (en), whole pages 1440/390, nothing-found 390, empty 1440. Note on order: lint/typecheck/targeted tests preceded each commit; the whole suite, build, verify and Chrome suite ran on the final tree after the last commit (the lock queue held them over an hour), and all passed.

## 3. Not verified

Firefox, WebKit, real phones, screen readers (combobox and status announcements are tested only in jsdom and by attribute in Chrome). The browser-side "prepare" time on a phone (server CPU only). Whether a real front proxy/CDN honours the `public`/`private` split. `npm run serve` across a publish (that the new version address appears after a switch is reasoned from the per-process memo, not run). Production-stage results page in a browser (unit-tested only). Timings are on a shared, loaded machine. gzip at 10x is understated by cloned records.

## 4. Choices made on the owner's behalf

- Addresses: results `/search?q=` (nav.ts `PATHS.search`), document `/search/index/<version>`; results page `noindex, nofollow`.
- Caching policy above (year/immutable at the current version; public open, private behind the password; stale version → current, no-cache).
- Load on first focus/typing, not on menu open; fallbacks (Enter → results page while loading; "see all" only option on failure).
- «Δείτε όλα τα αποτελέσματα» shown only when matches exceed the 8 picks; the count as its small line.
- Enter with no active option still opens the first pick (the port's round-13 behaviour) — see question 3.
- Order unchanged: brands, collections, products, catalogue order (review: the demo samples still come first).
- Results page built from listing components (as briefed), grouped by kind, first eight then «Εμφάνιση όλων (n)»; nothing-found reuses the first system's search-panel wording.
- Stemming rules, look-alike map, keyboard fallback only when nothing is found; the synonym list's 13 groups.
- Content-layer memo bound 4,096; views deep-frozen.
- Exported `recordProductCard` from `components/prototype/catalogue-records.ts` for the results page.

## 5. Questions for the owner

1. **Results page look.** A: as built, cards from the listings (screenshots). B: the Floor + Bath design's own Search page (`design-system/floor-bath/source/pages/Search.dc.html`): large field, type tabs, results as text rows by kind. C: built page with the design's large field. Recommend A now, B if he prefers the design's lighter list (it also scales better: see 6).
2. **New words** (below): confirm or reword. Recommend as written.
3. **Enter with nothing chosen.** A: first pick (today). B: results page (the design's own header does this). Recommend B.
4. **Synonyms list**: A keep the 13 groups; B only the review's two (βρύση, καθρέφτης) plus their English pair; C add more. Recommend A.
5. **Finish names and product categories in the search words** («χρώμιο» finds nothing; «καλοριφέρ» finds the radiator products only through a synonym). A: add documented finish names and each product's category label to what finds a product (more bytes, more matches). B: leave. Recommend A for finishes after he sees counts.
6. **Long results** (5.3 MB HTML for «νιπτήρας» at 10x): A paging on the results page (paging is deferred in CLAUDE.md); B text rows as the design's Search page; C leave until the server search. Recommend B or A before the catalogue passes ~100 collections.
7. **Menu search below 1050px**: picks and the no-results line stand beside the field, not under it (the design's own flex rule; also in the audit's `br-ctl-search-390.png`). A: one CSS rule to stack them; B: leave. Recommend A (Pages track's styles).
8. **Brand picks show the brand's long summary as their line** (now more visible since brands match more words). A: show «Brand» alone; B: leave. Recommend A.

## 6. Found outside my task

- Every page still carries the whole message dictionary (`NextIntlClientProvider` in `app/[locale]/layout.tsx` gets all messages; el.json is 36 KB): about half of Contact's remaining 82 KB.
- The agent API accepts and validates `site/synonyms.json` (via `classifyFile`), but its documentation does not list it: `lib/agent-api/paths.ts` CONTENT_FORM, `lib/agent-api/schema-doc.ts`, `docs/agent-api.md` (Publish track).
- `CLAUDE.md` section 5's list of app/ exceptions should add `app/[locale]/(site)/search/index/[version]/route.ts` (exports `GET`); section 1/8 could mention `content/site/synonyms.json`.
- The document route gets the page CSP with a nonce from `proxy.ts` (harmless on JSON; the API policy would fit better — Edge track).
- The language switch drops the query, so the English link from a results page opens `/en/search` empty.
- Item 7 above (menu search layout at phone widths).

Changes outside my files: `components/prototype/nav.ts` (`PATHS.search`, `searchIndexHref`), `components/prototype/catalogue-records.ts` (`export` on `recordProductCard`), `app/[locale]/(site)/layout.tsx` (one import of `styles/floor-bath/search.css`), new `styles/floor-bath/search.css` (one rule), `components/floor-bath/Header`, `MenuPanel` (props), `lib/content/{problems,source,schemas/*,sources/load,integrity/index}.ts` (synonyms kind), `tests/content/seed.test.ts` and `seed-states.test.ts` (one line each for the new file).

**Message keys added** (both languages): `site.shell.searchAll`, `site.searchPage.kicker`, `site.units.brands`.
**New words a visitor reads**: «Δείτε όλα τα αποτελέσματα» / "See all results"; «{n} αποτελέσματα για «{query}»» / "{n} results for «{query}»" (one: «# αποτέλεσμα» / "# result"); «brand / brands» (count unit, same in both). Newly visible existing words: «Δεν βρέθηκαν αποτελέσματα» / "No results found" (was screen-reader only); on the results page «Κανένα αποτέλεσμα για «…».» and «Ελέγξτε την ορθογραφία ή αναζητήστε brand ή κατηγορία. Ή ρωτήστε έναν σύμβουλο.» (first system's words) and «Αναζήτηση» / "Search" as h1 and button.

## 7. For DECISIONS.md

**Wave 8, search (CD-01, RD-02, CD-02, BR-09, BR-02, BR-03).** The frame no longer rebuilds the catalogue for every page: its sub-categories and the search's address are made once per server process and language; the content layer keeps its lists, collection views and search index once computed, frozen and bounded; a collection's products come from one grouping (`aa38dee`). At ten times the catalogue the frame's content work per page went from about 200 ms to under 0.1 ms, and Contact from 722 ms to about 40 ms. The search list left the pages, as the owner answered: one document per language at `/search/index/<version>`, loaded once when a search field is first used, kept a year by the browser (private behind the password), holding at the production stage the published records only (`8f59645`); Contact went from 232 KB to 82 KB and stays there at ten times the catalogue. The search shows when it finds nothing, gives the true count, and leads to a results page `/search?q=` with every match, built from the listings' cards (`c5e4bf8`, `a88d496`, `90e29db`). It reads everyday Greek: word forms, look-alike letters, the wrong keyboard layout, and `content/site/synonyms.json`, a list the owner edits, checked by `content:check` (`ae89e0a`); the review's six empty queries now all find what they mean. New words for his confirmation: «Δείτε όλα τα αποτελέσματα», «{n} αποτελέσματα για «…»», «brand/brands». Checked: lint, typecheck, unit suite 4,991 passed, content:check 430 files, build, verify 4/4, Chrome suite 423 passed. Not run: Firefox, WebKit, phones, screen readers, a publish through `npm run serve`. **Open:** the results page's look against the design's own Search page; Enter with nothing chosen; the synonyms list; finish names in the search; paging long results; the menu search's layout below 1050px; the message dictionary sent with every page; the server search past about 100 collections (seam left).
