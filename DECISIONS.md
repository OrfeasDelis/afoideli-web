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
