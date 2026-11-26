// The four supplied lockups (design-system/vendor/assets/Logos and the original Logo README): Greek and Latin, each in
// ink for light grounds and in paper for ink. They are imported where they are, never copied
// (components/ui/vendored-assets.d.ts), and chosen by the page's language, so a page cannot show the other language's
// lockup.
import type { StaticImageData } from "next/image";
import { hasLocale } from "next-intl";
import enInk from "@/design-system/vendor/assets/Logos/afoideli-logo-en-ink.svg";
import enPaper from "@/design-system/vendor/assets/Logos/afoideli-logo-en-paper.svg";
import grInk from "@/design-system/vendor/assets/Logos/afoideli-logo-gr-ink.svg";
import grPaper from "@/design-system/vendor/assets/Logos/afoideli-logo-gr-paper.svg";
import { routing, type Locale } from "@/i18n/routing";

/**
 * The ground under the logo: light (color-surface-page, -subtle or -sunken) takes the ink lockup; ink
 * (color-surface-inverse, the footer) takes the paper one.
 */
export type LogoGround = "light" | "ink";

const LOCKUPS: Readonly<Record<Locale, Readonly<Record<LogoGround, StaticImageData>>>> = {
  el: { light: grInk, ink: grPaper },
  en: { light: enInk, ink: enPaper },
};

/** The lockup for a page's language and ground: Greek on Greek pages, Latin on English pages. */
export function lockupFor(locale: string, ground: LogoGround): StaticImageData {
  if (!hasLocale(routing.locales, locale)) throw new Error(`The logo has no lockup for the language "${locale}"`);
  return LOCKUPS[locale][ground];
}
