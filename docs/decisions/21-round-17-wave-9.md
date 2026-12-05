## Round 17: the owner's answers after the cleanup, built, wave 9 (2026-11-23)

**The owner's words.** 10:21, after answering all 52 questions on the page "Afoi Deli: after the cleanup": "all answered, continue". His answers are `docs/round-17/owner-answers-after-cleanup.md`. He took the recommended option 51 times. Once he did not: for the whole check on his computer he chose "Chrome only is enough". He wrote no note, so the cloud folder for the second copy of the makers' files was asked in the chat: he named Google Drive, the folder of that name on his Desktop proved to be a code project, and he then chose "I will copy it myself". The copy of `scraping/` (2 GB) is his to make; until then the makers' files exist in one place.

**How it was done.** Five Opus agents, each on its own branch from `d3a79fd`, one commit per answer, test first, merged in this order: search (`b59e27c`), server (`4d20627`), records (`7ded9a2`), catalogue (`06910af`), pages (`0b5b86c`). No merge conflicted. Each track's report, with every commit, check and question, is `docs/round-17/w9-<track>.md`. No agent edited `CLAUDE.md`, which is frozen.

### What a visitor meets

- **Search.**
  - "Open the results page": Enter in the header's field or the menu's, with no pick chosen, opens `/search?q=` with what was typed; a pick chosen with the arrows is still what Enter opens.
  - "Put them under the field": below 1050px the menu's picks and its no-results line stand under the field, by one rule and no new value.
  - "Show the word «Brand» alone": a brand among the picks shows «Brand» as its line; its summary still finds it.
  - "Yes: the finish names the makers print, and each product's category": a product is also found by its record's documented finishes and by its category's label, in both languages, through the matching the search already has. «χρώμιο» finds 8 where it found none, «καλοριφέρ» 13 where it found 8, "chrome" 53 where it found none. The Greek list grew from 110,944 to 139,418 bytes (15,911 to 18,477 gzipped). Some single words now find too many to be useful alone ("black" 162 of 374 products): a question for him, below.
  - Kept by his word: the results page's cards ("Keep the cards, as built"), the 13 synonym groups, paging decided before about 100 collections.
- **Product pages' technical tables on a phone** ("Fix it the same way"): the pinned column takes the collection page's bound. On the 26 product pages with a technical table no value showed on a phone; the first value now shows whole at every width, in both languages; 1440px is unchanged.
- **The form's notice when the site was updated while it was open** ("A notice of its own, as worded"): the title of an enquiry not sent, then his sentence, in Greek and in English; the message typed is kept. Checked by a spec and once with a page held open across a rebuild.
- **Figures and units stay on one line in every record** ("Join them when the page is drawn, for every record"): one definition, `joinUnits` in `lib/format.ts`, used by the digest and by the content layer when a page is drawn; stored values do not change. Of 161,038 resolved strings 792 differ, each by one space made non-breaking.
- **Home's tiles** name the brands of the products that belong to no collection too ("Name those brands too"): «Αξεσουάρ» reads «Zucchetti · Decor Walther».
- **The round 12 category photographs are cleared on his statement** ("Clear them on my statement that the brands permit it, as for the makers' photographs", 2026-11-23): `components/prototype/category-credits.json` records it for the six photographs, and the fetch script writes the same. At the production stage a category with no collection shows its photograph and credit, and `/credits` says the makers' photographs are shown with their permission.
- **Brand pages.** A collection's card shows the Collections page's short counts ("The same short counts as on the Collections page": DIN reads «8 χρώματα» in place of eight lines), and the products link is named for what it opens ("Name the link for what it opens"): the collection's name, the category's name, or «Όλες οι συλλογές».
- **Zucchetti's logo** ("Take the mark its own page draws, as was done for Cielo and Tubes"): its English home page was read once with the page reader, basic proxy, its robots.txt allowing every path; the header's mark is placed byte for byte as `public/brands/zucchetti.svg`. Treemme's logo he sends; Nicolazzi's and Original Parquet's dark versions he asks the makers for.
- **Florim's cells** ("Show blank cells as empty, give the 9 mm values a column per surface, and ask Florim about «140 N/mm3»"), read on the rendered sheets: eight cells whose page prints no such row are shown empty; SensiTerre's 9 mm page has one column per surface (MATTE, CANNETÉ, GRIP), a value printed across them standing in each; the 20 mm deep abrasion stays unknown, a named question for Florim (no message is sent: he asked for no emails to the makers for now).
- **Greek words.** 4Design's substrates and finish types ("Greek words here too") and Street's configurations ("Greek words through the same list, as in the technical tables") read in Greek on Greek pages through the site's word list, each word with its proof in the maker's bilingual sheets; codes and figures as printed; the English pages and `collected.json` unchanged.
- **SMILE 120** stays on the site without its lacquer code ("Keep the product on the site without the code"); its record says why, in his words.
- **Kept as they are by his word:** wide tables on a laptop, the form's option «Ραντεβού showroom», the empty Collections page's two lines, the tile's photograph, Zucchetti's sections, the four installation parts, Faces & Figures outside «Διακοσμητικά», App's bidet row, the seats' galleries, «βάθος» in full, the new words "As written".

### No visitor sees

- **Scavolini's mark** is a fact of its record ("Move it into the brand's record"): `logo: { onInk: false }`; Home's band reads every brand's mark through the content layer and names no brand in code. Home's HTML is the same before and after, in both languages, at both stages.
- **The product sheet's configurator slot is gone** ("Remove it; a future configurator brings its own"): the 748 product addresses have identical HTML after it. The collection page's slot stays.
- **`npm run content:check` refuses a placeholder record** ("Yes"), by one rule in `lib/content/integrity/placeholder-records.ts` that the agent API and the seed test also read.
- **The publishing API's two faults** ("Fix both: write past the cap and retry, and name the missing file"): a full audit log that cannot be renamed takes the line past its size and the rename is tried again at the next line; when putting files back stops at a file the backup has lost, the note names that file and says what can still be put back.
- **The browser tests run in the Chromium projects** ("Chrome only is enough"): `npm run e2e`, and so `npm run check`, runs `chromium` and `controls`; `npm run e2e:all` adds Firefox and WebKit for whoever has them, outside the gate. Their servers ignore the site password and the agent keys of `.env.local` ("The tests ignore the password, as the site check does").
- **The downloader** refuses a new file whose first bytes are not the format its name says ("Yes"); all 1,109 files already downloaded pass. Its own test is `npm run test:fetch`, outside the gate ("A separate command, run when the downloader changes").
- **Kept as built by his word:** the health address without the password, npm's warning for a wrong Node.js, the email's «Σελίδα» line, the audit log's 32 files, sideways photographs refused, 30 checks a minute, the coverage bars, the sitemap without the old Octo X address.

### Not built

- **The opening photographs up to 2,400 px** ("Let the site serve them up to 2,400 px wide"): the image optimizer keeps one list of widths for every image, so serving 2,400 px for the openers through it would change 2,294 of 3,572 `srcset`s on 150 pages measured. The agent stopped, as told; the choice is put to him below.

### What still stops publication

13 problems, down from 26: Florim's 20 mm cell on SensiTerre (Florim), Glam Luxe's 6 mm staining cell (his decision, below), eight flagged records (Cielo Itaca 347; Decor Walther Brownie AWB; Inda Testadura's Creta, Kona, Panarea 45 and Panarea 50; Treemme RWIT 2C03 CC 50; Zucchetti ZOX379), and his texts for the two showrooms and the site's footer and help lines.

### `CLAUDE.md` lines this wave made untrue

The file is frozen and was not edited. Three lines wait for his instruction:
- its first paragraph, "the category, Home and showroom photographs outside the records are still review material": the six category photographs are cleared on his statement of 2026-11-23; the Home and showroom photographs still are review material;
- section 3, the results page, "its look is still the owner's to confirm": he confirmed it ("Keep the cards, as built");
- section 8, "`e2e` (Playwright on Chromium, Firefox and WebKit against the build)": `e2e` runs the Chromium projects; `e2e:all` adds the other two, outside the gate. The section names neither `e2e:all` nor `test:fetch`.

### Checked

On the merged tree (`6fba915`), every step of `npm run check` in its order: `npm audit` finds nothing; lint; type check; the unit suite with coverage (413 files, 5,544 tests, every folder's threshold met; the server-side code measures 93.2% of statements, 88.17% of branches, 94.68% of functions and 94.42% of lines); `content:check` (430 files, no problems); `ds:verify`; the build; the browser tests in the Chromium projects (544 passed, 2 skipped, 2 failed); `verify` (4 of 4: 846 record pages in both languages, 38,556 links on 900 pages, 1,642 source files, 3,382 spec values). The two failures were tests in `english.spec.ts` that still expected Enter with no pick chosen to open the first pick; they now choose it with the arrow first, as his answer has it (`38b1556`), and the English and search specs pass whole (68 of 68). The downloader's own test passes (27 tests).

All 19 complete collection folders were digested again on the merged tree: no record changed. By the orchestrator in Chrome, on the merged build: Enter opening the results page from the menu's field at 390px in Greek and English and from the header's at 1440px; the menu's picks under the field with «Brand» alone on brand picks; the Brands page with Zucchetti's logo; Mutina's brand page; Home's «Αξεσουάρ» line; a Nostromo product's technical table at 390px (the agent's screenshot). Each agent's own checks and before-and-after proofs are in its report.

### Not checked

Firefox and WebKit (by his word the gate is Chromium only; a manual pass in other browsers before launch stays on the launch list, R-37); real phones and screen readers; a native reader of the new Greek words; the production stage in a browser beyond the agents' scratch builds; Windows for the audit log's held file and for `npm run test:fetch`, which calls `python3`; the downloader against real hosts; a real mail server.

### Open after wave 9

- **For the owner** (each with the agent's recommendation in its report):
  - the openers: the optimizer's list for every image, the openers alone listing their stored file at its own width (recommended), or 1,920 px kept;
  - single finish words that find a quarter to half of the products: name and line matches first, then finish-only matches (recommended);
  - Greek words for finishes printed in English (χρώμιο/chrome, χρυσό/gold) as pairs in his synonyms list, which needs the synonyms check to read finish names first;
  - Glam Luxe's 6 mm staining, printed per surface: three 6 mm columns as on SensiTerre (recommended);
  - SensiTerre's three 8,5 mm values collected with a decimal point where the sheet prints a comma: corrected through the sidecar (recommended; his rule is figures as printed);
  - the new Greek words of 4Design and Street, for his eye;
  - Zucchetti's section links repeating their heading; `/credits` listing all six photographs at every stage; the measures the site writes itself («6 / 9 / 20 mm», the Octo X configurator's «1200 mm») joined by the same function;
  - a no-script form after an update, which shows Next.js's plain answer (keep, recommended);
  - `npm run test:fetch` finding Python on Windows; the browser tests ignoring the mail settings too; a download target with another extension refused before any request (as built);
  - the three `CLAUDE.md` lines above.
- **From him:** the copy of `scraping/` to his Drive; Treemme's logo; dark versions of Nicolazzi's and Original Parquet's; Beat's 16 files; Antonio Lupi's photographs; the page "Afoi Deli owner inputs"; who hosts afoideli.gr and whether it runs Node.js.
- **Maker questions, none sent:** Florim (SensiTerre 20 mm: «140 N/mm3» or 140 mm3; the brick's size), Ceramica Cielo (Itaca 347), Decor Walther (Brownie AWB), Inda (four models with Testadura), Treemme (RWIT 2C03 CC 50 or CC 01), Zucchetti (ZOX379), Zebis (SMILE 120's lacquer), Kronos, Mutina, Original Parquet, 4Design.
- **The launch list** (`docs/round-17/launch-list.md`) is brought up to date: of its 113 items, 56 are done, 8 replaced and 49 open, 27 of which block launch (9 inputs of his, 12 to build, 6 of hosting). Settled here: `npm run check` passes, by his "Chrome only is enough", and the category photographs outside the records.
- **Found and left:** putting a file back does not check the backup copy's digest, though recovery and revert do (`lib/agent-api/apply.ts`); Tubes's shelves are filed under radiators; the language switch drops the search's query; SensiTerre's card counts 16 colour-and-surface options where its summary says six colours; `SITE_PLAN.md` 4.1 still names three engines.

