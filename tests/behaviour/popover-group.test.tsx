// @vitest-environment jsdom
// usePopoverGroup (components/ui/behaviour), the filter bar's facet popovers, as the original design package's
// bundle.js does them (bindGlobal: [data-ad-toggle] on a [data-ad-popover], closePopovers) and its accessibility
// document's keyboard table describes them: one popover open at a time; a button with aria-expanded; Escape and a
// click outside close the open one and return focus to its button. No colour or font literal appears here: npm run
// verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { usePopoverGroup } from "@/components/ui/behaviour";

const FACETS = [
  { id: "brand", label: "Brand", options: ["Kronos", "Florim"] },
  { id: "look", label: "Όψη", options: ["Όψη πέτρας", "Όψη terracotta"] },
] as const;

function Filters(): ReactElement {
  const popovers = usePopoverGroup();
  return (
    <div className="ad-page">
      <p>[Test copy] text beside the filters</p>
      <label>
        [Test copy] field
        <input type="text" />
      </label>
      <div className="ad-filterbar__facets">
        {FACETS.map((facet) => (
          <div className="ad-filter" key={facet.id}>
            <button type="button" className="ad-filterbtn" {...popovers.buttonProps(facet.id)}>
              {facet.label}
            </button>
            <div className="ad-popover" role="group" aria-label={facet.label} {...popovers.popoverProps(facet.id)}>
              {facet.options.map((option) => (
                <label className="ad-check" key={option}>
                  <input type="checkbox" />
                  <span className="ad-check__text">{option}</span>
                </label>
              ))}
              <div className="ad-popover__foot">
                <button type="button" className="ad-btn ad-btn--primary" onClick={popovers.close}>
                  Εμφάνιση
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function facetButton(name: string): HTMLElement {
  return screen.getByRole("button", { name });
}

function popoverOf(button: HTMLElement): HTMLElement {
  const id = button.getAttribute("aria-controls");
  const popover = id === null ? null : document.getElementById(id);
  if (popover === null) throw new Error(`no popover for ${button.textContent ?? "the button"}`);
  return popover;
}

function expectOpen(button: HTMLElement, open: boolean): void {
  expect(button).toHaveAttribute("aria-expanded", open ? "true" : "false");
  if (open) expect(popoverOf(button)).not.toHaveAttribute("hidden");
  else expect(popoverOf(button)).toHaveAttribute("hidden");
}

afterEach(cleanup);

describe("usePopoverGroup", () => {
  it("marks each button with aria-expanded and the popover it controls; every popover starts hidden", () => {
    render(<Filters />);
    const brand = facetButton("Brand");
    const look = facetButton("Όψη");
    expect(popoverOf(brand)).toHaveClass("ad-popover");
    expect(popoverOf(brand)).not.toBe(popoverOf(look));
    expectOpen(brand, false);
    expectOpen(look, false);
  });

  it("opens one popover at a time: opening one closes the other", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    expectOpen(facetButton("Brand"), true);

    await user.click(facetButton("Όψη"));
    expectOpen(facetButton("Όψη"), true);
    expectOpen(facetButton("Brand"), false);
    expect(facetButton("Όψη")).toHaveFocus();
  });

  it("closes the open popover from its own button", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    await user.click(facetButton("Brand"));
    expectOpen(facetButton("Brand"), false);
  });

  it("closes on Escape and returns focus to the popover's button", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    await user.click(screen.getByRole("checkbox", { name: "Kronos" }));
    expect(screen.getByRole("checkbox", { name: "Kronos" })).toHaveFocus();

    await user.keyboard("{Escape}");
    expectOpen(facetButton("Brand"), false);
    expect(facetButton("Brand")).toHaveFocus();
  });

  it("closes on a click outside and returns focus to the popover's button", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    await user.click(screen.getByRole("checkbox", { name: "Kronos" }));

    await user.click(screen.getByText("[Test copy] text beside the filters"));
    expectOpen(facetButton("Brand"), false);
    expect(facetButton("Brand")).toHaveFocus();
  });

  it("leaves focus with another control that the click outside went to", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    const field = screen.getByRole("textbox", { name: "[Test copy] field" });

    await user.click(field);
    expectOpen(facetButton("Brand"), false);
    expect(field).toHaveFocus();
  });

  it("leaves focus alone after a click on another popover's button that took no focus, as in Safari", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    act(() => facetButton("Brand").blur());

    fireEvent.click(facetButton("Όψη"));
    expectOpen(facetButton("Όψη"), true);
    expectOpen(facetButton("Brand"), false);
    expect(document.body).toHaveFocus();
  });

  it("stays open while the visitor works inside it", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Brand"));
    await user.click(screen.getByRole("checkbox", { name: "Kronos" }));
    await user.click(screen.getByRole("checkbox", { name: "Florim" }));
    expectOpen(facetButton("Brand"), true);
    expect(screen.getByRole("checkbox", { name: "Florim" })).toBeChecked();
  });

  it("closes from a button inside it, and focus returns to the popover's button", async () => {
    const user = userEvent.setup();
    render(<Filters />);
    await user.click(facetButton("Όψη"));
    await user.click(screen.getByRole("button", { name: "Εμφάνιση" }));
    expectOpen(facetButton("Όψη"), false);
    expect(facetButton("Όψη")).toHaveFocus();
  });
});
