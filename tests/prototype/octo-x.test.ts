import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { octoXData } from "@/components/prototype/configurator/octo-x-data";
import { chooseOcto, exactOcto, OCTO_PATH, octoHref, octoSteps, octoSummary, resolveOcto } from "@/components/prototype/configurator/octo-x";
import { siteTranslator } from "@/components/prototype/messages";

const data = octoXData("el");
const text = { t: siteTranslator("el", "site.configurator"), onRequest: siteTranslator("el", "ds")("onRequest") };
const RAW = join(process.cwd(), "product configurators", "data", "zucchetti-variants.json");

interface RawProduct {
  readonly slug: string;
  readonly variants: readonly { readonly sku: string; readonly variantStatus: boolean }[];
}

/** The supplier's own offered skus of a model, from the raw scrape (which is not in the repository). */
function rawSkus(code: string): readonly string[] {
  const raw = JSON.parse(readFileSync(RAW, "utf8")) as { readonly products: readonly RawProduct[] };
  const product = raw.products.find((entry) => entry.slug === code.toLowerCase());
  return (product?.variants ?? []).filter((variant) => variant.variantStatus).map((variant) => variant.sku);
}

const THREE = [
  { name: "a basin mixer in brushed stainless steel", query: { fn: "basin", g: "single-lever-basin-mixer", m: "ZOX564", f: "x" }, sku: "ZOX564.X" },
  { name: "a built-in shower mixer in PVD Brushed Gold", query: { fn: "shower-bath", g: "built-in-shower-mixer", m: "ZOX5738", f: "xp41" }, sku: "ZOX5738.XP41" },
  { name: "a 3 hole basin mixer with a high spout in PVD Brushed Total Black", query: { fn: "basin", g: "3-hole-basin-mixer", m: "ZOX5516", f: "xp81" }, sku: "ZOX5516.XP81" },
] as const;

describe("Octo X data", () => {
  test("holds 31 models in 23 groups, each in six finishes", () => {
    const models = data.groups.flatMap((group) => group.models);
    expect(data.groups).toHaveLength(23);
    expect(models).toHaveLength(31);
    expect(models.every((model) => model.variants.length === 6)).toBe(true);
  });
});

describe("Octo X configurations", () => {
  test.each(THREE)("$name resolves to the supplier's code", ({ query, sku }) => {
    const resolved = resolveOcto(data, query);
    expect(resolved.variant.sku).toBe(sku);
    expect(octoSummary(data, resolved, text, OCTO_PATH).code).toBe(sku);
  });

  test.skipIf(!existsSync(RAW)).each(THREE)("$name is an offered variant in the raw supplier data", ({ query, sku }) => {
    const resolved = resolveOcto(data, query);
    expect(rawSkus(resolved.model.code)).toContain(sku);
  });

  test.skipIf(!existsSync(RAW))("every combination the steps can reach is an offered variant of the raw supplier data", () => {
    for (const group of data.groups) {
      for (const model of group.models) {
        for (const variant of model.variants) {
          const resolved = resolveOcto(data, { fn: group.fn, g: group.id, m: model.code, f: variant.finish });
          expect(resolved.variant.sku).toBe(variant.sku);
          expect(rawSkus(model.code)).toContain(variant.sku);
        }
      }
    }
  });

  test("a stale or invented value is replaced by the first real option", () => {
    const resolved = resolveOcto(data, { fn: "nonsense", g: "x", m: "ZZZ", f: "pink" });
    expect(resolved.fn).toBe("basin");
    expect(resolved.model.code).toBe("ZOX564");
    expect(resolved.variant.sku).toBe("ZOX564.X");
  });

  test("a model that is not in the chosen group is replaced by the group's first", () => {
    const resolved = resolveOcto(data, { fn: "basin", g: "3-hole-basin-mixer", m: "ZOX564" });
    expect(resolved.model.code).toBe("ZOX5515");
  });

  test("changing the function re-resolves the group and the model but keeps the finish", () => {
    const next = chooseOcto(data, { fn: "basin", g: "single-lever-basin-mixer", m: "ZOX564", f: "xp21" }, "fn", "bidet");
    expect(next).toEqual({ fn: "bidet", g: "single-lever-bidet-mixer", m: "ZOX379", f: "xp21" });
  });

  test("changing only the finish keeps the model", () => {
    const next = chooseOcto(data, { fn: "basin", g: "3-hole-basin-mixer", m: "ZOX5516", f: "x" }, "f", "xp91");
    expect(next).toEqual({ fn: "basin", g: "3-hole-basin-mixer", m: "ZOX5516", f: "xp91" });
  });

  test("the address carries the four choices and nothing else", () => {
    const url = new URL(octoHref(resolveOcto(data, THREE[1].query), OCTO_PATH), "http://localhost");
    expect([...url.searchParams.keys()]).toEqual(["fn", "g", "m", "f"]);
  });

  test("the address carries all four choices and resolves back to the same product", () => {
    const resolved = resolveOcto(data, THREE[1].query);
    const url = new URL(octoHref(resolved, OCTO_PATH), "http://localhost");
    expect(resolveOcto(data, Object.fromEntries(url.searchParams)).variant.sku).toBe("ZOX5738.XP41");
  });
});

describe("Octo X's selection read exactly, as an enquiry names it (follow-up 3 of the security re-check)", () => {
  const queryOf = (href: string) => Object.fromEntries(new URL(href, "http://localhost").searchParams);

  test("every model in every finish the data holds reads back as itself from its address, in either language's page", () => {
    const en = octoXData("en");
    for (const group of data.groups) {
      for (const model of group.models) {
        for (const variant of model.variants) {
          const selection = { fn: group.fn, g: group.id, m: model.code, f: variant.finish };
          expect(exactOcto(data, queryOf(octoHref(selection, OCTO_PATH)))?.variant.sku).toBe(variant.sku);
          // The English page's configurator writes the same ids, which the server reads with the Greek data.
          expect(exactOcto(data, queryOf(octoHref(resolveOcto(en, selection), `/en${OCTO_PATH}`)))?.variant.sku).toBe(variant.sku);
        }
      }
    }
  });

  test.each([
    ["values the data does not hold", { fn: "EVIL", g: "x", m: "y", f: "z" }],
    ["a model of another group", { fn: "bidet", g: "single-lever-bidet-mixer", m: "ZOX564", f: "xp21" }],
    ["a group of another function", { fn: "bidet", g: "single-lever-basin-mixer", m: "ZOX564", f: "x" }],
    ["a finish the model is not made in", { fn: "bidet", g: "single-lever-bidet-mixer", m: "ZOX379", f: "pink" }],
    ["a query that leaves the finish out", { fn: "bidet", g: "single-lever-bidet-mixer", m: "ZOX379" }],
    ["a query of the function alone", { fn: "bidet" }],
    ["no query", {}],
    ["a key the configurator does not read", { fn: "bidet", g: "single-lever-bidet-mixer", m: "ZOX379", f: "xp21", x: "1" }],
  ])("names no selection for %s, where the configurator's page would show its first options", (_label, query) => {
    expect(exactOcto(data, query)).toBeNull();
  });
});

describe("Octo X steps and summary", () => {
  test("the steps list only options of the choices before them", () => {
    const steps = octoSteps(data, resolveOcto(data, { fn: "bidet" }), text);
    expect(steps.map((step) => step.id)).toEqual(["fn", "g", "m", "f"]);
    expect(steps[1]?.options.map((option) => option.value)).toEqual([
      "single-lever-bidet-mixer",
      "built-in-bidet-mixer-with-deck-mounted-spout",
      "wc-bidet-hydrobrush-with-built-in-mixer",
    ]);
  });

  test("a finish option carries its swatch with a size and the supplier's finish code", () => {
    const finishes = octoSteps(data, resolveOcto(data, {}), text)[3]?.options ?? [];
    expect(finishes).toHaveLength(6);
    for (const option of finishes) {
      expect(option.swatch?.width).toBeGreaterThan(0);
      expect(option.note).toMatch(/^X/);
    }
  });

  test("the summary names what is included and what is sold separately, as the source states", () => {
    const summary = octoSummary(data, resolveOcto(data, { fn: "basin", g: "single-lever-basin-mixer", m: "ZOX564" }), text, OCTO_PATH);
    expect(summary.lists.find((list) => list.id === "included")?.items).toEqual(["Αερατέρ", "Εύκαμπτες συνδέσεις"]);
    expect(summary.lists.find((list) => list.id === "separate")?.items).toEqual(["Βαλβίδα εκκένωσης (pop-up)"]);
    expect(summary.notes).toEqual([]);
  });

  test("a built-in model whose source names nothing separate says so, and does not invent a body", () => {
    const summary = octoSummary(data, resolveOcto(data, { fn: "basin", g: "2-hole-built-in-single-lever-basin-mixer", m: "ZOX744" }), text, OCTO_PATH);
    expect(summary.lists.find((list) => list.id === "separate")).toBeUndefined();
    expect(summary.notes).toEqual(["Χωνευτό σώμα ή άλλο εξάρτημα εντοιχισμού: Κατόπιν ερωτήματος."]);
  });

  test("the saved selection and the enquiry carry every choice", () => {
    const summary = octoSummary(data, resolveOcto(data, THREE[0].query), text, OCTO_PATH);
    expect(summary.save.kind).toBe("selection");
    expect(summary.save.sel).toContain("ZOX564.X");
    expect(summary.save.sel).toContain("Ανοξείδωτο ατσάλι βουρτσισμένο");
    expect(summary.save.href).toBe(octoHref({ fn: "basin", g: "single-lever-basin-mixer", m: "ZOX564", f: "x" }, OCTO_PATH));
    expect(summary.enquiry.label).toContain("ZOX564.X");
  });

  test("no price or availability word reaches the summary", () => {
    const json = JSON.stringify(octoSummary(data, resolveOcto(data, THREE[0].query), text, OCTO_PATH));
    expect(json).not.toMatch(/τιμή|€|διαθέσιμο|απόθεμα|παράδοση/i);
  });
});

describe("Octo X in English (round 17)", () => {
  const en = octoXData("en");
  const enText = { t: siteTranslator("en", "site.configurator"), onRequest: siteTranslator("en", "ds")("onRequest") };

  test("the same choices resolve to the same supplier codes in both languages", () => {
    for (const { query, sku } of THREE) {
      expect(octoSummary(en, resolveOcto(en, query), enText, `/en${OCTO_PATH}`).code).toBe(sku);
    }
  });

  test("the summary's lists and notes are in English", () => {
    const summary = octoSummary(en, resolveOcto(en, { fn: "basin", g: "2-hole-built-in-single-lever-basin-mixer", m: "ZOX744" }), enText, `/en${OCTO_PATH}`);
    expect(summary.notes).toEqual(["Built-in body or other in-wall part: on request."]);
    expect(summary.save.href.startsWith(`/en${OCTO_PATH}?`)).toBe(true);
    expect(JSON.stringify(summary)).not.toMatch(/\p{Script=Greek}/u);
  });
});
