// The page's language and its words, as the prototype's views and their pure models take them (round 17: the site is
// Greek and English). A component reads the language with useSiteLocale and its words with next-intl's useTranslations
// (getTranslations on an async server page); a pure model, which cannot call a hook, is given the translator as a
// parameter (Translate), so the same rule gives the same page in both languages. No word is written here.
import { useLocale } from "next-intl";
import { LOCALES, type Locale } from "@/lib/content/constants";

/** A translator of one namespace of the site's messages, as useTranslations and getTranslations give it. */
export type Translate = (key: string, values?: Readonly<Record<string, string | number>>) => string;

/** A count's unit in the page's language, singular and plural: «συλλογή» for one, «συλλογές» for any other number. */
export interface CountUnit {
  readonly one: string;
  readonly other: string;
}

/** Whether a value is one of the site's languages. */
export function isLocale(value: string): value is Locale {
  return (LOCALES as readonly string[]).includes(value);
}

/** One of the site's languages, from an address's segment or next-intl; any other value is an error, never a fallback. */
export function asLocale(value: string): Locale {
  if (!isLocale(value)) throw new RangeError(`"${value}" is not a language of the site (${LOCALES.join(", ")})`);
  return value;
}

/** The page's language, in a component: next-intl's, set by the page (setRequestLocale) or the provider. */
export function useSiteLocale(): Locale {
  return asLocale(useLocale());
}

/** A count's unit from the messages: the group `key` holds `one` and `other` (units.collections.one, units.collections.other). */
export function unitOf(t: Translate, key: string): CountUnit {
  return { one: t(`${key}.one`), other: t(`${key}.other`) };
}
