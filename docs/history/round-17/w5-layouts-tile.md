# Round 17, wave 5 · Design track, tile side: the layouts of four new families, and what Faces & Figures showed

Branch `round-17/w5-layouts-tile` in `/home/claude/wt/w2-design`, from `36024ae`. Nine commits, nothing pushed, worktree
clean. No attribution lines. My servers (3001, and the base build on 3010) are stopped by PID. Every layout below is a
**draft** until the owner approves it. Screenshots: `/home/claude/round17/shots/w5-layouts/<family>/` with `views.json`.
Scripts: `/home/claude/round17/tools-w5-layouts-tile/`.

## 1. What I did

| Commit | What changed |
|---|---|
| `6902883` | Shared fixes. The sizes legend names «— δεν διατίθεται» only when a cell is «—», and draws no legend with nothing to say. A size column's heading names «(cm)» only when no row prints mm or m. A technical row whose source prints no norm shows none (`lib/content/resolve/common.ts`, named in the task). |
| `8ea0122` | Tile band: no «Διαθέσιμα μεγέθη» line for a surface without size rows (Faces & Figures). |
| `fdbeb32` | Card grounds: a light piece that is a cut-out for certain lies on the stone; a plain-ground picture beside a cut-out in the same grid or gallery too. Faces & Figures' eight cards now read as one set. |
| `ad5acb9` | A tile collection that also sells a 3D element groups its products by the kind each type line names. |
| `ce2ab92` | Follow-up seen on the built page: the 3D elements' kind is titled «Τρισδιάστατα στοιχεία», so the row of single kinds lines up. |
| `993ea2d` | Natural materials take the tile layout; the page opens on its name. |
| `18a8b40` | Parquet takes the tile layout; colours as slats; named formats in the band. |
| `2ddb3d7` | «Σκίαστρα» take the tile layout; a one-element collection folds it into the head. |
| `65acad1` | Wall panels take the tile layout; a pattern's page draws its drawing in the square frame. |

**How each family's layout is chosen.** Only through `FAMILIES` in `components/floor-bath/collection/model.ts`, by the
record's category. `CollectionPage.tsx` is unchanged: all four take the existing tile layout. Three new `Family` traits,
each defaulting to the old behaviour: `slab` ("slab" | "slat"), `single` ("card" | "fold"), `stage` ("editorial" |
"own"). `opens` (existing) now also means something in the tile layout: false = the hero does not open the page.

**Message keys added** (both files, same keys):
- `site.collection.productPage`: «Σελίδα προϊόντος: {name}» / "Product page: {name}"
- `site.collection.uses.threeD`: «Τρισδιάστατα στοιχεία» / "3D elements"

**Changes outside my track's files:** `lib/content/resolve/common.ts` (one line, the null norm, named in the task);
`tests/content/api.test.ts` (one expectation: a null norm reads "" now); new `tests/content/technical-norms.test.ts`.

**Shared with the fittings-side designer** (list for the merge):
- `components/floor-bath/collection/model.ts`: four `FAMILIES` entries; three new traits in `Family`; `DEFAULT_FAMILY`
  written one field per line; `kitchens` now spreads `DEFAULT_FAMILY` (same values as before); `hasCodes` reads colour
  notes. **Any new family must spread `DEFAULT_FAMILY`** to get the new traits. Expect a textual conflict around `FAMILIES`.
- Product sheet: `product/model.ts` (`stageFrame`), `SheetStage.tsx` (`ratio`), `ProductSheet.tsx`, `SheetPanel.tsx`
  (size heading unit). Other families' product pages are unchanged (HTML crawl, section 2).
- `fittings/FittingsProducts.tsx` and `fittings/model.ts`: the `types` grouping (used only by the tile layout).
- `shared/CollectionFoot.tsx`, `shared/model.ts` (`wideTechnical`).
- `components/ds`: `FormatMatrix`, `Media/ContainedImage`, `Media/light-object.ts`, `RangeExplorer/size-unit.ts`.
- Styles: `restyle-catalogue.css`, `site.css`, `product.css`, `collection-tile.css`, `collection-tile-range.css`.
- Test `tests/floor-bath/collection-families-model.test.ts`: its "standard template" line now names `enclosures`
  instead of `parquet`.

## 2. How I checked it

**Final checks on `65acad1`, all passing:**
- `npm run lint`: 0 (eslint and stylelint).
- `npm run typecheck`: 0.
- `npm run content:check`: 427 files, no problems.
- Whole unit suite under the lock: 301 files, 4,557 passed, 8 skipped.
- `npm run build` under the lock: 0 (the build the screenshots and the crawl come from; the commits after it only
  regrouped the same files, see below).
- Chrome suite, `npx playwright test --project=chromium --project=controls` with my own config
  (`tools-w5-layouts-tile/pw.config.mjs`, Chrome channel, port 3002): 377 passed, 2 skipped, 0 failed, exit 0
  (17.6 min). The two skipped are `ds-preview-off.spec.ts`: they run only against a build made with `DS_PREVIEW` off,
  so they skip by design. Log: `tools-w5-layouts-tile/logs/e2e.log`.

**Same code, split into commits.** I built and checked the final code first, then split it into the per-family commits
with a script (`tools-w5-layouts-tile/stage.py`). Each intermediate commit was type-checked and its own tests run. The
last commit's files are byte-identical to the built ones (checked with `cmp`).

**HTML of every page.** I crawled all 854 pages of a base build (`36024ae`) and of mine, Greek and English, and compared
them after normalising React's ids, action ids and form tokens. 270 pages differ, all accounted for:
- 20: the ten new-family collection pages (new layouts).
- 176: the 88 wall-panel pattern pages (only the stage's frame class: `ad-media--3x2` → `ad-media--1x1`).
- 2: Faces & Figures (grouping, no empty size line).
- 66, the shared fixes: Glam Luxe, SensiTerre, Pierre Vive, DIN, Street and 26 Nostromo product pages lose the
  «[PLACEHOLDER]» norm; Giant, Kore and DIN lose the unused «— δεν διατίθεται» legend (all inside closed panels or tabs).
- 6: `/collections`, `/categories/shading`, `/spaces/outdoor` (both languages): Emisferi's card now counts «3 χρώματα»,
  not «3 φινιρίσματα», since its family names its options colours.
- No taps, sanitary, accessories, radiators, wellness or kitchens page differs. No Faces & Figures or Emisferi product
  page differs in HTML.

**Pixels of the approved pages.** Full-page screenshots of the 19 approved collections besides Faces & Figures (390 and
1440, Greek), before and after: 36 identical, 2 differ by 3 and 4 pixels (image resampling: TERRE 1440, Enjoy 390). Of
five product pages: TERRE's white thermostat, F&F Ears and Body identical; F&F Nipples and Noses differ as intended
(their white boxes are gone).

**In the browser** (Chrome, my build): every Faces & Figures card and every picture of its eight product galleries is
multiplied; Tubes' white thermostat keeps its white ground on its card and its page, the black one is multiplied;
Deco laser's first eight cards are all multiplied.

**Screenshots I looked at**, every one, Greek 1440 and 390, English 1440: the ten collection pages, Matheria's opened
technical table (1440, 390, English), Impregnati's sizes tab (1440, 390, English), Emisferi's opened table, product pages
(Emisferi element; ARCH S15P28, Deco laser ARCHI, Bark WILD OAK, MILLED P35F15; F&F Figure, Mouths, Body). All returned
200 with one h1, no sideways overflow, no broken picture, no placeholder, no 4xx and no page error.

### Before and after (page height in px; before = standard template, Faces & Figures = approved tile layout)

| Collection | el 390 | el 1024 | el 1440 | en 390 | en 1024 | en 1440 |
|---|---|---|---|---|---|---|
| Matheria | 4831 → 5486 | 3071 → 4218 | 3167 → 4042 | – → 5378 | – → 4162 | 3277 → 4086 |
| Impregnati | 4398 → 4628 | 3653 → 4447 | 3225 → 3433 | – → 4479 | – → 4351 | 3185 → 3391 |
| Emisferi | 4117 → 4685 | 3679 → 4280 | 3260 → 3928 | – → 4536 | – → 4201 | 3223 → 3905 |
| Faces & Figures | 9411 → 9906 | 8138 → 8253 | 6707 → 7275 | – → 9571 | – → 8162 | 6707 → 7258 |
| Arch | 4340 → 7800 | 4011 → 7241 | 3290 → 5753 | – → 7698 | – → 7186 | 3270 → 5753 |
| Bark | 4200 → 6922 | 3841 → 6138 | 3142 → 4565 | – → 6776 | – → 6082 | 3142 → 4565 |
| Deco laser | 4301 → 7233 | 3968 → 6511 | 3237 → 4945 | – → 7108 | – → 6455 | 3237 → 4945 |
| Geometric cover | 4156 → 7088 | 3886 → 6447 | 3142 → 4851 | – → 6963 | – → 6391 | 3164 → 4851 |
| Milled | 4319 → 7780 | 3967 → 7236 | 3247 → 5730 | – → 7654 | – → 7180 | 3227 → 5730 |
| Quadra | 4217 → 7149 | 3904 → 6447 | 3164 → 4873 | – → 7023 | – → 6391 | 3164 → 4873 |
| Wave | 4319 → 7780 | 3991 → 7236 | 3247 → 5730 | – → 7678 | – → 7204 | 3250 → 5753 |

Every page is taller on the tile layout, as the first families were. The wall panels grow most: the opener across the
window, the about split, a row of photographs, and four similar lines, which stack one per row on a phone (about
1,800px at 390). English before was measured at 1440 only.

## 3. Family sheets

### Natural materials (`natural-materials`): Euval Matheria; Opificio Ceramico Beat when on file
- **What leads:** the name. The page opens on the panel (brand, name, lead, «Ζητήστε δείγματα») on the page's ground,
  with no photograph: the maker has none, and the record's KOREN still life is no collection's opening photograph.
- **Sections:** opener → index → about split (the still, «Η συλλογή», facts «Χρώματα 9», «Χρήση Δάπεδα», the line on
  what the source does not give) → band «Χρώματα» (nine 4:5 slabs, each name with its code) → files across the page
  (eleven sheets; the technical table under them, all ten columns at 1440) → showrooms.
- **On a phone** the eleven files are rows, not cards (about 860px instead of 1,700).
- **The missing-data line** now says «Μεγέθη δεν δίνονται…»: the colours' codes (82.10…) count as codes shown.
- **Product page:** none (no products).
- **A record looks complete with:** colours with swatches and codes; `technical`; downloads named by colour; a
  photograph for the about split (optional).
- **Beat, assumed:** Seed and Rain as the record's surfaces, Snow, Stone, Clay and Ash as colours, a material image per
  pair, one size row per surface (20x50, 10 mm), room photographs as hero, portraits and card. It then takes the tile
  band's explorer (slabs, the surface control, «Διαθέσιμα μεγέθη 20x50 cm · 10 mm», samples) and its room photographs
  stand in the about split and the row, under the name. Nothing else is needed. Not tried: no record exists.
- **Open:** whether Beat should open on a room photograph instead (question 1). The band of nine stands 8 + 1 at 1440
  (the approved equal-column rule).

### Parquet (`parquet`): Original Parquet Impregnati
- **What leads:** the Noce Miele room photograph beside the panel (the tile layout's upright opener), the panel carrying
  the grades, underfloor heating, E1, A+, the species and where the codes are.
- **Sections:** opener → index → band with two tabs: «Χρώματα» (nine slats) and «Μεγέθη και πάχη» (seven named
  formats) → files → showrooms.
- **Slats:** each colour's 1000×227 picture whole, in the system's 21:9 frame, contained edge to edge on the frame's
  stone, colours kept (no multiply); two across, three from 1051px. The plan's option (b): no new ratio.
- **Sizes tab:** heading «Μέγεθος» (no «(cm)»); the printed thickness «mm. 15 (nobile 4 mm.)*» as printed, not in a
  capitalised badge; the record's legend «**», «*» and no dash; the size column wraps and the table takes its content's
  width, so the thickness is in view at 390 (no sideways scroll at 354px).
- **Product page:** none.
- **The 162 codes, nothing built.** For the page to show them, the record would model the two grades as its surfaces
  (Standard Prime, Rustic Select), each with its size rows and each row's code per colour, and a material entry per
  colour × grade (the slat). The band's existing explorer would then show: slats, a grade control, and the chosen
  colour's code per format. The layout would also need: the slat frame in the explorer's swatch group (today only in
  the plain list), and the surface control's legend to read «Ποιότητα» (a family word). The five irregular codes would
  need flags first.
- **Open:** the long «Μεγέθη» key fact and the doubled «Πάχος» value in the panel (Records, section 6).

### «Σκίαστρα» (`shading`): Mutina Emisferi
- **What leads:** the installation photograph across the window; the panel straddles its foot.
- **Sections:** opener → index → about split (the Beige wall, the fact sentence, designer, thickness, use, size, the
  adhesive, and «Σελίδα προϊόντος: Emisferi →») → band «Χρώματα» (three slabs, no tabs) → files (two documents and
  the UNI EN 772 table, no «[PLACEHOLDER]» norms) → showrooms.
- **The fold:** a collection of exactly one product in this family draws no grid of one card, states no «Προϊόντα 1»,
  leaves «Προϊόντα» out of the index, and links its head to the element's page. The band drops the sizes tab when the
  head already states the one size.
- **Product page (the element):** unchanged: gallery of the three colours, its facts (production, real size,
  complementary pieces «Linear profile 300, Top profile 300»), files. Its option group still reads «Φινίρισμα»: the
  sheet names every product's options so; changing it per family would change the tile products' pages.
- **A record looks complete with:** colours with pictures; size and complementary pieces as collection key facts; one
  product; `technical`; downloads.
- **Open:** the profiles show only on the element's page (Records, section 6).

### Wall panels (`wall-panels`): 4Design's seven lines
- **What leads:** the line's photograph across the window.
- **Sections:** opener → index → about split (a project photograph or the card, with substrates, sizes by panel kind,
  finish types, how supplied, count) → row of the other photographs → the patterns as cards of the maker's drawings,
  first eight then «Εμφάνιση όλων (n)» → the line's sheet → showrooms → the other lines as similar collections.
- **No band:** the finishes are withheld, so the page shows no range and nothing empty.
- **Card grounds:** the drawings' own grey grounds are multiplied as one set in every line (Deco laser's six light
  drawings join its cut-outs, the rest behind «Εμφάνιση όλων» too).
- **Product page:** the one drawing, upright or near square, contained in the system's square frame instead of the
  3:2 stage (ARCH S15P28's drawing about twice as large); its one to four facts beside it; the line's sheet.
- **A record looks complete with:** a wide hero, a card or project photographs, the line's facts, patterns with one
  drawing each, the line's sheet.
- **Open:** the bending radius is on each pattern, not the line; the cards' type line is the same on every card; the
  pattern pages carry no line facts (Records, section 6). A lone light drawing (ARCHI) keeps its own grey ground on its
  own page, as the light-object rule draws a single picture.

### Faces & Figures, on the approved tile layout
- **Grouping (5a).** A tile collection whose products hold a 3D element (a type line naming «τρισδιάστατο στοιχείο» or
  "3D element") is grouped by the kind each type line names, as the radiators are by piece: «Διακοσμητικά στοιχεία» (5),
  «Face», «Figure», «Τρισδιάστατα στοιχεία» (Body), with a jump to each, small kinds side by side, the brick last. A card
  leaves out a type line equal to its kind's title. SensiTerre, Glam Luxe and Pierre Vive sell tile pieces alone and
  keep their one grid (their HTML is unchanged).
- **Card grounds (5b), why.** All eight card pictures are Chalk pieces on white. The light-object rule kept four on
  white (Figure, Mouths, Nipples, Noses) and four fell just short (Ears covers 35% of its picture, under 40%; Eyes'
  darker tenth is 197, under 200; Body's hollows are shaded to 149; Face's pieces reach three corners, so no white
  ground). **Fix, by the two rules already built:** a light object is kept on white only when it is no cut-out for
  certain (D-14's test: its centre clearly darker than its white ground, so its edges stay visible on the stone), and the
  cut-out test's group rule (`data-ground` beside `data-cutout`) now also applies to contained pictures in a section's
  card grids and in a gallery. Measured on all 1,233 isolated pictures: only Faces & Figures' change on approved pages.
- **Empty line (5c).** The band draws no «Διαθέσιμα μεγέθη» when the chosen surface has no size row.

## 4. Choices made on the owner's behalf

1. Natural materials open on their name; the KOREN still stands in the about split. Reason: the maker has no opening
   photograph; the still shows one colour.
2. Slats in the 21:9 frame, contained edge to edge, colours kept, two or three across.
3. A printed thickness that is not a plain measure is shown as text, not as a badge.
4. «(cm)» is dropped only when a row prints mm or m; sizes in cm beside inches keep it.
5. The fold: link text «Σελίδα προϊόντος: {name}»; no sizes tab when the head states the one size.
6. The kinds grouping applies only when a tile collection holds a 3D element; the 3D kind takes the site's own title.
7. A light piece that is a cut-out lies on the stone; the group rule covers a section's grids and a gallery.
8. A technical table of six columns or more takes the page's width; nine files or more are rows on a phone.
9. A wall panel's drawing narrower than 3:2 takes the square frame.

## 5. Questions for the owner

1. **Natural materials: how the page opens.**
   - (a) On the name, the material following; any photograph in the about split (built).
   - (b) The same, but Matheria's still shown only on its listing card.
   - (c) On a photograph like tiles (Beat's room photograph), once Matheria's record drops its hero.

   Recommend (a): one rule for the family, and honest for Matheria.
2. **Parquet's colours.**
   - (a) Slats in the widest frame (built).
   - (b) Each colour's room photograph (Records have nine, 3:4) as its slab.
   - (c) A new slat ratio token.

   Recommend (a) now; (b) is worth a look, since the rooms show the floor laid.
3. **Faces & Figures' products.**
   - (a) By kind: elements, Face, Figure, 3D elements (built).
   - (b) The maker's order, Figure first: Records would set `order`, which also puts these products first in every
     listing.
   - (c) One alphabetical grid, as approved.

   Recommend (a).
4. **The kinds grouping for other tile collections** (SensiTerre's eight decors beside its skirting, step and corner).
   - (a) Only where a 3D element is sold (built).
   - (b) Every tile collection with products.

   Recommend (a) until you have seen (b) on a page.
5. **Similar collections on a phone** stack one per row (about 1,800px on each wall panel line).
   - (a) Keep, as approved.
   - (b) Two across on phones, on every tile and fittings page.

   Recommend (b), as a site-wide change of its own.
6. **Emisferi's one element.**
   - (a) Folded into the head with a link (built).
   - (b) Keep the one card.

   Recommend (a).

## 6. What the Records track must change

- **Technical column headings (6c).** `technical.columns` are plain strings in the schema (`z.array(NonEmpty)`), so
  «Value required» cannot be Greek. Make columns `Text` (string or `{el, en}`) in schema, digest and resolver, and give
  «Απαιτούμενη τιμή». Product and colour names as columns stay as printed.
- **Technical values (6c).** DIN's «R10 15x15 and 7,4x15 – Matt; …», «> 0,77 matt», «53 asciutto/dry - Matt; …»
  need the glossary's Greek. «Εκκρεμές (English pendulum)» and «Red List Building Materials» are names; Records' call.
- **Null norms.** The view now shows no norm for a null norm (the digest writes null for «prints none»). The publishing
  gate (`lib/content/integrity/gates.ts`) still counts a null norm as unknown. Decide: store "" for a row that prints
  none, or let the gate accept null.
- **What the layout fixed for 6c:** nothing else is the layout's. Its own words in the table (heading «Ιδιότητα»,
  «Πηγή: …», the region's name, the disclosure's title) are already Greek.
- **Emisferi.** The required-value cells of LEED, VOC, Declaration of Contents, SDS, BPD3 and HPD are null, so they read
  «[PLACEHOLDER]» in review; the sheet prints them blank (mark them with `technical.blanks`, as F&F and DIN do). Lift the
  complementary pieces («Linear profile 300, Top profile 300») to the collection's key facts beside the adhesive. The
  size row's Greek note mixes languages («… with a tolerance of 5 mm (artisanal product)»). The fact «3 χρώματα:
  Beige, Light Blue, Brown» repeats the band.
- **Impregnati.** Remove the long «Μεγέθη» key fact (the sizes tab carries it). `thickness` holds two strings that
  differ by an asterisk, so the panel reads «mm. 15 (nobile 4 mm.)* / mm. 15 (nobile 4 mm.)»; state it once. The 162
  codes: see the parquet sheet.
- **Matheria.** Optional: remove `media.hero` (the record's own `unknown` says no opening photograph exists; the layout
  no longer opens on it) and caption the still with its colour, «83.10 KOREN».
- **4Design.** Lift the bending radius to each line's key facts (Arch 100 MM; Bark, Deco laser, Milled, Quadra, Wave
  250 MM; Geometric cover prints none). The type lines «Techno Veneers» / «Διακοσμητικές σειρές» are the same on every
  card of a line; card facts (mill spacing, finish thickness) would tell patterns apart. Bark's seven pictures are
  full-bleed bark renders: `imageMode: "context"` would let them fill their cards. The pattern pages carry none of the
  line's facts. Finishes, sheet width and Bark's sizes stay withheld, as known.

## 7. Not verified

- Firefox and WebKit: not run. Real screen readers: not run.
- English page heights at 390 and 1024 before the change: not measured.
- Beat: no record exists; the fit is reasoned, not built or seen.
- The intermediate commits were type-checked and their own tests run; the whole suite, the build and the Chrome suite
  ran on the final code only.
- Phones other than 390px; windows with a classic scrollbar.
- Coverage (`npm run test:coverage`): not run.

## 8. Found outside my task

- The Floor + Bath table head uppercases column headings (`restyle-catalogue.css`), so names show in capitals
  («FACES & FIGURES») and Greek headings lose their accents. Approved style; not changed.
- On Faces & Figures' Elements group, Noses stands alone in a second row of a full-width group frame (the approved
  fittings group look).
- Street's «Λύση 1/2» technical rows also lost their «[PLACEHOLDER]» norm (the shared fix), on the fittings designer's
  page.

## 9. For `DECISIONS.md`

> **Round 17, wave 5 · The layouts of four new families, tile side (Design track, drafts).**
> - **Natural materials** take the tile layout and open on their name, never on a photograph (`opens: false`); a
>   record's photograph stands in the about split; the colours follow as slabs with their codes.
> - **Parquet** takes the tile layout; each colour's slat is shown whole in the system's widest frame (`slab: "slat"`);
>   the named formats stand in the band's sizes tab, their printed thickness as printed.
> - **«Σκίαστρα»** take the tile layout with colours; a collection that is one element folds it into the head with a
>   link to its page (`single: "fold"`).
> - **Wall panels** take the tile layout; a pattern's page draws its drawing in the square frame (`stage: "own"`).
> - **Faces & Figures:** a tile collection that sells a 3D element groups its products by kind, the 3D elements last;
>   a light piece that is a cut-out lies on the stone, and so does a plain-ground picture beside one in its grid or
>   gallery; no empty «Διαθέσιμα μεγέθη» line.
> - **Shared:** the sizes legend names «— δεν διατίθεται» only when a cell is one; «(cm)» only over sizes in cm; a
>   technical row that prints no norm shows none.
> - Awaiting the owner: how natural materials open, parquet's slats, Faces & Figures' kinds, Emisferi's fold.
