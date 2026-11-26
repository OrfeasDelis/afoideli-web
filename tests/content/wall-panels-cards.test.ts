// The patterns of a 4Design line share one type line («Techno Veneers», «Διακοσμητικές σειρές»), which tells no card
// from another. Where the records hold facts that tell one pattern from another, the cards state them in their facts
// line, as the pattern's page states them: the finish thickness and the mill spacing on Arch, Wave and Milled, the mill
// spacing on Geometric cover. The radius is the same on every pattern of a line, so no card states it; Bark, Deco laser
// and Quadra hold no fact that differs, so their cards state none. The values kept off the pages stay off the cards.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { readdirSync, readFileSync } from "node:fs";

type Text = string | { readonly el: string; readonly en: string };
interface Stored {
  readonly name: string;
  readonly collection: string | null;
  readonly keyFacts: readonly { readonly label: { readonly el: string; readonly en: string }; readonly value: Text }[];
  readonly cardFacts?: readonly { readonly el: string; readonly en: string }[];
}
const SHOWN: Readonly<Record<string, readonly string[]>> = {
  "4design-arch": ["Finish thickness", "Mill spacing"],
  "4design-wave": ["Finish thickness", "Mill spacing"],
  "4design-milled": ["Finish thickness", "Mill spacing"],
  "4design-geometric-cover": ["Mill spacing"],
  "4design-bark": [],
  "4design-deco-laser": [],
  "4design-quadra": [],
};
const products = readdirSync("content/products").map((name) => JSON.parse(readFileSync(`content/products/${name}`, "utf8")) as Stored);
const ofFourDesign = (product: Stored): boolean => product.collection?.startsWith("4design-") === true;
const patterns = products.filter(ofFourDesign);
const side = (value: Text, locale: "el" | "en") => (typeof value === "string" ? value : value[locale]);

describe("4Design's cards state the facts that tell its patterns apart", () => {
  it("writes each pattern's card facts from its own key facts, on the fields that differ within its line", () => {
    expect(patterns).toHaveLength(88);
    for (const product of patterns) {
      const fields = SHOWN[product.collection ?? ""] ?? [];
      const expected = product.keyFacts
        .filter((fact) => fields.includes(fact.label.en))
        .map((fact) => ({ el: `${fact.label.el}: ${side(fact.value, "el")}`, en: `${fact.label.en}: ${side(fact.value, "en")}` }));
      expect(product.cardFacts ?? [], product.name).toEqual(expected);
    }
  });

  it("keeps the withheld values off the cards", () => {
    const facts = (name: string) => (patterns.find((product) => product.name === name)?.cardFacts ?? []).map((fact) => fact.en.split(":")[0]);
    expect(facts("ARCH S3P3")).toEqual(["Finish thickness"]);
    expect(facts("ARCH S11P37")).toEqual(["Mill spacing"]);
    expect(facts("WAVE P23.5")).toEqual(["Finish thickness"]);
    expect(facts("WAVE P30")).toEqual(["Finish thickness"]);
    expect(patterns.some((product) => (product.cardFacts ?? []).some((fact) => /radius/i.test(fact.en)))).toBe(false);
  });

  it("gives no other product card facts", () => {
    expect(products.filter((product) => !ofFourDesign(product) && product.cardFacts !== undefined).map((product) => product.name)).toEqual([]);
  });

  it("hands the facts to the cards of the line's page, in each language", async () => {
    const el = await getCollection("el", "4design-arch");
    const en = await getCollection("en", "4design-arch");
    const card = (view: typeof el, name: string) => view?.products.items.find((item) => item.name === name)?.facts?.map((fact) => fact.replace(/ /g, " "));
    expect(card(el, "ARCH S15P28")).toEqual(["Πάχος φινιρίσματος: 15,6 mm", "Απόσταση φρεζαρίσματος: 28 mm"]);
    expect(card(en, "ARCH S15P28")).toEqual(["Finish thickness: 15,6 mm", "Mill spacing: 28 mm"]);
    const geometric = await getCollection("el", "4design-geometric-cover");
    expect(card(geometric, "HIP HOP")).toEqual(["Απόσταση φρεζαρίσματος: Μεταβλητή"]);
    const bark = await getCollection("el", "4design-bark");
    expect(bark?.products.items.every((item) => item.facts === undefined)).toBe(true);
  });
});
