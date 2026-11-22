# Wave 7, lens C: the built site as a visitor, and an attacker, meets it (read-only)

Browser auditor. Checkout `/home/claude/wt/audit`, detached at `88210ff` (`round-17/finalize`). Nothing committed, nothing
left changed: `git status --short` prints nothing. Findings: `/home/claude/round17/audit7/browser/findings.json`
(26, ids BR-01 to BR-26). Screenshots: `/home/claude/round17/shots/w7/br-*.png`. Scripts, logs and data:
`/home/claude/round17/audit7/browser/`.

## The ten findings that matter most

1. **BR-01. The site cannot be built for the public stage yet.** The production build stops with an error, because the site
   record still holds 12 placeholder texts (footer line, help block, consent sentence…); only you can write them (R-04, R-34).
2. **BR-02. The search hides its answers.** A word that finds nothing shows nothing on screen, and a word that finds 67
   products shows 8, says «8 αποτελέσματα», and offers no way to see the rest.
3. **BR-03. The search misses everyday Greek.** «κουζίνα», «βρύσες», «καθρέφτης», «έπιπλο μπάνιου», a code typed with the
   keyboard in Greek (ΖΟΧ5515) and «Smile 100E» with a Latin E all find nothing.
4. **BR-04. On the public site, Home names brands that are not on the site.** With only Fantini published, Home's taps tile
   still says «Zucchetti · Fantini», and the tiles name Kronos, Florim and Ceràmica Ferrés, which lead to empty pages.
5. **BR-05. On phones, opening the technical data of 8 collections makes the whole page slide sideways** (by 348 to 802
   pixels). Product pages do it right; these collection pages do not. Known since wave 6, now measured page by page.
6. **BR-06. 19 Zucchetti accessories cannot be reached by browsing.** Their pages exist and the search finds them, but no
   category, collection or brand page links to them.
7. **BR-07. On the Brands page, a keyboard user cannot see which card is selected** (the selected card is 1.09:1 lighter;
   everywhere else a ring shows). Five brands have no logo, and the page opens on Zucchetti's empty card.
8. **BR-08. A download button downloads its whole file as soon as it scrolls into view**, without a click (9.9 MB, measured).
   Only a sample page has a downloadable file today; every document you later make downloadable would do this.
9. **BR-09. Every page carries the whole search list**: 140 KB of each page today, about 330 bytes more per product. At ten
   times the catalogue every page would carry 1.5 MB before any photograph.
10. **BR-10. On the public site, photographs of unpublished products stay reachable by their address** (all 1,528 tried), and
    the photo credits page still says the rights are not confirmed. Known as R-15; confirmed and measured.

## Is it workable in real life?

For a visitor in Chrome, today, mostly yes. Every one of the 880 addresses (440 Greek, 440 English) answers, and each was
loaded at 1440 and 390 pixels and resized to 320, 761, 1024 and 1920. None of those loads showed an error, a broken picture,
a blocked script or sideways scrolling. The forms send, refuse every injection I tried, and work without scripts. Every
keyboard control behaves as the rules ask, except the brand cards. axe-core finds no WCAG A or AA failure on 66 page types,
except two known caption links on a sample page. What is not ready for real life: the public stage (BR-01, BR-04, BR-10, BR-15),
the search (BR-02, BR-03, BR-09), one phone layout (BR-05), and things only a real host can show (Firefox, Safari, phones,
a real mail server, HTTPS). None of those was available here.

## 1. What I did (read-only)

No commits. I examined, against one production build of the review stage and then two builds of the production stage:

- **Every address the internal links give**, from `/` and `/en`, by HTTP: status, language, headings, placeholders, robots,
  canonical, alternates, descriptions, every linked file.
- **The same 880 addresses in Chrome**, two at a time: console errors and warnings, page errors, failed requests,
  policy violations, layout shift and the largest paint before scrolling, a scroll through, every picture classified (loaded;
  seen and not loaded; rendered but never in view; inside a closed list), the transfer by kind, and sideways overflow at
  1440, 1920, 1024 (one load) and 390, 320, 761 (a second load).
- **66 page types**, each at 1440 and 390, from a cold cache: axe-core 4.13 (WCAG 2.0, 2.1 and 2.2 A and AA, and best
  practice), heading order, landmarks, `lang`, the Tab order with the focus indicator of every stop, clipped and overlapping
  text, weight and speed. Five page types were also photographed focused and unfocused.
- **Each kind of control by keyboard**: the skip link, the menu (1440, 390), the search (header; inside the menu on phones),
  the saved list, the filters (popover, phone sheet), an option group, a gallery, the technical disclosure (1440, 390; and
  every disclosure of all 34 collection pages at 390), Home's sideways rows, Smile's chart row, the language links, reduced
  motion.
- **The enquiry form**: with scripts (errors, the summary's focus and links, success), without scripts (fast and normal
  posts), the compact band on a product page, the saved list carried into a sent enquiry, and 17 crafted posts from outside.
  Each message was read in the repository's fake mail server.
- **The punch list of 20 November**: whether the fixes a browser can see still hold.
- **The production stage**: a build made with `SITE_STAGE=production`, served with three content states (nothing published;
  the site record only; the site record plus Fantini, Nostromo and two of its 42 products), and the stage guard of R-40.
- **From outside**: headers on every kind of answer, odd methods, oversized bodies, paths that try to climb out of the
  media and content folders, the agent API without, with a wrong and with the right keys, the site password with a scratch
  password, the lock-outs, the image optimizer, memory under load.

Left unexamined (details in section 3): other browsers and real phones; screen readers and zoom; `npm run serve` and a
full publish through the API; a real mail server; the form's limits driven to the end; English page types beyond three
in the deep checks; field speed; a catalogue ten times larger.

## 2. How I checked it

- **Build** (review stage): `flock -w 3000 /tmp/r17-heavy.lock npm run build`, passed (2 min 15 s, the machine loaded).
  Served with `next start -p 3413`, stopped by PID after checking its working directory.
- **HTTP crawl** (`scripts/crawl.mjs`): 880 pages, all 200; 1,576 linked files, all 200; one `h1` and the right `lang` on
  every page; every alternate link leads to a page that answers.
- **Chrome pass** (`scripts/bcrawl.mjs`, 38 min): 1,760 loads, 5,280 width checks. 28,700 pictures: 25,758 loaded, **0 seen
  and not loaded**, 1,756 never in view inside sideways rows (lazy, as intended, on 86 page views), 1,186 inside closed lists.
  **0 page errors, 0 policy violations, 0 sideways overflow.** The only console message: the `/favicon.ico` 404 on a fresh
  browser. 40,173 aborted requests, all my own doing (resizing, closing the page).
- **Page types** (`scripts/types.mjs`, 132 runs): axe violations: `target-size` 4 nodes on 2 runs (the sample page Highline,
  R-36's known caption links), `heading-order` 12 runs (BR-19), `landmark-unique` 2 runs (Street's configurations section,
  best practice); `color-contrast` "needs review" on 118 runs (text over photographs). No text under 10 px; no clipped text.
  The "overlapping text" the script counted (Home's large category words) is line boxes only, not glyphs touching (looked at
  in `br-home-top-390.png`). The "focus outside the window" and "focus covered" stops were my smooth-scrolling artefacts:
  re-checked with motion reduced, the save buttons stand clear (`br-focus-save-*`). Card and cell links draw their ring on
  the card (`br-focus-card-link-window.png`, `br-focus-cell-window.png`); swatches draw a second outline
  (`br-focus-swatch-on.png`).
- **Controls** (`scripts/controls.mjs`, `logs/controls.log`): all pass. The skip link is the first stop and jumps to `#main`.
  The menu is a modal dialog: focus moves in, 80 Tabs never leave it, Escape closes it and returns focus. The search is a
  combobox: arrows move `aria-activedescendant`, Enter opens the pick, Escape clears, a second Escape closes. The saved list
  is a modal dialog with the right count in its button's name. Filters: `aria-expanded`, a status line («4 συλλογές»),
  Escape returns focus; the phone's sheet is a modal dialog. The option group uses roving tabindex, the arrows move the
  selection and the legend's value updates. The gallery thumbnails use `aria-current` and announce politely. The technical
  table on product pages scrolls inside its labelled region with the first column pinned. Smile's chart row is a focusable
  labelled region. The language links read EL and EN with names, `lang` and `hreflang`. Under reduced motion nothing runs
  and `scroll-behavior` is `auto`.
- **Forms** (`scripts/forms.mjs`, `scripts/inject.py`, `logs/forms.log`, `logs/inject.log`, `sink/mail-1.eml` to
  `mail-9.eml`): the summary takes focus and links to each field, fields get `aria-invalid` and `aria-describedby`, success
  is announced; without scripts both paths work; the compact band shows the request types first and opens the fields on a
  choice (A-06). The saved list reached the email with three items and their links. The emails are plain text, base64, from
  the site's address, with the visitor only in Reply-To.
- **Production** (`scripts/prodcheck.py`, `data/prod-p1.json`, `data/prod-p2.json`): see BR-01, BR-04, BR-10, BR-15 and the
  table below.
- **API and password** (`scripts/api.sh`, `scripts/password.sh`, `logs/api.log`, `logs/password.log`): see the table below.
- **Memory** (`scripts/memlog.sh`): BR-12.

### The production stage, in short

| What | Result |
| --- | --- |
| Build with today's content | **Fails** (BR-01) |
| Server over a production build, run without `SITE_STAGE` | Refuses: every answer 500, the reason in its log (R-40 holds; the process stays up) |
| Nothing published but the site record | 25 pages per language answer (Home, indexes, 14 categories, 4 spaces, Contact, Credits); every brand, collection and product 404; search empty; sitemap 12 addresses; robots.txt allows and names it |
| Site record, Fantini, Nostromo and 2 of its 42 products | Exactly those appear: pages, listings («2 προϊόντα»), brand page, category, search (4 entries), sitemap (24); the other 40 products answer 404; canonical and alternates absolute; `index, follow` |
| Leaks | Photographs of every unpublished record (BR-10); brand names on Home's tiles (BR-04) |
| Placeholder copy at production (A-01) | Cannot occur: the gate refuses a published record that holds one, and the site record must be published |

### From outside, in short

| Probe | Result |
| --- | --- |
| Headers on a page, a 404, a picture, the optimizer, a script, robots, sitemap, the API, 401/429/400 | HSTS, nosniff, `DENY` framing, COOP, CORP, Permissions-Policy, a CSP with a nonce on pages and `default-src 'none'` on files and the API. One exception: BR-21 |
| Paths out of `public/media`, `content/`, `/_next/static` (`..`, `%2e%2e`, `..%2f`, `\`) | 404 or 400 every time; nothing outside the public folders served |
| The optimizer | Refuses other sites, other widths, SVG, climbing paths (400) |
| API without key, wrong key, key in the query or as Basic | 401; 10 wrong keys from one address then 429 with Retry-After; the right key passes from that address |
| API with the right key | Query 400, odd methods 405 with Allow (PROPFIND 400, BR-20), body not JSON 400, wrong type 415, 2 MB 413, control characters in a note 400; media: SVG and HTML named .jpg 422, 7000 px 422, an existing file 409, every climbing path 400 or 404; the agent key on owner addresses 403; a draft cannot be published (409) |
| Site password (scratch) | Without it every page, file, picture, script, robots and sitemap answers 401 with the challenge; Next.js's 308s for `//x`, `/x/`, `\x` come first (documented); wrong passwords 429 from the 10th; the right one always passes; any user name works; the optimizer's own request without Host is refused |
| Enquiry injection (17 posts) | BR-25: every attempt refused or contained |
| Large posts to pages | BR-24 |

### Weight and speed, cold cache, device pixel ratio 1, local server

Every page: about 208 to 219 KB of script (650 to 694 KB unpacked), 153 KB of fonts, 44 KB of styles, the first time.
LCP times are this machine's, not visitors': 250 to 670 ms. Layout shift 0 on every page type, loading and scrolling.

| Page | HTML compressed / unpacked | Pictures after scrolling | Largest picture: file → shown |
| --- | --- | --- | --- |
| Home 1440 / 390 | 48 / 273 KB | 1,219 KB (38) / 663 KB | 199 KB, 720×959 → 442×376 |
| Collections index 1440 / 390 | 58 / 378 KB | 1,257 KB (35) / 512 KB | 167 KB; page 23,151 px tall at 390 |
| Taps category | 68 / 748 KB | 200 KB (38) | 17 KB |
| Kore (tile) 1440 | 49 / 272 KB | 357 KB (15) | 137 KB, 1200×855 → 1440×606 |
| Octo X 1440 | 63 / 614 KB | 156 KB (46) | 31 KB |
| Arch (wall panels) 1440 | 51 / 326 KB | 555 KB (17) | 201 KB |
| Smile product 1440 | 43 / 235 KB | 446 KB (5) | 433 KB, 1200×954 → 764×510 |
| Tap product 1440 | 45 / 249 KB | 26 KB (13) | the header logo (BR-17) |
| Not found | 36 / 202 KB | 10 KB | (BR-11) |

The search list in each page: BR-09. Background requests while scrolling: BR-13. Texture pictures are heavy by nature:
4Design Bark's card is 241 KB at 640 px and 670 KB at 1,200 px.

### Fixes of 20 November that still hold

A-03 (two columns from 761 px, measured at 1024), A-04 (multiply on white grounds), A-05 (the action not pinned), A-06
(the compact band), A-19 (underlined kicker links), A-22 (Kover answers 308), A-24 (nothing under 10 px on ten pages), A-28
(optimized logos and showroom photographs on /brands and /showrooms; not on Home's brand line, BR-17), A-30 (no console
warning), D-07 (Home lists the empty category last, opening an enquiry), R-12 (search from the records), R-27 (the saved list
on Contact), R-29 (robots and sitemap by stage), R-40 (the guard). R-36's third point (sticky links covering a focused
cell) did not reproduce with motion reduced.

## The findings

Severity: 6 breaks, 7 risk, 13 tidy. Class: 7 FIX, 10 OWNER, 2 KEEP, 7 LATER. Every finding's evidence, options and
recommendation are in `findings.json`; here each in brief. Sizes: S up to half a day, M one to two days, L more.

| Id | Finding | Severity | Class | Size |
| --- | --- | --- | --- | --- |
| BR-01 | Production build fails today; a content failure on a running server makes every page an error | breaks | LATER (R-17, R-04, R-34) | S + owner's texts |
| BR-02 | Search: nothing visible on no match; 8 of up to 131 shown, «8 αποτελέσματα»; no way to see more | breaks | OWNER | M |
| BR-03 | Search misses word forms, Greek-keyboard codes, Greek/Latin look-alike letters | breaks | OWNER | M |
| BR-04 | Production: Home and categories name brands with nothing published | risk | OWNER (R-20, R-11) | S |
| BR-05 | 8 collection pages scroll sideways on phones when the technical data opens | breaks | OWNER | S |
| BR-06 | 19 Zucchetti accessories reachable only by search | breaks | OWNER | S |
| BR-07 | Brand cards: focus is a 1.09:1 tint; 5 logos missing | breaks | OWNER (+ I-14) | S |
| BR-08 | Download buttons prefetch whole files | risk | FIX | S |
| BR-09 | Search list in every page, about 330 B per record | risk | LATER (16:25 scale note) | L |
| BR-10 | Unpublished photographs served at production; credits text | risk | LATER (R-15) | M |
| BR-11 | Every not-found answer is the full 207 KB page | risk | FIX (+ R-54) | S |
| BR-12 | 1.2 GB per process with pictures; optimizer cache 138 MB | risk | LATER (R-46) | S |
| BR-13 | 100+ background requests per scroll; edge limits | risk | LATER (R-47) | S |
| BR-14 | Error page without frame or phones | tidy | OWNER | S |
| BR-15 | Production empty states: filter wording, «0 showrooms» in the sitemap | tidy | OWNER | S |
| BR-16 | No-script fast empty post: one message, below the fold | tidy | OWNER | S |
| BR-17 | Raw logos on Home; 1,920 px header logo | tidy | FIX | S |
| BR-18 | Descriptions English or repeated, 70 pages without; repeated titles; no Open Graph | tidy | LATER (R-30, R-04) | M |
| BR-19 | Card names h1 → h3 on six page types | tidy | FIX | S |
| BR-20 | TRACE stack traces; PROPFIND 400; lock-outs one apart | tidy | FIX | S |
| BR-21 | Missing `/_next/static` file: HTML without a policy (known since wave 2) | tidy | FIX | S |
| BR-22 | /collections 23,151 px on phones (known) | tidy | OWNER (wave 6 Open) | S |
| BR-23 | Flaminia's two seats without a picture (known) | tidy | LATER (owner's download) | S |
| BR-24 | Pages answer any method; big posts are not read | tidy | KEEP | – |
| BR-25 | The form's wait, hidden notices and honeypot | tidy | KEEP | – |
| BR-26 | An English-page item keeps its English address in the Greek email | tidy | FIX | S |

**BR-01.** Where: the production build; `content/site/settings.json`; `lib/content/sources/load.ts:126`. Evidence:
`logs/build-production.log` (exit 1, «Failed to collect page data for /[locale]/brands/[brand]», `gate-published`). Served
with the site record back in review, /, /en, /contact, /collections, /credits and /sitemap.xml answer 500, and robots.txt
still invites crawlers (`br-prod-p0-home-1440.png`). Fix: the owner's 12 texts, then publish the site record. In code: a
build error that names the file and the step, robots.txt that disallows while the content fails, an uptime check on the
status code. The stage guard also leaves the server up and answering 500, so a check on the port alone passes.

**BR-02.** `br-ctl-search-kouzina-1440.png` (nothing on screen), `br-ctl-search-niptiras-1440.png` (8 picks, the three demo
samples first, names wrapped to 3 to 5 lines). Counts are from the page's own index with the site's folding rule. Fix: a
visible no-results line, the true count, «Δείτε όλα τα αποτελέσματα» leading to a results page grouped by kind.

**BR-03.** Counts as BR-02. «SMILE 100Ε» carries a Greek capital Ε as Zebis's page prints it (the collector noted it), so a
Latin «100E» finds nothing. Fix: fold look-alike capitals, map Greek-layout keys for code-like words, match stems, plus a
short synonyms list the owner can edit (in content, with a source line).

**BR-04.** The lines come from `CATEGORY_BRAND_LINES` (`components/prototype/category-brands.ts`), joined with the served
records' brands. Production evidence: `br-prod-p2-home-tiles-1440.png`, `br-prod-p1-taps-1440.png`.

**BR-05.** `logs/disclose-390-all.log`; `br-wide-antonio-lupi-street-390.png` and the seven others. Product pages are right
(`br-ctl-tech-open-390.png`).

**BR-06.** The 19: ZAF120, ZAF121, ZAF122, ZAF125, ZAF126, ZAF132, ZAF133, ZAF134, ZAF135, ZAF150, ZAF151, ZAD813, ZAD815,
ZAD855, ZAD856, Z95030, Z95340, Z95345, R97778. `br-orphan-zaf150-1440.png`.

**BR-07.** The rule is in the vendored Floor + Bath stylesheet. The fix belongs in the hand-written layer, which may override
it; the vendor file stays untouched. `br-focus-brand-card-on.png` against `-off.png`; `br-brands-index-1440.png`.

**BR-08.** Reproduced on `/products/dave-cabinet-highline` at 390 without a click (`RSC: 1`, `Next-Router-Prefetch: 1`,
9,894,907 bytes). `components/ds/Button/Button.tsx:75`, `components/ds/Downloads/Downloads.tsx:70`.

**BR-09.** `scripts/search-scale.mjs`: 1× 426 entries, 137 KB (21 KB gzip), preparing it 82 ms; 10× 1.4 MB (203 KB), 472 ms;
15× 2.1 MB (304 KB), 735 ms, on this machine's CPU.

**BR-10 to BR-26:** as the table and `findings.json` give them.

## 3. Not verified

- **Firefox, WebKit, Safari on iPhone, Android Chrome on a real phone**: not run (Chrome 153 only). Narrow widths were a
  desktop Chrome window, at device pixel ratio 1; what a phone at ratio 2 or 3 downloads was not measured.
- **Screen readers, 400% zoom, Windows high contrast**: not run. ARIA was checked from the markup and behaviour only.
- **`npm run serve`** (the front proxy, `--tunnel`, a publish switch, a restart during a publish): not run. It needs ports
  beyond my one. The API's publish, reject and revert were not run end to end; only the refusals and a discard were.
- **A real mail server** (TLS, STARTTLS, a refusal, SPF and DKIM): only the repository's fake server on this machine.
- **The form's limits** (5 in 10 minutes per address, the network and site caps): not driven to the limit in a browser.
- **The English site in depth**: all 440 English addresses went through the crawl and the Chrome pass; only three English
  page types went through axe and the Tab walk.
- **Speed in the field**: no throttled run, no Lighthouse; times are local.
- **Search at scale**: computed by copying today's index, not by a ten-times catalogue (lens D does that).
- **Contrast of Home's hero words**: measured on one of its photographs (3.5 to 4.4:1, above the 3:1 large text needs);
  the other photographs not measured.
- **Production stage**: three content states only. The English error page was seen as a screenshot only, and the uptime
  check's behaviour was not tried.

## 4. Choices I made on the owner's behalf

- **Three builds, not one.** The production stage needs a build of its own: R-40's guard refuses a review build, which I
  confirmed. The first production build failed (BR-01), so I made a second. All three ran under the lock. The checkout's
  `.next` now holds the last production-stage build (`SITE_STAGE=production`, `SITE_URL=http://localhost:3413`); its
  `.next/cache` is deleted.
- **One tracked file changed for one build, then restored.** For the second production build, `content/site/settings.json`
  briefly had status `published` and «TRIAL» in place of its placeholders. I restored it with `git checkout --`, checked it
  byte for byte, and confirmed `git status` clean.
- **The production server ran from a scratch folder** that linked to the checkout, with copies of `content/`, so no record
  in the checkout was edited for the three content states. The folder is deleted.
- **Scratch keys and password** came from `npm run agent:keygen -- --site-password` and were deleted afterwards, with the
  scratch API data folder.
- **Each form test came from an address of its own** (`X-Forwarded-For`, which a bare `next start` believes), so the
  per-address limit did not stop the next test.
- **The three sample pages** (Highline, Backwall, Flow) are review-only and leave at launch (wave 6). I counted what they
  show (BR-08, the target size) only where real pages would show the same.

## 5. Questions for the owner

1. **Search (BR-02, BR-03).** A: a page with every match, a visible "no results" line, and forgiving Greek (word forms,
   codes typed in Greek, a short synonyms list you can edit). B: only the visible line and the true count. C: leave it.
   **Recommended: A.**
2. **Brand names on Home's category tiles (BR-04).** A: only brands with a published collection. B: keep your fixed list of
   the brands you carry. C: no brand names on the tiles. **Recommended: A.**
3. **Zucchetti's 19 accessories (BR-06).** A: under «Αξεσουάρ» and on Zucchetti's page. B: as part of Octo X, as its
   catalogue groups them. C: no pages until they have a collection. **Recommended: A.**
4. **Focus on brand cards (BR-07).** A: the same 2px ring as every other control. B: keep the faint tint.
   **Recommended: A.**
5. **Technical data on phones (BR-05).** A: the table scrolls inside its own box, as on product pages. B: leave it.
   **Recommended: A.**
6. **The error page (BR-14).** A: add the logo, the margin, both showrooms' phones and the email. B: leave it.
   **Recommended: A.**
7. **Collections on phones (BR-22).** A: two across, as similar collections now are. B: one across. **Recommended: A.**
8. **Empty states while records are unpublished (BR-15).** A: reword them, and leave empty pages out of the sitemap.
   B: leave them, since records will fill them. **Recommended: A.**
9. **The no-script fast post (BR-16).** A: check the fields first, then the time. B: leave it. **Recommended: A.**
10. **Documents.** All 866 documents in the records are «on request»; none can be downloaded. A: keep it so. B: make the
    makers' PDFs downloadable, after BR-08's fix. **Recommended: B**, once their rights are clear; it is not a finding.

## 6. Found outside my task (left alone)

- The production build warns «Dynamic filesystem access causes tracing of the whole project»
  (`lib/content/sources/files.ts:73`): the whole project, `public/` included, is traced into the server output. This
  matters for the deployment kit (lens D, R-45).
- 4Design's product descriptions read «Techno Veneers» on Greek pages (records: lens B).
- SMILE 100Ε, 120Ε, 140Ε and 170Ε are spelled with a Greek Ε in names and with a Latin E in Zebis's file names and
  catalogue (records: lens B; BR-03 covers the search side).
- The stage guard's comment says the server stops as it starts; it stays up and answers 500 (BR-01).
- `shots/w7/` also holds `cn-*.png` and a `code/` folder, which belong to other lenses.

## 7. For DECISIONS.md

> ### The built site as a visitor meets it: the browser audit (round 17, wave 7, 2026-11-22)
>
> **The request.** The owner asked for a full cleanup of bugs and inconsistencies and whether the site is "workable in real
> life, real web"; wave 7 lists and fixes nothing. Lens C, read-only, at `88210ff`.
>
> **How.** One review build and two production-stage builds, served on port 3413. All 880 addresses (440 per language) by
> HTTP, then in Chrome at 1440 and 390, resized to 320, 761, 1024 and 1920. 66 page types through axe-core 4.13, the Tab
> walk and a cold-cache weight run. Every kind of control by keyboard. The enquiry with and without scripts, read in the fake
> mail server, and 17 crafted posts. The production stage in three content states. The headers, the API and the site
> password from outside.
>
> **Found.** No page error, broken picture, policy violation or sideways overflow on any of the 1,760 loads; no WCAG A/AA
> failure but the known caption links of a sample page; the forms and the API held against every attempt. 26 findings
> (`/home/claude/round17/reports/w7-browser.md`, `findings.json`): the production build fails until the site record's 12
> texts are written (BR-01); the
> search shows nothing on no match, 8 of up to 131 matches, and misses everyday Greek (BR-02, BR-03); at production, Home
> names unpublished brands and unpublished photographs stay reachable (BR-04, BR-10); 8 collection pages slide sideways on
> phones when the technical data opens (BR-05); 19 Zucchetti accessories are reachable only by search (BR-06); brand cards
> lose the focus ring (BR-07); download buttons would prefetch whole files (BR-08); every page carries the search list
> (BR-09).
>
> **Not checked.** Firefox, WebKit, real phones, screen readers, `npm run serve`, a real mail server, a real host.
>
> **Open.** The owner's answers to the questions of the report; the fixes go to the cleanup wave.
