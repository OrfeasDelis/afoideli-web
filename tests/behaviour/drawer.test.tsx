// @vitest-environment jsdom
// useDrawer (components/ui/behaviour), for the mobile navigation, the saved list, the filter sheet and search on
// phones, as the keyboard table of the original design package's accessibility document
// (design-system/vendor/30-accessibility.md) and its MobileNav README ask: role="dialog" and aria-modal; focus moves to
// the first control (never the scrim), stays inside and returns to the opener, also when a click gave the opener no
// focus, as in Safari; Escape, the close button and the scrim close it. The site adds what the original leaves
// undefined: while one is open the page behind is inert and does not scroll. Controls that CSS hides are out of the
// trap: the site's stylesheet hides the search field's clear button with visibility: hidden while the field shows its
// placeholder. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it } from "vitest";
import { MenuPage, SearchDrawerPage } from "./fixtures.tsx";

const SEARCH_CSS = join(import.meta.dirname, "..", "..", "styles", "components", "search.css");

function menuButton(): HTMLElement {
  return screen.getByRole("button", { name: "Μενού" });
}

/** The page's one dialog, open or not: a hidden element has no accessible name to query it by. */
function dialog(): HTMLElement {
  return screen.getByRole("dialog", { hidden: true });
}

function closeButton(): HTMLElement {
  const button = dialog().querySelector<HTMLElement>(".ad-drawer__head button");
  if (button === null) throw new Error("the drawer has no close button");
  return button;
}

function scrim(): HTMLElement {
  const button = dialog().querySelector<HTMLElement>(".ad-drawer__scrim");
  if (button === null) throw new Error("the drawer has no scrim");
  return button;
}

/** The search field's clear button. While visibility: hidden it has no accessible name to query it by. */
function clearButton(): HTMLElement {
  const button = dialog().querySelector<HTMLElement>(".ad-search__clear");
  if (button === null) throw new Error("the search drawer has no clear button");
  return button;
}

function expectClosedAndFocusOnOpener(): void {
  expect(dialog()).toHaveAttribute("hidden");
  expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  expect(menuButton()).toHaveFocus();
}

interface Closer {
  readonly closer: string;
  readonly close: (user: UserEvent) => Promise<void> | void;
}

/** Each way to close the drawer. The clicks are bare click events: like a click in Safari, they move no focus. */
const CLOSERS: readonly Closer[] = [
  { closer: "Escape", close: (user) => user.keyboard("{Escape}") },
  {
    closer: "its close button",
    close: () => {
      fireEvent.click(closeButton());
    },
  },
  {
    closer: "the scrim",
    close: () => {
      fireEvent.click(scrim());
    },
  },
];

/** The site's rule that hides the search field's clear button (visibility: hidden) while the placeholder shows. */
function clearButtonRule(): string {
  const rule = /\.ad-search__input:placeholder-shown \+ \.ad-search__clear \{[^}]*\}/u.exec(readFileSync(SEARCH_CSS, "utf8"))?.[0];
  if (rule === undefined) throw new Error("styles/components/search.css has no rule for the search field's clear button");
  return rule;
}

/** Adds a stylesheet to the page; afterEach removes it. */
function addStylesheet(css: string): void {
  const style = document.createElement("style");
  style.textContent = css;
  document.head.append(style);
}

interface UnreachableControl {
  readonly how: string;
  readonly trailing: ReactElement;
}

/** A last control in the drawer that Tab cannot reach, put out of reach each way a page can. */
const UNREACHABLE_LAST_CONTROLS: readonly UnreachableControl[] = [
  {
    how: "visibility: hidden",
    trailing: (
      <button type="button" style={{ visibility: "hidden" }}>
        [Test copy] hidden control
      </button>
    ),
  },
  {
    how: "visibility: collapse",
    trailing: (
      <button type="button" style={{ visibility: "collapse" }}>
        [Test copy] collapsed control
      </button>
    ),
  },
  {
    how: "a visibility: hidden it inherits",
    trailing: (
      <div style={{ visibility: "hidden" }}>
        <a href="#hidden">[Test copy] link in a hidden part</a>
      </div>
    ),
  },
  {
    how: "the hidden attribute on its part",
    trailing: (
      <div hidden>
        <a href="#hidden">[Test copy] link in a hidden part</a>
      </div>
    ),
  },
  {
    how: "an inert part",
    trailing: (
      <div inert>
        <a href="#inert">[Test copy] link in an inert part</a>
      </div>
    ),
  },
];

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = "";
  for (const style of document.head.querySelectorAll("style")) style.remove();
});

describe("useDrawer", () => {
  it("is a modal dialog, hidden until it opens", () => {
    render(<MenuPage />);
    expect(dialog()).toHaveClass("ad-drawer");
    expect(dialog()).toHaveAttribute("aria-label", "Μενού");
    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(dialog()).toHaveAttribute("hidden");
    expect(dialog()).toHaveAttribute("id");
    expect(scrim()).toHaveAttribute("tabindex", "-1");
  });

  it("moves focus to the first control when it opens, never to the scrim", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);
    await user.click(menuButton());
    expect(dialog()).not.toHaveAttribute("hidden");
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    expect(closeButton()).toHaveFocus();
    expect(scrim()).not.toHaveFocus();
  });

  it("keeps Tab and Shift+Tab inside while it is open", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);
    await user.click(menuButton());

    await user.tab();
    expect(screen.getByRole("link", { name: "Brands" })).toHaveFocus();
    await user.tab();
    expect(screen.getByRole("link", { name: "Επικοινωνία" })).toHaveFocus();
    await user.tab();
    expect(closeButton()).toHaveFocus();
    await user.tab({ shift: true });
    expect(screen.getByRole("link", { name: "Επικοινωνία" })).toHaveFocus();
  });

  it("closes on Escape and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);
    await user.click(menuButton());
    await user.tab();
    await user.keyboard("{Escape}");
    expectClosedAndFocusOnOpener();
  });

  it("closes from its close button and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);
    await user.click(menuButton());
    await user.click(closeButton());
    expectClosedAndFocusOnOpener();
  });

  it("closes from the scrim and returns focus to the opener", async () => {
    const user = userEvent.setup();
    render(<MenuPage />);
    await user.click(menuButton());
    await user.click(scrim());
    expectClosedAndFocusOnOpener();
  });

  it.each(CLOSERS)(
    "returns focus to an opener whose click gave it no focus, as in Safari, after $closer",
    async ({ close }) => {
      const user = userEvent.setup();
      render(<MenuPage />);
      expect(document.body).toHaveFocus();

      fireEvent.click(menuButton());
      expect(dialog()).not.toHaveAttribute("hidden");
      expect(closeButton()).toHaveFocus();

      await close(user);
      expectClosedAndFocusOnOpener();
    },
  );

  it("makes the page behind inert and stops it scrolling while open, and restores both on close", async () => {
    const user = userEvent.setup();
    document.documentElement.style.overflow = "auto";
    render(<MenuPage />);
    const main = screen.getByRole("main");
    const skip = screen.getByRole("link", { name: "Μετάβαση στο περιεχόμενο" });

    await user.click(menuButton());
    expect(main).toHaveAttribute("inert");
    expect(skip).toHaveAttribute("inert");
    expect(menuButton()).toHaveAttribute("inert");
    expect(dialog()).not.toHaveAttribute("inert");
    expect(dialog().closest("[inert]")).toBeNull();
    expect(screen.getByTestId("live-region")).not.toHaveAttribute("inert");
    expect(document.documentElement.style.overflow).toBe("hidden");

    await user.keyboard("{Escape}");
    expect(document.querySelector("[inert]")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("auto");
  });

  it("moves focus to the control it names, such as the search field", async () => {
    const user = userEvent.setup();
    render(<SearchDrawerPage />);
    await user.click(screen.getByRole("button", { name: "Αναζήτηση" }));
    expect(screen.getByRole("combobox")).toHaveFocus();
  });

  it("is not modal in its preview form: nothing becomes inert and Escape leaves it open", async () => {
    const user = userEvent.setup();
    render(<MenuPage inline defaultOpen />);
    expect(dialog()).not.toHaveAttribute("hidden");
    expect(document.querySelector("[inert]")).toBeNull();
    expect(document.documentElement.style.overflow).toBe("");
    expect(closeButton()).not.toHaveFocus();

    await user.keyboard("{Escape}");
    expect(dialog()).not.toHaveAttribute("hidden");
    await user.click(closeButton());
    expect(dialog()).toHaveAttribute("hidden");
  });
});

describe("useDrawer's focus trap and controls out of reach", () => {
  it.each(UNREACHABLE_LAST_CONTROLS)(
    "keeps Tab and Shift+Tab inside when its last control is out of reach by $how",
    async ({ trailing }) => {
      const user = userEvent.setup();
      render(<MenuPage trailing={trailing} />);
      await user.click(menuButton());
      const contact = screen.getByRole("link", { name: "Επικοινωνία" });

      await user.tab();
      await user.tab();
      expect(contact).toHaveFocus();
      await user.tab();
      expect(closeButton()).toHaveFocus();
      await user.tab({ shift: true });
      expect(contact).toHaveFocus();
    },
  );

  it("keeps Tab and Shift+Tab inside the search drawer while the stylesheet hides the field's clear button", async () => {
    addStylesheet(clearButtonRule());
    const user = userEvent.setup();
    render(<SearchDrawerPage placeholder="[Test copy] placeholder" />);
    await user.click(screen.getByRole("button", { name: "Αναζήτηση" }));
    const field = screen.getByRole("combobox");
    expect(field).toHaveFocus();
    expect(getComputedStyle(clearButton()).visibility).toBe("hidden");

    await user.tab();
    expect(closeButton()).toHaveFocus();
    await user.tab({ shift: true });
    expect(field).toHaveFocus();
  });

  it("reaches the search field's clear button once the field holds a query", async () => {
    addStylesheet(clearButtonRule());
    const user = userEvent.setup();
    render(<SearchDrawerPage placeholder="[Test copy] placeholder" />);
    await user.click(screen.getByRole("button", { name: "Αναζήτηση" }));

    await user.keyboard("kronos");
    const clear = screen.getByRole("button", { name: "Καθαρισμός αναζήτησης" });
    expect(getComputedStyle(clear).visibility).toBe("visible");
    await user.tab();
    expect(clear).toHaveFocus();
    await user.tab();
    expect(closeButton()).toHaveFocus();
    await user.tab({ shift: true });
    expect(clear).toHaveFocus();
  });
});
