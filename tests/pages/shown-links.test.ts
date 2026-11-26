// The «Στη φωτογραφία» rows of the site's pages (components/pages/shown-links.ts): a row names a colour or a surface,
// which is never a page of its own, so it links to its collection's page when the site has one, and is plain text
// otherwise. Never "#", never the shared page.
import { describe, expect, it } from "vitest";
import { compositionProps } from "@/components/ds-preview/demo/props/composition";
import { demo } from "@/components/ds-preview/demo/data";
import { shownItems } from "@/components/ds-preview/demo/props/shown";
import { productPageHref, withPageLinks } from "@/components/pages/shown-links";

describe("productPageHref", () => {
  it("leads a colour and surface of a collection to the collection's page", () => {
    expect(productPageHref("Pierre Vive Morvan Noble", "el")).toBe("/collections/kronos-pierre-vive");
    expect(productPageHref("Pierre Vive Morvan Noble 2.0", "el")).toBe("/collections/kronos-pierre-vive");
  });

  it("matches the whole name of a collection, not a longer word that starts with it, leading Kore and Crush to their records' pages", () => {
    expect(productPageHref("Kore Umber · Umber Groove", "el")).toBe("/collections/kronos-kore");
    expect(productPageHref("Crush · Nativa Aurum", "el")).toBe("/collections/kronos-crush");
    expect(productPageHref("Koreana Umber", "el")).toBeUndefined();
  });

  it("has no page for a row that names no collection of the prototype", () => {
    expect(productPageHref("Dave Cabinet Highline Basin", "el")).toBeUndefined();
    expect(productPageHref("", "el")).toBeUndefined();
  });
});

describe("withPageLinks", () => {
  it("replaces the template's \"#\" by the collection's page and removes it for other rows", () => {
    const rows = shownItems([
      ["wall", "Pierre Vive Loire Noble", "120×280"],
      ["bench", "Some Other Product", ""],
    ]);

    const linked = withPageLinks(rows, "el");

    expect(linked[0]).toEqual({ role: "wall", product: "Pierre Vive Loire Noble", size: "120×280", href: "/collections/kronos-pierre-vive" });
    expect(linked[1]).not.toHaveProperty("href");
    expect(linked[1]).toMatchObject({ role: "bench", product: "Some Other Product" });
  });

  it("leaves no \"#\" or shared-page link in the kitchen composition's rows", () => {
    const programme = compositionProps([demo.kitchen, { lang: "el" }]);

    const hrefs = withPageLinks(programme.shown ?? [], "el").map((item) => item.href);

    expect(hrefs.length).toBeGreaterThan(0);
    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });

  it("sends a row of the page's own collection to that page's range, and other collections' rows to their pages", () => {
    const rows = shownItems([
      ["wall", "Pierre Vive Loire Noble", ""],
      ["floor", "Kore Umber", ""],
    ]);

    const linked = withPageLinks(rows, "el", { href: "/collections/kronos-pierre-vive", anchor: "#range" });

    expect(linked.map((row) => row.href)).toEqual(["#range", "/collections/kronos-kore"]);
  });

  it("does not change the rows it is given", () => {
    const rows = shownItems([["wall", "Pierre Vive Loire Noble", ""]]);

    withPageLinks(rows, "el");

    expect(rows[0]?.href).toBe("#");
  });
});

describe("in English (round 17)", () => {
  it("leads a row to the collection's English page, and the page's own collection to its range", () => {
    expect(productPageHref("Pierre Vive Morvan Noble", "en")).toBe("/en/collections/kronos-pierre-vive");
    expect(productPageHref("Crush · Nativa Aurum", "en")).toBe("/en/collections/kronos-crush");
    const rows = shownItems([
      ["wall", "Pierre Vive Loire Noble", ""],
      ["floor", "Kore Umber", ""],
    ]);
    expect(withPageLinks(rows, "en", { href: "/en/collections/kronos-pierre-vive", anchor: "#range" }).map((row) => row.href)).toEqual(["#range", "/en/collections/kronos-kore"]);
  });
});
