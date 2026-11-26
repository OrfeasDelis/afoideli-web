# Wave 8, Downloads: the downloader's redirects (CD-11) and the five missing logos (BR-07)

Branch `round-17/w8-downloads` in `/home/claude/wt/audit`, from `c7015f2`. Two commits. My port 3420 served only a short loopback TLS check of the downloader; nothing is left running.

## 1. What I did

| Finding or decision | Commit | Settled? |
| --- | --- | --- |
| CD-11: the downloader follows a redirect to any address | `4edfe60` fix: the downloader follows a redirect only on the line's own site, or to a site the line names whose robots.txt allows the new address, and logs where each file came from (CD-11) | Yes, for the redirect and the log. The finding's third part, a check of a file's leading bytes against its extension, is not done: the brief says "keep every other behaviour", and that check would refuse files saved today (question 5). |
| BR-07, his answer "Fetch the five logos from the makers' sites with the downloader" (I-14) | `4044add` chore: the download list for the five missing logos (BR-07) | Partly. One maker has lines: Ceràmica Ferrés, two candidate files. The other four have no file that may be fetched: Zucchetti and Treemme have no fetchable file at all, and Nicolazzi and Original Parquet serve only light-on-dark artwork, which is already on disk. The owner sends those (questions 1 to 4). |
| Check that `manifest-w6-structure.jsonl` still stands | none needed | Yes. All nine lines still stand (section 2). |

### CD-11 (`4edfe60`)

- **Before:** `fetch.py` checked https and robots.txt on the listed address only, then let urllib follow any redirect.
- **Redirect rules:** a redirect is followed only on the line's own origin (https, the same host and port), or to an origin the line names in a new optional field, `redirect_to`. The field takes one origin or a list, such as `"redirect_to": ["https://cdn.example.com"]`. In both cases the new address must also be allowed by that origin's robots.txt.
- **Refusals:** any other redirect refuses the line, and the new address is never requested. Each step of a chain is checked. A malformed `redirect_to` (a path, a query, no scheme, a scheme other than http or https, not a string) fails its line before any request.
- **Plain http:** it is reachable only as the brief words it: the line names the http origin and its robots.txt allows the address.
- **Log:** `results.jsonl` gains `final`, the address the file was read from. It is null when no answer came.
- **Unchanged:** https only for the listed address, targets only under `scraping/`, never overwriting, robots.txt with 401 and 403 read as closed, the 1.5 s wait per host, the content types, the 40 MB limit, and one bad line never stopping the run. No line in the seven manifests has `redirect_to`.
- **Test:** `scraping/_fetch/test_fetch.py` is the downloader's first test; nothing tested `fetch.py` before. It uses the standard library only and needs no network: urllib's HTTP and HTTPS handlers are replaced by a table of answers, and files go to a temporary folder. It has 20 tests. Run it with `python scraping/_fetch/test_fetch.py`.

### The five logos (`4044add`)

`scraping/_fetch/manifest-w8-logos.jsonl` has 2 lines, in the form of the existing logo lines (`url`, `to`, `page`, `what`).

| Maker | url | to |
| --- | --- | --- |
| Ceràmica Ferrés | https://ceramicaferres.com/wp-content/uploads/2020/08/ico-logo.svg | scraping/_logos/ceramica-ferres-ico-logo.svg |
| Ceràmica Ferrés | https://ceramicaferres.com/wp-content/uploads/2020/08/ico-logo-1.svg | scraping/_logos/ceramica-ferres-ico-logo-1.svg |

Both are **candidates**. Each line's `what` gives the header mark's fingerprint, so whoever views the files keeps the one that matches it and discards the rest.

Per maker: the page read, the element, robots.txt, and why there is or is not a line. Every page was read with Firecrawl on 2026-11-22, live (`maxAge` 0), on the basic proxy and never stealth. Each robots.txt was read before the pages, and every page read is allowed by it. No robots.txt names an AI agent.

- **Zucchetti: no line; no file.**
  - Pages: https://www.zucchettidesign.it/en and https://www.zucchettidesign.it/en/press.
  - Element: the header link `<a href="https://www.zucchettidesign.it/en" aria-label="Zucchetti">` holds an inline `<svg viewBox="0 0 558 83" aria-label="Zucchetti">`. It is one path, with no fill of its own, on a light page (Firecrawl branding: light, text #000000).
  - No `<img>` in the header or footer, no og:image and no favicon names a logo file. I did not read the page's JSON-LD: the format I asked for leaves scripts out.
  - The press page offers press-office contacts only; its body did not render («An error occurred», reCAPTCHA), and its links list no files.
  - robots.txt (nuxt-robots): `User-agent: *`, `Allow: *`, `Allow: /en*`, `Allow: /us*`, `Disallow:`. Nothing is closed.
- **Treemme: no line; the site forbids it.**
  - Page: https://www.rubinetterie3m.it/en.
  - Element: `<a href="https://www.rubinetterie3m.it/en" class="navbar-brand"><img src="https://cdn.rubinetterie3m.it/image/logo.png" alt="logo"></a>`. The favicon is also on that host.
  - robots.txt of www.rubinetterie3m.it closes `/*/download-wishlist`, `/api/*`, `/storage/reclami/` and `/storage/lavora_con_noi/`.
  - robots.txt of **cdn.rubinetterie3m.it**, the file host, answers **403 AccessDenied** today, as on 2026-11-20. `fetch.py` reads that as closed, by the standing rule (`DECISIONS.md`: "Treemme's logo come from Treemme or not at all").
  - The old line in `manifest-images.jsonl` stays and will be refused again.
- **Nicolazzi: no new line; the site serves only light-on-dark artwork.**
  - Pages: https://www.nicolazzi.it/en/ and https://www.nicolazzi.it/en/downloads/.
  - Elements: the site-logo widget `<a href="https://www.nicolazzi.it/en/"><img width="234" height="120" src=".../2022/04/logo-2.png" class="attachment-full size-full wp-image-346" alt="">`, and an image widget `<img src=".../2022/04/logo-ok.png" title="logo-ok" alt="logo-ok">`. The page is dark (Firecrawl branding: background #000000).
  - Both files are already on disk (`scraping/_logos/nicolazzi.png`, `nicolazzi-footer.png`). I viewed them: orange «NICOLAZZI» with white «OFFICINA» and «DAL 1960».
  - The downloads area holds six catalogue PDFs and their covers, and no logo.
  - robots.txt closes WooCommerce's three upload folders, add-to-cart addresses and `/wp-admin/`. A second `User-agent: *` group closes `/imunify-bot-check`. The uploads are open.
- **Original Parquet: no new line; the site serves only light-on-dark artwork.**
  - Page: https://originalparquet.com/.
  - Element: `<header id="branding" class="site-header transparent ... dark ...">` holds `<div class="site-logo image-logo logo-trans"><a href="https://originalparquet.com/" class="tb-image-logo"><img src=".../2026/01/logo.png" alt="Original Parquet - official site" width="220" height="33">`. The footer has no logo, only a certification mark.
  - The same file is the only logo in all ten pages saved in wave 5 (`scraping/ORIGINAL-PARQUET/IMPREGNATI/raw/`). It is on disk (`scraping/_logos/original-parquet.png`). I viewed it: a white wordmark with a coloured emblem.
  - robots.txt (Yoast): `User-agent: *`, `Disallow:`. Nothing is closed.
- **Ceràmica Ferrés: 2 candidate lines.**
  - Page: https://ceramicaferres.com/.
  - Element: `<strong class="logo"><a href="https://ceramicaferres.com/">` holds an inline `<svg id="Logotipo" viewBox="0 0 176.11 52.459" class="lazyload svg-html replaced-svg">`: two groups, 20 paths (`Контур_95` to `Контур_114`), fill #903d00, on a light page.
  - The class «replaced-svg» shows a script put the drawing in place of an `<img>` file whose address the page no longer shows.
  - The site's media library (https://ceramicaferres.com/wp-json/wp/v2/media?search=logo, read once) lists two uploads titled «ico-logo»: id 125 (2020-08-19) and id 964 (2020-08-28). It also lists `logoceramicala_bisbal-477.png`, which confirms that wave 3's footer candidate was another maker's mark.
  - robots.txt (Yoast): `User-agent: *`, `Disallow:`. Nothing is closed.

### `manifest-w6-structure.jsonl` (Flaminia's two seats, nine files): still stands

- **robots.txt** of www.ceramicaflaminia.it, read again: it still closes only `/wp-content/uploads/wc-logs/`, `woocommerce_transient_files/`, `woocommerce_uploads/`, add-to-cart addresses and `/wp-admin/`. The nine addresses are under `/wp-content/uploads/2021/`.
- **QKCW07's page** (`.../copriwater-en/quick-app-2/`) still names `LK-QKCW07_imm-prod-2.png` as its og:image (2667×2667). It still links `AP119G_QKCW07_..._ph.jpg`, `QK116_..._QKCW07_..._ph.jpg` and `QKCW07_en.pdf`.
- **QKCW09's page** (`.../quick-app-slim/`) does the same for `LK-QKCW09_imm-prod-3.png`, `AP118G_QKCW09_AP218_X14070_ph.jpg`, `QK117G_QKCW09_..._ph.jpg` and `QKCW09_en.pdf`.
- **AP118's page** (`.../app-wallhung/`) still shows `AP118-QKCW07_ph`, as its 600×800 derivative.
- The nine targets are not on disk yet. No address or target appears twice across the seven manifests. Both seat records name the manifest as the source of their pictures.

## 2. How I checked it

- **Tests first.**
  - Before the fix, `python3 -I scraping/_fetch/test_fetch.py -v` on the old `fetch.py`: 10 of the 11 redirect tests failed (6 failures, 3 `KeyError: 'final'`, 1 test whose 6 `redirect_to` subtests raised no error). The 9 tests of existing behaviour passed.
  - One redirect test passed before the fix: plain http named and allowed is followed. It passed only because the old code followed every redirect.
  - **Correction:** `4edfe60`'s message says the 11 redirect tests fail before the fix; 10 do. I did not rewrite history.
  - After the fix: 20 of 20 pass, in 0.085 s.
- **Coverage:** with the standard library's `trace`, the tests run 128 of `fetch.py`'s 134 lines (96%). Not run: a robots.txt fetch failing with something other than an HTTP error, the empty-manifest message, the blank-line skip, and the `__main__` guard.
- **Real sockets:** the audit's case, run on loopback TLS (a throwaway CA in `/tmp`, one server on 127.0.0.1:3420 answering as two sites by host name), with five lines.
  - The old `fetch.py` saved all five, including the SVG with a script written as `1-offsite.jpg`, and never read the second site's robots.txt.
  - The new one refused three lines (another site not named; a named site whose robots.txt closes the path; another site not named) and saved two (same origin; named site, robots.txt open), each with `final` logged.
  - The server log shows the forbidden address was never requested.
- **Every existing line still accepted:** all 1,136 lines of the seven manifests pass the new checks offline (https, target under `scraping/`, `redirect_to` well formed), and none is listed twice. Both new lines pass too.
- **The gate, before the last commit,** each under `flock -w 3000 /tmp/r17-heavy.lock`: lint passed; typecheck passed; content:check passed (429 files, no problems); build passed; verify passed all four checks (898 pages served, 846 record pages in two languages, 38,374 internal links). The whole unit suite: 332 files, 4,893 passed, 8 skipped, **3 failed**, in 1,093 s, with eight agents on the machine. All three failures are «Test timed out in 5000ms», in files my change does not touch: `tests/agent-api/media.test.ts`, `tests/prototype/catalogue-records.test.tsx` and `tests/prototype/sample-pages.test.tsx`. Run again alone under the lock, the three files pass (57 tests, 14 s). This is the slow-test problem of CD-13, the Gate track's. `.next/cache` deleted afterwards.
- **Pages read:** 18 Firecrawl reads, listed in section 1: six robots.txt files for the five makers, the five makers' pages, Zucchetti's press page, Nicolazzi's downloads area, Ferrés's media library, and Flaminia's robots.txt and three product pages. Two more were denied (section 3).

## 3. Not verified

- **Denied, not retried:** two reads were refused by the permission system ("Unauthorized Access"): the media libraries of Nicolazzi (`https://www.nicolazzi.it/wp-json/wp/v2/media?search=logo...`) and Original Parquet (`https://originalparquet.com/wp-json/wp/v2/media?search=logo...`). I did not retry them or reach them another way. So whether either site holds an unpublished dark logo upload is not known.
- **JSON-LD not read:** for the five home pages I read the header and footer markup, the page metadata and Firecrawl's branding. Firecrawl's cleaned HTML leaves scripts out, so a JSON-LD «logo» field, if a page has one, was not seen.
- **Ferrés's lines come from the same kind of read.** Ferrés's media-library read was allowed, and the Ferrés addresses come from it. The project has done this before (Original Parquet's media record in wave 5, Zebis's in wave 5). If the orchestrator does not want addresses from a media library, drop both lines; the Ferrés answer then joins question 3.
- **The Ferrés files:** not seen. Whether either one is the header's mark is proven only on viewing.
- **Real hosts:** `fetch.py` has not been run against the makers' sites (the shell has no network). Whether any listed address redirects is unknown until the owner's run. A line that now redirects off its origin is refused with the address in its log line. A collector then adds `redirect_to` after reading that host's robots.txt. Files already on disk are "kept" before any request, so past downloads are not affected.
- **Windows:** not run on the owner's computer or his Python version. Standard library only, with no syntax newer than Python 3.8.
- **No gate step:** the Python test is not a step of `npm run check` (question 6).
- **No browser suites:** no page changed, so the Chrome suite was not run; Firefox and WebKit were not run either.

## 4. Choices I made on the owner's behalf

- **`redirect_to`** is "the entry says so": one origin or a list. It names only origins, never a path, so a collector cannot open a whole other site by accident and must read that site's robots.txt first.
- **Redirects on the same site are checked against robots.txt too.** The brief named other hosts and plain http, but his rule "nothing robots.txt disallows" covers every address. A same-site redirect into a closed path is now refused.
- **Plain http is allowed only as the brief words it** (named, and allowed by robots.txt). I recommend collectors never name an http origin: his collecting rule says https only.
- **`final` in `results.jsonl`**, the finding's second part: the log could not show where a file came from.
- **Left out:** the finding's leading-bytes check (question 5), and a separate wait for a redirect's new host (the listed host's 1.5 s wait already spaces each line).
- **The test sits beside `fetch.py`**, standard library only, so it runs where the downloader runs.
- **Ferrés's two files are listed as candidates** with a fingerprint, not as proven logos. The targets are ASCII names beside wave 3's files and replace nothing. The site's slug is «ceràmica-ferrés», so the file placed in `public/brands/` must be named for that slug (`lib/brand-logos.ts`).
- **No line for Treemme:** `fetch.py` would refuse it under the standing 403 rule.

## 5. Questions for the owner

1. **Nicolazzi and Original Parquet serve only light-on-dark logos** (white lettering), already downloaded.
   - (A) Ask each maker for a dark-on-light file, SVG if they have one, and send it.
   - (B) Allow those files on the light Brands page, darkened by the site. This recolours a maker's mark, against wave 3's rule "the dark-on-light artwork the maker serves".
   - (C) Leave their cards as they are.
   - **Recommendation: A.**
2. **Treemme's logo is only on a host whose robots.txt answers 403.**
   - (A) Send the file from Treemme.
   - (B) Rule that a robots.txt answering 401 or 403 means no rules (RFC 9309 reads it so). The existing line and Aurelia's 12 photographs are then fetched on the next run.
   - (C) Take the «RUBINETTERIE treemme» lockup from the Aurelia data sheets already on disk.
   - **Recommendation: A.** The standing decision is "from Treemme or not at all".
3. **Zucchetti has no logo file on its site.**
   - (A) Send the file from Zucchetti.
   - (B) Save the English home page and take the header's inline `<svg viewBox="0 0 558 83" aria-label="Zucchetti">` whole, as wave 3 did for Ceramica Cielo and Tubes. It has no fill of its own, so it draws black.
   - **Recommendation: B.** It is the maker's own artwork as served, and the precedent exists. A is better if he prefers a file from the maker.
4. **If neither Ferrés candidate matches the header's mark:**
   - (A) Send the file from Ferrés.
   - (B) Take the header's inline `<svg id="Logotipo">` from a saved page, fill #903d00 as served.
   - **Recommendation: B.**
5. **CD-11's leading-bytes check:**
   - (A) Refuse a file whose first bytes are not the format its target names (PNG, JPEG, WebP, SVG, PDF). This affects only new lines, since files on disk are kept before any request.
   - (B) Leave it out.
   - **Recommendation: A**, in its own commit, with a test.
6. **Running the downloader's test:**
   - (A) A Vitest file that runs `python3 scraping/_fetch/test_fetch.py`. Python then becomes a requirement of `npm run check`.
   - (B) A separate `npm run test:fetch`, run whenever `fetch.py` changes.
   - (C) Leave it manual.
   - **Recommendation: B.** `package.json`'s scripts belong to the Gate track this wave.

## 6. Found outside my task

- **`fetch.py`'s `main()` logs the wrong line after a bad one.** When a line is not valid JSON, the log names the previous line's `url` and `to`: the fallback `locals().get("entry")` keeps the last good entry. Not CD-11; left alone.
- **Python's robots.txt parser uses only the first `User-agent: *` group.** Nicolazzi's and Flaminia's robots.txt each have two. For Nicolazzi the downloader does not see the second group's `/imunify-bot-check`; no listed file is there.
- **The old Treemme lines will be refused again.** `manifest-images.jsonl`'s 13 Treemme lines (the logo and Aurelia's 12) are refused on every run: noise in the log.
- **Ferrés's name in a file name.** «Ceràmica Ferrés»'s slug carries accents, so its file in `public/brands/` needs a non-ASCII name, or `lib/brand-logos.ts` needs a mapping. This is for whoever places the logos.

## 7. For `DECISIONS.md`

### Downloads: the downloader's redirects, and the five logos (wave 8)

The owner's answers of 2026-11-22: "Fetch the five logos from the makers' sites with the downloader" (BR-07), and "Yes, run the downloader" for the Flaminia seats' nine files.

- `4edfe60` **The downloader follows a redirect only where the line allows it (CD-11).** `fetch.py` had checked https and robots.txt on the listed address and followed any redirect, so a maker's address could send it to plain http or another site, past that site's robots.txt. A redirect is now followed on the line's own origin, or to an origin the line names in `redirect_to`, and only where that origin's robots.txt allows the new address. Any other redirect refuses the line before the new address is asked for. `results.jsonl` names the address each file came from (`final`). Its first test, `scraping/_fetch/test_fetch.py` (20 tests, no network), failed on the old code and passes; the audit's case replayed on local TLS servers is refused. All 1,136 lines on the download lists still pass. Not done: the check of a file's first bytes against its extension (a question).
- `4044add` **The five logos.** `scraping/_fetch/manifest-w8-logos.jsonl` lists two candidate files for Ceràmica Ferrés, whose header draws its mark inline in place of an `<img>`. The site's media library names two «ico-logo» SVGs; the one whose `<svg id="Logotipo" viewBox="0 0 176.11 52.459">` matches the header's is kept on viewing. The other four makers have no file that may be fetched. Zucchetti draws its mark inline only. Treemme's file host answers robots.txt with 403, which the downloader reads as closed. Nicolazzi and Original Parquet serve only white-lettered artwork, already downloaded. Their media libraries could not be read: the permission system refused it.
- **Flaminia's nine files still stand.** robots.txt, the two seat pages and AP118's page were read again, and every address is still there and open. The orchestrator runs the downloader on the owner's computer after the merge.

**Open.** Dark-on-light files from Nicolazzi and Original Parquet, and Treemme's logo, from the makers through the owner. Zucchetti's mark from its page or from Zucchetti. The leading-bytes check. Whether `npm run check` runs the downloader's test.
