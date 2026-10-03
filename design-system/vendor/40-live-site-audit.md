# afoideli.gr audit

The live site is the baseline for content, routes and customer journeys. This audit covers what the design system can change; it does not authorise edits to the live site.

**Method and limits.** On 2026-10-03 these pages were read as fetched page content (text, links, labels and structure): the Greek and English home pages, Προϊόντα, Πλακάκια (GR and EN), Όψη πέτρας, Είδη υγιεινής, Μπαταρίες, the Fantini listing, the Nostromo and Mystone Travertino product pages, Brands, Moodboard and Επικοινωνία. Rendering the site in a browser was blocked in this working environment, so layout, image crops, type, mobile behaviour, performance and accessibility of the live site were not observed and are not claimed. What a page did not show is reported for that page only.

## Keep, improve, remove, missing

**Keep**
- The eleven product categories, their order and the tile sub-categories by look.
- Brands as a route into the catalogue (about 70 manufacturers).
- Two showrooms with full addresses, two phones each, email and opening hours.
- Greek first with an English version; product search in the header.
- Manufacturer PDFs on product pages (Nostromo, Mystone Travertino).
- The navigation: Αρχική, Εταιρεία, Προϊόντα, Brands, Moodboard, Επικοινωνία.
- The positioning line: advising private and professional clients on interior and exterior spaces since 1986.

**Improve**
- Greek pages show English sub-category labels: «Stone Look», «Concrete Look», «Wood Look».
- Product facts are prose or hidden in tabs (Περιγραφή, Επιπλέον πληροφορίες, Λήψεις, Σχετικά Προϊόντα). Mystone Travertino lists colours and sizes inside the description; Nostromo has about 25 words and ten finish names.
- Brand logos link to `/shop/?filter_factory=…`, a shop route for a catalogue that sells nothing online.
- The contact form asks for name, phone, email and message only: no product, request type or showroom.
- The Kriezotou 7 showroom is called «Αθήνα» on the contact page; the business calls it Kolonaki.
- English parity: the English tiles page shows different counts (Stone Look 120 against 116 on the Greek page) and a «Wall Coverings (61)» sub-category the Greek page doesn't list.
- Copyright lines disagree: «© Αφοι Δελή 2025» on the Greek home page, «2024» and «2023» together on the English home page. The navigation reads «Προιόντα» without the diaeresis.

**Remove**
- Placeholder prices «1 €» on the Fantini listing and the Nostromo page, «Προσθήκη στο καλάθι» with a quantity field, and sorting by price and popularity.
- The «Compare», «Quick view», «Add to wishlist» button cluster on every listing card.
- The share bar (Facebook, Twitter, Pinterest, LinkedIn, Telegram) at the top of every page.
- Home-page slides titled «Homepage» with placeholder images.

**Missing**
- Filters on long listings: «Όψη πέτρας» shows «Προβάλλονται όλα - 116 αποτελέσματα» with sorting only.
- A contextual enquiry that names the product, a sample request and a showroom appointment route.
- Structured ranges: which colour exists in which size, surface and thickness.
- Set scope for faucets (visible part, concealed body).
- Typed downloads with format and size.
- A distinction between unknown and unavailable options.
- Captions naming the products in contextual photographs. The Moodboard listing links to articles, not to products (inside the articles was not checked).

## Five priority issues

| # | Issue (observed) | Design-system answer | Proof |
| --- | --- | --- | --- |
| 1 | Shop semantics without a shop: «1 €» placeholder prices, «Προσθήκη στο καλάθι», price sorting, the Compare / Quick view / Wishlist cluster | No prices, carts or quantities anywhere; one primary enquiry action per view (`Button`, `InfoPanel`); `Shortlist` replaces wishlist and compare, keeping selections and ending in one enquiry | ProofModel, Shortlist |
| 2 | Long unfiltered listings: 116 stone-look results on one page, sorting only | `FilterBar` with facets the data supports, live count, chips, reset and an empty state; `CollectionCard` groups colours and sizes so one card stands for a collection | ProofCategory |
| 3 | Thin or prose-only product information hidden in tabs | `RangeExplorer` (colour × surface → sizes, thickness, codes), `FormatMatrix`, `SpecTable`, `Swatch` with readable names, `SetScope`, typed `Downloads` | ProofCollection, ProofModel |
| 4 | No route to ask about a specific product, request samples or book a showroom | `EnquiryForm` with request types and attached products, opened from every product context; `ShowroomCard` booking; the assist block under listings | ProofCollection, ProofModel, ProofKitchen, EnquiryForm |
| 5 | Inconsistent names and languages: English labels on Greek pages, different Greek and English counts and categories, «Αθήνα» against Kolonaki, three copyright years | Greek labels in `CategoryTabs`; one name per entity in the data; Greek-first parity rules; `Footer` with one copyright line; `ShowroomCard` naming | ProofCategory, ProofResponsive, Footer |
