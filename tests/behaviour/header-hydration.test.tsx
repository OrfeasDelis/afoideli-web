// @vitest-environment jsdom
// The header and its drawers on a page load. The server renders the saved count at 0, every drawer closed and the
// menu button not expanded, since the saved list is read only after the page loads and the drawers register with the
// header's buttons from their effects (components/ui/Drawer/drawer-targets.ts). Hydration finds that markup, with no
// mismatch; then the count shows what storage holds and the buttons open their drawers. A file of its own: the page's
// saved list is read once per page, so this test needs a list that no other test has read. No colour or font literal
// appears here: npm run verify scans tests too.
import "@testing-library/jest-dom/vitest";
import { act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { SAVED_LIST_KEY, type SavedItem } from "@/components/ui/behaviour";
import { MobileNav } from "@/components/ui/MobileNav";
import { SearchDrawer } from "@/components/ui/Search";
import { Shortlist } from "@/components/ui/Shortlist";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { siteSearchIndex } from "../components/search/system-search.ts";
import { MESSAGES, TestIntlProvider } from "../parity/render-react.tsx";
import { mobileNavProps } from "@/components/ds-preview/demo/props/mobile-nav";
import { ADVISER_HREF } from "@/components/ds-preview/demo/props/search";
import { siteHeaderProps } from "@/components/ds-preview/demo/props/site-header";

const STORED: readonly SavedItem[] = [
  { id: "kore", kind: "collection", name: "Kore", brand: "Kronos", href: "/collections/kore" },
  { id: "highline", kind: "model", name: "Dave Cabinet Highline", brand: "Kronos", href: "/products/highline" },
];

describe("a page load", () => {
  it("renders the count at 0 and the drawers closed, then shows the stored count and opens the drawers, without a mismatch", async () => {
    const { ds } = MESSAGES.el;
    window.localStorage.setItem(SAVED_LIST_KEY, JSON.stringify(STORED));
    const page = (
      <TestIntlProvider locale="el">
        <SiteHeader {...siteHeaderProps([{ lang: "el", active: "products", drawerId: "nav", searchId: "search", listId: "list" }])} />
        <main id="main" />
        <MobileNav {...mobileNavProps([{ lang: "el", id: "nav" }])} />
        <SearchDrawer id="search" index={siteSearchIndex("el")} adviserHref={ADVISER_HREF} />
        <Shortlist id="list" enquiryHref="#enquiry" />
      </TestIntlProvider>
    );
    const html = renderToString(page);
    expect(html).toContain('data-count="0"');
    expect(html).toContain(ds.listEmpty);
    expect(html).toMatch(/class="ad-iconbtn ad-header__menu"[^>]*aria-expanded="false"/);

    const container = document.createElement("div");
    container.innerHTML = html;
    document.body.append(container);
    const recoverable = vi.fn();
    let root: Root | undefined;
    await act(async () => {
      root = hydrateRoot(container, page, { onRecoverableError: recoverable });
    });
    expect(container.querySelector(".ad-count")).toHaveAttribute("data-count", String(STORED.length));

    const user = userEvent.setup();
    const menu = container.querySelector<HTMLElement>(".ad-header__menu");
    if (menu === null) throw new Error("the header has no menu button");
    await user.click(menu);
    expect(container.querySelector("#nav")).not.toHaveAttribute("hidden");
    expect(menu).toHaveAttribute("aria-expanded", "true");
    await user.keyboard("{Escape}");
    const search = container.querySelector<HTMLElement>(`[aria-label="${ds.search}"]:not([role])`);
    if (search === null) throw new Error("the header has no search button");
    await user.click(search);
    expect(container.querySelector("#search")).not.toHaveAttribute("hidden");
    await user.keyboard("{Escape}");
    const list = container.querySelector<HTMLElement>(`[aria-label="${ds.shortlist}"]:not([role])`);
    if (list === null) throw new Error("the header has no saved-list button");
    await user.click(list);
    expect(container.querySelector("#list")).not.toHaveAttribute("hidden");
    expect(container.querySelectorAll("#list .ad-shortlist__item")).toHaveLength(STORED.length);
    expect(recoverable).not.toHaveBeenCalled();
    act(() => root?.unmount());
    container.remove();
  });
});
