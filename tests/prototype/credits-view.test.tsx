// @vitest-environment jsdom
// The photograph credits page (round 11 task 4, round 12 task 3): one entry for each photograph of credits.json, in the
// category list's order, each value a field of the record (the category as a link, «brand · collection», and «Πηγή» linking
// the source page); no creator, licence or crop line, since the photographs are the manufacturers' own, under review.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { photoSources } from "@/components/prototype/categories";
import { CreditsView } from "@/components/prototype/CreditsView";
import { navCategoryIds } from "@/components/prototype/nav";
import credits from "@/public/categories/credits.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("photoSources", () => {
  it("lists the seven photographs in the order of the category list", () => {
    const order = navCategoryIds().filter((id) => credits.some((entry) => entry.id === id));

    expect(photoSources("el").map((source) => source.id)).toEqual(order);
    expect(photoSources("el")).toHaveLength(7);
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
    expect(container).toHaveTextContent("τα δικαιώματα δημοσίευσης δεν έχουν επιβεβαιωθεί");
  });

  it("has seven entries, each with «brand · collection» and a source link, opening outside the site", () => {
    const { container } = renderClient(<CreditsView />);

    const entries = [...container.querySelectorAll("figure")];

    expect(entries).toHaveLength(7);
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

describe("CreditsView and an empty Terrazzo (round 17, D-07)", () => {
  it("links Terrazzo to the enquiry form preset for it while its look holds nothing and has no page, as Home does", () => {
    const { container } = renderClient(<CreditsView shown={(category, sub) => !(category === "tiles" && sub === "terrazzo")} />);
    const terrazzo = [...container.querySelectorAll("figure#terrazzo a")].map((link) => link.getAttribute("href"));
    expect(terrazzo).toContain("/contact?type=info&category=terrazzo#enquiry");
    expect(container.querySelector('figure#shading a[href="/categories/shading"]')).not.toBeNull();
  });
});

describe("CreditsView in English (round 17)", () => {
  it("has the same seven entries, the page's words in English and each category's English page", () => {
    const { container } = renderClient(<CreditsView />, { locale: "en" });

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Photograph credits");
    expect(container.querySelector(".fb-page-hero .kicker")).toHaveTextContent("7 photographs");
    expect(container.querySelectorAll("figure")).toHaveLength(7);
    expect(within(container.querySelector("figure#shading") as HTMLElement).getByRole("link", { name: "Source" })).toHaveAttribute("target", "_blank");
    expect(container.querySelector('figure#shading a[href="/en/categories/shading"]')).not.toBeNull();
    expect(container.querySelector("main")?.textContent ?? "").not.toMatch(/\p{Script=Greek}/u);
  });
});
