// The one category list (round 9): the menu's panel, the mobile navigation, the footer and Home read the same ids in the
// same order from nav.ts, and no category link in them leads to the shared «not in the prototype yet» page. Round 17: the
// list is given in the page's language, its labels the demo dataset's in that language and every address in it.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { categoryEntries } from "@/components/prototype/categories";
import { categoryLabel, categoryNavLinks, isSoon, labelInSentence, navCategories, productsPanelColumns, subCategoryLabel } from "@/components/prototype/nav";
import { LOCALES } from "@/lib/content/constants";

const homeIds = async (): Promise<readonly string[]> => (await categoryEntries("el")).map((entry) => entry.id);

describe("the category list", () => {
  // Round 17 (D-07): Home lists the same entries, those that hold something first (tests/prototype/empty-categories.test.tsx).
  it("has the same ids for the navigation and for Home", async () => {
    expect([...navCategories("el").map((entry) => entry.id)].sort()).toEqual([...(await homeIds())].sort());
    expect(navCategories("en").map((entry) => entry.id)).toEqual(navCategories("el").map((entry) => entry.id));
  });

  it.each(LOCALES)("gives the mobile navigation and the footer the list's labels and addresses, in its order, in %s; Home the same labels", async (locale) => {
    expect(categoryNavLinks(locale)).toEqual(navCategories(locale).map(({ label, href }) => ({ label, href })));
    const labels = new Map((await categoryEntries(locale)).map((entry) => [entry.id, entry.label]));
    for (const entry of navCategories(locale)) expect(labels.get(entry.id)).toBe(entry.label);
  });

  it("lists Terrazzo as an entry of its own, at the tile look's page, in both languages", () => {
    expect(navCategories("el").find((entry) => entry.id === "terrazzo")).toEqual({ id: "terrazzo", label: "Terrazzo", href: "/categories/tiles/terrazzo" });
    expect(navCategories("en").find((entry) => entry.id === "terrazzo")).toEqual({ id: "terrazzo", label: "Terrazzo", href: "/en/categories/tiles/terrazzo" });
  });

  it("names the categories in the page's language", () => {
    expect(navCategories("el").slice(0, 4).map((entry) => entry.label)).toEqual(["Πλακάκια", "Terrazzo", "Φυσικά υλικά", "Είδη υγιεινής"]);
    expect(navCategories("en").slice(0, 4).map((entry) => entry.label)).toEqual(["Tiles", "Terrazzo", "Natural materials", "Sanitary ware"]);
    expect(categoryLabel("shading", "el")).toBe("Σκίαστρα");
    expect(categoryLabel("shading", "en")).toBe("Celosias");
    expect(subCategoryLabel("tiles", "terrazzo", "el")).toBe("Όψη terrazzo");
    expect(subCategoryLabel("tiles", "terrazzo", "en")).toBe("Terrazzo look");
    expect(subCategoryLabel("sanitary", "wc", "en")).toBe("Toilets and bidets");
  });

  // Wave 5: Natural materials after Terrazzo, the surfaces together; Wall panels after Παρκέ, the other wall and floor
  // finish of wood. Both are proposed places, awaiting the owner's word.
  it("places the new families where they read with the surfaces: Natural materials after Terrazzo, Wall panels after Παρκέ", () => {
    const ids = navCategories("el").map((entry) => entry.id);
    expect(ids.slice(0, 3)).toEqual(["tiles", "terrazzo", "natural-materials"]);
    expect(ids[ids.indexOf("parquet") + 1]).toBe("wall-panels");
    expect(navCategories("en").find((entry) => entry.id === "natural-materials")).toEqual({ id: "natural-materials", label: "Natural materials", href: "/en/categories/natural-materials" });
    const column = productsPanelColumns("el").find((entries) => entries.some((group) => group.id === "parquet"));
    expect(column?.map((group) => group.id).slice(0, 4)).toEqual(["terrazzo", "natural-materials", "parquet", "wall-panels"]);
  });

  it("gives the menu's panel every category once as a title, in its columns", () => {
    const titles = productsPanelColumns("el").flatMap((column) => column.map((group) => group.id));
    expect([...titles].sort()).toEqual([...navCategories("el").map((entry) => entry.id)].sort());
  });

  it.each(LOCALES)("has no link in the panel or the category list that leads to the shared page, in %s", (locale) => {
    const hrefs = [
      ...categoryNavLinks(locale).map((link) => link.href),
      ...productsPanelColumns(locale).flatMap((column) => column.flatMap((group) => [group.title.href, ...group.links.map((link) => link.href)])),
    ];
    expect(hrefs.filter(isSoon)).toEqual([]);
  });

  it("puts every English link of the panel and the list under /en", () => {
    const hrefs = [
      ...categoryNavLinks("en").map((link) => link.href),
      ...productsPanelColumns("en").flatMap((column) => column.flatMap((group) => [group.title.href, ...group.links.map((link) => link.href)])),
    ];
    expect(hrefs.filter((href) => !href.startsWith("/en/"))).toEqual([]);
  });

  it("keeps «Όψη terrazzo» under Πλακάκια, and «Terrazzo look» in English", () => {
    const tiles = (locale: "el" | "en") => productsPanelColumns(locale).flat().find((group) => group.id === "tiles");
    expect(tiles("el")?.links.map((link) => link.label)).toContain("Όψη terrazzo");
    expect(tiles("en")?.links.map((link) => link.label)).toContain("Terrazzo look");
  });

  it("puts Terrazzo first in the column of the floors, above Παρκέ (Natural materials between them since wave 5)", () => {
    const column = productsPanelColumns("el").find((entries) => entries.some((group) => group.id === "parquet"));
    expect(column?.slice(0, 1).map((group) => group.id)).toEqual(["terrazzo"]);
    expect(column?.map((group) => group.id).indexOf("parquet")).toBeGreaterThan(0);
  });

  it("writes a label in lower case after «για», keeping names that start in Latin letters", () => {
    expect(labelInSentence("Καθρέπτες", "el")).toBe("καθρέπτες");
    expect(labelInSentence("Έπιπλα μπάνιου", "el")).toBe("έπιπλα μπάνιου");
    expect(labelInSentence("Terrazzo", "el")).toBe("Terrazzo");
    expect(labelInSentence("Wellness", "el")).toBe("Wellness");
  });

  it("writes an English label in lower case after «about», every category being a common noun there", () => {
    expect(labelInSentence("Mirrors", "en")).toBe("mirrors");
    expect(labelInSentence("Shower enclosures", "en")).toBe("shower enclosures");
    expect(labelInSentence("Wellness", "en")).toBe("wellness");
  });

  it("lists Αξεσουάρ, the family the owner added (round 17), last, with its page, in the panel's bathroom column", () => {
    expect(navCategories("el").at(-1)).toEqual({ id: "accessories", label: "Αξεσουάρ", href: "/categories/accessories" });
    const column = productsPanelColumns("el").find((entries) => entries.some((group) => group.id === "sanitary"));
    expect(column?.map((group) => group.id)).toEqual(["sanitary", "furniture", "mirrors", "enclosures", "accessories"]);
  });

  it("names Accessories in English, from the messages, at its English page", () => {
    expect(navCategories("en").at(-1)).toEqual({ id: "accessories", label: "Accessories", href: "/en/categories/accessories" });
    expect(categoryLabel("accessories", "en")).toBe("Accessories");
    expect(categoryLabel("accessories", "el")).toBe("Αξεσουάρ");
  });

  it("leaves the faucet brands and uses off the panel", () => {
    const taps = productsPanelColumns("el").flat().find((group) => group.id === "taps");
    expect(taps?.links).toEqual([]);
  });
});
