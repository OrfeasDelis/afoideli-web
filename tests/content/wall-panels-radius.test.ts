// Round 17, wave 6: 4Design prints a minimum bending radius once per line («MINIMUM BENDING RADIUS 100 MM» on Arch's page,
// 250 MM on Wave's, Milled's, Deco laser's, Quadra's and Bark's; the sheets of Arch, Wave, Milled and Bark print the same);
// Geometric cover's page and sheets print none. Each line states its radius as a key fact, as its page prints it, so the
// collection's head says it once; a line that prints none states none. Each pattern keeps the radius its line prints.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { headStatements } from "@/components/floor-bath/collection/model";
import { siteTranslator } from "@/components/prototype/messages";
import { getCollection, type Application } from "@/lib/content";
import { readdirSync, readFileSync } from "node:fs";
import { nbsp } from "../../scripts/lib/digest/text.ts";

interface Fact {
  readonly label: { readonly el: string; readonly en: string };
  readonly value: unknown;
}
const LABEL = { el: "Ελάχιστη ακτίνα κάμψης", en: "Minimum bending radius" };
const read = (path: string) => JSON.parse(readFileSync(path, "utf8")) as { keyFacts: Fact[]; collection?: string };
const collected = JSON.parse(readFileSync("scraping/4DESIGN/DECORATIVES/data/collected.json", "utf8")) as {
  products: { line: string; specs: { label: string | null; value: string }[] }[];
};
const LINES = collected.products.map((line) => ({ line: line.line, slug: `4design-${line.line.toLowerCase().replace(/\s+/g, "-")}`, printed: line.specs.find((spec) => spec.label === "MINIMUM BENDING RADIUS")?.value ?? null }));
const radiusOf = (facts: readonly Fact[]) => facts.filter((fact) => fact.label.en === LABEL.en);
const appLabel = (application: Application): string => application;

describe("4Design's bending radius, a key fact of each line", () => {
  it("reads the seven lines' printed radii: Arch 100 MM, Geometric cover none, the others 250 MM", () => {
    expect(Object.fromEntries(LINES.map(({ line, printed }) => [line, printed]))).toEqual({
      Arch: "100 MM",
      Wave: "250 MM",
      Milled: "250 MM",
      "Geometric cover": null,
      "Deco laser": "250 MM",
      Quadra: "250 MM",
      Bark: "250 MM",
    });
  });

  it.each(LINES)("$line states its printed radius once, or none", ({ slug, printed }) => {
    const facts = radiusOf(read(`content/collections/${slug}.json`).keyFacts);
    // As printed, the figure joined to its unit by a non-breaking space (CN-20).
    expect(facts).toEqual(printed === null ? [] : [{ label: LABEL, value: nbsp(printed) }]);
  });

  it.each(LINES.filter(({ printed }) => printed !== null))("$line's head states it in both languages", async ({ slug, printed }) => {
    for (const locale of ["el", "en"] as const) {
      const view = await getCollection(locale, slug);
      if (view === null) throw new Error(slug);
      const facts = headStatements(view, appLabel, siteTranslator(locale, "site.collection")).facts;
      expect(facts.filter((fact) => fact.label === LABEL[locale]).map((fact) => fact.value), `${slug} ${locale}`).toEqual([nbsp(printed ?? "")]);
    }
  });

  it("leaves each pattern's own radius as its line prints it", () => {
    const products = readdirSync("content/products").filter((name) => name.startsWith("4design-"));
    expect(products).toHaveLength(88);
    for (const name of products) {
      const product = read(`content/products/${name}`);
      const printed = LINES.find(({ slug }) => slug === product.collection)?.printed ?? null;
      expect(radiusOf(product.keyFacts).map((fact) => fact.value), name).toEqual(printed === null ? [] : [nbsp(printed)]);
    }
  });
});
