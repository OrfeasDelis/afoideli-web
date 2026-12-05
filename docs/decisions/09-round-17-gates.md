## Gates that report what is open (round 17, 2026-11-20)

> **Note of 2026-11-22.** This entry is GitHub's line: written on GitHub on 2026-11-20, never pulled to the owner's computer, and merged into round 17 on 2026-11-22. Its «round 17» and «round 18» are not this log's round 17, whose waves 1 to 8 follow.

**The request (2026-11-19 and 20).** The user asked for the repository to be read for inconsistencies and for "the coding side of things" to be cleared up and, shown three fixes, wrote "go against main". Branch `cleanup/truthful-gates`, on top of `bbebb23`, opened as a pull request against `main`; this entry merges nothing. Rounds 15 and 16, which their entries describe as not pushed, are on `main` since 2026-11-19.

**What changed, one commit each.** No page, style or record is touched.
- `4cd060e` `npm run verify`. Check 1 asks for a page in each language the build serves (a language is served when its home page is) and names the language it left out once, in its summary; a record whose address answers with a redirect is still listed, and its line says so. Check 3 leaves the suppliers' own logos in `public/brands/` alone, and the Floor + Bath build test holds no colour or font literal of its own. Check 1 lists 12 addresses where it listed 201 (three placeholder brands, nine Poetica compositions); check 3 lists the 36 lines of `styles/floor-bath/` where it listed 40.
- `d655b19` Stylelint. 27 rules that report what a browser would drop or silently override; `no-duplicate-selectors` is left off, since five selectors are repeated by section. The sixteen stylesheets pass unchanged. The tokens-only guard of `SITE_PLAN.md` 4.1 is still not written.
- `3135f38` `tests/e2e/global-styles.spec.ts`. The three tests that failed since round 13 read the first design system's shell on the preview route, where it stands unbridged and in both languages. No assertion changed; they skip on a build made without the preview route.

**Checks.** eslint, stylelint, tsc, the 265 tests of `tests/scripts`, and Playwright in Chromium (202 passed, 2 skipped, none failed). `npm run verify` still fails two of its four checks, on what is listed above. The whole unit suite passed at `bbebb23` (220 files, 3630 passed, 8 skipped) and was not run again: only `scripts/verify.ts`, its tests and the Floor + Bath build test changed. Not run: Firefox, WebKit, the controls project.

**My choices, awaiting the user's word.** A language counts as served by its home page. A redirect is still a failure of check 1, only named as one. `public/brands/` is exempt from check 3.

**Open, found by the same reading and not changed.** Only the Tiles listing reads the records: the other category pages, the brand pages (`RECORD_BRAND_IDS`, `BrandRecordView.tsx`) and the header search (the demo index) do not see a record the agent API publishes. `CLAUDE.md` and `SITE_PLAN.md` 4.1 and 4.6 describe a stage long past. English, the placeholder seed and the colour literals of `styles/floor-bath/` each need the user's decision. `generateStaticParams` and `dynamicParams` no longer decide what is served.

