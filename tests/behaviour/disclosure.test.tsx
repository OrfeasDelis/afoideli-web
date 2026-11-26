// @vitest-environment jsdom
// useDisclosure (components/ui/behaviour), the original design package's [data-ad-toggle] behaviour (bundle.js
// bindGlobal), for the accordion and the page-level disclosure that holds the technical data beside the files: the
// button carries aria-expanded and aria-controls, the panel carries hidden, and nothing else changes. No colour or font
// literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { useDisclosure } from "@/components/ui/behaviour";

function TechnicalData({ label, defaultOpen }: { readonly label: string; readonly defaultOpen?: boolean }): ReactElement {
  const { buttonProps, panelProps } = useDisclosure({ defaultOpen });
  return (
    <div>
      <h3>
        <button type="button" className="ad-accordion__btn" {...buttonProps}>
          {label}
        </button>
      </h3>
      <div className="ad-accordion__panel" {...panelProps}>
        <p>[Test copy] {label}</p>
      </div>
    </div>
  );
}

function panelOf(button: HTMLElement): HTMLElement {
  const id = button.getAttribute("aria-controls");
  const panel = id === null ? null : document.getElementById(id);
  if (panel === null) throw new Error(`no panel for ${button.textContent ?? "the button"}`);
  return panel;
}

afterEach(cleanup);

describe("useDisclosure", () => {
  it("starts closed: the button is collapsed and controls its panel, which is hidden", () => {
    render(<TechnicalData label="Τεχνικά χαρακτηριστικά" />);
    const button = screen.getByRole("button", { name: "Τεχνικά χαρακτηριστικά" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panelOf(button)).toHaveClass("ad-accordion__panel");
    expect(panelOf(button)).toHaveAttribute("hidden");
  });

  it("opens and closes from its button, by pointer and from the keyboard", async () => {
    const user = userEvent.setup();
    render(<TechnicalData label="Τεχνικά χαρακτηριστικά" />);
    const button = screen.getByRole("button", { name: "Τεχνικά χαρακτηριστικά" });

    await user.click(button);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panelOf(button)).not.toHaveAttribute("hidden");

    await user.keyboard("{Enter}");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(panelOf(button)).toHaveAttribute("hidden");

    await user.keyboard(" ");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(button).toHaveFocus();
  });

  it("can start open, as the filter sheet's first facet does", () => {
    render(<TechnicalData label="Brand" defaultOpen />);
    const button = screen.getByRole("button", { name: "Brand" });
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(panelOf(button)).not.toHaveAttribute("hidden");
  });

  it("gives each disclosure its own panel, and opening one leaves the other alone", async () => {
    const user = userEvent.setup();
    render(
      <div className="ad-accordion">
        <TechnicalData label="Brand" />
        <TechnicalData label="Όψη" />
      </div>,
    );
    const brand = screen.getByRole("button", { name: "Brand" });
    const look = screen.getByRole("button", { name: "Όψη" });
    expect(brand.getAttribute("aria-controls")).not.toBe(look.getAttribute("aria-controls"));

    await user.click(brand);
    expect(panelOf(brand)).not.toHaveAttribute("hidden");
    expect(panelOf(look)).toHaveAttribute("hidden");
    expect(look).toHaveAttribute("aria-expanded", "false");
  });
});
