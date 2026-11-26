// @vitest-environment jsdom
// The language switch (components/shell/Footer/FooterLanguages.tsx): in the footer's bottom row, the third of its three
// places, «EL» and «EN», each named in its own language and leading to the page the visitor is on in that language, never
// to Home unless the visitor is on Home; the page's own language is marked with aria-current, as the accessibility rules
// ask. The path may come with its language prefix or without it, as the browser and the proxy's rewrite give it, and
// gives the same two links.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const pathname = vi.hoisted(() => ({ value: "/" as string | null }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.value }));

import { Footer } from "@/components/shell/Footer";
import type { Locale } from "@/lib/content/constants";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

function switchAt(path: string | null, locale: Locale): HTMLElement {
  pathname.value = path;
  renderClient(<Footer columns={[]} year={2026} company="Afoi Deli" />, { locale });
  const bottom = screen.getByRole("contentinfo").querySelector(".footer-bottom");
  if (!(bottom instanceof HTMLElement)) throw new Error("no footer bottom row");
  return bottom;
}

const links = (bottom: HTMLElement) =>
  within(bottom)
    .getAllByRole("link")
    .map((link) => ({ text: link.textContent, name: link.getAttribute("aria-label"), href: link.getAttribute("href"), lang: link.getAttribute("lang"), current: link.getAttribute("aria-current") }));

describe("the footer's language switch", () => {
  it("stands as the third item of the bottom row, after the year and the place", () => {
    const bottom = switchAt("/contact", "el");
    expect(bottom.children).toHaveLength(3);
    expect(bottom.children[2]).toHaveClass("fb-footer-lang");
    expect(within(bottom.children[2] as HTMLElement).getAllByRole("link")).toHaveLength(2);
  });

  it("on a Greek page, names each language in itself, marks Greek and leads to the same page in English", () => {
    expect(links(switchAt("/contact", "el"))).toEqual([
      { text: "EL", name: "Ελληνικά", href: "/contact", lang: "el", current: "true" },
      { text: "EN", name: "English", href: "/en/contact", lang: "en", current: null },
    ]);
  });

  it("on an English page, marks English and leads to the same page in Greek", () => {
    expect(links(switchAt("/en/showrooms/kolonaki", "en"))).toEqual([
      { text: "EL", name: "Ελληνικά", href: "/showrooms/kolonaki", lang: "el", current: null },
      { text: "EN", name: "English", href: "/en/showrooms/kolonaki", lang: "en", current: "true" },
    ]);
  });

  it.each([
    ["/el/collections/kronos-kore", "/collections/kronos-kore", "/en/collections/kronos-kore"],
    ["/collections/kronos-kore", "/collections/kronos-kore", "/en/collections/kronos-kore"],
    ["/", "/", "/en"],
    ["/en", "/", "/en"],
    ["/el", "/", "/en"],
  ])("gives %s the Greek page %s and the English page %s", (path, el, en) => {
    expect(links(switchAt(path, "el")).map((link) => link.href)).toEqual([el, en]);
  });

  it("names Home in both languages outside the app router, where no path is known", () => {
    expect(links(switchAt(null, "en")).map((link) => link.href)).toEqual(["/", "/en"]);
  });
});
