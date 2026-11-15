// @vitest-environment jsdom
// Round 13, task 5: the collection, product and kitchen pages on the Floor + Bath page structure. The pieces (fact rail, section
// nav, section, readout), the breadcrumb trails of the detail pages, and what each rebuilt view states: one h1, the trail from
// Home, a fact rail that holds only what the record states, and the sections a record has.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfigReadout, FactRail, factsFromLines, LabSection, SectionNav } from "@/components/floor-bath/detail";
import { CollectionView } from "@/components/prototype/CollectionView";
import { DecorView } from "@/components/prototype/DecorView";
import { KitchenView } from "@/components/prototype/KitchenView";
import { HighlineView } from "@/components/prototype/ModelViews";
import { ThinCollectionView } from "@/components/prototype/ThinCollectionView";
import { ThinModelView } from "@/components/prototype/ThinModelView";
import { detailTrail, productTrail } from "@/components/prototype/trails";
import { renderClient } from "../behaviour/render-client.tsx";

/** The section nav watches the sections with an IntersectionObserver, which jsdom lacks. */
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

const trailOf = (container: HTMLElement): string[] => [...container.querySelectorAll(".crumb li:not(.crumb-more)")].map((item) => item.textContent ?? "");
const railOf = (container: HTMLElement): string[][] => [...container.querySelectorAll(".lab-facts > div")].map((fact) => [fact.querySelector("dt")?.textContent ?? "", fact.querySelector("dd")?.textContent ?? ""]);

describe("the fact rail", () => {
  it("draws nothing when the record states no fact", () => {
    const { container } = renderClient(<FactRail facts={[]} />);
    expect(container.querySelector(".lab-facts")).toBeNull();
  });

  it("reads a counted line as a value under its noun, a thickness as «Πάχος», and keeps any other line whole", () => {
    expect(factsFromLines(["4 χρώματα", "6 / 9 / 20 mm", "Σε τρία μεγέθη"])).toEqual([
      { label: "Χρώματα", value: "4" },
      { label: "Πάχος", value: "6 / 9 / 20 mm" },
      { label: "Συλλογή", value: "Σε τρία μεγέθη" },
    ]);
  });
});

describe("the section", () => {
  it("is named by its h2, and by a label when it has no heading", () => {
    renderClient(
      <>
        <LabSection id="range" kicker="Γκάμα" title="Χρώματα" alt>
          <p>σώμα</p>
        </LabSection>
        <LabSection id="editorial" label="Η συλλογή">
          <p>σώμα</p>
        </LabSection>
      </>,
    );
    expect(screen.getByRole("region", { name: "Χρώματα" })).toHaveClass("lab-section", "alt");
    expect(screen.getByRole("region", { name: "Η συλλογή" })).toHaveClass("lab-section");
    expect(screen.getAllByRole("heading", { level: 2 })).toHaveLength(1);
  });
});

describe("the configuration readout", () => {
  it("shows a dash for a value the choice does not have", () => {
    const { container } = renderClient(
      <ConfigReadout
        entries={[
          { label: "Μοντέλο", value: "ZOX564" },
          { label: "Φινίρισμα", value: null },
        ]}
      />,
    );
    expect([...container.querySelectorAll(".config-readout > div")].map((entry) => entry.textContent)).toEqual(["ΜοντέλοZOX564", "Φινίρισμα—"]);
  });
});

describe("the section nav", () => {
  it("is left out for a page with fewer than two sections, and links each section otherwise", () => {
    const one = renderClient(<SectionNav sections={[{ id: "a", label: "Α" }]} />);
    expect(one.container.querySelector(".section-nav")).toBeNull();
    cleanup();
    renderClient(
      <SectionNav
        sections={[
          { id: "a", label: "Α" },
          { id: "b", label: "Β" },
        ]}
      />,
    );
    const nav = screen.getByRole("navigation", { name: "Σε αυτή τη σελίδα" });
    expect(within(nav).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["#a", "#b"]);
  });
});

describe("the trails", () => {
  const back = { href: "/categories/taps", label: "Μπαταρίες" };
  const labels = (trail: readonly { readonly label: string }[]): string[] => trail.map((item) => item.label);

  it("start at Home, then the category, then what lies between", () => {
    expect(labels(detailTrail(back, { href: "/x", label: "Χ" }))).toEqual(["Αρχική", "Μπαταρίες", "Χ"]);
  });

  it("add a product's collection only where the prototype has its page, and not twice", () => {
    const real = { slug: "fantini-nostromo", name: "Nostromo", href: "/collections/fantini-nostromo" };
    expect(labels(productTrail(back, real))).toEqual(["Αρχική", "Μπαταρίες", "Nostromo"]);
    expect(labels(productTrail({ href: real.href, label: "Nostromo" }, real))).toEqual(["Αρχική", "Nostromo"]);
    expect(labels(productTrail(back, { slug: "zucchetti-octo-x", name: "Octo X", href: "/collections/zucchetti-octo-x" }))).toEqual(["Αρχική", "Μπαταρίες"]);
    expect(labels(productTrail(back, null))).toEqual(["Αρχική", "Μπαταρίες"]);
  });
});

describe("the collection pages", () => {
  it("open Pierre Vive with one h1, the trail from Home through its look, and a rail of the three stated facts", () => {
    const { container } = renderClient(<CollectionView />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Pierre Vive");
    expect(trailOf(container)).toEqual(["Αρχική", "Πλακάκια", "Όψη πέτρας", "Pierre Vive"]);
    expect(railOf(container)).toEqual([
      ["Χρώματα", "4"],
      ["Επιφάνειες", "3"],
      ["Πάχος", "6 / 9 / 20 mm"],
    ]);
  });

  it("order Pierre Vive's sections as the design does, each opened by its own h2", () => {
    const { container } = renderClient(<CollectionView />);
    const sections = [...container.querySelectorAll("section.lab-section")].map((section) => section.id);
    expect(sections).toEqual(["range", "sizes", "decors", "editorial", "technical", "files"]);
    expect(container.querySelector(".section-nav")).not.toBeNull();
    expect(container.querySelectorAll("section.lab-section.alt")).toHaveLength(3);
  });

  it("give a thin collection only the facts its record states, and say what the source lacks", () => {
    const { container } = renderClient(<ThinCollectionView id="sensiterre" />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(railOf(container).map((fact) => fact[0])).toEqual(["Χρώματα", "Επιφάνειες", "Πάχος"]);
    expect(screen.getByText("Δεν αναφέρονται στην πηγή")).toBeInTheDocument();
  });
});

describe("the product pages", () => {
  it("open the Highline page with one h1, the trail through the furniture category and a rail of its type", () => {
    const { container } = renderClient(<HighlineView />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(trailOf(container).slice(0, 2)).toEqual(["Αρχική", "Έπιπλα μπάνιου"]);
    expect(railOf(container)).toHaveLength(1);
    expect(container.querySelector("#finishes")).not.toBeNull();
  });

  it("show a thin model's one stated type, and the notice for the rest", () => {
    const { container } = renderClient(<ThinModelView id="flow" backHref="/categories/sanitary" backLabel="Είδη υγιεινής" />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(trailOf(container)).toEqual(["Αρχική", "Είδη υγιεινής", "Flow"]);
    expect(railOf(container)).toHaveLength(1);
    expect(screen.getByText("Δεν αναφέρονται στην πηγή")).toBeInTheDocument();
  });

  it("put a decor under its collection in the trail, and show only the size, thickness and codes in the rail", () => {
    const { container } = renderClient(<DecorView id="pv-vestige" />);
    expect(trailOf(container)).toEqual(["Αρχική", "Πλακάκια", "Pierre Vive", "Vestige"]);
    expect(railOf(container).map((fact) => fact[0])).toEqual(["Μέγεθος", "Πάχος", "Κωδικοί"]);
  });
});

describe("the kitchen page", () => {
  it("opens with one h1, the trail through the kitchens category, and the programme's own facts", () => {
    const { container } = renderClient(<KitchenView />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(trailOf(container).slice(0, 2)).toEqual(["Αρχική", "Κουζίνες"]);
    expect(railOf(container).length).toBeGreaterThan(0);
    expect(container.querySelector("#composition")).not.toBeNull();
  });
});
