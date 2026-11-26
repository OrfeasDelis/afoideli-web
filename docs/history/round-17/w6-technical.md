# Round 17, wave 6 · Technical: Greek words in technical tables, the null norm, Emisferi's and Matheria's leftovers

Branch `round-17/w6-technical` in `/home/claude/afoideli-web`, four commits on `0dcab98`, nothing pushed, working tree
clean (the owner's untracked `product-pages-drafts/` and `scraping/KRONOS/_scripts/` untouched). Commits by plain
`git commit` (the owner's identity), no attribution lines. Servers on 3200 and 3201 stopped by PID after matching
`/proc/<pid>/cwd`; the temporary base worktree `/home/claude/wt/w6-technical-base` (detached at `0dcab98`, for before
shots only) is removed and pruned. Scripts, crawls and logs: `/home/claude/round17/tools-w6-technical/`. Screenshots:
`/home/claude/round17/shots/w6/technical/` (56 files and `views.json`).

## 1. What I did

| Commit | Item | What |
|---|---|---|
| `784aebf` | 1 | Greek for the words of technical values and column headings, through one glossary the digest applies |
| `c92eda1` | 2 | A row that prints no norm is stored `""` and passes the publishing gate; a norm no one has read stays `null` |
| `6f243c4` | 3 | Emisferi: blank required values, the profiles beside the adhesive, a Greek size note, no fact repeating the colours |
| `9b99a68` | 4 | Matheria opens on its name with no hero; its still, captioned «83.10 KOREN», stays in its section and on its card |

### Item 1 · Greek for the words (owner's answer: "Add Greek for the words; figures and names stay as printed")
- **Schema, opt-in.** `TechTable.columns` is now `Text` (a plain string, or `{el, en}`). Every heading without a glossary
  word stays a plain string, so Glam Luxe, SensiTerre, Street and Nostromo are byte-for-byte unchanged.
- **One glossary, applied by the digest:** `scripts/lib/digest/technical-glossary.ts`. Each entry lists the forms
  as printed, the Greek, and where it is printed (the proof of meaning).
  - The digest applies it to every column heading, and to every value the sidecar's glossary does not give whole (the
    sidecars' existing exact Greek wins).
  - A form is replaced only as a whole word, in its printed capitals («Matt» does not touch «Matte»), and every other
    character is kept.
  - Tests prove that removing the glossary's forms and their Greek leaves the printed text and the Greek identical.
- **Resolver.** Each page shows its own language; the English page shows the printed text.
- **Records.** `collected.json` is untouched. The digest adds one sentence to `unknown`, listing each translated word
  and its Greek. DIN, Emisferi, Faces & Figures, Matheria and Pierre Vive changed; the others have no such word.

**Every word put in Greek (for the owner to check):**

| Printed | Greek | Where printed | Records |
|---|---|---|---|
| «Value required» (column heading) | «Απαιτούμενη τιμή» | Mutina sheets «VALUE REQUIRED / VALORE PRESCRITTO»; Euval sheets «Norm required values» | DIN, Emisferi, Faces & Figures, Matheria |
| «and» | «και» | DIN catalogue p. 88, slip resistance | DIN |
| «Matt», «matt» | «ματ» | DIN p. 88 (F&F's record already gave «R11 Matt» as «R11 ματ») | DIN |
| «su rete / on net» | «σε πλέγμα» | DIN p. 88; the same page's packing table prints «net 30,2·30,2 cm (7,4·7,4 cm)» | DIN |
| «asciutto/dry» | «στεγνό» | DIN p. 88, BS 7976-2 | DIN |
| «bagnato/wet» | «υγρό» | DIN p. 88, BS 7976-2 | DIN |
| «GRUPPO» | «ομάδα» | Pierre Vive catalogue PDF p. 69, «UNI EN 14411 G - GRUPPO BIA» | Pierre Vive |

**Resulting Greek cells:**
- DIN, DIN 51130-04: «R10 15x15 και 7,4x15 – ματ; R11 30,2x30,2 σε πλέγμα – ματ»
- DIN, DIN 51097: «B 15x15 και 7,4x15 – ματ; C 30,2x30,2 σε πλέγμα – ματ»
- DIN, DCOF: «> 0,77 ματ»
- DIN, BS 7976-2: «53 στεγνό - ματ; 38 υγρό - ματ»
- Pierre Vive, compliance row: «UNI EN 14411 G - ομάδα BIA»

**Left as printed: meaning not certain, or not a word.**
- «Sp» in «Sp> 7,5 min 1100» (DIN, F&F). Probably Italian «spessore»; Mutina never prints it in full.
- «min» in «min B» and «… min 1100». An abbreviation used in international notation.
- «PTV» (pendulum test value) and «slider 96» (the pendulum's test slider; SensiTerre, F&F). Treated as names.
- «prof.» in Street's article designations, «STREET2040/STREET1040 prof. 40 + …» (technical column headings).
  - It means depth: the sheet's plans draw the tops 40 and 47 deep, pages 1, 2 and 45.
  - The configurations table (not mine) prints the same designations, so translating them in one table only would make
    the page disagree with itself.
  - Question 1 below.
- Labels are untouched («Red List Building Materials», «Εκκρεμές (English pendulum)»). So are norms («METODO BCRA»),
  classes, units and codes.

### Item 2 · The null norm and the publishing gate. Decision: an explicit "prints none"
- **Three states, as a value cell already has:**
  - as printed;
  - `""` where the source prints none: a row named by its norm, a declaration, a footnote, a table with no norm column.
    It shows no norm and passes the gate;
  - `null` where the source prints a norm no one has read into the record. It reads «[PLACEHOLDER]» in review and the
    gate refuses it.
  - The schema now refuses a blank-space norm.
- **Gate (`gates.ts`).** The logic is unchanged: it already accepts `""`. A null norm now gets its own message, which
  names the fix (`""` where the source prints none).
- **Digest.**
  - A row `collected.json` prints without a norm, or names by its norm, gets `""`.
  - The new sidecar field `technical.unreadNorms` (label, optional rows, note) keeps a norm `null`. The digest refuses
    an entry that matches no row, names a row by its norm, or names a group whose norm is printed.
- **Glam Luxe names its three unread norms:** surface quality, bending strength, deep abrasion. Pages 1 and 2 of its
  sheet, seen rendered, print ISO 10545-2, -4 and -6 beside them; the record's own `unknown` already said they were
  unknown.
- **Importer.** `map-record.ts` writes `""` for a scraped row with no norm. Nostromo's 26 product tables are set to the
  importer's mapping. The importer cannot run in full here: the photographs are missing, and hand-set fields would be
  lost. A new test holds all 26 tables equal to the mapping.
- **Changed:** exactly 60 norms, `null` to `""` (34 collection rows, 26 Nostromo rows); nothing else.
  - The 34 collection rows: DIN 9, Emisferi 6, F&F 8, Street 5, Glam Luxe 3, Matheria 1, SensiTerre 1, Pierre Vive 1.
  - Each «prints none» was checked on the rendered sheets: Emisferi p. 10, DIN p. 88, Matheria's nine sheets, Glam Luxe
    pp. 1–2, Street pp. 45–46, Pierre Vive p. 69, SensiTerre's text, Fantini's flow table.
- **Proof.** With every collection and product record marked published, the production check refuses exactly
  Glam Luxe's three norms and no other norm (`tests/content/technical-norms.test.ts`).

### Item 3 · Emisferi
- **Blank required values.** The six cells (LEED, VOC, declaration of contents, SDS, BPD3, HPD) are `technical.blanks`,
  as page 10 shows them blank. The table reads no «[PLACEHOLDER]».
- **Profiles as a key fact.** «Συμπληρωματικά τεμάχια / Complementary pieces: Linear profile 300, Top profile 300» now
  follows the adhesive, as the sheet prints the names.
- **Greek size note.**
  - `range.ts` gives a real-size note the sidecar glossary's Greek where the glossary has the whole printed text.
  - Only Emisferi's sidecar does. Its note now reads «Πραγματικό μέγεθος 33x33x10 cm με ανοχή 5 mm (χειροποίητο
    προϊόν)», as its product's facts already did.
  - The note is shown on no page today.
- **Fact removed.** «3 χρώματα: Beige, Light Blue, Brown» is gone from the collection page and also from Emisferi's card
  on Mutina's brand page (el/en), whose summary already says three colours.

### Item 4 · Matheria
- **Optional hero.** `media.hero` is now optional in the content schema and the sidecar; every other record keeps its
  hero. The resolver reads a missing hero as `null`.
- **Matheria has no hero.** Its card, the same KOREN still, stays:
  - the natural-materials layout stands it in the about split;
  - the listing card shows it (category page screenshots byte-identical before and after).
- **Caption.**
  - New sidecar field `media.<slot>.shows {name, proof}`: the name must be printed in `collected.json`.
  - The still is captioned «83.10 KOREN». Euval's colour page that prints the still is headed «# 83.10 KOREN»
    (raw page, line 29); I checked it.
- **Looked at before and after**, el 1440/390 and en 1440:
  - it opens on the name as before;
  - same crop of the still;
  - the caption sits under it;
  - the page is 27 px taller.

## 2. How I checked it
- **Lint** (`npm run lint`, eslint and stylelint): exit 0.
- **Type check** (`npm run typecheck`): exit 0.
- **Content check** (`npm run content:check`): 427 files, no problems.
- **Whole unit suite**, under the lock: 311 files, 4,693 passed, 8 skipped, exit 0. The baseline was 306 files and
  4,601 tests; I added 5 files.
- **Build** (`npm run build`), under the lock: exit 0, 7 warnings (the same count as the base build's).
- **Crawl.** All 854 pages, before (`0dcab98` build) and after, all 200. After normalising React ids, 11 pages differ;
  every difference is accounted for:
  - el DIN: heading and 4 values in Greek (item 1).
  - el Faces & Figures: heading (item 1).
  - el Pierre Vive: «ομάδα» (item 1).
  - el/en Emisferi: Greek heading (el); blanks replace 6 «[PLACEHOLDER]»; new key fact; the fact line gone (items 1, 3).
  - el/en Matheria: Greek heading (el); caption «83.10 KOREN»; the hero's position style gone from the about image
    (items 1, 4).
  - el/en Glam Luxe: 3 norms read «[PLACEHOLDER]» (item 2).
  - el/en Mutina brand page: Emisferi's card loses the removed fact line (item 3).
  - No other English page changed. Street, SensiTerre and the 26 Nostromo pages are unchanged in HTML, and their table
    screenshots are byte-identical.
- **Screenshots I looked at**, every one, before and after:
  - Opened tables of DIN, Emisferi, F&F, Matheria, Pierre Vive and Glam Luxe, at el 1440, el 390 and en 1440. All h1 = 1,
    no broken picture, no 4xx, no page error.
  - The Emisferi and Matheria pages, the natural-materials category, and Mutina's brand page.
  - Matheria's English table differs by anti-aliasing on one text line only (the page above moved); its HTML is
    unchanged.
  - The Mutina brand page "before" comes from a build of `0dcab98` in a temporary worktree; its HTML equals the before
    crawl.
- **Coverage** (targeted): technical.ts, technical-glossary.ts, media.ts and gates.ts at 100% of lines.
- **Sheets seen rendered or checked:** Emisferi p. 10; DIN p. 88; Matheria (KOREN rendered; all nine checked by text
  layer); Glam Luxe pp. 1–2 at 220 dpi; Street pp. 1, 2, 45; Pierre Vive p. 69 (text layer).

## 3. Not verified
- **Browsers.** The Chrome suite was not run (as instructed). Firefox and WebKit: not run.
- **Whole-suite coverage** (`npm run test:coverage`): not run; only the targeted coverage above.
- **Pierre Vive p. 69 and SensiTerre's footnotes:** read through their text layers, not rendered.
- **The owner's review of the Greek words:** pending.
- **Earlier run outside the lock.** One wide run of 178 test files ran without the lock while iterating, before the
  final run.

## 4. Choices made on the owner's behalf
1. Words chosen:
   - «σε πλέγμα» for «on net» (not «σε δίχτυ»);
   - «ματ» for Matt/matt;
   - «ομάδα» in lower case inside Pierre Vive's capitalised value;
   - «Απαιτούμενη τιμή» also for Euval's required-values column.
2. Abbreviations («Sp», «min», «PTV») and the pendulum's «slider 96» stay as printed. So do makers' article designations
   (Street's «prof.»).
3. A null norm in `collected.json` is read as «prints none»; «not read» must be named (`unreadNorms`). This follows the
   collector protocol (null = the source is silent). I checked every current case on the sheets.
4. A norm no one has read shows «[PLACEHOLDER]» in review again (Glam Luxe's three), as an unread value does. This is
   instead of the empty norm wave 5 gave every null.
5. Nostromo's tables were set by applying the importer's own mapping (scripted, test-held), since the importer cannot
   run in full.
6. Emisferi's Greek size note comes from its sidecar's existing glossary entry.
7. Matheria's still has a plain caption «83.10 KOREN»; no «Στη φωτογραφία» row, as no role fits a sample still.

## 5. Questions for the owner
1. **Street's «prof. 40 / prof. 47»** in its article lines (technical headings and configurations table).
   - (a) Keep as printed (built).
   - (b) «βάθος 40 / 47» in both tables.
   - Recommend (b), done in both tables at once by whoever holds the configurations.
2. **Mutina's «Sp> 7,5 min 1100» and «min B».**
   - (a) Keep (built).
   - (b) Greek once Mutina confirms «Sp» = thickness.
   - Recommend (a) for now.
3. **Glam Luxe's three unread norms** (now «[PLACEHOLDER]» in review).
   - (a) Records reads ISO 10545-2/-4/-6 from the rendered sheet into `collected.json`.
   - (b) Leave them unknown.
   - Recommend (a): a few minutes' work, and the record can then be published.
4. **«σε πλέγμα» vs «σε δίχτυ»** for «net».
   - Recommend «σε πλέγμα», with the Sizes agent's word for DIN's «Rete/net» aligned to it.

## 6. Found outside my task
- **390 px overflow.** On every collection with a table, opening the technical disclosure makes the document wider than
  the window (scrollWidth > clientWidth). It is the same before and after; not investigated.
- **Glam Luxe «Surface quality».** The cell shows the standard's requirement («Τουλάχιστον το 95%…») in the 6 mm/9 mm
  result columns, where the sheet's result is «Compliant».
- **F&F product facts** «Κατάταξη: … UNI EN 14411 App G (Bla group) …» keep «App» and «group» in English on Greek pages.
  These are product facts, not a technical table.
- **SensiTerre:** three product-card pictures (gradino, 781835, 781818) were not loaded when my screenshot script
  checked. The same happens before and after.
- **Emisferi's English adhesive fact** («eco-friendly», Mutina's words) may sit badly with the no-prestige rule.

## 7. For DECISIONS.md
> **Round 17, wave 6 · Technical (`784aebf`, `c92eda1`, `6f243c4`, `9b99a68`).**
> - **Words in Greek.** A technical table's words take Greek on Greek pages through one glossary the digest applies
>   (`scripts/lib/digest/technical-glossary.ts`): «Value required», «and», «Matt», «su rete / on net», «asciutto/dry»,
>   «bagnato/wet», «GRUPPO». Figures, units, classes, codes, norms and names stay as printed. Column headings are text in
>   both languages where needed, plain strings otherwise. The record's `unknown` names each word translated.
>   Abbreviations, the pendulum's slider and makers' article designations stay as printed.
> - **Norms.** A norm is as printed, `""` where the source prints none (shown as none, published), or `null` where it is
>   printed and unread (`technical.unreadNorms`; «[PLACEHOLDER]» in review, refused by the gate). Glam Luxe names three;
>   60 norms became `""`, Nostromo's through the importer's mapping, which a test holds them to.
> - **Emisferi.** Its sheet's blank required values are blank; the complementary pieces stand beside the adhesive; the
>   Greek size note is Greek; the fact repeating the colours is gone.
> - **Matheria.** No hero (a collection's hero is now optional). Its still stays as the card and in the about split,
>   captioned «83.10 KOREN» (`media.<slot>.shows`).

## 8. Shared files changed (for the merge), message keys, what a later agent must do
- **Content library:** `lib/content/schemas/shared.ts`, `lib/content/schemas/records.ts`,
  `lib/content/resolve/common.ts`, `lib/content/resolve/records.ts`, `lib/content/integrity/gates.ts`.
- **Digest and importer:** `scripts/lib/digest/{technical, technical-glossary (new), digest, schemas, media,
  range}.ts`, `scripts/lib/scraped/map-record.ts`, `scraping/README.md`.
- **Sidecars:** Emisferi, Matheria, Glam Luxe.
- **Records:** DIN, Emisferi, F&F, Matheria, Pierre Vive, Street (norms only), Glam Luxe, SensiTerre, and 26
  `fantini-nostromo-*` products.
- **Tests changed:** `tests/content/{api, integrity, technical-norms}.test.ts`,
  `tests/scripts/digest/{digest-collection, digest-families}.test.ts`, `tests/scripts/import-scraped.test.ts`,
  `tests/floor-bath/family-natural-materials.test.tsx`. Three tests now read the optional hero with `?.`.
- **Tests added:** `tests/content/{technical-columns, nostromo-technical, emisferi-record, matheria-record}.test.ts`,
  `tests/scripts/digest/technical-glossary.test.ts`.
- **Message keys added:** none.
- **Likely merge points:**
  - `range.ts`: my real-size note line sits next to the Sizes branch's `format` line, so the merge may conflict there.
  - `shared.ts`: a different hunk from the Sizes branch's `FormatRow.format`.
  - Street's record: the Furniture branch redigests it too; redigest Street after merging.
  - DIN and F&F records if the Sizes branch redigests them.
  - Two glossaries now exist: the Sizes branch's per-sidecar `sizeWords` and my technical one. The orchestrator may
    want them unified later.
- **Still to do:** questions 1–4 above; the Chrome suite on the merged branch.
