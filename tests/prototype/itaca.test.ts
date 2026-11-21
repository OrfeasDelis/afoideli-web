import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { itacaData } from "@/components/prototype/configurator/itaca-data";
import {
  chooseItaca,
  exactItaca,
  ITACA_PATH,
  itacaHref,
  itacaSteps,
  itacaSummary,
  resolveItaca,
  selectionOf,
  selectionQuery,
  type ItacaSelection,
} from "@/components/prototype/configurator/itaca";
import type { Query } from "@/components/prototype/configurator/query";
import type { StepView } from "@/components/prototype/configurator/types";
import { siteTranslator } from "@/components/prototype/messages";

const data = itacaData("el");
const text = { t: siteTranslator("el", "site.configurator"), onRequest: siteTranslator("el", "ds")("onRequest") };
const RAW = join(process.cwd(), "product configurators", "data", "cielo-itaca.json");

interface RawProduct {
  readonly id: number;
  readonly articleCodes: readonly string[];
  readonly finishGroups: readonly { readonly finishes: readonly { readonly code: string }[] }[];
}

function rawProduct(id: string): RawProduct | undefined {
  const raw = JSON.parse(readFileSync(RAW, "utf8")) as { readonly products: readonly RawProduct[] };
  return raw.products.find((entry) => String(entry.id) === id);
}

const THREE = [
  { name: "an on-top washbasin in gloss white with overflow", query: { t: "on-top", o: "with", cc: "ceramic-bl" }, product: "343", code: "ITLAOTR" },
  { name: "a suspended cabinet 128 in gloss black with a wooden cabinet", query: { t: "cabinet", c: "suspended", w: "128", cc: "ceramic-n", cf: "wood-ro" }, product: "353", code: null },
  { name: "a central floor-standing cabinet in lacquer Talco", query: { t: "cabinet", c: "central", cf: "lacquer-tl" }, product: "354", code: null },
] as const;

const optionOf = (steps: ReturnType<typeof itacaSteps>, step: string, value: string) =>
  steps.find((entry) => entry.id === step)?.options.find((option) => option.value === value);

describe("Itaca configurations", () => {
  test.each(THREE)("$name resolves to a product of the data", ({ query, product, code }) => {
    const resolved = resolveItaca(data, query);
    expect(resolved.product.id).toBe(product);
    expect(itacaSummary(data, resolved, text, ITACA_PATH).code).toBe(code);
  });

  test.skipIf(!existsSync(RAW)).each(THREE)("$name is a product of the raw supplier data with those finishes", ({ query }) => {
    const resolved = resolveItaca(data, query);
    const raw = rawProduct(resolved.product.id);
    const codes = new Set((raw?.finishGroups ?? []).flatMap((group) => group.finishes.map((finish) => finish.code)));
    expect(raw).toBeDefined();
    for (const id of [resolved.cc, resolved.cf]) if (id !== null) expect(codes).toContain(data.finishes[id]?.code);
  });

  test.skipIf(!existsSync(RAW))("every finish the data offers for a product is in that product's raw finish lists", () => {
    for (const product of Object.values(data.products)) {
      const raw = rawProduct(product.id);
      const codes = new Set((raw?.finishGroups ?? []).flatMap((group) => group.finishes.map((finish) => finish.code)));
      for (const entry of product.finishes) expect(codes).toContain(data.finishes[entry.id]?.code);
    }
  });

  test("the six cabinet combinations that exist are the six cabinet products", () => {
    const products = [
      ["floor", "90"], ["suspended", "90"], ["floor", "128"], ["suspended", "128"], ["central", undefined], ["symmetrical", undefined],
    ].map(([c, w]) => resolveItaca(data, { t: "cabinet", c: c as string, ...(w === undefined ? {} : { w }) }).product.id);
    expect(products).toEqual(["350", "351", "352", "353", "354", "382"]);
  });

  test("a stale or invented value is replaced by a default", () => {
    const resolved = resolveItaca(data, { t: "x", c: "y", cc: "pink", a: "fit", o: "maybe" });
    expect(resolved.product.id).toBe("343");
    expect(resolved.cc).toBe("ceramic-bl");
    expect(resolved.a).toBe("fit");
    expect(resolved.o).toBe("without");
  });

  test("the address carries the choices the product has and nothing else", () => {
    const keys = (query: Record<string, string>) => [...new URL(itacaHref(resolveItaca(data, query), ITACA_PATH), "http://localhost").searchParams.keys()];
    expect(keys({ t: "pedestal" })).toEqual(["t", "cc", "a"]);
    expect(keys(THREE[1].query)).toEqual(["t", "c", "w", "cc", "cf", "a"]);
  });

  test("the address carries the choices and resolves back to the same product", () => {
    const resolved = resolveItaca(data, THREE[1].query);
    const url = new URL(itacaHref(resolved, ITACA_PATH), "http://localhost");
    expect(resolveItaca(data, Object.fromEntries(url.searchParams)).product.id).toBe("353");
  });
});

describe("Itaca steps", () => {
  test("a type without a cabinet keeps the cabinet and width options, unavailable, with the reason", () => {
    const steps = itacaSteps(data, resolveItaca(data, { t: "pedestal" }), text);
    for (const value of ["floor", "suspended", "central", "symmetrical"]) {
      expect(optionOf(steps, "c", value)).toMatchObject({ status: "unavailable", note: "Δεν διατίθεται με την επιλογή «Νιπτήρας με κολώνα»" });
    }
    expect(optionOf(steps, "w", "90")?.status).toBe("unavailable");
    expect(steps.find((step) => step.id === "cf")).toBeUndefined();
  });

  test("a cabinet with one width keeps the widths, unavailable, with the cabinet as the reason", () => {
    const steps = itacaSteps(data, resolveItaca(data, { t: "cabinet", c: "central" }), text);
    expect(optionOf(steps, "w", "128")).toMatchObject({ status: "unavailable", note: "Δεν διατίθεται με την επιλογή «Κεντρικό επιδαπέδιο»" });
    expect(optionOf(steps, "c", "central")?.status).toBeUndefined();
  });

  test("floor and suspended cabinets offer both widths", () => {
    const steps = itacaSteps(data, resolveItaca(data, { t: "cabinet", c: "suspended" }), text);
    expect(optionOf(steps, "w", "90")?.status).toBeUndefined();
    expect(optionOf(steps, "w", "128")?.status).toBeUndefined();
  });

  test("a ceramic colour the product does not list stays visible and unavailable", () => {
    const steps = itacaSteps(data, resolveItaca(data, { t: "on-top" }), text);
    expect(optionOf(steps, "cc", "ceramic-ol")?.status).toBe("unavailable");
    expect(optionOf(steps, "cc", "ceramic-bl")?.status).toBeUndefined();
    expect(optionOf(steps, "cc", "ceramic-bl")?.swatch?.width).toBeGreaterThan(0);
  });

  test("the overflow step belongs to the oval washbasin and the cabinet finish to cabinets", () => {
    const ids = (query: Record<string, string>) => itacaSteps(data, resolveItaca(data, query), text).map((step) => step.id);
    expect(ids({ t: "on-top" })).toEqual(["t", "c", "w", "cc", "o", "a"]);
    expect(ids({ t: "round" })).toEqual(["t", "c", "w", "cc", "a"]);
    expect(ids({ t: "cabinet" })).toEqual(["t", "c", "w", "cc", "cf", "a"]);
  });

  test("the fitting is documented for the oval washbasin, and unknown for the others", () => {
    expect(optionOf(itacaSteps(data, resolveItaca(data, { t: "on-top" }), text), "a", "fit")?.status).toBeUndefined();
    expect(optionOf(itacaSteps(data, resolveItaca(data, { t: "round" }), text), "a", "ask")?.status).toBe("unknown");
  });

  test("choosing the fitting adds its finishes", () => {
    const next = chooseItaca(data, { t: "on-top" }, "a", "fit");
    const steps = itacaSteps(data, resolveItaca(data, selectionQuery(next)), text);
    expect(steps.at(-1)?.id).toBe("af");
    expect(steps.at(-1)?.options.map((option) => option.note)).toContain("NM");
  });

  test("changing the type keeps the colour when the new product lists it, else the first", () => {
    expect(chooseItaca(data, { t: "on-top", cc: "ceramic-n" }, "t", "pedestal").cc).toBe("ceramic-n");
    expect(chooseItaca(data, { t: "pedestal", cc: "ceramic-ol" }, "t", "on-top").cc).toBe("ceramic-bl");
  });
});

describe("Itaca summary", () => {
  test("the oval washbasin's code is the printed one for the overflow chosen", () => {
    expect(itacaSummary(data, resolveItaca(data, { t: "on-top" }), text, ITACA_PATH).code).toBe("ITLAO");
    expect(itacaSummary(data, resolveItaca(data, { t: "on-top", o: "with" }), text, ITACA_PATH).code).toBe("ITLAOTR");
  });

  test("a washbasin the source prints no code for says so, and does not invent one", () => {
    const summary = itacaSummary(data, resolveItaca(data, { t: "pedestal" }), text, ITACA_PATH);
    expect(summary.code).toBeNull();
    expect(summary.notes[0]).toContain("Κωδικός: Κατόπιν ερωτήματος.");
  });

  test("the symmetrical cabinet lists its six printed codes without mapping them", () => {
    const summary = itacaSummary(data, resolveItaca(data, { t: "cabinet", c: "symmetrical" }), text, ITACA_PATH);
    expect(summary.code).toBeNull();
    for (const code of data.symmetricalCodes) expect(summary.notes[0]).toContain(code);
    expect(data.symmetricalCodes).toHaveLength(6);
  });

  test("a colour with no photograph keeps the product's photograph and says so", () => {
    const summary = itacaSummary(data, resolveItaca(data, { t: "pedestal", cc: "ceramic-n" }), text, ITACA_PATH);
    expect(summary.image).not.toBeNull();
    expect(summary.caption).toContain("Η πηγή δεν έχει φωτογραφία σε αυτό το φινίρισμα");
  });

  test("a colour with its own photograph shows it", () => {
    const summary = itacaSummary(data, resolveItaca(data, { t: "on-top", cc: "ceramic-bl" }), text, ITACA_PATH);
    expect(summary.image?.src).toContain("20240930-7573");
  });

  test("the saved selection and the enquiry carry every choice", () => {
    const summary = itacaSummary(data, resolveItaca(data, THREE[1].query), text, ITACA_PATH);
    expect(summary.save.kind).toBe("selection");
    for (const part of ["Κρεμαστό", "128", "Μαύρο γυαλιστερό", "Rovere nero"]) {
      expect(summary.save.sel).toContain(part);
      expect(summary.enquiry.label).toContain(part);
    }
    expect(summary.save.href).toContain("c=suspended");
  });

  test("no price or availability word reaches the summary", () => {
    const json = JSON.stringify(itacaSummary(data, resolveItaca(data, THREE[0].query), text, ITACA_PATH));
    expect(json).not.toMatch(/τιμή|€|διαθέσιμο|απόθεμα|παράδοση/i);
  });
});

describe("Itaca's selection read exactly, as an enquiry names it (follow-up 3 of the security re-check)", () => {
  const queryOf = (href: string) => Object.fromEntries(new URL(href, "http://localhost").searchParams);
  /** Each washbasin the type, cabinet and width steps lead to. */
  const SHAPES: readonly Query[] = [
    { t: "on-top" },
    { t: "pedestal" },
    { t: "round" },
    ...["floor", "suspended"].flatMap((c) => ["90", "128"].map((w) => ({ t: "cabinet", c, w }))),
    { t: "cabinet", c: "central" },
    { t: "cabinet", c: "symmetrical" },
  ];
  /** The values a step offers (null for a step the washbasin does not have). */
  const offered = (steps: readonly StepView[], id: string): readonly (string | null)[] => {
    const step = steps.find((entry) => entry.id === id);
    return step === undefined ? [null] : step.options.filter((option) => option.status !== "unavailable").map((option) => option.value);
  };
  const withValue = (query: Query, key: string, value: string | null): Query => (value === null ? query : { ...query, [key]: value });

  /**
   * Every selection the steps offer: each washbasin with every colour, cabinet finish, overflow and fitting its steps do
   * not mark unavailable. The same 7,698 selections a walk of every choice from the first one reaches (compared once).
   */
  function everySelection(): readonly ItacaSelection[] {
    return SHAPES.flatMap((shape) => {
      const steps = itacaSteps(data, resolveItaca(data, shape), text);
      return offered(steps, "cc").flatMap((cc) =>
        offered(steps, "cf").flatMap((cf) =>
          offered(steps, "o").flatMap((o) =>
            offered(steps, "a").flatMap((a) => {
              const query = withValue(withValue(withValue(withValue(shape, "cc", cc), "cf", cf), "o", o), "a", a);
              const fittings = a === "fit" ? offered(itacaSteps(data, resolveItaca(data, query), text), "af") : [null];
              return fittings.map((af) => selectionOf(resolveItaca(data, withValue(query, "af", af))));
            }),
          ),
        ),
      );
    });
  }

  test("every selection the steps offer reads back as itself from its address, in either language's page", () => {
    const all = everySelection();
    expect(new Set(all.map((selection) => itacaHref(selection, ITACA_PATH))).size).toBe(7698);
    const en = itacaData("en");
    const enText = { t: siteTranslator("en", "site.configurator"), onRequest: siteTranslator("en", "ds")("onRequest") };
    for (const selection of all) {
      const greek = exactItaca(data, queryOf(itacaHref(selection, ITACA_PATH)));
      expect(greek === null ? null : selectionOf(greek)).toEqual(selection);
      // The English page's configurator writes the same ids, which the server reads with the Greek data.
      const english = itacaSummary(en, resolveItaca(en, selectionQuery(selection)), enText, `/en${ITACA_PATH}`).enquiry.href ?? "";
      const read = exactItaca(data, queryOf(english));
      expect(read === null ? null : selectionOf(read)).toEqual(selection);
    }
  });

  test.each([
    ["values the data does not hold", { t: "EVIL", c: "zzz", w: "999", cc: "PHISH", af: "evil.example" }],
    ["a query that leaves out what the choice needs", { t: "cabinet", c: "floor", w: "90" }],
    ["a key that does not apply to the choice", { t: "on-top", c: "floor", cc: "ceramic-bl", o: "without", a: "none" }],
    ["the documented fitting on a washbasin it is not documented for", { t: "pedestal", cc: "ceramic-bl", a: "fit" }],
    ["a value in another case", { t: "on-top", cc: "ceramic-bl", o: "WITH", a: "none" }],
    ["no query", {}],
  ])("names no selection for %s, where the configurator's page would put its defaults in", (_label, query) => {
    expect(exactItaca(data, query)).toBeNull();
  });

  test("names no selection for a colour the chosen washbasin does not list", () => {
    const onTop = data.products["343"];
    const unlisted = Object.values(data.finishes).find((finish) => finish.group === "ceramic" && !(onTop?.finishes ?? []).some((entry) => entry.id === finish.id));
    expect(unlisted).toBeDefined();
    expect(exactItaca(data, { t: "on-top", cc: unlisted?.id ?? "", o: "without", a: "none" })).toBeNull();
    expect(exactItaca(data, { t: "on-top", cc: "ceramic-bl", o: "without", a: "none" })?.product.id).toBe("343");
  });
});

describe("Itaca in English (round 17)", () => {
  const en = itacaData("en");
  const enText = { t: siteTranslator("en", "site.configurator"), onRequest: siteTranslator("en", "ds")("onRequest") };

  test("the same choices resolve to the same products and codes in both languages", () => {
    for (const { query } of THREE) {
      const el = itacaSummary(data, resolveItaca(data, query), text, ITACA_PATH);
      const english = itacaSummary(en, resolveItaca(en, query), enText, `/en${ITACA_PATH}`);
      expect(english.code).toBe(el.code);
      expect(english.save.href).toBe(`/en${el.save.href}`);
    }
  });

  test("the steps give their reasons in English", () => {
    const steps = itacaSteps(en, resolveItaca(en, { t: "pedestal" }), enText);
    expect(optionOf(steps, "c", "floor")).toMatchObject({ status: "unavailable", note: "Not available with “Pedestal washbasin”" });
    expect(steps.map((step) => step.legend)).not.toContain(undefined);
  });

  test("a code the source does not print is on request, in English", () => {
    const summary = itacaSummary(en, resolveItaca(en, { t: "pedestal" }), enText, `/en${ITACA_PATH}`);
    expect(summary.notes[0]).toContain("Code: On request.");
    expect(JSON.stringify(summary)).not.toMatch(/\p{Script=Greek}/u);
  });
});
