import { defineRouting } from "next-intl/routing";

// Greek at the root, English under /en, by the owner's decision. No detection and no cookie, so `/` is
// always Greek and no visitor is redirected by language; `/el/…` redirects to the unprefixed path.
export const routing = defineRouting({
  locales: ["el", "en"],
  defaultLocale: "el",
  localePrefix: "as-needed",
  localeDetection: false,
  localeCookie: false,
  alternateLinks: false,
});

export type Locale = (typeof routing.locales)[number];
