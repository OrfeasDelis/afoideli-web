// The one category list (round 9): the menu's panel, the mobile navigation, the footer and Home read the same ids in the
// same order from nav.ts, and no category link in them leads to the shared «not in the prototype yet» page.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { categoryEntries } from "@/components/prototype/categories";
import { categoryNavLinks, HREF, navCategories, productsPanelColumns } from "@/components/prototype/nav";

const homeIds = async (): Promise<readonly string[]> => (await categoryEntries()).map((entry) => entry.id);

describe("the category list", () => {
  it("has the same ids in the same order for the navigation and for Home", async () => {
    expect(navCategories().map((entry) => entry.id)).toEqual(await homeIds());
  });

  it("gives the mobile navigation and the footer the same labels and addresses, in that order", async () => {
    const entries = await categoryEntries();
    expect(categoryNavLinks()).toEqual(entries.map(({ label, href }) => ({ label, href })));
  });

  it("lists Terrazzo as an entry of its own, at the tile look's page", () => {
    expect(navCategories().find((entry) => entry.id === "terrazzo")).toEqual({ id: "terrazzo", label: "Terrazzo", href: "/categories/tiles/terrazzo" });
  });

  it("gives the menu's panel every category once as a title, in its columns", async () => {
    const titles = productsPanelColumns().flatMap((column) => column.map((group) => group.id));
    expect([...titles].sort()).toEqual([...(await homeIds())].sort());
  });

  it("has no link in the panel or the category list that leads to the shared page", () => {
    const hrefs = [...categoryNavLinks().map((link) => link.href), ...productsPanelColumns().flatMap((column) => column.flatMap((group) => [group.title.href, ...group.links.map((link) => link.href)]))];
    expect(hrefs.filter((href) => href === HREF.soon)).toEqual([]);
  });

  it("keeps «Όψη terrazzo» under Πλακάκια", () => {
    const tiles = productsPanelColumns().flat().find((group) => group.id === "tiles");
    expect(tiles?.links.map((link) => link.label)).toContain("Όψη terrazzo");
  });

  it("leaves the faucet brands and uses off the panel", () => {
    const taps = productsPanelColumns().flat().find((group) => group.id === "taps");
    expect(taps?.links).toEqual([]);
  });
});
