// Stylelint runs on every hand-written stylesheet (`npm run lint`: styles/**/*.css, which is styles/site.css and the
// Floor + Bath layer in styles/floor-bath/). These rules catch mistakes only: a value, property, unit, function or
// selector the browser would drop, and a declaration another one silently overrides. They say nothing about style.
// The guard that keeps site.css to tokens and site- classes (SITE_PLAN.md 4.1) is still to come with step 2; it cannot
// cover styles/floor-bath/ as that layer stands, which holds colour literals and viewport queries by its own design
// (DECISIONS.md, round 13). `no-duplicate-selectors` is left off: five selectors are repeated on purpose, by section.
const config = {
  rules: {
    "annotation-no-unknown": true,
    "at-rule-no-unknown": true,
    "block-no-empty": true,
    "color-no-invalid-hex": true,
    "comment-no-empty": true,
    "custom-property-no-missing-var-function": true,
    "declaration-block-no-duplicate-custom-properties": true,
    "declaration-block-no-duplicate-properties": [true, { ignore: ["consecutive-duplicates-with-different-values"] }],
    "declaration-block-no-shorthand-property-overrides": true,
    "declaration-property-value-no-unknown": true,
    "font-family-no-duplicate-names": true,
    "function-calc-no-unspaced-operator": true,
    "function-linear-gradient-no-nonstandard-direction": true,
    "function-no-unknown": true,
    "keyframe-block-no-duplicate-selectors": true,
    "media-feature-name-no-unknown": true,
    "named-grid-areas-no-invalid": true,
    "no-duplicate-at-import-rules": true,
    "no-invalid-double-slash-comments": true,
    "no-invalid-position-at-import-rule": true,
    "property-no-unknown": true,
    "selector-anb-no-unmatchable": true,
    "selector-pseudo-class-no-unknown": true,
    "selector-pseudo-element-no-unknown": true,
    "selector-type-no-unknown": true,
    "string-no-newline": true,
    "unit-no-unknown": true,
  },
};

export default config;
