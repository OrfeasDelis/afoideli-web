// @vitest-environment jsdom
// Round 13, task 5: the kitchen page on the Floor + Bath page structure, and the pieces the detail pages share (fact rail,
// section nav, section, readout), with the breadcrumb trails of the detail pages: one h1, the trail from Home, a fact rail
// that holds only what the record states, and the sections a record has. The product pages are the one sheet since round
// 14, task E (tests/floor-bath/product-sheet.test.tsx).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfigReadout, FactRail, LabSection, SectionNav } from "@/components/floor-bath/detail";
import { KitchenView } from "@/components/prototype/KitchenView";
import { siteTranslator } from "@/components/prototype/messages";
import { detailTrail, productTrail } from "@/components/prototype/trails";
import { renderClient } from "../behaviour/render-client.tsx";

const common = siteTranslator("el", "site.common");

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
    expect(labels(detailTrail("el", common, back, { href: "/x", label: "Χ" }))).toEqual(["Αρχική", "Μπαταρίες", "Χ"]);
    const english = detailTrail("en", siteTranslator("en", "site.common"), { href: "/en/categories/taps", label: "Taps" });
    expect(english).toEqual([
      { href: "/en", label: "Home" },
      { href: "/en/categories/taps", label: "Taps" },
    ]);
  });

  it("add a product's collection only where the prototype has its page, and not twice", () => {
    const real = { slug: "fantini-nostromo", name: "Nostromo", href: "/collections/fantini-nostromo" };
    expect(labels(productTrail(back, real, "el", common))).toEqual(["Αρχική", "Μπαταρίες", "Nostromo"]);
    expect(labels(productTrail({ href: real.href, label: "Nostromo" }, real, "el", common))).toEqual(["Αρχική", "Nostromo"]);
    // Octo X has its collection page since the round 15 review; an old demo address, whose page stands elsewhere, has none.
    expect(labels(productTrail(back, { slug: "zucchetti-octo-x", name: "Octo X", href: "/collections/zucchetti-octo-x" }, "el", common))).toEqual(["Αρχική", "Μπαταρίες", "Octo X"]);
    expect(labels(productTrail(back, { slug: "kore", name: "Kore", href: "/collections/kore" }, "el", common))).toEqual(["Αρχική", "Μπαταρίες"]);
    expect(labels(productTrail(back, null, "el", common))).toEqual(["Αρχική", "Μπαταρίες"]);
  });
});

describe("the kitchen page", () => {
  it("opens with one h1, the trail through the kitchens category, and the programme's own facts", () => {
    const { container } = renderClient(<KitchenView locale="el" />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(trailOf(container).slice(0, 2)).toEqual(["Αρχική", "Κουζίνες"]);
    expect(railOf(container).length).toBeGreaterThan(0);
    expect(container.querySelector("#composition")).not.toBeNull();
  });

  it("is the same page in English: the English trail, the section's English title and the action in English (round 17)", () => {
    const { container } = renderClient(<KitchenView locale="en" />, { locale: "en" });
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(trailOf(container).slice(0, 2)).toEqual(["Home", "Kitchens"]);
    expect(screen.getByRole("heading", { level: 2, name: "Composition and elevation" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: "Discuss your project" }).length).toBeGreaterThan(0);
    expect(railOf(container).length).toBe(railOf(renderClient(<KitchenView locale="el" />).container).length);
  });
});
