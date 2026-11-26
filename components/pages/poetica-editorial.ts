// The wording and the rhythm of the Poetica page, as pure functions so that they can be tested: kitchens are made to
// measure, so the page shows photographs with a caption and one door line, never a pick-and-choose of finishes. The record's
// door types are read from its Greek or its English groups alike (round 17); the page's own words are messages.
import type { Translate } from "@/components/site/i18n";

/** How wide a photograph stands in the content grid: the reading column, the page width, or the window's edges. */
export type PhotoWidth = "content" | "wide" | "full";

/** The sequence's rhythm: no two neighbours alike, and the window-wide photograph never the first. */
const RHYTHM: readonly PhotoWidth[] = ["wide", "content", "full", "wide", "content", "wide", "full", "content", "wide"];

export function photoWidth(index: number): PhotoWidth {
  return RHYTHM[index % RHYTHM.length] ?? "content";
}

const lowerFirst = (text: string): string => text.charAt(0).toLocaleLowerCase("el") + text.slice(1);
const upperFirst = (text: string): string => text.charAt(0).toLocaleUpperCase("el") + text.slice(1);

/** «Poetica 1 — σύνθεση με νησίδα»: the name, then the type as the source prints it. */
export function compositionCaption(name: string, type: string): string {
  return `${name} — ${lowerFirst(type)}`;
}

/** The door finishes the legend prints, which the composition's summary already gives after its type; null when it gives none. */
export function doorLine(summary: string, type: string): string | null {
  const prefix = `${type}, `;
  if (!summary.startsWith(prefix)) return null;
  const rest = summary.slice(prefix.length).trim();
  return rest === "" ? null : upperFirst(rest);
}

/** A group that names the carcass, not a door: «Σκελετός κουζίνας», «Kitchen structure». */
const CARCASS = /^Σκελετός|\bstructure$/iu;
/** A group's thickness, after its door type: «, πάχος 2,2 cm», «, 2.2 cm thick». */
const THICKNESS = /,\s*(?:πάχος.*|[\d.,]+\s*cm thick)$/u;

/** The door types of the collection's finish groups: no carcass, no thickness, each once. */
export function doorTypeNames(groups: readonly string[]): readonly string[] {
  const names = groups.filter((group) => !CARCASS.test(group)).map((group) => lowerFirst(group.replace(THICKNESS, "").trim()));
  return [...new Set(names)];
}

/** The one paragraph on materials: the door types in words, and who chooses finishes and dimensions (site.collection messages). */
export function materialsText(name: string, doorTypes: readonly string[], t: Translate): string {
  return t("materialsText", { name, types: doorTypes.join("· ") });
}
