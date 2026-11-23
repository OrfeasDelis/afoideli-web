// Numbers for the page, by language (CLAUDE.md, Content rules; the brand book's Voice and content): Greek writes the
// decimal comma, English the point; a unit follows its value after a non-breaking space. A supplier's value is
// printed with its own digits, never rounded and never grouped; in a printed text, a figure and the unit printed after it
// are joined by a non-breaking space (joinUnits). Pure, so components and the command line may use it too.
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
 * The units the makers print after a figure with a space, in the capitals printed, the longest first (round 17, wave 8,
 * CN-20: «250 MM», «140 mm3», «52 N/mm²», «0,08 %», «2.600 kg/m³» as well as «mm», «cm», «l/min» and «bar»). A unit
 * printed against its figure («12V», «12mm») has no space to join and stays as printed.
 */
export const PRINTED_UNITS: readonly string[] = ["kg/m³", "kg/m3", "N/mm²", "N/mm2", "l/min", "mm²", "mm³", "mm2", "mm3", "m²", "m³", "bar", "MM", "CM", "mm", "cm", "kg", "m", "N", "%"];

/** A text as a regular expression matching it literally. */
const literally = (text: string): string => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** A figure, the space after it, and one of the units, standing whole (no letter, digit or degree sign after it). */
const UNIT_AFTER_FIGURE = new RegExp(`(\\d) (?=(?:${PRINTED_UNITS.map(literally).join("|")})(?![\\p{L}\\p{N}°]))`, "gu");

/**
 * A printed text with a non-breaking space between each figure and the unit printed after it, and nowhere else, so that
 * the two stay on one line; every character a reader sees stays as it was, and a value already joined is left alone. The
 * one definition: the digest writes its records with it (scripts/lib/digest/text.ts, CN-20), and the content layer draws
 * every record's values with it (lib/content/resolve; round 17, wave 9, the owner: "Join them when the page is drawn, for
 * every record"), so the stored value never changes.
 */
export function joinUnits(text: string): string {
  return text.replace(UNIT_AFTER_FIGURE, `$1${NBSP}`);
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
