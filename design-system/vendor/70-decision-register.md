# Decision register

## Visual authority

No approved website draft or homepage was nominated. Authority was therefore taken, in order, from the current brief; the supplied final identity files (`logo final slim size.pdf`, `TELIKI KARTA ETAIRIKI.pdf`, `BLOCK SXEDIOU TELIKO.pdf`); and afoideli.gr as the baseline for content, routes and journeys. The eight manufacturer sites informed patterns only. The live site's present layout was not treated as brand rule, and its rendering could not be inspected (see the audit section).

## Decisions

| Area | Decision | Status | Evidence or reason |
| --- | --- | --- | --- |
| Logo | Supplied artwork used unchanged, converted to SVG from the master PDF (four lockups: Greek and Latin, ink and paper) | Retained | `logo final slim size.pdf` |
| Logo rules | Clear space 0.35 × height; 168 / 136px header widths; 128px and 30 mm minimums; backgrounds | Proposed | No logo guideline was supplied; sizes tested on screen |
| Brand ink | `base-ink` #231F20, never pure black | Retained | Ink of logo, business card and sketch block |
| Paper | `base-paper` #FFFFFF | Retained | Stationery ground |
| Neutrals | Warm stone scale 50–700 | Proposed | The brief's warm, tactile direction; the identity has ink and paper only |
| Feedback colours | Error red #A3301E, confirmation blue-teal #235C78, neutral notices in stone | Proposed | Needed for states; teal keeps confirmation off the red–green axis |
| Typeface | Manrope, 300–700, self-hosted | Refined | Matches the type set on the business card and sketch block by glyph comparison; name and licence to be confirmed with the identity's designer |
| Light display weight | `type-display` at 300 | Refined | Echoes the logo's light top line |
| Lead rule | 32 × 2px ink rule before eyebrows and the footer URL | Refined | The logo's extended f crossbar and the sketch block's footer rule |
| Dot grid | Missing-image placeholder and cover pattern | Refined | The sketch block's dot grid |
| Geometry | Square: radius 0, 2px only on controls; hairlines; shadow only for overlays | Proposed | The logo's cut terminals; the brief's restraint |
| Icons | 27 provisional line icons, 20px, 1.5px stroke | Proposed | No icon set supplied |
| Navigation | Αρχική (logo), Εταιρεία, Προϊόντα, Brands, Moodboard, Επικοινωνία | Retained | afoideli.gr |
| Categories | Eleven categories and their sub-categories, in live order | Retained | afoideli.gr |
| Greek sub-category labels | «Όψη πέτρας» and the rest | Proposed | The Greek site shows English labels |
| No breadcrumbs | One back link to the listing, filters kept | Retained (preference) / back link proposed | Earlier preference in the brief |
| No decorative chapters | Sections are titled by content; no numbered chapters | Retained | Earlier preference in the brief |
| Catalogue semantics | No prices, cart, quantities, stock, ratings or price sorting | Proposed | Brief; live «1 €» placeholders |
| Enhancement 1 | Enquiry shortlist with saved selections | Proposed | Replaces wishlist and compare; ends in one enquiry |
| Enhancement 2 | Not used. Quick view was considered and rejected: it hides the facts that the model page states | — | At most two allowed |
| Header | Not sticky | Proposed | Keeps focus visible and gives images the full viewport |
| Code structure | Tokens → `bundle.css`; data → templates in `bundle.js`; container queries | Proposed | Portable to a custom WordPress theme with catalogue post types |

## Material assumptions

1. The supplied stationery is the current approved identity and outranks the live site's styling.
2. Manrope is the identity's typeface (visual match only).
3. Supplier photographs and documents in this system are review material; publication rights are not confirmed.
4. The products shown (Kronos Pierre Vive, Kore, Giant, Crush, Kover Bathroom and Kover Kitchen Outdoor; Florim SensiTerre) are representative of what AFOI DELI offers; availability through AFOI DELI was not confirmed.
5. The Kriezotou 7 showroom is «Κολωνάκι» (the live contact page calls it «Αθήνα»).

## Missing assets and inputs

- A favicon or compact mark, and an official logo guideline.
- The source font files or licence record used for the stationery.
- Approved photography with publication rights: products, the two showrooms, projects.
- Source documents for the named pilots: Sant'Agostino Astral, Cielo Itaca, Fantini Nostromo (codes, concealed bodies, finish images), Scavolini Poetica. Without them they were not used as proofs.
- Any parquet or wooden-floor source, to prove the wooden-floor rules.
- Approved Greek and English copy for category introductions (the draft's introductions are proposals).
- A decision on how to name and present the brands page route (today `/shop/?filter_factory=…`).

## Content register

Facts that are unknown, or that the sources contradict, stay out of the visitor view until resolved.

| Item | Status | Source |
| --- | --- | --- |
| Pierre Vive PV042 printed «LOIRE» in the Orval column (40×80 Ancienne) | Contradiction: confirm with Kronos | Pierre Vive catalogue p. 126 |
| Pierre Vive PV057 printed «LOIRE GRIP» in the Orval column (60×60 Ancienne Grip) | Contradiction: confirm | Pierre Vive catalogue p. 126 |
| Pierre Vive Mosaico 3×3: 9 mm in the code and packing tables, «3 mm» in the caption | Shown as 9 mm, flagged | Pierre Vive catalogue p. 120 |
| Dave Cabinet Highline: dimensions and lengths, claddings other than Morvan Noble, codes, lead time | Unknown | Kore & More journal 2026 |
| Faucet set scope (visible part, concealed body, drain) for any real faucet | Unknown: shown only as a labelled template | No faucet source supplied |
| Fantini Nostromo: ten finish names | Known (names only); no codes or finish images | afoideli.gr |
| Showroom hours | Taken from afoideli.gr on 2026-10-03; confirm before launch | afoideli.gr |

## Open decisions

1. Should the Kriezotou 7 showroom be called Κολωνάκι everywhere (this draft) or Αθήνα (the live site)?
2. Is Manrope the identity's typeface, or should the font used on the stationery be supplied?
3. Should faucet sub-categories stay by brand (live, retained here) or move to function and installation (Νιπτήρα, Ντους, Μπανιέρας, Κουζίνας), with brand as a facet? The second matches how the references and visitors search, but it changes the sitemap.

## Inputs used

Brief: `AFOI-DELI-Claude-Design-System-Metaprompt.md`. Identity: logo master PDF and two logo images, business card, sketch block. Catalogues: Kronos *Pierre Vive*, Kronos *Kore & More — The Art of Making* (2026), Florim *SensiTerre* update 06/2026. Live site and references: read on 2026-10-03 as described in their sections.
