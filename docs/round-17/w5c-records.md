# Round 17, wave 5, part 3: Records track (Street and Collage)

Branch `round-17/w5c-records` in `/home/claude/afoideli-web`: 3 commits on `round-17/finalize` (`d693be9`), nothing pushed.
No status became `published`, and no picture or PDF was used. Both sidecars are dry-run only.

## 1. What I did

| Item | Commit | Where |
|---|---|---|
| Record fields, digest mapping and views | `ce9ee59` | `lib/content/schemas/records.ts` (`ConfigurationTable`, `CodeList`; `CollectionSchema.configurations`, `.codes`); `scripts/lib/digest/tables.ts` (`mapConfigurations`, `mapCodes`); `schemas.ts` (sidecar `configurations`, `codes`); `digest.ts`; `leftout.ts`; `lib/content/views.ts` (`ConfigurationTableView`, `CodeListView`); `lib/content/resolve/records.ts`. Tests: `tests/scripts/digest/digest-tables.test.ts` (8), `tests/content/api.test.ts` (1). |
| Street sidecar | `73088ad` | `scraping/ANTONIO-LUPI/STREET/data/site.json` (builder `/tmp/r17/build/w5/street.py`) |
| Collage sidecar | `f424b01` | `scraping/ANTONIO-LUPI/COLLAGE/data/site.json` (builder `collage.py`) |

No family list changed, so nothing was regenerated.

## 2. For the Design track: what the views give

`CollectionView.configurations?: ConfigurationTableView`

```ts
{ source: string; complete: boolean; note: string | null;
  columns: { key: string; label: string }[];
  rows: { cells: Record<string, string | null> }[] }   // cells by column key, as printed; null = not printed
```

Street, in English: `complete: false`, 40 rows, 5 columns («Sheet page», «Articles», «Version», «Material», «Overflow»).
The note reads «The table is not complete: pages 41 to 46 of the sheet are not read yet, and the values come from a PDF
reading still to be checked on the sheet.» One real row:

```json
{"cells": {"pdfPage": "1", "article": "STREET240 prof. 40 + STREET4045/STREET4054 prof. 40",
  "labels": "LAVABO DECENTRATO · OFF CENTER SINK · IN NICCHIA · WITHIN WALLS · Versione sinistra - Left version",
  "materialEn": "Marble as per our samples or Moodlight.", "overflowEn": "NO"}}
```

The section needs to show the note whenever `complete` is false, and to handle long cells («Version»). Cell values are
printed English and Italian; the Greek page shows them as printed. Following the system's rule for technical tables, it
should scroll with the first column pinned.

`CollectionView.codes?: CodeListView`

```ts
{ source: string; note: string | null;
  codes: { code: string; images: ImageView[]; pending: number; captions: string[] }[];
  builds: { name: string; facts: string[] }[] }
```

Collage has 21 codes. Today `images` is empty for every code, `pending` counts its photographs (1 or 2), and `captions`
holds the printed captions (e.g. «collage225 + collage227 + collage305»). There are two builds:

- «3 στρώσεις / 3 layers»: «Frame thickness 5.4 cm», «3 mm silver glass», «Bronze finish aluminum frame».
- «2 στρώσεις / 2 layers»: the same three facts, with 4.2 cm.

The note says the photographs are not on file and that no build, size, shape or lighting is printed per code. The page
stands on the opening photograph alone.

## 3. Mirrors (Collage), for the designer

- The page leads with the one opening photograph, which is on the download list.
- There are no products and no options.
- A visitor reads the two builds and the list of 21 codes as printed. When the owner obtains Antonio Lupi's photographs,
  the codes gain their pictures.
- There is one download, the technical sheet.
- Nothing is stated about size, shape or lighting.

## 4. Checks

- Tests were written first: 9 new tests.
- Lint and type check are clean.
- Whole unit suite: 290 files, 4485 passed, 8 skipped.
- `content:check`: 268 files, no problems.
- The production build passes.
- I did not run the Chrome suite: no component or menu changed. The views are new fields, and no component reads them yet.

## 5. Not verified, and choices made

- No photograph or PDF has been seen. Both tables rest on PDFs read through a parser, and both records say so.
- Street:
  - The table shows the Italian «article» column, because the parsed English column holds a stray «</em>» on page 3.
    The codes are the same in both.
  - The description, identical on every page read, is in unknown rather than in the table.
  - The drawing strings, which have no unit, are left out.
- Collage:
  - The W and non-W codes are kept as printed, with the question in unknown.
  - Each code's alt text is «Antonio Lupi <code>» until its picture is seen.

## 6. New for the owner's question list

None. The existing questions (ask Antonio Lupi for Street's last sheet pages and photographs, and for Collage's sizes and
lit versions) stand.

## 7. For DECISIONS.md

**Wave 5, part 3 (Records, `ce9ee59` … `f424b01`).** A collection record can hold two new tables. `configurations` holds
configurations as a sheet prints them, with a mark when the table is not complete. `codes` holds codes printed only in
captions, each with its photographs, plus the builds. Antonio Lupi Street (40 of its sheet's configurations, marked not
complete) and Collage (21 codes, two builds, photographs pending) are prepared as one collection page each, with no
products.
