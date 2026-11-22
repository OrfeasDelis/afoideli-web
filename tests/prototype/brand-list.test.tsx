// @vitest-environment jsdom
// The owner's answer S-02 (round 17): a brand that has a record but is not on his list of seventeen (Decor Walther, Ceramica
// Flaminia, Mutina, and any later one) joins the Brands index and Home's line of brands, after the seventeen, which keep
// their order. A brand is filed under the categories the owner names it in and those its served records are filed in; its
// count, its page and its categories come from the records, in both languages; a placeholder seed is never listed.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { BRANDS, brandCategoryLine, linkedBrands } from "@/components/prototype/brands";
import { BrandsIndexView } from "@/components/prototype/BrandViews";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { categoryEntries } from "@/components/prototype/categories";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const OWNER = BRANDS.map((brand) => brand.name);
const EXTRA = ["4Design", "Ceramica Flaminia", "Decor Walther", "Mutina", "Zebis"];

describe("the brand list", () => {
  it("is the owner's seventeen in his order, then each brand that has a record and is not among them", async () => {
    const linked = await linkedBrands();
    expect(linked.slice(0, OWNER.length).map((brand) => brand.name)).toEqual(OWNER);
    expect(linked.slice(OWNER.length).map((brand) => brand.name)).toEqual(EXTRA);
    expect(linked.some((brand) => brand.name.includes("[PLACEHOLDER]"))).toBe(false);
  });

  it("gives each added brand its page and the categories its records are filed in, in both languages", async () => {
    const linked = await linkedBrands();
    const walther = linked.find((brand) => brand.id === "decor-walther");
    expect(walther?.hasPage).toBe(true);
    expect(walther === undefined ? "" : brandCategoryLine(walther, "el")).toBe("Αξεσουάρ");
    expect(walther === undefined ? "" : brandCategoryLine(walther, "en")).toBe("Accessories");
    const mutina = linked.find((brand) => brand.id === "mutina");
    expect(mutina === undefined ? "" : brandCategoryLine(mutina, "el")).toBe("Πλακάκια · Σκίαστρα");
  });

  it("files one of the seventeen under the categories its records are filed in too, after those the owner named", async () => {
    const treemme = (await linkedBrands()).find((brand) => brand.id === "treemme");
    expect(treemme?.categories).toEqual(["taps"]);
    const kronos = (await linkedBrands()).find((brand) => brand.id === "kronos");
    expect(kronos?.categories).toEqual(["tiles"]);
  });
});

describe("the Brands index", () => {
  it.each(["el", "en"] as const)("lists every brand, counts them and links each added one to its page (%s)", async (locale) => {
    const page = (await BrandsIndexView({ locale })) as ReactElement;
    const { container } = renderClient(page, { locale });
    const prefix = locale === "el" ? "" : "/en";
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent(`${OWNER.length + EXTRA.length} brands`);
    for (const name of [...OWNER, ...EXTRA]) expect(container).toHaveTextContent(name);
    expect(container.querySelector(`a[href="${prefix}/brands/decor-walther"]`)).not.toBeNull();
    expect(container.querySelector(`a[href="${prefix}/brands/ceramica-flaminia"]`)).not.toBeNull();
  });
});

describe("an added brand's page", () => {
  it("names the categories its records are filed in above its name", async () => {
    const page = await BrandRecordView({ id: "ceramica-flaminia", locale: "el" });
    if (page === null) throw new Error("no page for Ceramica Flaminia");
    const { container } = renderClient(page);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Ceramica Flaminia");
    expect(container.querySelector(".kicker")).toHaveTextContent("Είδη υγιεινής");
  });
});

describe("Home's category tiles", () => {
  it("name the brands of the collections a category lists, in the brand list's order (BR-04)", async () => {
    const entries = await categoryEntries("el");
    expect(entries.find((entry) => entry.id === "tiles")?.line).toBe("Kronos · Florim · Mutina");
    expect(entries.find((entry) => entry.id === "taps")?.line).toBe("Zucchetti · Fantini · Treemme");
    expect(entries.find((entry) => entry.id === "accessories")?.line).toBe("Decor Walther");
    expect(entries.find((entry) => entry.id === "mirrors")?.line).toBe("Antonio Lupi");
    expect(entries.find((entry) => entry.id === "wall-panels")?.line).toBe("4Design");
  });
});
