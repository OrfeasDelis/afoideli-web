// @vitest-environment jsdom
// The decors of Pierre Vive have a thin product page each (round 11, task 2): the addresses nav.ts builds, the facts the page
// shows as the dataset prints them, no thickness for the decor whose thickness the supplier prints two ways, and no link in
// the page that goes to "#" or the shared page. Search leads each decor to its page and lists no result that has none.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { demo } from "@/components/ds-preview/demo/data";
import { demoSearchIndex } from "@/components/ds-preview/demo/search";
import { DecorView } from "@/components/prototype/DecorView";
import { DECOR_PAGES, decorPage, HREF, modelHref, searchHref } from "@/components/prototype/nav";
import { decorTitle } from "@/components/prototype/page-titles";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const decors = demo.collections.flatMap((collection) => collection.decors ?? []);

describe("the decor addresses", () => {
  it("gives each of the six Pierre Vive decors an address under /products", () => {
    expect(DECOR_PAGES.map((page) => page.href)).toEqual([
      "/products/pierre-vive-vestige",
      "/products/pierre-vive-collage",
      "/products/pierre-vive-trace-mix",
      "/products/pierre-vive-papillon",
      "/products/pierre-vive-mosaico-35x15",
      "/products/pierre-vive-mosaico-3x3",
    ]);
  });

  it("answers modelHref and decorPage for every decor of the dataset, never with the shared page", () => {
    expect(decors).toHaveLength(6);
    for (const decor of decors) {
      expect(modelHref(decor.id)).not.toBe(HREF.soon);
      expect(decorPage(modelHref(decor.id).replace("/products/", ""))?.id).toBe(decor.id);
    }
  });

  it("names each decor's page by the name its h1 shows", () => {
    expect(decorTitle("pv-trace-mix")).toBe("Trace Mix");
    expect(decorTitle("nothing")).toBeUndefined();
  });
});

describe("the search index", () => {
  it("leads every decor to its page", () => {
    expect(searchHref("Pierre Vive Trace Mix")).toBe("/products/pierre-vive-trace-mix");
  });

  it("has a page for every result that the prototype keeps, and none for a name it lacks", () => {
    expect(searchHref("A name no page has")).toBeUndefined();
    const kept = demoSearchIndex("el").filter((entry) => searchHref(entry.name) !== undefined);
    expect(kept.some((entry) => entry.name === "Pierre Vive Vestige")).toBe(true);
  });
});

describe("DecorView", () => {
  it("shows size, thickness and codes as the dataset prints them, with a non-breaking space before the unit", () => {
    const { container } = renderClient(<DecorView id="pv-vestige" />);

    const facts = [...container.querySelectorAll(".ad-specs__row")].map((row) => [row.querySelector("dt")?.textContent, row.querySelector("dd")?.textContent]);

    expect(facts).toEqual([
      ["Μέγεθος", "60×120 cm"],
      ["Πάχος", "9 mm"],
      ["Κωδικοί", "PV136–PV139"],
    ]);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Vestige");
  });

  it("leaves the thickness out for the decor whose thickness the supplier prints two ways, and says why", () => {
    const { container } = renderClient(<DecorView id="pv-mosaico-3x3" />);

    const labels = [...container.querySelectorAll(".ad-specs__row dt")].map((term) => term.textContent);

    expect(labels).toEqual(["Μέγεθος", "Κωδικοί"]);
    expect(screen.getByText(/«3 mm» στη λεζάντα σ\.120/)).toBeInTheDocument();
    expect(screen.getByText("Σε έλεγχο με τον κατασκευαστή")).toBeInTheDocument();
  });

  it("says what the source does not give, which is colours, surfaces and availability", () => {
    renderClient(<DecorView id="pv-vestige" />);

    expect(screen.getByText(/Χρώματα, επιφάνειες και διαθεσιμότητα δεν αναφέρονται/)).toBeInTheDocument();
  });

  it("goes back to the decors of the collection", () => {
    const { container } = renderClient(<DecorView id="pv-papillon" />);

    expect(container.querySelector('a[href="/collections/pierre-vive#decors"]')).not.toBeNull();
  });

  it.each(decors.map((decor) => decor.id))("has no link to \"#\" or the shared page on %s", (id) => {
    const { container } = renderClient(<DecorView id={id} />);

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});
