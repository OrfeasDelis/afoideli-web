# ProofCategory

Category browsing for Πλακάκια, built from five real collections (Kronos Pierre Vive, Kore, Giant, Crush; Florim SensiTerre).

**Proves:** a short introduction, Greek sub-category labels, working facets with counts, chips and reset, A–Z sorting, a generous three-column grid (two at tablet, one on phones) and a human route under the list.

**Live-site issues addressed:** 2 (116 unfiltered results on one page) and 5 (English labels on Greek pages). See the audit section.

**Built from:** `SiteHeader`, `CategoryTabs`, `FilterBar`, `CollectionCard`, the assist block, `Footer`; `AfoiDeli.pages.category({ lang })`.

**Limitation:** five collections stand in for the 116 stone-look entries, so the «Εμφανίζονται 24 από 116» footer is shown in the `FilterBar` card, not here. Sub-category tabs switch their current state only; they don't load other data.
