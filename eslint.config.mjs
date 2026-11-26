// The project's ESLint configuration (flat config), which `npm run lint` finds by its standard name.
// Rules are only ever added here, never disabled.
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// The content boundary: templates (app/**, components/**) import @/lib/content and the pure @/lib/content/routes for
// content, and nothing else: never content/**, the adapters (lib/content/sources), the schemas, the integrity pass or
// the file system, so that a template sees only the data layer's views, never how content is stored or read.
// no-restricted-imports covers import and export declarations, type-only imports and `import x = require(…)`
// included; no-restricted-syntax adds import types (`typeof import("…")`), dynamic import() and require(). Their module
// must be a string literal: a template literal or a computed name cannot be checked, so a template never writes one.
// node:module (createRequire) and process.getBuiltinModule load node:fs without naming it in an import, so they are
// refused as well. tests/lint/boundaries.test.ts proves each form is refused once and the allowed imports stay silent.
const CONTENT_BOUNDARY = "Templates import @/lib/content and the pure @/lib/content/routes only (SITE_PLAN.md 2.11).";
const LITERAL_MODULE = "A template names the module of import() or require() in a string literal, so the content boundary can check it (SITE_PLAN.md 2.11).";
const CONTENT_INTERNALS = String.raw`^(?:@\/|(?:\.\.\/)+)(?:content(?:\/|$)|lib\/content\/(?:sources|schemas|integrity)(?:\/|$))`;
const FILE_SYSTEM = String.raw`^(?:node:)?(?:fs(?:\/promises)?|module)$`;

const contentBoundary = {
  files: ["app/**", "components/**"],
  rules: {
    "no-restricted-imports": [
      "error",
      {
        paths: ["fs", "node:fs", "fs/promises", "node:fs/promises", "module", "node:module"].map((name) => ({ name, message: CONTENT_BOUNDARY })),
        patterns: [{ regex: CONTENT_INTERNALS, message: CONTENT_BOUNDARY }],
      },
    ],
    "no-restricted-syntax": [
      "error",
      ...[CONTENT_INTERNALS, FILE_SYSTEM].flatMap((pattern) => [
        { selector: `ImportExpression[source.value=/${pattern}/]`, message: CONTENT_BOUNDARY },
        { selector: `CallExpression[callee.name="require"][arguments.0.value=/${pattern}/]`, message: CONTENT_BOUNDARY },
        { selector: `TSImportType[source.value=/${pattern}/]`, message: CONTENT_BOUNDARY },
      ]),
      { selector: 'ImportExpression[source.type!="Literal"]', message: LITERAL_MODULE },
      { selector: 'CallExpression[callee.name="require"][arguments.0.type!="Literal"]', message: LITERAL_MODULE },
      { selector: 'Identifier[name="getBuiltinModule"]', message: CONTENT_BOUNDARY },
    ],
  },
};

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  contentBoundary,
  globalIgnores([
    ".next/**",
    "out/**",
    "coverage/**",
    "test-results/**",
    "playwright-report/**",
    "screenshots/**",
    "next-env.d.ts",
    // An original design package, an unmodified copy, there for reference; generated files are script output.
    "design-system/vendor/**",
    "design-system/generated/**",
    // The other original design package: its vendored files and its pages are unmodified copies, and what is generated
    // from it is script output.
    "design-system/floor-bath/vendor/**",
    "design-system/floor-bath/source/**",
    "design-system/floor-bath/generated/**",
    // Collected supplier material for the digest (npm run digest), not site code: git-ignored raw downloads,
    // third-party scripts among them, and the collectors' schemas.
    "scraping/**",
    ".agents/**",
    "reference/**",
  ]),
]);
