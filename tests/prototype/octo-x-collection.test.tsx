// @vitest-environment jsdom
// Octo X's collection page (round 15, review): the user's reference for the faucets page is Octo X's own collection page,
// so on this draft branch /collections/zucchetti-octo-x is served from its record through the fittings layout, no longer
// redirected to the configurator's product page. Every card that stands for the collection leads there (the Collections
// index, the Μπαταρίες listing and the space pages share the catalogue's card, round 17; the Zucchetti brand page), and its
// products' pages name it in their trail and title. The configurator's page, /products/zucchetti-octo-x, is served as
// before (tests/prototype/product-routing.test.tsx). The content layer reads the real records.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  }),
  // The enquiry form reads the page's address (components/ds/EnquiryForm/page-path.ts); outside a router there is none.
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn() }));

import CollectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import { ProductSheet } from "@/components/floor-bath/product";
import { BrandRecordView } from "@/components/prototype/BrandRecordView";
import { collectionPageHref, hasCollectionPage } from "@/components/prototype/nav";
import { loadProductPage } from "@/components/prototype/product-pages";
import { categoryCollections } from "@/components/prototype/catalogue-records";
import { renderClient } from "../behaviour/render-client.tsx";

/** The section nav and the configurator's selection bar watch the page with an IntersectionObserver, which jsdom lacks. */
class QuietObserver {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
}

beforeEach(() => {
  vi.stubGlobal("IntersectionObserver", QuietObserver);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const SLUG = "zucchetti-octo-x";
const PAGE = `/collections/${SLUG}`;

describe("Octo X's collection page", () => {
  it("is served at its own address through the fittings layout, with no redirect", async () => {
    const page = (await CollectionRoute({ params: Promise.resolve({ locale: "el", collection: SLUG }) })) as ReactElement;
    const { container } = renderClient(page);

    expect(navigation.permanentRedirect).not.toHaveBeenCalled();
    expect(container.querySelector("main.fb-collection--fittings")).not.toBeNull();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Octo X");
    expect(collectionPageHref(SLUG, "el")).toBe(PAGE);
    expect(collectionPageHref(SLUG, "en")).toBe(`/en${PAGE}`);
    expect(hasCollectionPage(SLUG)).toBe(true);
  });

  it("holds the configurator after the products, as Itaca's page does, in both languages (D-09)", async () => {
    for (const [locale, title] of [["el", "Επιλέξτε μοντέλο και φινίρισμα"], ["en", null]] as const) {
      const page = (await CollectionRoute({ params: Promise.resolve({ locale, collection: SLUG }) })) as ReactElement;
      const { container } = renderClient(page, { locale });
      const configurator = container.querySelector("#configurator") as HTMLElement;
      expect(configurator.querySelector(".site-config")).not.toBeNull();
      if (title !== null) expect(within(configurator).getByRole("heading", { level: 2, name: title })).toBeInTheDocument();
      expect(container.querySelector("#products")?.compareDocumentPosition(configurator)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
      cleanup();
    }
  });

  it("is where the collection's card leads, in the listings and on the brand page", async () => {
    const listed = (await categoryCollections("taps", "el")).find(({ view }) => view.slug === SLUG);
    if (listed === undefined) throw new Error("no Octo X record");
    expect((listed.card(true) as ReactElement<{ readonly href: string }>).props.href).toBe(PAGE);

    const { container } = renderClient((await BrandRecordView({ id: "zucchetti", locale: "el" })) as ReactElement);
    expect(within(container).getByRole("link", { name: "Octo X" })).toHaveAttribute("href", PAGE);
  });

  it("is named, with its link, in the trail and the title of its products' pages", async () => {
    const page = await loadProductPage("zucchetti-zox564", "el");
    if (page === null) throw new Error("no ZOX564 page");
    const { container } = renderClient(<ProductSheet product={page.view} configurator={page.slots.configurator} />);

    expect([...container.querySelectorAll(".crumb a")].map((link) => [link.textContent, link.getAttribute("href")])).toContainEqual(["Octo X", PAGE]);
    expect(container.querySelector(`main a[href="${PAGE}"]`)).not.toBeNull();
  });
});

describe("Octo X's collection page in English (round 17)", () => {
  it("is served at its English address, in English, its cards and its products' trails leading to it", async () => {
    const page = (await CollectionRoute({ params: Promise.resolve({ locale: "en", collection: SLUG }) })) as ReactElement;
    const { container } = renderClient(page, { locale: "en" });
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Octo X");
    expect(container.querySelector(".crumb a")).toHaveTextContent("Home");
    cleanup();

    const listed = (await categoryCollections("taps", "en")).find(({ view }) => view.slug === SLUG);
    if (listed === undefined) throw new Error("no Octo X record");
    expect((listed.card(true) as ReactElement<{ readonly href: string }>).props.href).toBe(`/en${PAGE}`);
    const brand = renderClient((await BrandRecordView({ id: "zucchetti", locale: "en" })) as ReactElement, { locale: "en" });
    expect(within(brand.container).getByRole("link", { name: "Octo X" })).toHaveAttribute("href", `/en${PAGE}`);
    cleanup();

    const product = await loadProductPage("zucchetti-zox564", "en");
    if (product === null) throw new Error("no ZOX564 page");
    const sheet = renderClient(<ProductSheet product={product.view} configurator={product.slots.configurator} />, { locale: "en" });
    expect([...sheet.container.querySelectorAll(".crumb a")].map((link) => [link.textContent, link.getAttribute("href")])).toContainEqual(["Octo X", `/en${PAGE}`]);
  });
});
