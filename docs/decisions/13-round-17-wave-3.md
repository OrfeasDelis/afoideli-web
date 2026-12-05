## Round 17: the owner's download built into the site, wave 3 (2026-11-21)

**What wave 3 is.** The owner ran the downloader on 21 November (entry above). Wave 3 turns what arrived into records and pictures, puts right what the new pictures brought to light on the family layouts, and builds the four follow-ups the security reviewer asked for on the enquiry form. Same agents and rules as wave 2. Merges: `5f9ebb5` (the enquiry follow-ups) and `1549129` (records and design together). Reports in `docs/round-17/`: `w3-records.md`, `w3-design.md`, and the last section of `w2-enquiries.md`.

**Checks at `1549129` (the orchestrator's own run).** Type check, eslint and stylelint, `content:check` (268 files), vitest (286 files, 4,406 passed, 8 skipped), the production build, and the Chrome suite (311 passed and 2 skipped, plus the 53 controls tests, none failed). `npm run verify` passes 3 of 4; check 3 lists the same colour literals as before, in four stylesheets (`bridge.css`, `home.css`, `restyle-catalogue.css`, `restyle-forms.css`; the wave 2 entry named three). The orchestrator compared Pierre Vive's technical table in the record with the rendered catalogue page 135: every value compared matches. Not run by anyone: Firefox, WebKit, a screen reader, a real mail server, a real host, the production stage.

### Records from the download (round 17, wave 3)

Branch `round-17/w3-records`, seven commits.

- **D-03: Pierre Vive and SensiTerre are their makers' records** (6 and 11 products), digested from Kronos's and Florim's own pages and catalogues. The demo serves neither, nor the six Pierre Vive decor pages; their old addresses redirect in both languages (Mosaico 3x3, whose code is withheld, to the collection). The demo keeps the Kronos and Florim brand pages, Highline, Backwall and Flow.
- **Technical tables read on the rendered page.** Pierre Vive's table (catalogue page 135) has four printed columns (6mm 120x280, 9mm, 9mm GRIP, SKE 2.0) and 19 rows; the rows printed «-» in every column, the pendulum rows and SKE 2.0's load rows are left out. SensiTerre's sheet prints a thickness on each page, so its table has one column per thickness (6, 8,5, 9 and 20 mm); the rows it prints per surface or per colour are left out, and `unknown` names them.
- **Withheld rows.** A size row whose every code is withheld states no size and no surface. PV042, PV057, Mosaico 3x3, Close and SensiTerre's brick stay withheld.
- **Pixel sizes** are measured from the file wherever the collected data gives none.
- **Photographs name a product only where a source ties them.** Every file was viewed before it was tied. Pierre Vive's gallery prints no captions, so its alt texts describe the scene and name the collection.
- **Card pictures.** Itaca: sixteen of Cielo's studio pictures (its other two cards already had one). Enjoy: ten; EJLA50 and EJLA60 keep their earlier photograph, because the picture Cielo's list links shows the basin on a counter while the code line says wall-hung, and `unknown` says so. TERRE: seven. Cielo's files are 1000×750: enough for a card; nothing is upscaled.
- **Drawings.** A product without a photograph may show its maker's dimensioned drawing, cut from its data sheet; its alt text says it is a drawing. Aurelia's twelve cards are such drawings.
- **Aurelia's finish count is withheld** pending Treemme: the page says twelve, the catalogue prints ten. The ten stay listed; no number is stated.
- **Openers (A-15).** Nostromo's and Octo X's are cut at 2400×1200 from the makers' larger files, the same photographs and crops as before.
- **Logos (I-14).** A maker's logo is placed only as the dark-on-light artwork the maker serves, cleaned of everything that is not drawing. Eleven placed (Kronos, Fima, Quadro, Effe, Decor Walther, Ceramica Flaminia, Mutina, Ceramica Cielo, Tubes, Inda, Euval): fifteen of the twenty brands now show one. Not placed: Nicolazzi and Original Parquet (their sites serve light-on-dark artwork only), Treemme (refused), Zucchetti (no saved page holds it), Ceràmica Ferrés (the candidate file is another maker's mark).
- **Kronos (A-29).** Two of the 34 uncaptioned photographs are certainly Crush's journal pictures, and smaller than the files in use, so nothing changed. None matched Giant.

**Open.** Whether the owner's statement on rights (photographs and logos) covers the makers' data-sheet drawings: Aurelia's twelve are cleared under it until he says otherwise, and nothing is published by that. TERRE's towel-rail record says «NIS» and «NNO» are printed nowhere, but its own finish list prints «G1-NIS Satin Nickel» and «G2-NNO Matt Black Nickel»: the `unknown` line is to be corrected and the two photographs may be tied to those finishes. TERRE's three shelf records call their room photographs isolated.

### What the new pictures brought to light (round 17, wave 3)

Branch `round-17/w3-design`, five commits, each measured before and after at 390, 1024 and 1440 in both languages.

- A product without a photograph is a line of its name under its group's cells, in the record's order. This holds in every family with grouped cells, taps included: a frame never stands empty, whether a group has every photograph, some or none.
- A tile band shows each colour's picture in one 4:5 frame: the pair's picture, else the colour's own. A colour the chosen surface's code table does not name is struck through with «Όχι σε {surface}» (`site.collection.notInSurface`); a surface that does not offer the chosen colour moves the choice to one it offers. A band of seven colours or more stands in equal columns.
- A card's count of finishes stands under its words at every width.
- A contained picture of a large, light object on white keeps its own white ground instead of the stone's multiply (`components/ds/Media/light-object.ts`): of 209 isolated card pictures, TERRE's white thermostat and Pierre Vive's Trace Mix. Taps and sanitary packshots stay multiplied (A-04).
- Itaca's floor module 40 and symmetrical cabinet are isolated renders, as the other sixteen.

**Open, for the owner on the family layouts page.** The white thermostat on its own white ground, or blended; a colour the surface does not offer struck through, or hidden. **Found.** Pierre Vive's skirting still shows an empty frame (the tile layout's product grid is not grouped, so the lines rule does not reach it); the white thermostat's own product page still multiplies it.

### The enquiry form after the re-check (round 17, wave 3)

Branch `round-17/w3-enquiries`, four commits.

- The form writes its page's own address in its markup, so a form sent without scripts from a browser that sends no Referer names its page. The server reads no header but the client address, and the address stays one it looks up in content.
- Each attached item is listed once in the email and once among the chips; repeats are dropped silently, since a copy adds no word and the visitor's own saved list makes them. The 50-item limit counts every copy.
- A configurator's query is named only when its data holds every value as given; any other answers «unknownItem». The configurators' own addresses all still send (tested on all 7,698 Itaca selections and all 186 Octo X pairs).
- The per-network window (10 an hour, 30 a day per IPv4 /24 or IPv6 /48) counts only messages handed to the mail server, so refused requests from one address no longer close the form to its neighbours. A full window spends no token. One token still sends one message, and a burst from many networks still stops at 30 an hour. There is no second window for refused requests: they cost the owner nothing, and floods are for the reverse proxy to stop.

**The orchestrator's choices, not yet the owner's word.** The per-address window stays as it is for launch (five refused requests from one address pause the form for that address for ten minutes, and a mobile carrier's address can be shared), with a limit on POST requests at the reverse proxy in the deployment kit.

**Saved tile colours in the email (`8f39ff0`, `c759f5e`, branch `round-17/w4-enquiries`, merged at `9281cbb`).** A colour saved from a tile band carries its colour and surface in its address (`?col=…&sur=…`). The server reads it exactly against the collection's range data and names it in the record's words: collection, colour, surface, and the size, thickness and code where the surface's one size row gives the colour one («Kronos Kore · Kaolin · Natural finish · 5x30 cm - 2”x12” · 8 mm · KO001»). A withheld code is never named. A pair the band strikes through, an id the record does not hold, or any other key answers «unknownItem»; a colour the record leaves unknown is named as a question. A list saved before is named as the collection. Two colours are two items; one colour from either language is one. The tests for this item were written after the code, the coder's session having been cut off.

**The second security re-check (`c759f5e`): merge.** The reviewer attacked the four follow-ups and the tile item on a production build of the review stage: nothing of the visitor's words reached the email, the hidden page field can name only a page the stage serves, no withheld code or struck-through pair was named, 20 parallel messages from one /24 sent exactly 10, and loosening the new readers in a scratch copy made the tests fail in 12 of 13 cases (the check that a collection shows a band is not guarded; it changes nothing with today's content, and one test would close it). What a sender can still do: 5 messages per 10 minutes from one address, 10 an hour from one network, and the site's 30 an hour from three networks, after which the form answers «busy» to everyone. Not exercised: the production stage, `npm run serve` behind a reverse proxy (unchanged by these commits), a real mail provider, Firefox and WebKit.

**Open.** The band's «Ζητήστε δείγματα» is a plain link and does not carry the chosen colour into the request. The chip of a saved colour repeats the colour and surface in its words.

### The family layouts page, retaken

The owner's page "Afoi Deli family layouts" was rebuilt from the build of `1549129`: every picture retaken after scrolling each page through, so no card is empty for not having loaded; Pierre Vive and SensiTerre added under Tiles; the before-and-after pairs rebuilt; two questions added (the white product, the colour a surface does not offer). He had answered nothing on it before the rebuild.

