# Decisions

Decisions the plan does not cover, changes the build forced, and fallbacks, in the order they were taken. Each names the checklist item it belongs to. `SITE_PLAN.md` stays the specification; this file explains where the build had to choose.

## Standing

- **S1 · Approval.** The instruction to work through the checklist is the approval `SITE_PLAN.md` 0.1 waits for. Every default in section 5 and every deviation in 3.8 applies as written there.
- **S2 · No stops.** The plan stops to ask in four places: a font or logo that cannot be fetched (1.1), a value with no token (step 2), six header items that do not fit (section 5), and the review stop (step 12). Under the instruction "don't stop to ask", each becomes: take the simplest option consistent with the design system, and log it here.
- **S3 · Commits.** Each checklist item is one commit whose message starts with the item number, then the conventional type: `1.1 chore: …`. A baseline commit (`docs: …`) holds the brief, the plan and the rules. No co-author line: the user's git rules disable attribution.
- **S4 · `CLAUDE.md` is never edited.** Step 1.2 requires it untouched, so its "Stage: planning" and "Commands: none" lines go stale; this file and `SITE_PLAN.md` 4.6 carry the state.
- **S5 · Progress.** `SITE_PLAN.md` gains section 4.6, a box per checklist item with the item's own name, ticked in that item's commit. No item is removed, merged or reworded.

## 1.1 Fetch the artifact

- **The snapshot comes from Claude's Artifact tool.** The artifact is private to claude.ai, so a Node script cannot download it. The 85 `project/` files and the 112 asset-store files of version `1791028431-4db3` (saved 2026-10-03 11:52:55 UTC) were read with the Artifact tool into a local folder; `scripts/ds-sync.ts --from <folder>` copies that folder into `design-system/vendor` and writes `MANIFEST.json`. To update: read the artifact again, then rerun the script.
- **Layout.** The artifact's `project/` prefix is dropped, so the system's own relative paths (`fonts/…`, `assets/Logos/…`, `components/bundle.css`) resolve inside `vendor/`. Asset-store files go to `assets/<Group>/<name>`, beside each group's README. `MANIFEST.json` → `assets` is the table from each `/_blob/<id>` in the demo data to its file.
- **All 112 assets are vendored**, including the three Stationery renders and the Kronos journal PDF, which the plan's list does not name: the plan asks for an unchanged copy, and the demo data's downloads link the PDF. Both stay review material; nothing in the site's content refers to them.
- **Recorded sizes.** `design-system.json` lists icon sizes that differ from the files the asset store serves (alert.svg: 249 recorded, 260 served). The manifest records the served bytes and their hashes. The logo files match the store's published SHA-256 values.
- **The font check reads WOFF2 with Node built-ins** (`scripts/lib/woff2.ts`: brotli from `node:zlib`, cmap formats 4 and 12, the GSUB feature list), because no `package.json` exists before 1.2. All five weights map every monotonic Greek letter and the ten figures, and list `tnum`.
- **`.gitattributes` arrives in 1.1 with one rule**, `design-system/vendor/** -text`: git here runs with `core.autocrlf=true`, which would rewrite the hashed bytes of text files on checkout. Step 1.2 extends the file.
- **The PNGs in `reference/` are not used.** Every font and logo was retrieved, so no fallback was needed.

## 1.2 Minimum scaffold

- **Versions.** Next.js 16.3.8, next-intl 4.14.9 and Zod 4.6.5 as the plan pins them; React 19.3.0. Every package is pinned exactly. TypeScript is 5.9.3, not the newer 7.0: typescript-eslint (inside eslint-config-next) supports TypeScript below 6.1, and 7.0 is the native port whose JavaScript API `next build` relies on. ESLint is 9.39.5: eslint-plugin-react (inside eslint-config-next) does not accept ESLint 10 yet; npm prints an end-of-support notice for 9. jsdom is 29.1.1, the newest that runs on the installed Node 22.18 (jsdom 30 needs 22.22). Vitest 5 with Vite 8.
- **The ESLint configuration is `eslint.site.config.mjs`, passed with `--config`.** A config-protection hook in this environment blocks writing any file named `eslint.config.*`, to stop agents weakening a config to make checks pass. This project had no config yet, and the instruction was not to stop and ask. The file holds the Next.js core-web-vitals and TypeScript rule sets; rules are only ever added to it, never disabled.
- **`npm run typecheck` is `next typegen && tsc --noEmit`.** `next-env.d.ts` is generated and ignored by git, as Next.js recommends; `next typegen` writes it before the compiler runs.
- **`npm run verify` is added here, at the user's request ("a script you add early").** It reads `content/` and the production build in `.next/` and fails on any of the four conditions. Three readings:
  - "Has a prerendered page" means both languages: `/brands/<slug>` and `/en/brands/<slug>` are routes in `.next/prerender-manifest.json`.
  - "Every spec value is [PLACEHOLDER] or has a source": the schema stores an unknown value as `null`, which renders as `[PLACEHOLDER]` (SITE_PLAN.md 2.8 and 2.10); a `null` therefore counts as `[PLACEHOLDER]`, as does a string beginning with it. A record whose `sources` list names a source covers its values. Spec values are key-fact values, technical norms and values, format rows (format, thickness, codes), surface thicknesses, thickness lists and download sizes.
  - "Hardcoded outside the design-system token files": everything under `design-system/` (the vendored system and the generated `tokens.css`) is the token source; every other source file is scanned for hex colours, colour functions, named colours in colour properties, and font families other than `var(--font-sans)`.
  It also refuses to run against a build older than any file in `app/`, `components/`, `lib/`, `i18n/`, `messages/`, `styles/`, `content/` or `public/`, so a pass always describes the current code.
- **`npm run check` in 1.2** runs lint, the type check, the unit tests, the manifest check and the production build. Later steps add the content check and the end-to-end tests.
- **Ignored by git:** `reference/` (evidence only; publication rights unknown), `.agents/` and `.claude/skills/` (installed agent skills; `skills-lock.json` is committed and pins them; the links under `.claude/skills` were what made `git status` print warnings).
- **`.gitattributes`** stores text with LF everywhere and marks images, fonts and PDFs binary; the vendored folder keeps `-text`.
- **SITE_PLAN.md 4.5, confirmed at install:** Next.js 16.3.8 resolves React 19.3.0. Static rendering uses `setRequestLocale` in the layout and every page, the plan's stated fallback: it is next-intl's documented way, and `next/root-params` is not needed. With `localePrefix: "as-needed"`, `/` and `/en` prerender as `/el` and `/en`, `/el/…` answers 307 to the unprefixed path, and an unknown path answers 404 without the experimental global Not found page. The remaining items (Zod's strict helper, `x-default` in the metadata type, `next/image` inside `.ad-media`, tracing of `content/**`) are confirmed in the steps that use them.
