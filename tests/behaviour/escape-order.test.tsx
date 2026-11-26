// @vitest-environment jsdom
// The Escape stack (components/ui/behaviour/escape-stack.ts). One Escape closes one layer, the innermost open one:
// search clears its query on the first Escape (the original's bindSearch stops the event there) and its drawer closes
// on the second, and a popover nested in a drawer (a synthetic page; the site nests none) closes before the drawer.
// Layers that open together close inner first too. The Escape a layer uses is taken from the browser
// (preventDefault); an Escape a control has already used, or one that ends an input method's composition, closes
// nothing. No colour or font literal appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { MenuPage, PopoverInDrawerPage, SearchDrawerPage } from "./fixtures.tsx";

/** Each page has one dialog, open or not: a hidden element has no accessible name to query it by. */
function drawer(): HTMLElement {
  return screen.getByRole("dialog", { hidden: true });
}

function searchDialog(): HTMLElement {
  return screen.getByRole("dialog", { hidden: true });
}

function searchField(): HTMLInputElement {
  const field = screen.getByRole("combobox", { hidden: true });
  if (!(field instanceof HTMLInputElement)) throw new Error("the search field is not an input");
  return field;
}

afterEach(() => {
  cleanup();
  document.documentElement.style.overflow = "";
});

describe("Escape", () => {
  it("closes a popover nested in a drawer before the drawer (a synthetic nesting)", async () => {
    const user = userEvent.setup();
    render(<PopoverInDrawerPage />);
    const opener = screen.getByRole("button", { name: "Φίλτρα" });
    await user.click(opener);
    const brand = screen.getByRole("button", { name: "Brand" });
    await user.click(brand);
    await user.click(screen.getByRole("checkbox", { name: "Kronos" }));
    expect(brand).toHaveAttribute("aria-expanded", "true");

    await user.keyboard("{Escape}");
    expect(brand).toHaveAttribute("aria-expanded", "false");
    expect(drawer()).not.toHaveAttribute("hidden");
    expect(brand).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(drawer()).toHaveAttribute("hidden");
    expect(opener).toHaveFocus();
  });

  it("clears the search query first, then closes the search drawer", async () => {
    const user = userEvent.setup();
    render(<SearchDrawerPage />);
    const opener = screen.getByRole("button", { name: "Αναζήτηση" });
    await user.click(opener);
    await user.keyboard("kronos");
    expect(searchField()).toHaveValue("kronos");

    await user.keyboard("{Escape}");
    expect(searchField()).toHaveValue("");
    expect(searchDialog()).not.toHaveAttribute("hidden");
    expect(searchField()).toHaveFocus();

    await user.keyboard("{Escape}");
    expect(searchDialog()).toHaveAttribute("hidden");
    expect(opener).toHaveFocus();
  });

  it("clears the query first when the drawer opens again with a query still in its field", async () => {
    const user = userEvent.setup();
    render(<SearchDrawerPage />);
    const opener = screen.getByRole("button", { name: "Αναζήτηση" });
    await user.click(opener);
    await user.keyboard("pierre");
    const scrim = searchDialog().querySelector<HTMLElement>(".ad-drawer__scrim");
    if (scrim === null) throw new Error("the search drawer has no scrim");
    await user.click(scrim);
    expect(searchDialog()).toHaveAttribute("hidden");
    expect(searchField()).toHaveValue("pierre");

    await user.click(opener);
    await user.keyboard("{Escape}");
    expect(searchField()).toHaveValue("");
    expect(searchDialog()).not.toHaveAttribute("hidden");

    await user.keyboard("{Escape}");
    expect(searchDialog()).toHaveAttribute("hidden");
  });

  it("does nothing when no layer is open", async () => {
    const user = userEvent.setup();
    render(<SearchDrawerPage />);
    const opener = screen.getByRole("button", { name: "Αναζήτηση" });
    opener.focus();
    await user.keyboard("{Escape}");
    expect(searchDialog()).toHaveAttribute("hidden");
    expect(opener).toHaveFocus();
    // fireEvent returns true when no handler called preventDefault.
    expect(fireEvent.keyDown(opener, { key: "Escape" })).toBe(true);
  });

  it("takes the Escape it uses from the browser, one layer at a time", async () => {
    const user = userEvent.setup();
    render(<SearchDrawerPage />);
    await user.click(screen.getByRole("button", { name: "Αναζήτηση" }));
    await user.keyboard("kronos");

    expect(fireEvent.keyDown(searchField(), { key: "Escape" })).toBe(false);
    expect(searchField()).toHaveValue("");
    expect(searchDialog()).not.toHaveAttribute("hidden");
    expect(fireEvent.keyDown(searchField(), { key: "Escape" })).toBe(false);
    expect(searchDialog()).toHaveAttribute("hidden");
  });

  it("leaves an Escape that a control inside the layer has already used: no layer closes", async () => {
    const user = userEvent.setup();
    render(
      <MenuPage
        trailing={
          <input
            type="text"
            aria-label="[Test copy] field that uses Escape"
            onKeyDown={(event) => {
              if (event.key === "Escape") event.preventDefault();
            }}
          />
        }
      />,
    );
    await user.click(screen.getByRole("button", { name: "Μενού" }));
    await user.click(screen.getByRole("textbox", { name: "[Test copy] field that uses Escape" }));

    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { hidden: true })).not.toHaveAttribute("hidden");
  });

  it("leaves an Escape that ends an input method's composition: no layer closes", async () => {
    const user = userEvent.setup();
    render(<SearchDrawerPage />);
    await user.click(screen.getByRole("button", { name: "Αναζήτηση" }));
    await user.keyboard("kronos");

    expect(fireEvent.keyDown(searchField(), { key: "Escape", isComposing: true })).toBe(true);
    expect(searchField()).toHaveValue("kronos");
    expect(searchDialog()).not.toHaveAttribute("hidden");
  });
});
