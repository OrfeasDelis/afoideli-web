// @vitest-environment jsdom
// Round 13, task 3: the frame around every page is a plain div.site-frame; the data-header mark of round 12 is gone (nothing read it),
// and isHomePath, which FrameNav reads for the header's variant, still names the addresses at which Home is served. The header's
// second (paper) logo is asserted here too:
// without the prop SiteHeader's markup is the system's, with it a second home link carries the paper lockup.
import "@testing-library/jest-dom/vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { SiteFrame, isHomePath } from "@/components/prototype/SiteFrame";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

function frameAt(path: string): HTMLElement {
  pathname.value = path;
  const { container } = render(<SiteFrame>content</SiteFrame>);
  const frame = container.querySelector<HTMLElement>("div.site-frame");
  if (frame === null) throw new Error("no div.site-frame");
  return frame;
}

describe("SiteFrame", () => {
  it.each(["/", "/el", "/contact"])("renders a plain div.site-frame at %s, with no data-header mark", (path) => {
    const frame = frameAt(path);
    expect(frame).not.toHaveAttribute("data-header");
  });

  it("keeps its children inside the same div.site-frame", () => {
    expect(frameAt("/")).toHaveTextContent("content");
  });

  it.each(["/", "/el", "/en"])("isHomePath names %s as Home (English Home since round 17)", (path) => {
    expect(isHomePath(path)).toBe(true);
  });

  it.each(["/contact", "/el/contact", "/elsewhere", "/en/contact", "/english"])("isHomePath leaves %s out", (path) => {
    expect(isHomePath(path)).toBe(false);
  });
});

const HEADER = { homeHref: "/", sections: [{ id: "brands", label: "Brands", href: "/brands" }], languages: { el: "/" } } as const;

describe("SiteHeader second logo", () => {
  it("renders one home link without the prop", () => {
    renderClient(<SiteHeader {...HEADER} />);
    expect(document.querySelectorAll("a.ad-header__logo")).toHaveLength(1);
    expect(document.querySelector(".site-header__logo-inverse")).toBeNull();
  });

  it("renders a second home link with the paper lockup, after the first", () => {
    renderClient(<SiteHeader {...HEADER} inverseLogo />);
    const links = screen.getAllByRole("link", { name: /αρχική/, hidden: true }).filter((a) => a.classList.contains("ad-header__logo"));
    expect(links).toHaveLength(2);
    const [ink, paper] = links.map((a) => a.querySelector("img")?.getAttribute("src") ?? "");
    expect(paper).not.toBe(ink);
    expect(links[1]).toHaveClass("site-header__logo-inverse");
    expect(links[0]).not.toHaveClass("site-header__logo-inverse");
    expect(links[1]).toHaveAttribute("href", "/");
  });
});
