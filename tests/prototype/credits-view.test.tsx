// @vitest-environment jsdom
// The photograph credits page (round 11, task 4): one entry for each photograph of credits.json, in the category list's order,
// each value a field of the record; a creator is printed only where the record has one, and every attribution licence has one.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { photoSources } from "@/components/prototype/categories";
import { CreditsView } from "@/components/prototype/CreditsView";
import { NAV_CATEGORY_IDS } from "@/components/prototype/nav";
import credits from "@/public/categories/credits.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

describe("photoSources", () => {
  it("lists the seven photographs in the order of the category list", () => {
    const order = NAV_CATEGORY_IDS.filter((id) => credits.some((entry) => entry.id === id));

    expect(photoSources().map((source) => source.id)).toEqual(order);
    expect(photoSources()).toHaveLength(7);
  });

  it("carries a creator for every attribution licence (CC BY, CC BY-SA)", () => {
    const attribution = photoSources().filter((source) => source.license.startsWith("CC BY"));

    expect(attribution.length).toBeGreaterThan(0);
    for (const source of attribution) expect(source.creator).not.toBe("");
  });

  it("records that the radiators photograph is a crop and no other is", () => {
    expect(photoSources().filter((source) => source.cropped).map((source) => source.id)).toEqual(["radiators"]);
  });
});

describe("CreditsView", () => {
  it("has one h1, the intro sentence and the section on product photographs", () => {
    const { container } = renderClient(<CreditsView />);

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Πηγές φωτογραφιών");
    expect(container).toHaveTextContent("Φωτογραφίες ελεύθερης άδειας που εμφανίζονται στις κατηγορίες χωρίς καταχωρισμένα προϊόντα.");
    expect(screen.getByRole("heading", { level: 2, name: "Φωτογραφίες προϊόντων" })).toBeInTheDocument();
    expect(container).toHaveTextContent("τα δικαιώματα δημοσίευσης δεν έχουν επιβεβαιωθεί");
  });

  it("has seven entries, each with its licence and a source link, opening outside the site", () => {
    const { container } = renderClient(<CreditsView />);

    const entries = [...container.querySelectorAll("figure")];

    expect(entries).toHaveLength(7);
    for (const entry of entries) {
      const source = photoSources().find((candidate) => candidate.id === entry.id);
      expect(entry).toHaveTextContent(source?.license ?? "missing");
      const link = within(entry as HTMLElement).getByRole("link", { name: "Πηγή" });
      expect(link).toHaveAttribute("href", source?.sourceUrl);
      expect(link).toHaveAttribute("target", "_blank");
      expect(link).toHaveAttribute("rel", "noopener");
    }
  });

  it("prints a creator only where the record has one, and the title in English", () => {
    const { container } = renderClient(<CreditsView />);

    for (const source of photoSources()) {
      const entry = container.querySelector(`figure#${source.id}`);
      if (source.creator === "") expect(entry).not.toHaveTextContent("Δημιουργός");
      else expect(entry).toHaveTextContent(`Δημιουργός: ${source.creator}`);
      expect(entry?.querySelector('span[lang="en"]')).toHaveTextContent(source.title);
    }
  });

  it("links the licence where the record gives its page, names it plainly where it does not, and says the radiators photograph is cropped", () => {
    const { container } = renderClient(<CreditsView />);

    const mirrors = container.querySelector("figure#mirrors");
    const enclosures = container.querySelector("figure#enclosures");

    expect(within(mirrors as HTMLElement).getByRole("link", { name: "CC BY 2.0" })).toHaveAttribute("href", "https://creativecommons.org/licenses/by/2.0");
    expect(within(enclosures as HTMLElement).queryByRole("link", { name: "Public domain" })).toBeNull();
    expect(enclosures).toHaveTextContent("Public domain");
    expect(container.querySelector("figure#radiators")).toHaveTextContent("Περικομμένη");
    expect(container.querySelector("figure#mirrors")).not.toHaveTextContent("Περικομμένη");
  });

  it("links each category's label to its page and no link to \"#\" or the shared page", () => {
    const { container } = renderClient(<CreditsView />);

    const hrefs = [...container.querySelectorAll("a")].map((link) => link.getAttribute("href"));

    expect(container.querySelector('figure#shading a[href="/categories/shading"]')).not.toBeNull();
    expect(hrefs.filter((href) => href === "#" || href === "/soon")).toEqual([]);
  });
});
