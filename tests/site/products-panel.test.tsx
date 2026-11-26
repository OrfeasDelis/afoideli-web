// @vitest-environment jsdom
// The products panel's preview (ProductsPanel, components/ui/SiteHeader): beside the columns, the category being
// hovered or focused shows its photograph's caption (the brands, its name and a link to it); a sub-category link may
// name its own preview (Terrazzo); the category's title is marked while it shows; given no previews, the panel is the
// original design package's, with no extra column.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProductsPanel } from "@/components/ui/SiteHeader";
import { renderClient } from "../behaviour/render-client.tsx";

const COLUMNS = [
  [
    {
      id: "tiles",
      title: { href: "/tiles", label: "Πλακάκια" },
      links: [
        { href: "/tiles/wood", label: "Όψη ξύλου" },
        { href: "/tiles/terrazzo", label: "Όψη terrazzo", previewId: "terrazzo" },
      ],
    },
  ],
  [{ id: "parquet", title: { href: "/parquet", label: "Παρκέ" }, links: [] }],
] as const;

const PREVIEWS = [
  { id: "tiles", label: "Πλακάκια", line: "Kronos · Florim", href: "/tiles", image: null },
  { id: "terrazzo", label: "Terrazzo", line: "Euval", href: "/tiles/terrazzo", image: null },
  { id: "parquet", label: "Παρκέ", line: "Original Parquet", href: "/parquet", image: null },
] as const;

afterEach(cleanup);

function renderPanel(withPreviews: boolean): HTMLElement {
  const { container } = renderClient(
    <div className="ad-page">
      <ProductsPanel id="panel" hidden={false} columns={COLUMNS} links={[{ href: "/all", label: "Όλα τα προϊόντα" }]} previews={withPreviews ? PREVIEWS : undefined} />
    </div>,
  );
  return container;
}

const caption = (container: HTMLElement): HTMLElement => {
  const element = container.querySelector<HTMLElement>(".site-mega__caption");
  if (element === null) throw new Error("the panel shows no preview");
  return element;
};

describe("the products panel with previews", () => {
  it("shows the first category's preview at first, with the brands and a link", () => {
    const container = renderPanel(true);
    expect(within(caption(container)).getByText("Kronos · Florim")).toBeInTheDocument();
    expect(within(caption(container)).getByRole("link", { name: /Δείτε την κατηγορία/ })).toHaveAttribute("href", "/tiles");
  });

  it("shows the preview of the category hovered or focused, and marks its title", () => {
    const container = renderPanel(true);
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Παρκέ" }));
    expect(within(caption(container)).getByText("Original Parquet")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Παρκέ" }).closest(".ad-mega__group")).toHaveAttribute("data-active", "true");
    expect(screen.getByRole("link", { name: "Πλακάκια" }).closest(".ad-mega__group")).not.toHaveAttribute("data-active");
    fireEvent.focus(screen.getByRole("link", { name: "Πλακάκια" }));
    expect(within(caption(container)).getByText("Kronos · Florim")).toBeInTheDocument();
  });

  it("shows a sub-category's own preview while its link is hovered", () => {
    const container = renderPanel(true);
    fireEvent.mouseEnter(screen.getByRole("link", { name: "Όψη terrazzo" }));
    expect(within(caption(container)).getByText("Euval")).toBeInTheDocument();
    expect(within(caption(container)).getByRole("link", { name: /Δείτε την κατηγορία/ })).toHaveAttribute("href", "/tiles/terrazzo");
  });

  it("is the original design package's panel, with no preview, when it is given none", () => {
    const container = renderPanel(false);
    expect(container.querySelector(".site-mega")).toBeNull();
    expect(container.querySelectorAll(".ad-mega__group")).toHaveLength(2);
  });
});
