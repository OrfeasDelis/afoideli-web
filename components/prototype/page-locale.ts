// The language of a page, from its route's [locale] segment (round 17: Greek and English). The locale layout already answers
// Not found for any other segment; a page and its metadata read the language again here, typed, and answer Not found too.
import { notFound } from "next/navigation";
import { isLocale } from "@/components/site/i18n";
import type { Locale } from "@/lib/content/constants";

export function pageLocale(segment: string): Locale {
  if (!isLocale(segment)) notFound();
  return segment;
}
