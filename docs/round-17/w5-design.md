# Round 17, wave 5 · Design track, part A: the two sections the new families need, and a plan for the six families

Branch `round-17/w5-design` in `/home/claude/wt/w2-design`, from `round-17/finalize` at `1a39248`. Three commits, nothing pushed, worktree clean. My servers (3001, and the base build on 3010) are stopped by PID; the base worktree is removed. Screenshots of the two sections on Street's and Collage's real data, in a local preview (see 2), are in `/home/claude/round17/shots/w5-design/`.

## 1. What I did

| Item | Commit | What changed |
|---|---|---|
| 1. Configuration table | `e460066` | `ConfigurationsSection` (`components/floor-bath/collection/ConfigurationsSection.tsx`) draws a `ConfigurationTableView` in the system's technical table (`.ad-tablewrap`, `.ad-table`). See "The configuration table" below. |
| 2. Code list | `9f7b452` | `CodesSection` (`components/floor-bath/collection/CodesSection.tsx`) draws a `CodeListView`. See "The code list" below. |
| 3. Wiring | `05d5836` | All four layouts (standard, tile, fittings, kitchen) show both sections when the record carries the field, after the products and before the configurator, editorial, sizes (fittings) and files. Both are in the page index: «Διαμορφώσεις», «Κωδικοί». A record that carries neither shows neither. |

**The configuration table (item 1):**
- It stays a table at every width, in a region named «Διαμορφώσεις» that takes focus and scrolls. The first column holds the rows' headers (`th scope="row"`) and is pinned by the system's stylesheet. It never becomes cards.
- Each cell is shown as printed. A cell the view gives as `null` is an empty `<td>`, not a dash.
- Long cells wrap within columns of 9 to 13.5rem. The pinned column wraps too, so it never covers a phone's width.
- While `complete` is false, the system's neutral notice shows the view's note, or «Ο πίνακας δεν είναι πλήρης.» / "The table is not complete." when the view gives none. The view's note is shown whenever it has one.
- Then come the source line («Πηγή: …», the technical table's own words), the kicker count («40 διαμορφώσεις»), and «Ρωτήστε για το Street», which leads to the page's request.

**The code list (item 2):**
- The section shows the view's note in the neutral notice.
- Then the builds, side by side from 761px, each its name (h3) and its facts.
- Then each code as printed, in the record's order:
  - a code with a photograph on file is a card: its first photograph in the 3:2 editorial frame, the code (h3), and the captions;
  - a code without one is a line: the code and its captions, never an empty frame.
- Captions read «Στη φωτογραφία: collage225 + collage227 + collage305», each printed caption shown once (Collage prints some twice).
- When a code's photographs arrive, its line becomes a card with no change to the section; the tests cover both states.
- The source line and the count («21 κωδικοί») close it.

**Message keys added,** in both files:
- `site.collection.configurations`: «Διαμορφώσεις» / "Configurations"
- `site.collection.configurationsIncomplete`: «Ο πίνακας δεν είναι πλήρης.» / "The table is not complete."
- `site.collection.codes`: «Κωδικοί» / "Codes"
- `site.units.configurations`: «διαμόρφωση / διαμορφώσεις» / "configuration / configurations"
- `site.units.codes`: «κωδικός / κωδικοί» / "code / codes"

**Changes outside my files:** none.
- Tests: new `tests/floor-bath/collection-configurations.test.tsx`, `collection-codes.test.tsx`, `collection-record-tables.test.tsx` and `record-tables-fixtures.ts`.
- `components/floor-bath/collection/shared/RecordSource.tsx`: the source line both sections share.

### How a visitor asks about one configuration

A row can become an enquiry item, but only with the Enquiries track's server side, so for now the section leads to the page's request with the collection alone.

The enquiry already carries a choice made on a page as an item of kind `choice` (`EnquiryContextItem`, as the tile colour band does since wave 4). Its label is only the chip's: the server rewrites the item from the record, through a reader that recognises the item's address (`components/prototype/tile-selection.ts` for the band). A configuration row needs the same:

1. **Records:** give each row a stable id in the record. Rows have no key today, and an index is not stable once pages 41 to 46 are read.
2. **Enquiries/Catalogue:** add a reader, for example `exactConfiguration(view, query)` beside `tile-selection.ts`, which takes `?config=<row id>` on the collection's address and returns the row's cells as printed. Add its case to the action, so the email names «Antonio Lupi Street · STREET240 prof. 40 + STREET4045/STREET4054 prof. 40 · …» from the record.
3. **Design (mine):** a «Ρωτήστε» control on each row that attaches that `choice` item, as `selectionEnquiry` does for the band.

## 2. How I checked it

**Unit tests** (written first, on fixture views):
- Configurations: the table, the region and its name, the row headers, the empty cell, the note in three states, the request link, English.
- Codes: builds, cards against lines, no empty frame, captions shown once, photographs arriving, English.
- Placement: order after products and before files, in the index, in the tile layout too, absent without the fields, English index.

**On the real data, in a local preview only:**
- The digest cannot write Street or Collage in this checkout: their pictures are with the Records B agent. So I ran the digest's pure step from a script outside the repository (`/home/claude/round17/tools-w2f/w5/preview-digest.ts`), with the pictures left out.
- That wrote the real Street record (40 rows, 5 columns) and the real Collage record (21 codes, 2 builds) into `content/`, untracked. I built them, took screenshots at 390, 1024 and 1440 in Greek and English, and deleted them. Nothing of it is committed.
- For one more look I gave four Collage codes a stand-in photograph from Kronos Kore, to see the card state. It is not among the delivered screenshots.
- Every shot returned 200, with one h1, no sideways overflow, no broken image and no page error.
- The head's opening photograph shows the system's placeholder there only because the preview has no pictures.

**Nothing else changes.** I built `1a39248` and my branch and crawled all 574 pages of each, in both languages. After normalising the server-action ids and form tokens (different per build) and React's generated ids (shifted because the layouts gained two conditional children), no page differs in content. Four pages differ only in where one streamed script chunk lands.

**Final checks on `05d5836`, all passing, the heavy ones under the lock:**
- `npm run lint`: 0
- `npm run typecheck`: 0
- `npm run content:check`: 268 files, no problems
- whole unit suite: 293 files, 4,497 passed, 8 skipped
- `npm run build`: 0
- `npx playwright test --project=chromium --project=controls`: 377 passed, 2 skipped, 0 failed

## 3. Not verified

- Firefox and WebKit, and real screen readers.
- The code cards with Collage's real photographs, which are not on file. Their frame is the 3:2 editorial frame, covering, so a photograph of several mirrors could lose an edge. When the photographs arrive I will look again and, if needed, contain them; that is a CSS line, not a redesign.
- Street's pages 41 to 46: the table will grow to about 46 rows. Nothing in the section depends on the count.

## 4. Choices made on the owner's behalf

- **Which column is pinned.** The table pins the view's first column, as the system pins a technical table's first. In Street's record that column is «Σελίδα φύλλου» (the sheet's page number), which identifies a row but tells the visitor little. I recommend that Records put «Κωδικοί» (the articles) first. Nothing in the section needs to change for that.
- **Where the request goes.** The configuration table leads to the page's request for the collection; see "How a visitor asks about one configuration" above.
- **Where the sections stand.** Both sit after the products in every layout, because a page that has products shows them first, and on a page without products they come right after the opening and the range.
- **The order inside the code list.** The builds come before the codes: there are two of them, and they say what every code is made of.

## 5. Plan for the six families (no code yet)

Today every new category falls on the standard template, because `FAMILIES` has no entry for furniture, mirrors, shading, parquet, natural-materials or wall-panels. Below: the layout I propose for each through `FAMILIES`, section by section from the records agents' notes, and every piece the system lacks (marked **Missing**), for the owner.

### Furniture (Testadura, Smile, Street)

**Proposed layout:** the fittings layout. It already gives what the three collections need:
- the opener from the series' room photograph (Testadura, Smile);
- the head with a long finish list;
- the products in cells;
- and now the configuration table (Street, which has no products).

Trait: `groups: "none"`, one grid. Testadura's 21 washbasins are all washbasins, and Smile's 20 are all models.

**Testadura:**
1. Opener (room photograph).
2. Head: name, designer if printed, intro, key facts (the two «Types», the optional cladding).
3. The 56 series finishes, names only: the fittings head's finish list draws names alone when no finish has a picture, with the first twelve then «Εμφάνιση όλων».
4. 21 washbasin cells, each with its finishes' dots (they have swatches).
5. Files (a sheet each).

**Smile:**
1. Opener (room photograph).
2. Head.
3. 20 model cells. Each is a room photograph, so `context`, covered in the 1:1 cell.
4. The model's page carries the room photograph, the detail and the drawing in its gallery.
- **Missing:** the composition text. It is long and set in capitals as printed. CLAUDE.md forbids transforming case and sets text in sentence case; text that arrives in capitals can only be shown as printed, so the owner should say whether Records may set it in sentence case (that is a transcription choice, not mine).
- **Missing:** a place for the material charts, which are pictures of colour charts. Neither the range (no per-model colours) nor the gallery is right. Options: a row of photographs captioned «Χρωματολόγιο», or downloads.

**Street:**
1. Opener (one of three).
2. Head.
3. The configuration table (built).
4. Files.
- **Missing:** a configuration row as an enquiry item (see 1).

### Mirrors (Collage)

**Proposed layout:** the fittings layout, with `opens: true`:
1. Opener (the one photograph).
2. Head (bronze frame, 3 mm glass as key facts only if Records states them at collection level; today they sit in the builds).
3. The code list (built).
4. Files (the sheet).

Nothing further is missing.

### Σκίαστρα / shading (Emisferi; Faces & Figures sits with tiles)

**Proposed layout:** the tile layout with `options: "colours"`, so the range is headed «Χρώματα», not «Φινιρίσματα»:
1. Opener (installation photograph) with the facts.
2. The range band: 3 colour slabs, whose pictures are of the whole element and read well.
3. Sizes.
4. Technical table (UNI EN 772) and files.

- **Missing: a collection that is one element.** Emisferi's one product repeats the page. I propose a family trait so that a collection with exactly one product folds that product's facts into the head and drops the one-card grid. That is a rule, not a new piece, but it needs the owner's yes.
- **Missing:** the complementary pieces (a list of names today). Options: `related` products, as for TERRE's accessories (q-companions), or a fact line.
- **To fix in the system:** the sizes legend always prints «— δεν διατίθεται», though no cell is unavailable. The FormatMatrix should print that legend item only when a cell uses it. This is in my track; I will fix it in part B.

### Parquet (Impregnati)

**Proposed layout:** the tile layout with `options: "colours"`:
1. Opener (1400×388). A-15 draws it no wider than its file, so on a wide window it stands centred with ground on either side, as on Nostromo before its larger file came.
2. The range band: 9 colours.
3. Sizes: the 7 named formats («SPINA ITALIANA 90°»). `FormatRowView.label` carries the name. The printed thickness text and the «*», «**» footnotes go to `formatLegend`, already drawn under the matrix.
4. Key facts: grades, wood species; the long seven-size key fact should go, since the table carries it (Records).
5. Files.

- **Missing: a slat-shaped swatch.** The colour pictures are 1000×227, about 4.4:1. The system's ratios are 4:5, 1:1, 3:2 and 21:9, and in the 4:5 slab only a fifth of the slat would show.
  - (a) A slat ratio (new token, the owner's yes).
  - (b) The 21:9 frame, contained, with ground above and below.
  - (c) A room photograph per colour, if Original Parquet has them.
  - I recommend (b): no new value.

### Natural materials (Matheria, Beat)

**Proposed layout:** the tile layout with `options: "colours"`.

**Matheria:**
1. The opener without a photograph: the tile opener already opens on the page's ground with the facts when the record has no hero.
2. The range band: 9 colours, code + name.
3. No sizes.
4. Technical table: 9 colour columns. The system's technical table scrolls with the first column pinned; it needs no change.
5. Files.

- **Missing: a download tied to a colour** («the colour's own sheet»). Today downloads are one list. Options:
  - (a) the files list, each sheet named after its colour (no new piece);
  - (b) a link under the chosen colour in the band (a new piece).

  I recommend (a).

**Beat:**
1. Opener (room photograph).
2. The range band as the range explorer: texture × colour, with Seed and Rain as the band's surfaces and Snow, Stone, Clay and Ash as its colours. One size, 20x50, 10 mm.
- The 16 pictures are not on file yet: the slabs show the system's placeholder until the owner saves them. **No piece is missing.**

### Wall panels (4Design, seven lines)

**Proposed layout:** the tile layout:
1. Opener: the line's opening photograph; the card photograph (1280×1600 portrait) on the about split.
2. Key facts: substrates, sizes by kind, finish types, bending radius.
3. The range band: the 13 finishes as slabs. Their pictures are 888×1230, close to the slab's 4:5, so nothing is lost.
4. The patterns as cards: 7 to 18 per line, first eight then «Εμφάνιση όλων».
5. Files.

- A pattern's page has one picture and the sheet's values (finish thickness, mill spacing). The product sheet carries those as facts.
- The three disagreeing finish lists and the sheet width stay withheld (Records).
- **No piece is missing.**

### All the places where the system lacks a piece, for the owner

1. A slat-shaped swatch (Impregnati). Recommend the 21:9 frame, contained.
2. A one-element collection: fold the product into the head (Emisferi). A rule, to approve.
3. Complementary pieces (Emisferi). Recommend `related`.
4. A download tied to a colour (Matheria). Recommend the files list named by colour.
5. Material charts as pictures (Smile). Recommend a captioned row of photographs.
6. Composition text printed in capitals (Smile). Owner to decide the transcription.
7. A configuration row as an enquiry item (Street). Needs Records (row ids) and Enquiries (the reader).

## 6. Found outside my task (for Records)

- **Street:** some «Version» cells contain the replacement character «�»: «DOUBLE SINK �ITH CANAL», rows 33 to 36. This is a reading error in the PDF text, to be checked on the rendered sheet.
- **Street:** «Υλικό» is the same in all 40 rows («Marble as per our samples or Moodlight.») and already a key fact in the head. If every row prints it, the column could be left out of the table; Records' choice.
- **Collage:** some codes are printed in capitals (COLLAGE353W, COLLAGE354W) and others in lower case. Shown as printed.

## 7. For `DECISIONS.md`

> **Round 17, wave 5 · Two sections for collections without products (Design track).**
> - **A sheet's configurations** (`ConfigurationTableView`, Antonio Lupi Street) are the system's technical table: a table at every width, scrolling in a labelled region with the rows' headers pinned, each cell as printed and an empty one empty, the view's note in a neutral notice while the table is not complete, and the request named for the collection. A row becomes an enquiry item once records give rows an id and the server reads them back.
> - **Model codes printed in captions** (`CodeListView`, Antonio Lupi Collage) are the builds, then each code a card with its photograph or a line of its name, never an empty frame.
> - Both stand after the products in every layout and only when the record carries them.
