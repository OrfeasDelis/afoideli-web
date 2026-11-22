// @vitest-environment jsdom
// Round 13, task 5: the pieces the detail pages share (section nav, readout), with the breadcrumb trails of the detail
// pages: the trail from Home, and the sections a record has. The product pages are the one sheet since round 14, task E
// (tests/floor-bath/product-sheet.test.tsx). The fact rail, the lab section, the lab head and the hero media of round 13's
// detail pages, which no page drew any longer, are gone (wave 8b, RD-07).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ConfigReadout, SectionNav } from "@/components/floor-bath/detail";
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
    // Octo X has its collection page since the round 15 review. (An old demo address such as /collections/kore is no
    // collection a record can name: content/site/redirects.json leads it to its record since round 17, wave 8, CN-25.)
    expect(labels(productTrail(back, { slug: "zucchetti-octo-x", name: "Octo X", href: "/collections/zucchetti-octo-x" }, "el", common))).toEqual(["Αρχική", "Μπαταρίες", "Octo X"]);
    expect(labels(productTrail(back, null, "el", common))).toEqual(["Αρχική", "Μπαταρίες"]);
  });
});

