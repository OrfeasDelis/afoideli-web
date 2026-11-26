// The single next/font/local definition: the five font files of the original design package
// (design-system/vendor/fonts), each with the weight and style the package's tokens.json gives it, in its order. The
// fonts load through next/font rather than the package's own @font-face rules, so that the files are preloaded and a
// metric-matched fallback face is added; next/font declares the faces with display swap (the package names none) and no
// other fallback is listed, so no family name is written outside design-system/. app/[locale]/layout.tsx sets
// `variable` on <html>, where the tokens' --font-sans (styles/tokens.css) reads it first. next/font takes literals
// only, so the paths repeat tokens.json and the variable repeats the name the tokens read; tests/app/fonts.test.ts
// keeps them equal.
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
