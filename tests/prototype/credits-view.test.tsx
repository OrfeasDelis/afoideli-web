// @vitest-environment jsdom
// The photograph credits page (round 11 task 4, round 12 task 3): one entry for each photograph of credits.json, in the
// category list's order, each value a field of the record (the category as a link, «brand · collection», and «Πηγή» linking
// the source page); no creator, licence or crop line, since the photographs are the manufacturers' own. Since round 17,
// wave 9 (the owner's «Clear them on my statement that the brands permit it, as for the makers' photographs») the page
// says that the makers' photographs are shown with their permission, no longer that their rights are unconfirmed.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { photoSources } from "@/components/prototype/categories";
import { CreditsView } from "@/components/prototype/CreditsView";
import { navCategoryIds } from "@/components/prototype/nav";
import credits from "@/components/prototype/category-credits.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("photoSources", () => {
  // Wave 6: Terrazzo is no longer an entry of its own, so its photograph, Matheria's KOREN still, which Natural materials
  // shows from its record, left credits.json: six photographs.
  it("lists the six photographs in the order of the category list", () => {
    const order = navCategoryIds().filter((id) => credits.some((entry) => entry.id === id));

    expect(photoSources("el").map((source) => source.id)).toEqual(order);
    expect(photoSources("el")).toHaveLength(6);
    expect(credits.map((entry) => entry.id)).not.toContain("terrazzo");
  });

  it("links each photograph's category to its page, in both languages", () => {
    for (const locale of ["el", "en"] as const) {
      for (const source of photoSources(locale)) expect(source.href, source.id).toBe(`${locale === "el" ? "" : "/en"}/categories/${source.id}`);
    }
  });

  it("carries the brand, the collection and the source page of the record", () => {
    for (const source of photoSources("el")) {
      const entry = credits.find((candidate) => candidate.id === source.id);
      expect({ brand: source.brand, collection: source.collection, sourceUrl: source.sourceUrl }).toEqual({ brand: entry?.brand, collection: entry?.collection, sourceUrl: entry?.sourceUrl });
    }
  });
});

describe("CreditsView", () => {
  it("has one h1, the intro sentence and the section on product photographs", () => {
    const { container } = renderClient(<CreditsView />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Πηγές φωτογραφιών");
    expect(container).toHaveTextContent("Φωτογραφίες συλλογών από τους ιστότοπους των κατασκευαστών, για τις κατηγορίες χωρίς καταχωρισμένα προϊόντα.");
    expect(screen.getByRole("heading", { level: 2, name: "Φωτογραφίες προϊόντων" })).toBeInTheDocument();
    expect(container).toHaveTextContent("Οι φωτογραφίες των προϊόντων και των συλλογών είναι των κατασκευαστών τους και εμφανίζονται με την άδειά τους.");
    expect(container).not.toHaveTextContent("δεν έχουν επιβεβαιωθεί");
    expect(container).not.toHaveTextContent("για αξιολόγηση");
  });

  it("has six entries, each with «brand · collection» and a source link, opening outside the site", () => {
    const { container } = renderClient(<CreditsView />);

    const entries = [...container.querySelectorAll("figure")];

    expect(entries).toHaveLength(6);
    for (const entry of entries) {
      const source = photoSources("el").find((candidate) => candidate.id === entry.id);
      expect(entry).toHaveTextContent(`${source?.brand} · ${source?.collection}`);
      const link = within(entry as HTMLElement).getByRole("link", { name: "Πηγή" });
      expect(link).toHaveAttribute("href", source?.sourceUrl);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener");
    }
  });

  it("prints no creator, licence or crop line", () => {
    const { container } = renderClient(<CreditsView />);

    expect(container).not.toHaveTextContent("Δημιουργός");
    expect(container).not.toHaveTextContent("Περικομμένη");
    expect(container).not.toHaveTextContent("CC BY");
    expect(container).not.toHaveTextContent("Public domain");
  });

  it("links each category's label to its page and no link to \"#\" or the shared page", () => {
    const { container } = renderClient(<CreditsView />);

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(container.querySelector('figure#shading a[href="/categories/shading"]')).not.toBeNull();
    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});

describe("CreditsView and Terrazzo (round 17, wave 6)", () => {
  it("credits no Terrazzo photograph, which no page shows since terrazzo moved under Natural materials", () => {
    const { container } = renderClient(<CreditsView />);
    expect(container.querySelector("figure#terrazzo")).toBeNull();
    expect([...container.querySelectorAll("a")].map((link) => link.getAttribute("href")).filter((href) => href?.includes("terrazzo"))).toEqual([]);
  });
});

describe("CreditsView in English (round 17)", () => {
  it("has the same six entries, the page's words in English and each category's English page", () => {
    const { container } = renderClient(<CreditsView />, { locale: "en" });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Photograph credits");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent("6 photographs");
    expect(container.querySelectorAll("figure")).toHaveLength(6);
    expect(within(container.querySelector("figure#shading") as HTMLElement).getByRole("link", { name: "Source" })).toHaveAttribute("target", "_blank");
    expect(container.querySelector('figure#shading a[href="/en/categories/shading"]')).not.toBeNull();
    expect(container.querySelector("main")?.textContent ?? "").not.toMatch(/\p{Script=Greek}/u);
    expect(container).toHaveTextContent("The photographs of products and collections are their manufacturers' and are shown with their permission.");
    expect(container).not.toHaveTextContent("have not been confirmed");
  });
});
