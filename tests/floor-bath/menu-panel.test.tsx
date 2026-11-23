// @vitest-environment jsdom
// Round 13, task 1: the menu panel (components/floor-bath/MenuPanel). A dialog with aria-modal that renders only while open, moves
// focus in, keeps Tab inside, and closes on Escape, the scrim, its own button and a followed link, returning focus to the
// header's menu toggle. Below 1050px (a stubbed media query) its categories are an accordion.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MenuPanel, type MenuPanelProps } from "@/components/floor-bath/MenuPanel";
import { TestIntlProvider } from "../parity/render-react.tsx";
import { renderClient } from "../behaviour/render-client.tsx";
import { MENU, stubSearchDocument } from "./fixtures.ts";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/" }));

const INDEX_HREF = "/search/index/menu-panel-test";

beforeEach(() => {
  stubSearchDocument(INDEX_HREF);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  document.body.className = "";
  router.push.mockReset();
});

function props(over: Partial<MenuPanelProps> = {}): MenuPanelProps {
  return { open: true, onClose: vi.fn(), data: MENU, search: { index: INDEX_HREF, results: "/search" }, ...over };
}

/** The page around the panel: the header's toggle, which focus returns to. */
function Page(panel: MenuPanelProps) {
  return (
    <TestIntlProvider locale="el">
      <button type="button" id="menu-toggle">
        Μενού
      </button>
      <MenuPanel {...panel} />
    </TestIntlProvider>
  );
}

const dialog = (): HTMLElement => screen.getByRole("dialog", { name: "Μενού προϊόντων" });

function stubNarrow(matches: boolean): void {
  vi.stubGlobal("matchMedia", () => ({ matches, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

describe("the panel's content", () => {
  it("renders nothing while closed", () => {
    renderClient(<MenuPanel {...props({ open: false })} />);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.body).not.toHaveClass("panel-open");
  });

  it("is a modal dialog with the site's categories, library, spaces, showrooms and enquiry link", () => {
    renderClient(<MenuPanel {...props()} />);
    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(document.body).toHaveClass("panel-open");
    const panel = within(dialog());
    expect(panel.getByRole("link", { name: "Όλα τα προϊόντα" })).toHaveAttribute("href", "/#categories");
    expect(panel.getByText("2 κατηγορίες")).toBeInTheDocument();
    expect(panel.getByRole("link", { name: "Πλακάκια" })).toHaveAttribute("href", "/categories/tiles");
    expect(panel.getByRole("link", { name: "Terrazzo" })).toHaveAttribute("href", "/categories/tiles/terrazzo");
    expect(panel.getByRole("link", { name: "Συλλογές" })).toHaveAttribute("href", "/collections");
    expect(panel.getByText("Χώροι")).toBeInTheDocument();
    expect(panel.getByRole("link", { name: "Περιστέρι" })).toHaveAttribute("href", "/showrooms/peristeri");
    expect(panel.getByRole("link", { name: "Στείλτε αίτημα" })).toHaveAttribute("href", "/contact#enquiry");
  });

  it("shows no count beside a row, for the site holds no real number", () => {
    renderClient(<MenuPanel {...props()} />);
    expect(dialog().querySelectorAll(".menu-row small")).toHaveLength(0);
  });

  it("opens every category above 1050px", () => {
    stubNarrow(false);
    renderClient(<MenuPanel {...props()} />);
    const groups = Array.from(dialog().querySelectorAll("details"));
    expect(groups).toHaveLength(2);
    expect(groups.every((group) => group.open)).toBe(true);
  });

  it("marks the link of the page the visitor is on", () => {
    renderClient(<MenuPanel {...props({ currentHref: "/categories/taps" })} />);
    expect(screen.getByRole("link", { name: "Μπαταρίες" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Πλακάκια" })).not.toHaveAttribute("aria-current");
  });
});

describe("focus", () => {
  it("moves into the panel when it opens and keeps Tab and Shift+Tab inside", async () => {
    const user = userEvent.setup();
    renderClient(<MenuPanel {...props()} />);
    expect(dialog()).toContainElement(document.activeElement as HTMLElement);
    const last = screen.getByRole("link", { name: "Στείλτε αίτημα" });
    last.focus();
    await user.tab();
    expect(dialog()).toContainElement(document.activeElement as HTMLElement);
    expect(document.activeElement).not.toBe(last);
    await user.tab({ shift: true });
    expect(document.activeElement).toBe(last);
  });

  it("returns focus to the header's menu toggle when it closes, and lifts the page's scroll lock", () => {
    const { rerender } = renderClient(<Page {...props()} />);
    rerender(<Page {...props({ open: false })} />);
    expect(document.body).not.toHaveClass("panel-open");
    rerender(<Page {...props()} />);
    expect(dialog()).toContainElement(document.activeElement as HTMLElement);
    rerender(<Page {...props({ open: false })} />);
    expect(document.activeElement).toBe(document.getElementById("menu-toggle"));
  });
});

describe("closing", () => {
  it("closes on Escape", async () => {
    const onClose = vi.fn();
    renderClient(<MenuPanel {...props({ onClose })} />);
    await userEvent.setup().keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("closes on the scrim and on its own button", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderClient(<MenuPanel {...props({ onClose })} />);
    await user.click(document.querySelector(".panel-scrim") as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(1);
    await user.click(within(dialog()).getByRole("button", { name: "Κλείσιμο" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("closes when a link is followed, also to the page the visitor is on", async () => {
    const onClose = vi.fn();
    renderClient(<MenuPanel {...props({ onClose })} />);
    const link = within(dialog()).getByRole("link", { name: "Συλλογές" });
    link.addEventListener("click", (event) => event.preventDefault());
    await userEvent.setup().click(link);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("clears the panel's search before it closes: Escape in a field holding a query only clears it", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderClient(<MenuPanel {...props({ onClose })} />);
    const field = within(dialog()).getByRole("combobox");
    await user.type(field, "fl");
    await user.keyboard("{Escape}");
    expect(field).toHaveValue("");
    expect(onClose).not.toHaveBeenCalled();
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("opens the results page with what was typed on Enter when no pick is chosen, in the page's language, and closes (wave 9)", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderClient(<MenuPanel {...props({ onClose, search: { index: INDEX_HREF, results: "/en/search" } })} />, { locale: "en" });
    const field = within(screen.getByRole("dialog")).getByRole("combobox");
    await user.type(field, "fl");
    expect(await within(screen.getByRole("dialog")).findAllByRole("option")).toHaveLength(2);
    await user.keyboard("{Enter}");
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/en/search?q=fl");
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe("below 1050px", () => {
  it("is an accordion: categories start closed, a summary toggles its category, and the category's page is its first row", async () => {
    stubNarrow(true);
    const user = userEvent.setup();
    renderClient(<MenuPanel {...props()} />);
    const [tiles, taps] = Array.from(dialog().querySelectorAll("details"));
    expect(tiles.open).toBe(false);
    expect(within(tiles).getByRole("link", { name: "Άνοιγμα: Πλακάκια", hidden: true })).toHaveAttribute("href", "/categories/tiles");
    await user.click(tiles.querySelector("summary") as HTMLElement);
    expect(tiles.open).toBe(true);
    expect(taps.open).toBe(false);
    await user.click(tiles.querySelector("summary") as HTMLElement);
    expect(tiles.open).toBe(false);
  });

  it("does not close the panel when an accordion's summary is clicked", async () => {
    stubNarrow(true);
    const onClose = vi.fn();
    renderClient(<MenuPanel {...props({ onClose })} />);
    await userEvent.setup().click(dialog().querySelector("summary") as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
  });
});
