// @vitest-environment jsdom
// Round 13, task 1: the Floor + Bath header (components/floor-bath/Header). The paper sticky variant and the transparent one over
// the opener photograph, the three text buttons with their aria-expanded, the search field that opens in place (Escape closes it
// and focus returns to the button; Enter opens the pick the arrows chose, or, with none chosen, the results page: wave 9), and
// the saved-list button with its count.
import "@testing-library/jest-dom/vitest";
import { act, cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { savedList } from "@/components/ui/behaviour";
import { Header, type HeaderProps } from "@/components/floor-bath/Header";
import { renderClient } from "../behaviour/render-client.tsx";
import { TestIntlProvider } from "../parity/render-react.tsx";
import { stubSearchDocument } from "./fixtures.ts";

const router = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router, usePathname: () => "/" }));

const INDEX_HREF = "/search/index/header-test";
const BASE: HeaderProps = { homeHref: "/", listId: "list", search: { index: INDEX_HREF, results: "/search" }, menuOpen: false, onMenuToggle: () => undefined };

beforeEach(() => {
  stubSearchDocument(INDEX_HREF);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  act(() => {
    for (const item of savedList.getSnapshot()) savedList.remove(item.id);
  });
  window.localStorage.clear();
  router.push.mockReset();
});

describe("Header variants", () => {
  it("is the paper sticky header by default, with the black wordmark as a named link whose image is decorative", () => {
    renderClient(<Header {...BASE} />);
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("header");
    expect(header).not.toHaveClass("header--over");
    expect(header).not.toHaveClass("header--light");
    const home = screen.getByRole("link", { name: "AFOI DELI · Floor + Bath · Αρχική" });
    expect(home).toHaveAttribute("href", "/");
    const image = home.querySelector("img");
    expect(image).toHaveAttribute("alt", "");
    expect(decodeURIComponent(image?.getAttribute("src") ?? "")).toContain("/floor-bath/logo-black.png");
  });

  it("lies over the photograph with the white wordmark in the over-image variant", () => {
    renderClient(<Header {...BASE} variant="over-image" />);
    const header = screen.getByRole("banner");
    expect(header).toHaveClass("header", "header--over", "header--light");
    const image = screen.getByRole("link", { name: /Floor \+ Bath/ }).querySelector("img");
    expect(decodeURIComponent(image?.getAttribute("src") ?? "")).toContain("/floor-bath/logo-white.png");
  });
});

describe("the menu button", () => {
  it("reports its clicks and shows the page's state in aria-expanded and its words", async () => {
    const onMenuToggle = vi.fn();
    const user = userEvent.setup();
    const { rerender } = renderClient(<Header {...BASE} onMenuToggle={onMenuToggle} />);
    const toggle = screen.getByRole("button", { name: "Μενού" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveAttribute("aria-controls", "menu-panel");
    expect(toggle).toHaveAttribute("id", "menu-toggle");
    await user.click(toggle);
    expect(onMenuToggle).toHaveBeenCalledTimes(1);
    rerender(
      <TestIntlProvider locale="el">
        <Header {...BASE} menuOpen onMenuToggle={onMenuToggle} />
      </TestIntlProvider>,
    );
    expect(screen.getByRole("button", { name: "Κλείσιμο" })).toHaveAttribute("aria-expanded", "true");
  });
});

describe("the search button", () => {
  it("opens the field in place with focus in it, and Escape closes it and returns focus to the button", async () => {
    const user = userEvent.setup();
    renderClient(<Header {...BASE} />);
    const button = screen.getByRole("button", { name: "Αναζήτηση" });
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("combobox")).toBeNull();
    await user.click(button);
    expect(button).toHaveAccessibleName("Κλείσιμο");
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox", { name: "Αναζήτηση προϊόντων, συλλογών και brands" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("button", { name: "Αναζήτηση" })).toHaveFocus();
    expect(screen.getByRole("button", { name: "Αναζήτηση" })).toHaveAttribute("aria-expanded", "false");
  });

  it("opens the results page with what was typed on Enter when no pick is chosen, in the page's language, and closes the field (wave 9)", async () => {
    const user = userEvent.setup();
    renderClient(<Header {...BASE} search={{ index: INDEX_HREF, results: "/en/search" }} />, { locale: "en" });
    await user.click(screen.getByRole("button", { name: "Search" }));
    await user.keyboard("pierre");
    expect(await screen.findAllByRole("option")).toHaveLength(1);
    await user.keyboard("{Enter}");
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/en/search?q=pierre");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.getByRole("button", { name: "Search" })).toHaveFocus();
  });

  it("opens the pick the arrows chose on Enter and closes the field", async () => {
    const user = userEvent.setup();
    renderClient(<Header {...BASE} />);
    await user.click(screen.getByRole("button", { name: "Αναζήτηση" }));
    await user.keyboard("pierre");
    expect(await screen.findAllByRole("option")).toHaveLength(1);
    await user.keyboard("{ArrowDown}{Enter}");
    expect(router.push).toHaveBeenCalledExactlyOnceWith("/collections/pierre-vive");
    expect(screen.queryByRole("combobox")).toBeNull();
  });
});

describe("the saved-list button", () => {
  it("names the list, announces that it opens a dialog, and carries the saved count", () => {
    renderClient(<Header {...BASE} />);
    const button = screen.getByRole("button", { name: "Λίστα επιλογών" });
    expect(button).toHaveAttribute("aria-haspopup", "dialog");
    expect(button).toHaveAttribute("aria-expanded", "false");
    expect(button).toHaveTextContent(/^Λίστα\s*\+$/);
    act(() => savedList.add({ id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" }));
    const counted = screen.getByRole("button", { name: "Λίστα επιλογών (1)" });
    expect(counted).toHaveTextContent(/^Λίστα \(1\)\s*\+$/);
  });

  it("keeps the three buttons in the order search, list, menu", () => {
    renderClient(<Header {...BASE} />);
    const names = screen.getAllByRole("button").map((button) => button.textContent?.replace(/\s*\+$/, "").trim());
    expect(names).toEqual(["Αναζήτηση", "Λίστα", "Μενού"]);
  });
});
