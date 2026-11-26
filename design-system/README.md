# design-system

The two original design packages the site was built from, kept unchanged for reference, and one generated file.
The site's styles are the files under `styles/`, written by hand (`docs/styling.md`); nothing in this folder is loaded
as a stylesheet. A change to how the site looks is made in `styles/` and `components/`, never here.

| Folder | What it holds |
| --- | --- |
| `vendor/` | The component package: each component's template (`components/bundle.js`), stylesheet (`components/bundle.css`) and preview page, the tokens (`tokens.json`), the Manrope fonts, the logos and icons, a demo catalogue with its images, and the brand book (`README.md` and the numbered notes). `components/ui/` was built from it. |
| `floor-bath/` | The layouts package, Floor + Bath: the header, menu, footer and page compositions the site's pages are drawn in. `vendor/` holds its stylesheets and scripts, `source/` its pages (`pages/*.dc.html`) and their data. |
| `generated/` | `demo-assets.ts`, written by `npm run demo-assets:build` (`scripts/build-demo-assets.ts`). |

## What reads it

The site:

| File | Read by |
| --- | --- |
| `vendor/fonts/Manrope-300.woff2` to `Manrope-700.woff2` | `app/fonts.ts`, through `next/font/local` |
| `vendor/assets/Logos/afoideli-logo-{gr,en}-{ink,paper}.svg` | `components/ui/Logo/lockups.ts`, typed by `components/ui/vendored-assets.d.ts` |
| `vendor/data/catalogue-demo.json` | `components/ds-preview/demo/data.ts`, for the gallery at `/ds-preview` and the three demonstration products shown at the review stage (`components/pages/demo-catalogue.ts`) |
| `generated/demo-assets.ts`, and through it the demo's images and its one PDF in `vendor/assets/` | `components/ds-preview/demo/assets.ts`, for the same pages |

Three content records, `content/site/settings.json` and the two showrooms', name `vendor/data/catalogue-demo.json`
and `vendor/components/bundle.js` as the source of their facts.

The scripts and the tests:

| File | Read by |
| --- | --- |
| all of `vendor/` | `scripts/ds-verify.ts` |
| `vendor/MANIFEST.json` | `scripts/build-demo-assets.ts` and its test, `tests/parity/assets.ts`, `tests/parity/components/Icon.test.tsx` |
| `vendor/data/catalogue-demo.json` | `scripts/build-demo-assets.ts` and its test, `tests/content/seed.test.ts` |
| `vendor/components/bundle.js` | `tests/fixtures/system-bundle.ts`, which runs the original templates for the parity tests (`tests/parity/`) and, through `tests/fixtures/overlay-fixture.ts`, for `tests/e2e/global-styles.spec.ts` |
| `vendor/components/*/preview.html` | `tests/parity/previews.ts`, used by the parity tests and the gallery's tests in `tests/app/` |
| `vendor/components/bundle.css` | `tests/parity/attributes.ts` and `tests/parity/components/Search.test.tsx`, which read the original's own rules |
| `vendor/components/` | `tests/app/ds-preview-pages.test.tsx`, which holds the gallery to one page per component of the package |
| `vendor/tokens.json` | `tests/parity/tokens.ts`, `tests/app/fonts.test.ts`, `tests/app/filter-bar-preview.test.tsx`, `tests/site/request-token.test.ts` |
| `vendor/fonts/` | `tests/scripts/woff2.test.ts` (every weight covers monotonic Greek and has tabular figures), `tests/app/fonts.test.ts` |
| `vendor/assets/` | `tests/security/images.test.ts`, `tests/vitest/static-images.test.ts`, `tests/parity/component-parity.test.tsx` |
| `generated/demo-assets.ts` | `tests/app/preview-links.ts` |

Nothing reads `floor-bath/`. The markup of `components/shell/` and `components/templates/` follows its layouts, and
their comments name the original each part follows (`floor-bath/vendor/_ds_nav.js`, `floor-bath/source/pages/…`).

## What guards it

`npm run ds:verify` (`scripts/ds-verify.ts`, a step of `npm run check`) fails unless `vendor/` matches
`vendor/MANIFEST.json` byte for byte: every file the manifest lists, each with its recorded SHA-256, and no other file.
`.gitattributes` keeps git from converting the line endings of `vendor/`, which would change its bytes.
`tests/scripts/build-demo-assets.test.ts` fails when `generated/demo-assets.ts` differs from what its script writes.
Nothing checks `floor-bath/`: leave it as it is too.

ESLint skips this folder and `tsconfig.json` skips `vendor/`. `npm run verify` does not scan the folder for colour
values or font families, since the packages carry their own, but counts it among the build's inputs: a file here newer
than the build stops verify until the site is built again.
