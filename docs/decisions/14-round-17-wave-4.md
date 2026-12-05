## Round 17: the owner approves the seven family layouts, and his answers built, wave 4 (2026-11-21)

**The owner's word (2026-11-21, 17:45 to 17:48).** On the page "Afoi Deli family layouts", retaken that evening from the build with his download in it, the owner approved each of the seven families as its layout (sanitary ware, accessories, radiators, wellness, kitchens, tiles, taps) and answered the designer's seven questions, each with the designer's pick and no note: small groups side by side; the first eight products of a group, then «Εμφάνιση όλων»; records name the parts of a combined finish; companion pieces listed as related products; the white product kept on its own white ground; a colour the surface does not offer struck through; another photograph for Poetica's opener. His answers as saved are in `docs/round-17/owner-answers-families.md`. The layouts are no longer drafts.

**Wave 4** builds those answers and the small things left over from wave 3. Merged at `ac1a31a`: `round-17/w4-design` (four commits), `round-17/w4-records` (three), `round-17/w5-enquiries` (two). Reports in `docs/round-17/`: `w4-design.md`, `w4-records.md`, and the last section of `w2-enquiries.md`.

**Checks at `ac1a31a` (the orchestrator's own run).** Type check, eslint and stylelint, `content:check` (268 files), vitest (289 files, 4,442 passed, 8 skipped), the production build, and the Chrome suite (324 passed and 2 skipped, plus the 53 controls tests, none failed). `npm run verify` passes 3 of 4, check 3 as before. Not run by anyone: Firefox, WebKit, a screen reader, a real mail server, a real host, the production stage.

### The layout answers (design)

- **Small groups (q-small-groups).** Groups of one or two product cells stand side by side in the cells' columns, in the page's order, each with its band, count, index entry and lines. "Small" counts cells, not lines; groups are placed without back-filling, so reading and focus order follow the page, and a group that does not fit the rest of a row starts the next.
- **Long pages (q-tall).** Each group of products, and an ungrouped grid, shows its first eight, then «Εμφάνιση όλων (n)» as a native disclosure that opens in place without scripts, with A-07's wording. A product's cell carries its slug as its id, so a link to it opens the fold. Nostromo at 1440: 8,260 → 4,737px; Itaca 8,019 → 7,701px; Octo X 9,634 → 8,982px.
- **«Never an empty frame»** reaches the ungrouped card grid: a product without a picture is a line of its name under the cards, in every family but kitchens, whose compositions keep the placeholder.
- **The white product (q-white-product).** The product sheet's gallery stage and thumbnails keep a large, light object on its own white ground, as cards and single pictures already did. Tap and sanitary packshots stay multiplied (A-04).
- **Unchanged by his answer:** a colour the chosen surface does not offer stays struck through (q-not-in-surface).

**Open, for the owner.** Whether a lone small group keeps its own width (as built) and whether the «Εμφάνιση όλων» line stays between the first eight and the rest once open (as built, so the group can be folded again). **Found.** The Floor + Bath system sets its ghost buttons and kickers in capitals, which `CLAUDE.md` forbids for Greek: one more place where the rules file describes the site before round 13; it belongs to the rewrite the owner approved (D-13).

### The record answers (records)

- **Names for the parts of a combined finish (q-axis-names).** A product record names the parts (`finishParts`) only where the maker's text says what each part is, and the sidecar cites it; the digest refuses a name the product's own text does not print. The product sheet's legend shows the names; otherwise it keeps «Επιλογή n». KR TAB: «Γυαλί», «Λαβή». STONE HTE: «Ορυκτό υλικό», «Ράβδος πετσετών», «Πλάτος».
- **Companions (q-companions).** A product lists as related the pieces a source says go with it, each tie stated both ways in the sidecar with its proof. TERRE's data sheet gives them: Electric h.140 with the three shelves and two towel rails, the two Bathroom models with the three shelves, all three radiators with the three thermostats. Flaminia App's complements have no records, so they have no ties.
- **Pictures tied by viewing** are kept in `collected.json` and the sidecar (`alts`, `imageMode`, `finishImages`), never in the records alone, so a redigest keeps them. Wave 3's hand edits to TERRE's and Enjoy's records now come from there.
- **TERRE, corrected.** The galvanic towel rail's two photographs are tied to «G1-NIS Satin Nickel» and «G2-NNO Matt Black Nickel», which its finish list prints; the wave 3 line saying the abbreviations were printed nowhere is gone. The shelves' and the rail's card pictures are described as close room photographs.
- **Poetica's opener (q-poetica-hero): unchanged.** None of Scavolini's photographs on disk qualifies: the only one that is not a composition's own is 1,200px wide, and the three wide unused ones (catalogue pages 16–17, 26–27 and 68) have no captions. To ask Scavolini for: a captioned photograph at least 2,400px wide that is not a composition's own, or the captions of those pages.

### The tile band's samples request (enquiries)

«Ζητήστε δείγματα» on a tile range band sets the request to samples and attaches the colour and surface chosen at the moment of the click, as a choice with the saved colour's address; the server names it from the record through the same exact reader, so the email's words never come from the page. A pair the band strikes through is never attached and, if forged, is refused. Without scripts the link leads to the form with the collection alone: the server cannot know a choice made in the page, and naming a default pair would put in the email a colour the visitor did not choose. A test now guards that a tile query on a collection whose page shows no range band names nothing, the one loosening the reviewer's check had found unguarded.

### The checkpoints, and the owner's change of direction

**"A save and a flag" (the owner, 18:12).** He asked whether the git is one tree with everything merged, wanting a "done for now" checkpoint. It is one line: round 16 (`bbebb23`, his `master` and GitHub's `main`), then round 17 on `round-17/finalize`. The orchestrator placed the annotated tag `round-17-checkpoint-1` on `55d637d` (waves 1 to 3) and `round-17-checkpoint-2` on this wave's last commit: the seven approved layouts with his answers built. Nothing of round 17 is on GitHub or on `main`: the owner pushes and merges when he chooses.

**Before production: more products and families (the owner, 18:12 and 18:29).** "I want to finalize product pages, and enrich them with more products and product families before moving to production and deployment." Deployment work (the server's kit, the `CLAUDE.md` rewrite) waits. He gave ten pages by family: furniture, parquet, sunbreaks, mirrors, natural materials (natural terrazzo, surfaces) and wall panels. Wave 5 collects them.

