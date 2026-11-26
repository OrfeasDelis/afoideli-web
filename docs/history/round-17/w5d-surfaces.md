# Round 17, wave 5, the downloaded files: Records A (surfaces)

Branch `round-17/w5d-surfaces` in `/home/claude/afoideli-web`, one commit on `round-17/finalize` (`1a39248`), nothing pushed.
No status became `published`.

**Done: Mutina Emisferi (`5d9b9b8`).** **Not done in this sitting**, in the order to take them: Mutina Faces & Figures,
Original Parquet Impregnati, Euval Matheria, 4Design's seven lines (section 6 says exactly what each needs). The sitting
filled with the three earlier parts of wave 5; I stopped here rather than leave a collection half done.

## 1. Mutina Emisferi

**What arrived.** All 15 listed files:
- 12 pictures, measured from the files: the six photographs are 2640×1650 or 2074×2640, the three 880 px colour pictures
  880×880, and the three 440 px slider pictures 440×440.
- 3 PDFs: the catalogue, the technical features and the press release.

**Viewed and tied** (contact sheet of all twelve, at a size where each is legible):
- The three 880 px pictures each show one element in its colour, standing on white, as the site's data ties them (Beige,
  Light Blue, Brown). They are the range's swatches and the product's finish pictures. The product's image mode is now
  `isolated`, and the alt texts are written from what is seen.
- The three 440 px slider pictures show the same colours in other shots (the beige one is a different photograph). They
  stay unused: no source names their colour but the file name.
- The six photographs match their captions:
  - 01: three elements, Beige, Brown and Light Blue, on a floor before a grey wall. This is the hero.
  - 02: a Beige wall with a black chair. This is the card.
  - 03 and 05: Brown walls.
  - 04: a Beige wall and Light Blue elements, with a stool.
  - 06: a close-up of a Brown element.
- The hero and card alt texts are rewritten from what they show.

**The rendered pages corrected.**
- Technical features, page 10, at 110 and 500 dpi: the soluble-salts value is **«S0»**. The glyph is the narrow zero of
  «5,60» on the same page, not Futura's round O, and the PDF's own text layer also holds «S0». I corrected
  `collected.json` from the parser's «SO», with a `checked` note naming the document and page. The row is now shown; it
  was withheld before.
- Every other value of the table, and the general-information page (page 8: production, material, nominal sizes,
  complementary pieces), agree with the collected data. The «provisional» sentence is removed for them.
- The anchoring schemes (page 9) are drawings. Their pairing stays in unknown.

**Record.** `content/collections/mutina-emisferi.json`:
- 3 colours, 1 size row («33·33·10 cm (13’’·13’’·4’’)», thickness «10 cm» as printed), 11 technical rows, 2 downloads.
- 1 product, `mutina-emisferi-element`, with 3 finishes, each with its picture.
- 8 pictures written to `public/media/mutina/`. Rights: cleared under the owner's statement of 2026-11-20.
- `content:check` passes (270 files).

**The page today** (`/home/claude/round17/shots/w5d-surfaces/`: collection page Greek and English, and the product page,
each at 390 and 1440):
- It falls on the **generic collection layout** (the tile collection's). In order: opener with the photograph gallery,
  then the facts, the range, «Μεγέθη και πάχη», a grid of one product, and the technical table in a disclosure beside the
  downloads.
- **For the designer:**
  - The range is headed «Φινιρίσματα» for three colours. A Σκίαστρα family would call them colours.
  - The sizes table carries the legend «— δεν διατίθεται» although nothing is unavailable.
  - A one-product grid repeats the page: the element is the collection.
  - The adhesive key fact is a long line.
  - There is no place for the complementary pieces except the product's facts.
  - The swatches are photographs of the whole element, which read well at the swatch size.

## 2. How I checked

- Lint and type check: clean.
- Whole unit suite: 290 files, 4485 passed, 8 skipped.
- `content:check`: 270 files, no problems.
- Production build: passes.
- Chrome suite (chromium + controls): 377 passed, 2 skipped.

## 3. Tests changed outside my files

- `tests/prototype/collections-index.test.tsx`: adds `mutina-emisferi` under «shading» (after Poetica), and «Σκίαστρα» /
  «Celosias» to the category facet's labels.
- `tests/prototype/brand-list.test.tsx`: Mutina's category line becomes «Πλακάκια · Σκίαστρα».

Records B's collections will touch the same two lists (furniture, mirrors). At the merge, keep both sets of lines.

No shared file was changed: not the taxonomy, not `nav.ts`, not the family lists, not the generated files.

## 4. DECISIONS.md

**Wave 5, the downloaded files, Records A (`5d9b9b8`).** Mutina Emisferi is digested from its downloaded files. Every
picture was viewed before it was tied. The technical sheet was read on its rendered page: the soluble-salts class is
«S0», corrected from a parser's «SO». Faces & Figures, Impregnati, Matheria and 4Design's seven lines wait for the next
sitting.

## 5. Questions for the owner

None new from Emisferi. The family question (Σκίαστρα or tiles) still stands.

## 6. What remains, in order

1. **Faces & Figures**: 43 pictures to view. In particular, check the «Noses Glossy» picture named for Nipples and its
   440 px copy, and decide which shows Noses. Render the catalogue's and both technical sheets' pages: the 6”/7” inch
   values, Body's sizes, the two tables, «SO» in Body. Then rewrite the alts, digest, and add the collection to the index
   test under tiles.
2. **Impregnati**: 19 pictures and 3 PDFs.
   - Record that the swatches are 1000×227 slats, and check Milano Eleganza's (named «JumboSpina»).
   - Render the 9-page sheet. Its figures without a heading stay out unless the page shows beyond doubt what they are,
     and never if they are prices.
   - Read the certification symbols picture.
   - Then digest, and add the collection to the index under parquet.
3. **Matheria**: 24 pictures and 16 PDFs. Render the nine colour sheets and check every value; record that no opening
   photograph exists; then digest, and add the collection to the index under natural-materials.
4. **4Design**: 8 line pictures per line, 88 pattern pictures, 13 finish swatches, 8 project photographs and 58 sheets.
   Tie each pattern picture by viewing it (Deco laser's file names differ from the pattern names). Check the per-variant
   sheet values on the rendered pages. Then seven digests, and add the lines to the index under wall-panels.
5. Screenshots and designer notes for each, then the checks again.

Chrome suite (chromium + controls): 377 passed, 2 skipped.
