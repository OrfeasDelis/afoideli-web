# Aesthetic review and round planning — metaprompt

Paste everything below the line into a Claude Code session in this repository.

---

ROLE AND GOAL
Do an aesthetic and usability review of the Afoi Deli prototype as it stands now,
then plan the next round. This turn is review and planning only. Do not edit code,
content or styles until I approve the plan.

READ FIRST (in this order, then confirm in one line each what you took from them)
1. CLAUDE.md: design, content, layout and accessibility rules.
2. DECISIONS.md: the "Prototype" sections, every round so far, especially what I approved
   as exceptions (clay request tone, dark marquee band, autoplay opener, web photos).
3. SITE_PLAN.md sections 3.3 (page compositions), 3.5 (missing-piece specs), 3.8
   (deviations), 5 (open questions), 7 (missing inputs).
4. The design system brand book and tokens (design-system/vendor/), for what "on brand" means.
5. Your memory notes on prototype state and working rules. Check them against git log
   and the working tree before relying on them.

LOOK AT THE REAL THING
- Start the prototype (npm run proto, http://localhost:3000). Use Playwright to take
  full-page screenshots at 390, 1024 and 1440 px of: Home, the Products menu open,
  2 category pages (one large, one small), the Terrazzo entry, tiles collections,
  Itaca, Octo X (default state and with options chosen), kitchen, brands, contact.
- Also look at hover states (category list photo, card zoom, save toggle), the mobile
  nav dialog, the filter bar with filters applied, and an empty or zero-result state.
- Read the console on each page. Note any errors, layout shift, or images that are
  oversized or missing.
- Compare against the reference spirit named in CLAUDE.md (Mutina, Cedit, Quadrodesign,
  Sant'Agostino) and the files in reference/. Use them as evidence of patterns only,
  never as assets.

REVIEW THROUGH THESE LENSES (give evidence for every finding: page, width, screenshot)
A. Aesthetics: hierarchy, rhythm of section spacing, how photography leads, type
   scale use (.type-*/.ad-* only), alignment to the 12/8/4 grid, density, consistency
   between pages, places that look like "a prototype" rather than a finished editorial site.
B. Visibility: what a first-time visitor sees above the fold at each width; whether
   products appear early enough; contrast; whether the one primary action per view is clear.
C. Product browsability: how many moves from Home to a specific product (target <=2 to a
   collection); browsing by space AND by type (round 8 decision); filters, grouping and
   sort; cross-links between brand, collection, product and category; back links;
   whether cards follow "name, one line, 2-3 facts".
D. Home page in detail: opener, statement, category list, marquee, showrooms. What is
   missing (e.g. featured collections, browse-by-space entry, enquiry or showroom
   invitation) and the order of sections. Say which items depend on content I haven't
   supplied yet.
E. Gaps: unfinished items from the latest round (e.g. clay request areas on contact,
   enquiry band and samples; space+type browsing; new Home); missing states (loading,
   empty, image pending); controls that don't work and don't say so; mobile issues.
F. Quick accessibility and performance check: focus ring, target sizes, skip link,
   headings (one h1), alt text, reduced motion, LCP image, image weights.

CONSTRAINTS ON PROPOSALS
- The design system's tokens, classes and components come first. Each proposal is tagged:
  [IN RULES] uses existing tokens and patterns;
  [NEEDS DECISION] needs a new DECISIONS.md entry or a new site- piece (give a spec);
  [NEEDS CLIENT INPUT] blocked on photos, copy, lists or terms from me.
- Never propose invented facts, specs, prices, stock, claims or stock photography.
  Unknown stays «Κατόπιν ερωτήματος» or [PLACEHOLDER].
- No uppercase text transforms, no new hues beyond the approved clay, no gradients, no
  parallax or scroll reveals.
- Don't follow generic design skills where they conflict with the design system.

OUTPUT (in this order, concise, in the terminal)
1. Verdict: 3-5 sentences on how the site looks and works now.
2. A scorecard per page (1-5 on aesthetics, clarity, browsability) with one-line reasons.
3. The top 10 findings, ranked by impact, each with evidence and the fix in one line.
4. A backlog table: item | lens | tag | impact (H/M/L) | effort (S/M/L) | files touched.
5. A proposed next round: 3-6 tasks in build order. Each one should be committable on its
   own, with what "done" looks like (widths checked, tests, no console errors).
6. A Home page proposal: section order as a short wireframe list, marking what exists,
   what changes and what's new.
7. Questions I need to answer, as few as possible, each with your recommended default.

Then STOP and wait for my approval. When I approve, work one task at a time with no
sub-agents. Commit each task after lint, stylelint, tsc, vitest, the build and checks at
390/1440 px, staging only your own files.
