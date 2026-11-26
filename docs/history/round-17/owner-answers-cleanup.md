# The owner's answers to the cleanup audit (2026-11-22)

Given on the page "Afoi Deli cleanup audit" between 18:47 and 18:51, then in the chat at 18:52: "All thats needed is answered for now. Continue". He wrote no note. Of 36 answers, 35 are the option the page marked as recommended; one is not, and is marked below. Each line names the finding it settles (`w7-findings.json`).

## What a visitor would notice

| Question | His answer | Settles |
| --- | --- | --- |
| Search: show every match, and say so when there is none? | A visible «no results» line, the true count, and a results page with every match | BR-02 |
| Search: understand everyday Greek? | Word forms, look-alike letters, the wrong keyboard, and a short synonyms list he can edit | BR-03 |
| Technical data on a phone | The table scrolls inside its own box, as on product pages | BR-05 |
| The 19 Zucchetti accessories | List them under «Αξεσουάρ» and on Zucchetti's brand page | BR-06 |
| Brands page: keyboard focus | The same ring as everywhere else | BR-07 |
| Brands page: five makers have no logo | Fetch the five logos from the makers' sites with the downloader | BR-07 |
| The Collections page on a phone | Two across on phones, like the similar collections | BR-22 |
| Three small things a visitor would see | Fix all three (the error page, the empty states' wording, the form's answer without scripts) | BR-14, BR-15, BR-16 |
| Home's category tiles: which brands they name | Only brands with published collections | BR-04 |
| Home's category tiles: which photograph | A category with records shows its own first photograph; the round 12 photograph only where a category is empty | CN-04 |
| Sample data in the review copy | Now: brand pages and tiles from the real records; the three sample pages stay until launch | RD-06, CN-07 |
| Decimal marks on English pages | Figures exactly as printed, in both languages | CN-05 |
| Ceramica Cielo's finish names on Greek pages | Descriptive words in Greek, colour names as printed (as on Itaca) | CN-13 |
| One name for one action | «Κλείστε ραντεβού» / «Book a visit» for every visit, «Αίτημα» / «Enquiry» throughout | CN-15 |
| Greek buttons are nouns; the rules say buttons start with a verb | Keep the buttons and correct the rule | CN-16 |
| «Σκίαστρα» in English | Sunbreaks | CN-31 |
| Five tile collections appear under no «look» | File each under the look its maker prints, where it prints one | CN-26 |
| Greek words: does the rule also cover 4Design's size lines and mill spacing, Street's «prof.» and Testadura's type lines? | Yes, the same rule | wave 6 |
| The two Flaminia seats' nine files | Yes, run the downloader | wave 6 |
| Room photographs in a seat's own gallery | Yes, show them | wave 6 |
| Smile's colour charts | A chart opens at full size when clicked | wave 6 |

## Scale and robustness

| Question | His answer | Settles |
| --- | --- | --- |
| The search list inside every page | Now: load it once, when the search is first opened. Past about 100 collections: search on the server | RD-02, CD-02, BR-09 |
| Pictures in git | Move pictures to a backed-up folder outside git before the next large import | RD-03 |
| The makers' source files have no backup | Copy them to a second place now, and into the server's backups later (he named no place) | RD-01 |
| Records are made three ways | **Keep all four by hand and delete the old importer** (the page recommended collecting Nostromo and Poetica again through the digest) | RD-04, CN-18 |
| The two configurators' importer and its 8 tests | Keep the data, delete the importer and the 8 tests; collect Octo X and Itaca again later | RD-13, CN-19, CD-15 |
| One damaged content file takes every page down | Keep refusing to serve bad content; add an alert and a step in the runbook | CD-06 |
| The publishing API keeps everything for ever | Keep the history, page the lists, drop the extra copies of published uploads | CD-09 |
| The 80% test-coverage rule is not enforced | Make coverage of the server-side code a step of the gate | CN-29 |

## Housekeeping

| Question | His answer | Settles |
| --- | --- | --- |
| The rules file (`CLAUDE.md`) | Adopt the corrected copy, then freeze the file | CN-01 |
| The decisions log's opening rules | Add two short dated notes; rewrite nothing | CN-06 |
| The 42 round 17 reports | Keep them where they are and add a one-page guide to the eight | RD-20 |
| `prompts/aesthetic-review.md` | Move it to `docs/prompts/` | RD-22 |
| Old branches | Delete the superseded ones, keep `wip/step-2` and one backup of the old commit names | RD-10 |
| The design-system preview route | Keep it for now | RD-11 |
| 23 third-party design skills pinned in the repository | Remove the pin file | RD-21 |
