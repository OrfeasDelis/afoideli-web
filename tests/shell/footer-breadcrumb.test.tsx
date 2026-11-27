// @vitest-environment jsdom
// The sitemap footer and the breadcrumb (components/shell/Footer and components/shell/Breadcrumb).
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { Breadcrumb } from "@/components/shell/Breadcrumb";
import { Footer } from "@/components/shell/Footer";
import type { FooterColumn } from "@/components/site/types";
import { renderClient } from "../behaviour/render-client.tsx";
import { TestIntlProvider } from "../parity/render-react.tsx";

afterEach(cleanup);

/** A rerender replaces the whole tree, so the page's language and messages are given again. */
const intl = (element: ReactElement): ReactElement => <TestIntlProvider locale="el">{element}</TestIntlProvider>;

const COLUMNS: readonly FooterColumn[] = [
  { title: "Προϊόντα", links: [{ href: "/categories/tiles", label: "Πλακάκια" }] },
  { title: "Επίσκεψη", links: [{ href: "/showrooms/peristeri", label: "Περιστέρι", meta: "Θηβών 196, 121 34 Περιστέρι" }] },
  { title: "Επικοινωνία", links: [{ href: "https://example.test", label: "example.test", external: true }] },
];

describe("Footer", () => {
  it("lists the headline, one titled column per entry with its links, and the bottom row", () => {
    renderClient(<Footer columns={COLUMNS} year={2026} company="Afoi Deli" />);
    const footer = screen.getByRole("contentinfo");
    expect(within(footer).getByRole("heading", { level: 2, name: "Ξεκινήστε από το υλικό. Χτίστε την ατμόσφαιρα." })).toBeInTheDocument();
    const map = within(footer).getByRole("navigation", { name: "Χάρτης ιστότοπου" });
    expect(Array.from(map.querySelectorAll(".footer-col .kicker")).map((title) => title.textContent)).toEqual(["Προϊόντα", "Επίσκεψη", "Επικοινωνία"]);
    expect(within(map).getByRole("link", { name: "Πλακάκια" })).toHaveAttribute("href", "/categories/tiles");
    expect(footer.querySelector(".footer-bottom")).toHaveTextContent("© 2026 Afoi DeliΑθήνα · Ελλάδα");
  });

  it("shows a link's small line under it, and opens an external link in a new tab with noopener", () => {
    renderClient(<Footer columns={COLUMNS} year={2026} company="Afoi Deli" />);
    const showroom = screen.getByRole("link", { name: /Περιστέρι/ });
    expect(showroom.querySelector("small")).toHaveTextContent("Θηβών 196, 121 34 Περιστέρι");
    const external = screen.getByRole("link", { name: "example.test" });
    expect(external).toHaveAttribute("target", "_blank");
    expect(external).toHaveAttribute("rel", "noopener");
  });

  it("draws the note only when given", () => {
    const { rerender } = renderClient(<Footer columns={COLUMNS} year={2026} company="Afoi Deli" />);
    expect(document.querySelector(".photo-note")).toBeNull();
    rerender(intl(<Footer columns={COLUMNS} year={2026} company="Afoi Deli" note="Σημείωση" />));
    expect(document.querySelector(".photo-note")).toHaveTextContent("Σημείωση");
  });
});

describe("Breadcrumb", () => {
  const ITEMS = [
    { href: "/", label: "Αρχική" },
    { href: "/collections", label: "Συλλογές" },
  ];

  it("links every ancestor and writes the current page as text", () => {
    renderClient(<Breadcrumb items={ITEMS} current="Pierre Vive" />);
    const nav = screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" });
    expect(within(nav).getByRole("link", { name: "Αρχική" })).toHaveAttribute("href", "/");
    expect(within(nav).getByRole("link", { name: "Συλλογές" })).toHaveAttribute("href", "/collections");
    const current = within(nav).getByText("Pierre Vive");
    expect(current.closest("li")).toHaveAttribute("aria-current", "page");
    expect(current.closest("a")).toBeNull();
    expect(within(nav).getByRole("link", { name: "Συλλογές" }).closest("li")).toHaveClass("crumb-parent");
  });

  it("offers «…» to show the full path when there are several ancestors, and expands on click", async () => {
    renderClient(<Breadcrumb items={ITEMS} current="Pierre Vive" />);
    const nav = screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" });
    expect(nav).not.toHaveClass("expanded");
    await userEvent.setup().click(screen.getByRole("button", { name: "Εμφάνιση πλήρους διαδρομής" }));
    expect(nav).toHaveClass("expanded");
  });

  it.each([
    { name: "Enter", key: "{Enter}" },
    { name: "Space", key: " " },
  ])(
    "hands focus from «…», which the expanded trail no longer draws, to the first item it revealed, when $name uses it",
    async ({ key }) => {
      const user = userEvent.setup();
      renderClient(<Breadcrumb items={[...ITEMS, { href: "/categories/tiles", label: "Πλακάκια" }]} current="Pierre Vive" />);
      await user.tab();
      expect(screen.getByRole("button", { name: "Εμφάνιση πλήρους διαδρομής" })).toHaveFocus();
      await user.keyboard(key);
      expect(screen.getByRole("navigation", { name: "Διαδρομή πλοήγησης" })).toHaveClass("expanded");
      expect(screen.getByRole("link", { name: "Αρχική" })).toHaveFocus();
    },
  );

  it("has no «…» for one ancestor, and renders nothing without a path", () => {
    const { container, rerender } = renderClient(<Breadcrumb items={[ITEMS[0]]} current="Συλλογές" />);
    expect(screen.queryByRole("button")).toBeNull();
    rerender(intl(<Breadcrumb items={[]} />));
    expect(container.querySelector("nav")).toBeNull();
  });
});
