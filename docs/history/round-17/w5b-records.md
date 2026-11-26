# Round 17, wave 5, part 2: Records track

Branch `round-17/w5b-records` in `/home/claude/afoideli-web`, 10 commits on `round-17/finalize` (`8cdca2b`), nothing pushed.
No status became `published`; `CLAUDE.md`, `DECISIONS.md`, vendor and generated files were not edited by hand. Still no
picture or PDF on this machine: every sidecar is dry-run only.

**Done:** items 1 (4Design, seven records), 2 (Testadura), 3 (Smile), 6 (dry runs; the family guide regenerated, no change
since no new record is digested) and 7 (labels; glossary estimate). **Not done:** item 4 (Street's configuration table) and
item 5 (Collage's codes), section 9.

## 1. What I did

| Item | Commit | Where |
|---|---|---|
| Family labels = taxonomy labels (Καθρέπτες, Καμπίνες, Καλοριφέρ, Σκίαστρα / Celosias) | `6267274` | `scraping/schemas/categories.json`, generated files; test `tests/scripts/family-schemas.test.ts` («the family labels») |
| Digest: `variantProducts` (a line's variants become its products; line and variant fields no product carries must be named; a sheet path no variant prints is refused) | `9ecc84a`, `48087a9`, `0fb2fe7`, `f66bbff` | `scripts/lib/digest/schemas.ts`, `digest.ts` `variantsAsProducts`, `products.ts`, `text.ts` `variantLineWords`, `leftout.ts` (`variantLines` top key); tests `tests/scripts/digest/digest-families.test.ts` («variants as products») |
| Digest: `withheldLists` (a whole list withheld while its sources disagree) | `073107d` | `schemas.ts`, `digest.ts` `withoutBrandWide`; test in `digest-collection.test.ts` |
| 4Design: seven sidecars | `7c6c76e` | `scraping/4DESIGN/DECORATIVES/data/site.{arch,wave,milled,geometric-cover,deco-laser,quadra,bark}.json` (builder `/tmp/r17/build/w5/fourdesign.py`) |
| Testadura sidecar | `552c525` | `scraping/INDA/TESTADURA/data/site.json` (`testadura.py`) |
| Digest: a description printed in Greek, its English from the path `products.englishDescription` | `571ca76` | `schemas.ts`, `products.ts` `greekDescription`; tests in `digest-families.test.ts` |
| Smile sidecar | `b409677` | `scraping/ZEBIS/SMILE/data/site.json` (`smile.py`) |

**Choice for item 1:** a sidecar option, not flattening. `collected.json` is unchanged. The record takes the line's own
pictures and sheets (card, opening, render, the line sheet) for its slots and downloads; the variants' pictures stay with
their products. The line's printed words stay available to the copy checks (`variantLines`).

## 2. Dry runs (all pass, every record valid against its schema)

- 4Design: Arch 18 products, Wave 17, Milled 16, Geometric cover 7, Deco laser 16, Quadra 7, Bark 7. Each product shows the
  line's «MINIMUM BENDING RADIUS». Arch, Wave and Milled show their sheet's finish thickness and mill spacing, Geometric cover
  its mill spacing; all of these are marked provisional. Where a sheet spells a name differently, the page's spelling is used
  and the other is in that product's unknown: WAVE P30R/P30 R, P37.5/37,5, MILLED P35F15 S.SLIM/SUPER SLIM. The ARCH S3P3 and
  WAVE P8 mill spacings are noted in unknown. Withheld: the finish lists (`withheldLists`); the 1220/1200 mm sheet size (the
  SHEETS row is dropped from the Techno Veneers lines' sizes); all of Bark's sizes.
- Testadura: 56 series finishes (names only), 21 washbasins with their swatched finishes. The seven stealth-read pages (the
  series page and six washbasins) and the three Italian fallbacks are provisional in their unknown. Tiziano Bianco has a flag;
  Caravaggio's two names are in unknown. Giglio and Leonardo are not products.
- Smile: 53 palette codes and 20 models. Each model's summary is its page's Greek description plus the English catalogue's
  lines, and SMILE 120 has a flag. Nothing comes from the price columns, and no catalogue is offered.

## 3. How I checked

Tests first for each digest change. Results: lint clean; type check clean; whole unit suite 289 files, 4476 passed,
8 skipped; `content:check` 268 files, no problems; `npm run build` passes. I did not run the Chrome suite: no component and
no menu changed in this part.

## 4. Not verified

No picture or PDF has been seen. Alt texts are generic: built from the page's structure, or the name the page's own alt
gives. Every sheet value is provisional. The real digest is not run.

## 5. Choices made for the owner

1. SMILE 120's lacquer conflict is a **flag** on its product, so that product cannot publish until Zebis answers. The
   digest has no way to hide one sentence of a printed description, and a flag is the content rules' answer to a conflict.
2. Smile's introduction is the record's own wording, from the pages' material names, because the range prints none. It is
   marked for the owner's review.
3. Testadura's introduction drops «precious» and «strong and determined».
4. 4Design: the pattern's name is its slug. The prefix is «4design-» where the name already holds the line (ARCH S15P28 →
   `4design-arch-s15p28`), and the collection's slug where it does not (BLUES → `4design-geometric-cover-blues`).
5. The palette's codes are Smile's options. Which codes each model takes is not printed.

## 6. For the designer: furniture, mirrors and wall panels, from the sidecars

- **Wall panels (7 records).**
  - Leads with the line's card photograph (portrait, 1280×1600) and its opening photograph.
  - Key facts: substrates, sizes by kind, finish types.
  - A visitor chooses a pattern. Each pattern is a product page with one picture (943×1167 to 1528×1570), the bending
    radius and, for four lines, the sheet values. Each also carries one download (its sheet) where the sheet exists, which
    Deco laser and Quadra lack.
  - No finishes are shown yet. The page needs a product grid of 7 to 18 patterns with no codes.
- **Furniture, Testadura.**
  - Leads with the series' room photographs.
  - The 56 finishes have no swatches: the system's placeholder in every tile, so the list may read better as names.
  - A visitor chooses a washbasin: 21 products, each with its type line and finishes with real swatches.
  - The two «Types» and the optional cladding are facts.
- **Furniture, Smile.**
  - Leads with a room photograph.
  - 20 model products. Each has a room photograph, a detail, a drawing and a long uppercase summary (Greek, or English
    joined by « · »). The summary is the composition, so it needs room on the product page.
  - The 53 codes are names only. They are grouped by palette in the data, but the group is not shown.
- **Furniture, Street; mirrors, Collage.** Not built yet (section 9). What the design will need is unchanged from part 1:
  a configuration table section, and a "codes with their photographs" section.

## 7. A glossary pass for product spec values on Greek pages (estimate, not built)

Today a product's key-fact values are shown as printed in both languages («Unglazed and not rectified porcelain stoneware»
on the Greek page). Only the type line, the description and the technical-table values go through the glossary. A pass would
mean three things:

- In `scripts/lib/digest/products.ts`, where each spec becomes a key fact, a value that is text in English would become
  `{ el: glossary[value], en: value }` when the glossary holds it. Measures and codes («10 mm», «R11») would stay plain
  text, as the technical table already treats them.
- A sidecar would mark the specs to translate (for example `products.specs[label].translate: true`), so that names and codes
  are never sent to the glossary by mistake.
- Glossary entries for about 40 values in the wave 5 sidecars.

That is about half a day with tests: one schema flag, one function and its tests. The resolver already accepts a key fact
that is text in both languages.

## 8. Found outside my task

None new.

## 9. What remains, exactly

1. **Street.** A record field `configurations` (rows of the sheet's columns: page, article, material, overflow, description,
   labels; each value as printed, the Italian and the English kept apart), plus a `complete: false` mark and its note
   (pages 41–46 unread, parsed text provisional). Then the digest mapping from `collection.configurations`, the view
   (`ConfigurationTableView`: column headings in both languages, rows of strings, the completeness note), tests and the
   sidecar. The drawing strings without a unit («L min 108 - max 234») stay out.
2. **Collage.** A record field `codes`: each code as printed («COLLAGE353W», «collage252b»), with the indexes of the gallery
   photographs whose caption names it, plus the two builds (3 layers, frame 5,4 cm; 2 layers, frame 4,2 cm; 3 mm silver
   glass; bronze-finish aluminium frame). Then the digest mapping from `collection.models` and `versions`, the view, tests
   and the sidecar. No size, shape or lighting is stated. The W/no-W pair (COLLAGE353W against collage353) goes in unknown.
3. After the download, for all fifteen sidecars: view the pictures, rewrite the alt texts, check the PDF-derived values on
   the rendered pages, and run the real digest.

## 10. New questions for the owner

1. **SMILE 120:** shown with a flag (unpublished) until Zebis confirms 9003 or 9005. *Recommend:* ask Zebis.
2. **Smile's palette:** the 53 codes are shown without saying which model takes which. *Recommend:* ask Zebis for a
   per-model list, or show the palette only as «available colours on request».
3. **4Design finishes:** none is shown until 4Design says which list (13, 16 or 14) applies to which line. *Recommend:* ask
   4Design.
4. **A Greek rendering of spec values** (section 7). *Recommend:* yes, with a per-spec flag.

## 11. For DECISIONS.md

**Wave 5, part 2 (Records, `6267274` … `b409677`).** The family field lists carry the taxonomy's labels. Three new sidecar
options:

- `variantProducts`: a line's printed variants become its products, and the collected file stays as the collector left it.
- `withheldLists`: a whole list is withheld while its own sources disagree.
- `products.englishDescription`: a description printed in Greek is shown as printed, with its English from where the maker
  prints it.

Sidecars are written and dry-run for 4Design's seven lines, Inda Testadura and Zebis Smile. Street's configuration table
and Collage's codes need record fields of their own and remain.
