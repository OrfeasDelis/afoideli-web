// @vitest-environment jsdom
// isHomePath, which FrameNav reads for the header's variant, names the addresses at which Home is served; no page is
// wrapped in a frame element of its own, since the site's one stylesheet, styles/index.css, styles every page alike.
// The header's second (paper) logo is asserted here too: without the prop SiteHeader's markup is the original design
// package's, with it a second home link carries the paper lockup.
import "@testing-library/jest-dom/vitest";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

import { isHomePath } from "@/components/pages/home-path";
import { SiteHeader } from "@/components/ui/SiteHeader";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const ROOT = join(import.meta.dirname, "..", "..");
/** The TypeScript files of a folder, at any depth. */
const code = (folder: string): readonly string[] =>
  readdirSync(join(ROOT, folder), { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return code(path);
    return /\.tsx?$/u.test(entry.name) ? [path] : [];
  });

describe("Home's addresses, and no frame around the pages", () => {
  it("leaves the class site-frame out of the site's code", () => {
    const writers = ["app", "components"].flatMap(code).filter((file) => readFileSync(join(ROOT, file), "utf8").includes("site-frame"));
    expect(writers).toEqual([]);
  });

  it.each(["/", "/el", "/en"])("isHomePath names %s as Home", (path) => {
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
