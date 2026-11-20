// Numbers for the page, by language (CLAUDE.md, Content rules; the brand book's Voice and content): Greek writes the
// decimal comma, English the point; a unit follows its value after a non-breaking space. A supplier's value is
// printed with its own digits, never rounded and never grouped. Pure, so components may use it too.
import type { Locale } from "./content/constants.ts";

export const NBSP = " ";

const DECIMAL_MARK: Readonly<Record<Locale, string>> = { el: ",", en: "." };
const KILOBYTE = 1000;
const MEGABYTE = 1000 * KILOBYTE;

/** The number with its own digits: 8.25 -> "8,25" in Greek, "8.25" in English. */
export function formatDecimal(value: number, locale: Locale): string {
  if (!Number.isFinite(value)) throw new RangeError(`format: ${value} is not a finite number`);
  return String(value).replace(".", DECIMAL_MARK[locale]);
}

/** "120×280" + "cm" -> "120×280 cm", joined by a non-breaking space. */
export function withUnit(value: string, unit: string): string {
  return `${value}${NBSP}${unit}`;
}

/**
 * A value the site computes (never a supplier's), with a fixed number of decimals in the language's notation: 1.25 with
 * one decimal is "1,3" in Greek, "1.3" in English. The configurators' file sizes, computed from bytes, are written so.
 */
export function formatFixed(value: number, digits: number, locale: Locale): string {
  if (!Number.isFinite(value)) throw new RangeError(`format: ${value} is not a finite number`);
  return value.toFixed(digits).replace(".", DECIMAL_MARK[locale]);
}

export function formatMeasure(value: number, unit: string, locale: Locale): string {
  return withUnit(formatDecimal(value, locale), unit);
}

/**
 * A file's size as the system's downloads show it ("9,4 MB"): whole kilobytes below one megabyte, megabytes with one
 * decimal above (SI units). The size is the file's own, not a supplier value, so it is rounded for display.
 */
export function formatFileSize(bytes: number, locale: Locale): string {
  if (!Number.isFinite(bytes) || bytes <= 0) throw new RangeError(`format: ${bytes} is not a positive number of bytes`);
  const kilobytes = Math.max(1, Math.round(bytes / KILOBYTE));
  if (kilobytes < KILOBYTE) return withUnit(String(kilobytes), "kB");
  return withUnit((bytes / MEGABYTE).toFixed(1).replace(".", DECIMAL_MARK[locale]), "MB");
}
