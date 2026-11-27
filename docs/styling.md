# Styling

The site is styled with plain CSS and custom properties. There is no Tailwind, no CSS Modules, no preprocessor and no
CSS-in-JS, and nothing generates a stylesheet: the files under `styles/` are the source. There is one layer. A
component has one stylesheet, and what that sheet says is what the browser draws.

## The files

```
styles/
  index.css        the import list, in cascade order; the only stylesheet the app imports
  tokens.css       every site-wide custom property, once: colours, type, spacing, layout, sizes, motion
  base.css         the page root, reset, focus ring, accessibility helpers, type classes, layout primitives
  components/      one sheet per component of components/ui, named after it: Button -> button.css
  shell/           the site's chrome: header, search, menu, breadcrumb, footer, marks
  pages/           one sheet per page template: home, collection (and its family layouts), product, brands…
  preview.css      the component gallery's own scaffolding; only /ds-preview loads it
```

`app/[locale]/layout.tsx` imports `@/styles/index.css` and nothing else. The gallery's pages add
`@/styles/preview.css`. No component imports a stylesheet.

## Which rule wins

`styles/index.css` imports the sheets in five groups: tokens, base, components, shell, pages. Between two rules of
equal specificity the later one wins, so the order of the groups is part of the design:

- a **component's** sheet says how it looks everywhere;
- the **shell** comes after the components it holds;
- a **page's** sheet comes last and may restyle a component in its place (a card inside a tile collection's range, a
  button inside the product sheet).

A new stylesheet does nothing until it is added to `index.css`, in its group. Within the components group the order is
the component library's own; keep a new component near the ones it resembles.

## Tokens

`styles/tokens.css` has two tiers, in this order:

1. **The palette and the raw scales**: `--paper`, `--paper2`, `--ink`, `--muted`, `--line`; the type steps
   (`--text-base`, `--t-page`, `--t-display`, `--t-section`, `--t-card`, `--t-lead`, `--label-size`, `--kicker-size`);
   weights; the spacing steps (`--space-*`) and the page's rhythm; `--g` (the page's side margin, which grows with the
   window) and `--max` (the widest column, 1560px).
2. **The roles** that read them: `--color-text-primary`, `--color-surface-page`, `--color-border-subtle`,
   `--color-focus-ring` and the rest. Sheets read either tier: most rules read the palette directly (`var(--ink)`,
   `var(--line)`), and the component library's older rules read roles.

A sheet may define a custom property of its own for local use (`--fb-c-small` in `pages/collection.css`); a couple
of dozen are defined that way. `tokens.css` is the only file that may hold a colour value or a font family. `npm run verify` (its third check) fails on a colour
or a font family written anywhere else, so a new colour starts as a token here. Several values were chosen for
contrast and say so in their comment (`--muted` and the secondary text were darkened to pass WCAG AA on paper): read the
comment before changing one.

## Class names

| Prefix | What it is | Where its rules are |
| --- | --- | --- |
| `ad-` | A component of `components/ui`, in block, element, modifier form: `ad-card`, `ad-card__media`, `ad-btn--primary` | `styles/components/` |
| `fb-` | A part of a page template or of the chrome: `fb-home-hero`, `fb-tile-slab` | `styles/pages/`, `styles/shell/` |
| `site-` | A piece the site adds to a component or a page: `site-main`, `site-optionlist__row` | The sheet of the component or page it belongs to |
| none | The design's own classes, about seventy of them: `shell` (the page's column), `kicker`, `hbtn` (the text button), `crumb`, `header`, `footer`, `page-hero`, `brand-card` | `styles/base.css`, `styles/shell/`, `styles/pages/` |
| `type-` | The type classes: `type-h1`, `type-body`, `type-caption` | `styles/base.css` |

The class names are part of each component's contract: the parity tests (`tests/parity`) compare a component's markup
and classes with the original design package's template, and the behaviour hooks select on some of them. Rename a class
in the markup, its sheet and its tests together.

## Breakpoints

A stylesheet cannot read a custom property in a media query, so the widths are numbers in the sheets, and
`components/site/widths.ts` is their one definition for TypeScript (`sizes` attributes, `useMediaQuery`).
`tests/site/widths.test.ts` fails if a sheet uses a width the module does not name.

- **Window widths** (`@media`): phones to 760px, the collapsed menu to 1050px, wide layouts from 1051px. Home's tiles
  have one of their own, 900px.
- **Container widths** (`@container page`): the components of `components/ui` respond to the width of `div.ad-page`,
  not the window, at 600px and 1024px.

## Where to change what

| To change | Edit |
| --- | --- |
| A colour, a type size, a spacing step, site-wide | Its custom property in `styles/tokens.css` |
| How a component looks everywhere | `styles/components/<component>.css`; its markup is `components/ui/<Component>/` |
| The header, menu, breadcrumb or footer | `styles/shell/`; their markup is `components/shell/` |
| One page's layout | That template's sheet in `styles/pages/`; its markup is `components/templates/` |
| A product family's collection page | `styles/pages/collection-tile*.css` or `collection-fittings*.css`, and `FAMILIES` in `components/templates/collection/model.ts` |
| The gallery's frame | `styles/preview.css` |

## Working on styles

- `npm run dev`, then <http://localhost:3000>: a saved stylesheet shows in the open page without a reload.
- `/ds-preview` is the component gallery: every component of `components/ui` in its states (hover, focus, selected,
  disabled, open, error), with demo data. Check a component change there as well as on a page.
- `npm run lint` runs Stylelint on `styles/**/*.css`. Its rules catch mistakes only: a value or selector the browser
  would drop, a declaration that another one in the same block silently overrides. It does not see one rule
  overriding another.
- Three guards will stop a careless change, each with a message that names the file:
  - a colour or font family outside `tokens.css` (`npm run verify`);
  - a width that `components/site/widths.ts` does not name (`tests/site/widths.test.ts`);
  - a new literal type value (`font-size: 13px`) in a sheet: `tests/lint/type-literals.test.ts` counts the ones the
    sheets already hold in `type-literals.json` (426 today) and fails on one more. Use a type class or a token; the
    list is meant only to shrink;
  - an animation named without its `@keyframes`, or `@keyframes` nothing names (`tests/lint/keyframes.test.ts`).

  The colour check runs only after a build (`npm run verify`); the others run with the unit tests.

## Rules of the design that the CSS carries

`CLAUDE.md` has the full list. The ones a stylesheet change most easily breaks:

- **Greek.** Uppercase labels are deliberate, and Greek capitals take no accents (`lang="el"` makes the browser drop
  them). Large headings keep a line height of at least 1: accented capitals and descenders collide below that.
- **Focus.** Every interactive element shows a 2px ring at a 2px offset on keyboard focus; on ink and over photographs
  the ring is paper. Never remove an outline without a replacement.
- **Reduced motion.** Under `prefers-reduced-motion: reduce` nothing moves; `base.css` sets every duration to zero.
- **Square geometry**, hairlines, and one shadow for what floats. No gradients except over photographs.
- **Contrast.** Text and control borders meet WCAG 2.2 AA on the grounds they are used on.

## Known rough edges

These were found while the styles were consolidated, on 26 November 2026. The consolidation changed nothing a visitor
sees, so the first three are as they were before it. The second is a side effect of the old override layer: the
original component hides the button from 1024px, and a later rule for every filter button showed it again.

1. **The breadcrumb's «…» button does not reveal the hidden items.** Below 1050px a long trail hides its middle items
   behind «…». Clicking it hides the button, and the items stay hidden: the rule that hides them outranks
   `.crumb.expanded li` (`styles/shell/breadcrumb.css`).
2. **The «Φίλτρα» button of the phone filter sheet shows at every width**, beside the filters themselves on a desktop
   (`ad-filterbar__sheetbtn`, `styles/components/filter-bar.css`).
3. **The clay tone of the request areas is drawn nowhere.** `--site-color-surface-request` is defined and tested, and
   the request band takes `--paper2` from a later rule.
4. **Two greys for secondary text.** `--muted` (28 uses) and `--color-text-secondary`, which reads
   `--muted-on-reference` (87 uses). Both pass AA on paper; no test holds either value to its contrast.
5. **Page sheets still hold some overrides.** Component sheets are folded to one rule per selector. In `styles/pages/`
   a few elements are still styled through two classes with the later rule winning (`.page-hero h1` and
   `.fb-page-hero h1`); folding those is safe to do one page at a time.
6. `.photo-note` in the footer has rules and is never rendered.
7. `SYSTEM_PAGE_MAX` (1440) in `components/site/widths.ts` is the width the component library's `sizes` attributes
   assume; the page's real widest column is `PAGE_MAX` (1560).

## How this was checked

The consolidation was accepted on a before-and-after comparison in Chrome: 159 pages at four window widths, and the 26
gallery pages at three. Every screenshot was identical (636 and 78), and so was the computed style of every element,
with `:hover`, `:focus` and `:active` forced on every element of 39 pages, except the inherited font size and line
height of two wrapper elements that paint no text (`div.ad-page` and the toast's live region).

That comparison ran under reduced motion, where nothing moves, and so missed one thing: the first version of the merge
lost the `@keyframes` of Home's three animations. They were restored the same day, the check above was added, and the
comparison was run again with motion allowed (35 pages at three widths and the gallery, with each page's animations
and their keyframes compared): identical. The build's `@keyframes`, `@font-face` rules and media and container
conditions were also compared with the earlier build's as sets: the same.

## If you read the decision log

Until 26 November 2026 the styles were three layers, and `docs/DECISIONS.md` and `docs/history/` name them: the
first design package's generated `tokens.css` and vendored `bundle.css`; `styles/site.css`; and, on the site's pages
only, the generated `floor-bath.css` with `styles/floor-bath/` (`bridge.css`, three `restyle*.css` sheets, the page
sheets), every override scoped under a wrapper, `div.site-frame`. All of that is now the files above. The two original
design packages remain in `design-system/` for reference; nothing there is loaded as a stylesheet.
