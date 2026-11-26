// The head of Original Parquet's Impregnati (headStatements, components/templates/collection/model.ts) does not repeat
// the seven named formats in one long «Μεγέθη» line, since the band's sizes tab lists them, and it states the thickness
// once, as printed, with the asterisk whose note («*», the nominal top layer) the record's legend keeps. Each format's
// row in the sizes tab keeps its own printed thickness.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { headStatements } from "@/components/templates/collection/model";
import { siteTranslator } from "@/components/pages/messages";
import { getCollection, type Application } from "@/lib/content";
import { readFileSync } from "node:fs";

const SLUG = "original-parquet-impregnati";
/** The thickness as printed, its last figure joined to its unit by a non-breaking space, as every figure is. */
const THICKNESS = "mm. 15 (nobile 4\u00A0mm.)*";
const stored = JSON.parse(readFileSync(`content/collections/${SLUG}.json`, "utf8")) as {
  keyFacts: { label: { el: string; en: string } }[];
  thickness: unknown[];
  formatLegend: { badge: string; meaning: { el: string; en: string } }[];
  unknown: string[];
};
const appLabel = (application: Application): string => application;

describe("Impregnati's head", () => {
  it("has no sizes key fact, and one thickness, as printed with its asterisk", () => {
    expect(stored.keyFacts.map((fact) => fact.label.en)).toEqual(["Wood species", "Codes"]);
    expect(stored.thickness).toEqual([THICKNESS]);
  });

  it("keeps the note the asterisk refers to in the legend under the sizes", () => {
    expect(stored.formatLegend.find((entry) => entry.badge === "*")?.meaning).toEqual({ el: "Ονομαστικό πάχος ευγενούς στρώσης +/- 0,5\u00A0mm", en: "Nominal top layer +/- 0.5\u00A0mm" });
  });

  it.each(["el", "en"] as const)("states the thickness once and no sizes line on the %s page", async (locale) => {
    const view = await getCollection(locale, SLUG);
    if (view === null) throw new Error("no Impregnati");
    const facts = headStatements(view, appLabel, siteTranslator(locale, "site.collection")).facts;
    const thickness = facts.filter((fact) => fact.value.includes("nobile"));
    // The head joins a thickness's last unit with a non-breaking space (thicknessValue), as it does for every record.
    expect(thickness.map((fact) => fact.value.replace(/ /g, " "))).toEqual([THICKNESS.replace(/\u00A0/g, " ")]);
    expect(facts.map((fact) => fact.label)).not.toContain(locale === "el" ? "Μεγέθη" : "Sizes");
    expect(facts.some((fact) => /width|πλάτος/.test(fact.value))).toBe(false);
  });

  it("keeps each format's own printed thickness in the sizes tab", async () => {
    const view = await getCollection("el", SLUG);
    expect(view?.formats._?.map((row) => row.thickness)).toEqual([THICKNESS, THICKNESS, THICKNESS, "mm. 15 (nobile 4\u00A0mm.)", "mm. 15 (nobile 4\u00A0mm.)", "mm. 15 (nobile 4\u00A0mm.)", "mm. 15 (nobile 4\u00A0mm.)"]);
  });

  it("says in unknown which sources print the asterisk", () => {
    expect(stored.unknown.some((line) => line.startsWith("The English page prints the plank formats' thickness «mm. 15 (nobile 4 mm.)*»"))).toBe(true);
  });
});
