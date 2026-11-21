// What a sanitary ware product is, read from its own type line (round 17, R-11): the records name no sub-category for a
// product, so the listing reads the wording, as the fittings layout reads a tap's use (components/floor-bath/collection/
// fittings/model.ts). A washbasin, a WC, a bidet or a bath, in Greek or in English alike (tests/prototype/sanitary-kinds.
// test.ts reads every sanitary record in both languages); anything else is «other». The kind files a product under the
// sanitary ware's sub-categories of the taxonomy: Νιπτήρες, Λεκάνες – Μπιντέ, Μπανιέρες. A record that names a sub-category
// of its own is filed by it instead (catalogue-records.ts).

/** The kinds of sanitary ware, in the listing's order, then «other». */
export const SANITARY_KINDS = ["washbasin", "wc", "bidet", "bath", "other"] as const;
export type SanitaryKind = (typeof SANITARY_KINDS)[number];

/** A text without its accents, in lower case and with one sigma, so that «ΝΙΠΤΗΡΑΣ» reads as «νιπτήρας» does. */
const plain = (text: string): string => text.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("el").replace(/ς/gu, "σ");

/**
 * Each kind's word as a plain type line writes it, in Greek or in English, the first that matches winning: «νιπτήρας» or
 * basin (washbasin, countertop basin), «λεκάνη» or WC or toilet, «μπιντέ» or bidet, «μπανιέρα» or bath (not bathroom). A
 * line that names a WC and a bidet («Λεκάνες και μπιντέ», "wc & bidet") is a WC.
 */
const RULES: readonly { readonly id: Exclude<SanitaryKind, "other">; readonly word: RegExp }[] = [
  { id: "washbasin", word: /νιπτηρ|basin/u },
  { id: "wc", word: /λεκαν|\bwc\b|toilet/u },
  { id: "bidet", word: /μπιντε|bidet/u },
  { id: "bath", word: /μπανιερ|bathtub|\bbath\b/u },
];

/** The kind a type line names: the first rule it matches, else «other». */
export function sanitaryKindOf(type: string): SanitaryKind {
  const text = plain(type);
  return RULES.find((rule) => rule.word.test(text))?.id ?? "other";
}

/** The sanitary ware sub-category of the taxonomy each kind is filed under; «other» is under none. */
const SUB_OF_KIND: Readonly<Record<SanitaryKind, string | null>> = { washbasin: "washbasins", wc: "wc", bidet: "wc", bath: "baths", other: null };

/** The sub-category a type line files a product under, or null for none. */
export function sanitarySubOf(type: string): string | null {
  return SUB_OF_KIND[sanitaryKindOf(type)];
}
