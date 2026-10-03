# Token package

## Files

| File | What it is | Use it for |
| --- | --- | --- |
| `tokens.json` | The source of truth: every token as a list entry with its value and a usage note, grouped by family | Editing tokens; any tool that reads this system |
| `tokens.css` | Generated from `tokens.json`: CSS custom properties, one `.type-*` class per text style and the Manrope `@font-face` rules | The first stylesheet of any page or theme |
| `handoff/tokens.dtcg.json` | A W3C design-tokens (DTCG) snapshot of `tokens.json` with aliases kept | Build tools such as Style Dictionary or a WordPress `theme.json` generator. Regenerate it when tokens change; `tokens.json` wins on any difference |
| `components/bundle.css` | Component styles written only with these tokens | Components and layouts |

## Three tiers

1. **Base** (`base-*`): raw values. `base-ink` #231F20 and `base-paper` #FFFFFF come from the supplied stationery; the stone scale, error red and confirmation teal are proposed.
2. **Semantic** (`color-*`, `space-section`, `type-*`, `layout-*`, `size-*`): roles. Components use these. Example: `color-text-secondary` → `base-stone-600`.
3. **Component** (`button-primary-bg`, `input-border`, `card-media-bg`, `chip-selected-bg`, `header-bg`, `footer-bg`): one component's decision, aliased to a semantic role. Change a component here without touching the roles.

## Names

Token names use hyphens because they become CSS custom properties. The brief's dotted names map one to one:

| Concept | Token | CSS |
| --- | --- | --- |
| `color.text.primary` | `color-text-primary` | `var(--color-text-primary)` |
| `color.surface.page` | `color-surface-page` | `var(--color-surface-page)` |
| `space.section` | `space-section` | `var(--space-section)` |
| `type.productName` | `type-product-name` | class `.type-product-name` |

## Families

| Family | Count | Notes |
| --- | --- | --- |
| Colour | 54 | 16 base, 28 semantic, 10 component; one light theme |
| Type | 21 styles, 1 family, 5 font files | Manrope 300–700; `-sm` styles for containers below 600px |
| Spacing | 18 | 4px base scale plus `space-section`, `space-section-sm`, `space-card-row`, `space-card-text` |
| Radius | 2 | `radius-none`, `radius-xs` |
| Shadow | 2 | `shadow-none`, `shadow-overlay` |
| Layout | 14 | Width, margins, gutters, columns, breakpoints, measure, header heights |
| Size | 12 | Touch target, controls, icons, swatches, logo, lead rule |
| Border | 4 | Hairline, control, strong, rule |
| Aspect | 6 | Image frames |
| Duration · easing | 3 · 2 | Motion; 0 under reduced motion |
| Z index | 4 | Header, popover, drawer, toast |

## Using them

```css
.collection-intro { padding-block: var(--space-section); background: var(--color-surface-page); }
.collection-intro .facts { color: var(--color-text-secondary); gap: var(--space-2); }
.collection-intro .cta { min-height: var(--size-control-lg); background: var(--button-primary-bg); color: var(--color-on-action-primary); border-radius: var(--radius-xs); }
@container page (max-width: 599px) { .collection-intro { padding-block: var(--space-section-sm); } }
```

```html
<h1 class="type-h1">Pierre Vive</h1>
<p class="type-body-lg">Φόρος τιμής στη φυσική πέτρα…</p>
```

Set text with the generated `.type-*` classes (or the bundle's `.ad-h1`, `.ad-body` …) rather than re-declaring font values. Breakpoints are container widths, so the same component works in a 390px column and a 1440px page.

## In a WordPress theme

Load `tokens.css` and `bundle.css` as the theme's base styles. If the block editor is used, generate the `theme.json` palette from the semantic colour roles (not the base scale), the font family from `type.families`, and the spacing sizes from the spacing family, using `handoff/tokens.dtcg.json`. Keep the token names, so templates, CSS and editor settings speak the same language.
