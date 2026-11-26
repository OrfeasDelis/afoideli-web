// @vitest-environment jsdom
// The parts of the product sheet (components/templates/product) that some families' records need, each shown only when
// the record has data for it, in the sheet's one order: related products without a photograph as lines (a radiator's
// accessories, a WC's seat); a fact printed as bullets, each on a line (sanitary ware's data sheets); finishes the
// maker names as pairs («Crystal clear / Chrome»), chosen one part at a time; a code printed as a pattern
// («TE# 1400 tttt»), its parts to be completed marked; a model's versions with the measures printed for each (Yoku S
// 105 to 45). The same sheet in Greek and in English. Every value is a test value, not a fact of any product.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProductSheet } from "@/components/templates/product";
import { axisChoice, axisStates, finishAxes } from "@/components/templates/product/finish-axes";
import { bulletItems, codePattern, productVersions } from "@/components/templates/product/model";
import type { ProductView } from "@/lib/content";
import type { Lang } from "../fixtures/system-bundle.ts";
import { renderClient } from "../behaviour/render-client.tsx";
import { card, MINIMAL, option, product } from "./product-fixtures";

class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const render = (view: ProductView, locale: Lang = "el") => renderClient(<ProductSheet product={view} />, { locale });
const related = (container: HTMLElement): HTMLElement => container.querySelector("#related") as HTMLElement;

/** A radiator with two accessories that have no photograph and one related product that has one. */
const WITH_ACCESSORIES = product({
  slug: "radiator-test",
  name: "Radiator Test h.140",
  related: [
    card("shelf", { name: "SHELF - test finish", type: "Ράφι", image: null }),
    card("pictured", { name: "Pictured test", type: "Είδος δοκιμής" }),
    card("thermostat", { name: "Thermostat test", type: "Θερμοστάτης", image: null }),
  ],
});

describe("related products without a photograph", () => {
  it("lists them as lines after the cards, each its name as one link, its type and its save toggle, with no empty frame", () => {
    const { container } = render(WITH_ACCESSORIES);
    const section = related(container);
    const lines = [...section.querySelectorAll(".fb-line")];

    expect([...section.querySelectorAll(".ad-card__name a")].map((link) => link.textContent)).toEqual(["Pictured test"]);
    expect(lines.map((line) => line.querySelector("h3 a")?.getAttribute("href"))).toEqual(["/products/shelf", "/products/thermostat"]);
    expect(lines.map((line) => line.querySelector(".fb-line__type")?.textContent)).toEqual(["Ράφι", "Θερμοστάτης"]);
    expect(within(lines[0] as HTMLElement).getByRole("button", { pressed: false })).toBeInTheDocument();
    expect(section.querySelectorAll(".ad-media--empty")).toHaveLength(0);
    expect(section.querySelector(".fb-product-related")?.compareDocumentPosition(section.querySelector(".fb-lines") as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("draws no card grid when no related product has a photograph, and states the count of all of them", () => {
    const view = product({ related: [card("a", { image: null }), card("b", { image: null })] });
    const section = related(render(view).container);
    expect(section.querySelector(".fb-product-related")).toBeNull();
    expect(section.querySelectorAll(".fb-line")).toHaveLength(2);
    expect(section.querySelector(".kicker")).toHaveTextContent("2 προϊόντα");
  });

  it("names a line's brand only when it is not the page's own", () => {
    const other = { slug: "other-brand", name: "Other Brand", href: "/brands/other-brand" };
    const view = product({ related: [card("a", { image: null, brand: other })] });
    expect(related(render(view).container).querySelector(".fb-line__brand")).toHaveTextContent("Other Brand");
  });

  it("shows nothing for a record that names no related product", () => {
    expect(related(render(MINIMAL).container)).toBeNull();
  });

  it("makes the same lines in English", () => {
    const greek = [...related(render(WITH_ACCESSORIES).container).querySelectorAll(".fb-line h3 a")].map((link) => link.getAttribute("href"));
    cleanup();
    const english = related(render(WITH_ACCESSORIES, "en").container);
    expect([...english.querySelectorAll(".fb-line h3 a")].map((link) => link.getAttribute("href"))).toEqual(greek);
    expect(english.querySelector(".kicker")).toHaveTextContent("3 products");
  });
});

describe("a fact printed as bullets", () => {
  it("reads two bullets or more as printed, and anything else as no list", () => {
    expect(bulletItems("•με υπερχείλιση •με πρόβλεψη για δύο οπές")).toEqual(["με υπερχείλιση", "με πρόβλεψη για δύο οπές"]);
    expect(bulletItems("•μόνο ένα")).toBeNull();
    expect(bulletItems("22 kg")).toBeNull();
    expect(bulletItems("Α • Β")).toBeNull();
  });

  it("sets each bullet on a line of its own, and leaves every other fact's value as it is", () => {
    const view = product({ keyFacts: [{ label: "Υπερχείλιση και οπές", value: "•με υπερχείλιση •με πρόβλεψη για δύο οπές" }, { label: "Βάρος", value: "22 kg" }] });
    const { container } = render(view);
    const values = [...container.querySelectorAll(".fb-product-facts dd")];
    const bullets = values.find((value) => value.querySelector(".fb-product-bullets") !== null);
    expect([...(bullets?.querySelectorAll("li") ?? [])].map((item) => item.textContent)).toEqual(["με υπερχείλιση", "με πρόβλεψη για δύο οπές"]);
    expect(values.find((value) => value.textContent === "22 kg")?.children).toHaveLength(0);
  });
});

/** Finishes named as pairs, glass × handle, with two pairs the maker does not list (Pink / Black, Pink / Gold). */
const PAIRS = ["Clear / Chrome", "Pink / Chrome", "Amber / Chrome", "Clear / Black", "Amber / Black", "Clear / Gold", "Amber / Gold"].map((name, index) =>
  option(`f${index + 1}`, { name, swatch: null, note: `09400${index + 1}` }),
);

describe("finishAxes", () => {
  it("splits finishes named as pairs into their parts, each part's values in the order the maker lists them", () => {
    const axes = finishAxes(PAIRS);
    expect(axes?.axes).toEqual([
      ["Clear", "Pink", "Amber"],
      ["Chrome", "Black", "Gold"],
    ]);
    expect(axes?.finishes.map((finish) => finish.parts)).toEqual([
      ["Clear", "Chrome"],
      ["Pink", "Chrome"],
      ["Amber", "Chrome"],
      ["Clear", "Black"],
      ["Amber", "Black"],
      ["Clear", "Gold"],
      ["Amber", "Gold"],
    ]);
  });

  it("splits a name of three parts into three axes", () => {
    const three = ["White / Chrome / 30 cm", "White / Steel / 30 cm", "Black / Chrome / 30 cm", "Black / Steel / 30 cm", "White / Chrome / 45 cm", "White / Steel / 45 cm", "Black / Steel / 45 cm"].map((name, index) =>
      option(`t${index}`, { name }),
    );
    expect(finishAxes(three)?.axes).toEqual([
      ["White", "Black"],
      ["Chrome", "Steel"],
      ["30 cm", "45 cm"],
    ]);
  });

  it("keeps the list when the choice would be no shorter, or the names are not all pairs of one shape", () => {
    expect(finishAxes(["A / X", "B / X", "C / Y"].map((name, index) => option(`a${index}`, { name })))).toBeNull();
    expect(finishAxes(["A / X", "B / X", "A / Y", "B"].map((name, index) => option(`b${index}`, { name })))).toBeNull();
    expect(finishAxes(["Argilla - matt", "Avana - glossy"].map((name, index) => option(`c${index}`, { name })))).toBeNull();
    expect(finishAxes([])).toBeNull();
  });

  it("keeps the list when each first part comes with one second part only: a name and its finish, not two choices", () => {
    expect(finishAxes(["A / matt", "B / matt", "C / glossy", "D / glossy", "E / matt"].map((name, index) => option(`d${index}`, { name })))).toBeNull();
  });
});

describe("axisChoice", () => {
  const axes = finishAxes(PAIRS);
  if (axes === null) throw new Error("PAIRS are pairs");

  it("finds the finish a choice of parts names, documented, with its code", () => {
    expect(axisChoice(axes, ["Amber", "Black"])).toEqual({ finish: "f5", name: "Amber / Black", note: "094005" });
  });

  it("names a pair the maker does not list, with no finish: it is asked for", () => {
    expect(axisChoice(axes, ["Pink", "Black"])).toEqual({ finish: null, name: "Pink / Black" });
  });

  it("marks each value of an axis that the others' choices leave undocumented as asked for", () => {
    expect(axisStates(axes, ["Clear", "Black"]).map((axis) => axis.map((value) => value.status))).toEqual([
      ["documented", "unknown", "documented"],
      ["documented", "documented", "documented"],
    ]);
    expect(axisStates(axes, ["Pink", "Chrome"]).map((axis) => axis.map((value) => value.status))[1]).toEqual(["documented", "unknown", "unknown"]);
  });
});

describe("finishes named as pairs, on the sheet", () => {
  const view = product({ finishes: PAIRS });

  it("offers one choice per part, each its values by name, instead of the list of every pair", () => {
    const { container } = render(view);
    const groups = [...container.querySelectorAll(".fb-product-axes .ad-optiongroup")];
    expect(groups.map((group) => group.querySelector("legend")?.textContent)).toEqual(["Επιλογή 1 Clear", "Επιλογή 2 Chrome"]);
    expect(within(groups[0] as HTMLElement).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["Clear", "Pink", "Amber"]);
    expect(within(groups[1] as HTMLElement).getAllByRole("radio").map((radio) => radio.textContent)).toEqual(["Chrome", "Black", "Gold"]);
    expect(container.querySelector(".fb-product-axes__readout")).toHaveTextContent("Clear / Chrome · 094001");
    expect(within(container.querySelector('[data-block="options"]') as HTMLElement).queryByRole("radio", { name: /Clear \/ Chrome/u })).toBeNull();
  });

  it("names the pair chosen and its code, or asks for a pair the maker does not list", () => {
    const { container } = render(view);
    const [first, second] = [...container.querySelectorAll(".fb-product-axes [role='radiogroup']")] as HTMLElement[];
    fireEvent.click(within(second as HTMLElement).getByRole("radio", { name: "Black" }));
    expect(container.querySelector(".fb-product-axes__readout")).toHaveTextContent("Clear / Black · 094004");
    fireEvent.click(within(first as HTMLElement).getByRole("radio", { name: /Pink/u }));
    expect(container.querySelector(".fb-product-axes__readout")).toHaveTextContent("Pink / Black · Κατόπιν ερωτήματος");
    expect(within(first as HTMLElement).getByRole("radio", { name: /Pink/u })).toHaveAttribute("aria-checked", "true");
  });

  it("is the same in English, its own words around the maker's names", () => {
    const { container } = render(view, "en");
    expect([...container.querySelectorAll(".fb-product-axes legend")].map((legend) => legend.textContent)).toEqual(["Choice 1 Clear", "Choice 2 Chrome"]);
  });

  it("names each part as the record names it, and keeps «Επιλογή n» where the record names none (q-axis-names)", () => {
    const named = render(product({ finishes: PAIRS, finishParts: ["Γυαλί", "Λαβή"] })).container;
    expect([...named.querySelectorAll(".fb-product-axes legend")].map((legend) => legend.textContent)).toEqual(["Γυαλί Clear", "Λαβή Chrome"]);
    cleanup();
    const short = render(product({ finishes: PAIRS, finishParts: ["Γυαλί"] })).container;
    expect([...short.querySelectorAll(".fb-product-axes legend")].map((legend) => legend.textContent)).toEqual(["Επιλογή 1 Clear", "Επιλογή 2 Chrome"]);
  });

  it("keeps the list for finishes that are not pairs", () => {
    const { container } = render(product({ finishes: [option("x"), option("y")] }));
    expect(container.querySelector(".fb-product-axes")).toBeNull();
    expect(container.querySelectorAll('.fb-product-options [role="radio"]')).toHaveLength(2);
  });
});

describe("a code printed as a pattern", () => {
  it("splits a code fact into the parts it prints and those left to be completed, in Greek and in English labels", () => {
    expect(codePattern("Κωδικός", "TE# 1400 tttt")).toEqual([
      { text: "TE", slot: false },
      { text: "#", slot: true },
      { text: " 1400 ", slot: false },
      { text: "tttt", slot: true },
    ]);
    expect(codePattern("Code", "ZATEPSG#P yyy")?.filter((part) => part.slot).map((part) => part.text)).toEqual(["#", "yyy"]);
  });

  it("leaves a code with nothing to complete, and any fact that is no code, as they are", () => {
    expect(codePattern("Κωδικός", "ZRF082")).toBeNull();
    expect(codePattern("Κωδικός", "AP118G.")).toBeNull();
    expect(codePattern("Βάρος", "περίπου 30 kg")).toBeNull();
    expect(codePattern("Σημείωση", "Seat # 3")).toBeNull();
  });

  it("marks the parts to be completed on the sheet, names them for assistive technology, and says once what they are", () => {
    const view = product({ keyFacts: [{ label: "Κωδικός", value: "TE# 1400 tttt" }, { label: "Βάρος", value: "περίπου 30 kg" }] });
    const { container } = render(view);
    const slots = [...container.querySelectorAll(".fb-product-code-slot")];
    expect(slots.map((slot) => slot.firstChild?.textContent)).toEqual(["#", "tttt"]);
    expect(slots[1]).toHaveTextContent("tttt (συμπληρώνεται)");
    expect(container.querySelector(".fb-product-code-note")).toHaveTextContent("Τα σημειωμένα μέρη του κωδικού συμπληρώνονται ανάλογα με τις επιλογές σας.");
    expect(container.querySelectorAll(".fb-product-code-pattern")).toHaveLength(1);
  });

  it("says nothing of patterns for a product whose code is whole", () => {
    const { container } = render(product({ keyFacts: [{ label: "Κωδικός", value: "ZRF082" }] }));
    expect(container.querySelector(".fb-product-code-note")).toBeNull();
    expect([...container.querySelectorAll(".fb-product-facts dd")].map((value) => value.innerHTML)).toContain("ZRF082");
  });

  it("is the same in English, in its own words", () => {
    const view = product({ keyFacts: [{ label: "Code", value: "ZATEL# xxxx" }] });
    const { container } = render(view, "en");
    expect(container.querySelectorAll(".fb-product-code-slot")).toHaveLength(2);
    expect(container.querySelector(".fb-product-code-note")).toHaveTextContent("The marked parts of the code are completed according to your choices.");
  });
});

describe("a model's versions", () => {
  const model = product({
    name: "Model S",
    keyFacts: [
      { label: "Διαστάσεις, Model S 105", value: "CM 230 x 200 x 214" },
      { label: "Διαστάσεις, Model S 80", value: "CM 202 x 180 x 214" },
      { label: "Θερμαντήρας", value: "Ενσωματωμένος στον πάγκο" },
      { label: "Βάρος, Model S 80", value: "300 kg" },
    ],
  });

  it("reads the facts printed for each version, named after the model, as a table of versions by measure", () => {
    expect(productVersions(model)?.table).toEqual({
      columns: ["Διαστάσεις", "Βάρος"],
      rows: [
        { version: "Model S 105", values: ["CM 230 x 200 x 214", ""] },
        { version: "Model S 80", values: ["CM 202 x 180 x 214", "300 kg"] },
      ],
    });
  });

  it("leaves a measure per jet or per side, and a single version, as facts", () => {
    const jets = product({ name: "Z94281", keyFacts: [{ label: "Ελάχιστη παροχή, δέσμη βροχής", value: "8 l/min" }, { label: "Ελάχιστη παροχή, δέσμη εκνέφωσης", value: "6 l/min" }] });
    expect(productVersions(jets)).toBeUndefined();
    const one = product({ name: "Model S", keyFacts: [{ label: "Διαστάσεις, Model S 105", value: "CM 230 x 200 x 214" }] });
    expect(productVersions(one)).toBeUndefined();
  });

  it("shows the table in the facts, said once: the versions' facts leave the list", () => {
    const { container } = render(model);
    const table = container.querySelector(".fb-product-versions table") as HTMLElement;
    expect([...table.querySelectorAll("thead th")].map((cell) => cell.textContent)).toEqual(["Έκδοση", "Διαστάσεις", "Βάρος"]);
    expect([...table.querySelectorAll("tbody th")].map((cell) => cell.textContent)).toEqual(["Model S 105", "Model S 80"]);
    expect(within(container.querySelector(".fb-product-versions") as HTMLElement).getByRole("region", { name: "Εκδόσεις" })).toBeInTheDocument();
    expect([...container.querySelectorAll(".fb-product-facts dt")].map((term) => term.textContent)).toEqual(["Τύπος", "Θερμαντήρας"]);
  });

  it("is the same in English, in its own words", () => {
    const english = product({ name: "Model S", keyFacts: [{ label: "Dimensions, Model S 105", value: "CM 230" }, { label: "Dimensions, Model S 80", value: "CM 202" }] });
    const { container } = render(english, "en");
    expect([...container.querySelectorAll(".fb-product-versions thead th")].map((cell) => cell.textContent)).toEqual(["Version", "Dimensions"]);
  });
});
