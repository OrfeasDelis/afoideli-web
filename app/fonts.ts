// The single next/font/local definition (SITE_PLAN.md 4.1 and 4.2, step 1.4; deviation 10 in 3.8): the five
// files of the vendored design system, each with the weight and style tokens.json gives it, in its order.
// next/font emits and preloads the files, declares their faces with display swap (the system names none) and
// adds its own metric-matched fallback face; no other fallback is listed, so no family name is written outside
// design-system/. app/[locale]/layout.tsx sets `variable` on <html>, where --font-sans in
// design-system/generated/tokens.css reads it first. next/font takes literals only, so the paths repeat
// tokens.json and the variable repeats FONT_VARIABLE of scripts/build-tokens.ts; tests/app/fonts.test.ts keeps
// them equal.
import localFont from "next/font/local";

export const manrope = localFont({
  src: [
    { path: "../design-system/vendor/fonts/Manrope-300.woff2", weight: "300", style: "normal" },
    { path: "../design-system/vendor/fonts/Manrope-400.woff2", weight: "400", style: "normal" },
    { path: "../design-system/vendor/fonts/Manrope-500.woff2", weight: "500", style: "normal" },
    { path: "../design-system/vendor/fonts/Manrope-600.woff2", weight: "600", style: "normal" },
    { path: "../design-system/vendor/fonts/Manrope-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-manrope",
  display: "swap",
});
