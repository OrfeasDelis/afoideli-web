// The wording and the rhythm of the Poetica page, as pure functions so that they can be tested: kitchens are made to
// measure, so the page shows photographs with a caption and one door line, never a pick-and-choose of finishes.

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

/** The door types of the collection's finish groups: no carcass, no thickness, each once. */
export function doorTypeNames(groups: readonly string[]): readonly string[] {
  const names = groups
    .filter((group) => !group.startsWith("Σκελετός"))
    .map((group) => lowerFirst(group.replace(/,\s*πάχος.*$/u, "").trim()));
  return [...new Set(names)];
}

/** The one paragraph on materials: the door types in words, and who chooses finishes and dimensions. */
export function materialsText(name: string, doorTypes: readonly string[]): string {
  return `Ο κατάλογος της ${name} περιλαμβάνει τους εξής τύπους πόρτας: ${doorTypes.join("· ")}. Τα φινιρίσματα και οι διαστάσεις ορίζονται μαζί με τους σχεδιαστές του showroom.`;
}
