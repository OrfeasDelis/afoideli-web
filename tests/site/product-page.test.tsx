// @vitest-environment jsdom
// SITE_PLAN.md 3.3, Product, and 3.6, item 13: the page a product's view becomes. A section renders only when the record
// declares it; the gallery and the finish group share one selection, so a finish chosen shows its photograph and says so.
import "@testing-library/jest-dom/vitest";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";
import { ProductPage } from "@/components/site/ProductPage";
import type { ProductCard, ProductView } from "@/lib/content";
import { MESSAGES } from "../parity/component-parity.ts";
import { renderClient } from "../behaviour/render-client.tsx";

const t = MESSAGES.el;
const NAME = "ZOX564";

const photo = (name: string) => ({ src: `/media/${name}.webp`, width: 1200, height: 1200, alt: `Φωτογραφία ${name}` });
const FINISHES = [
  { id: "x", name: "Ανοξείδωτο", swatch: "/media/sx.webp", status: "documented" as const, note: "ZOX564.X", image: 0 },
  { id: "gold", name: "Χρυσό", swatch: "/media/sg.webp", status: "documented" as const, note: "ZOX564.XP41", image: 1 },
  { id: "black", name: "Μαύρο", swatch: null, status: "documented" as const, note: "ZOX564.XP81" },
];
const RELATED: ProductCard = {
  id: "other",
  slug: "other",
  name: "ZOX566",
  brand: { slug: "zucchetti", name: "Zucchetti", href: "/brands/zucchetti" },
  collection: null,
  type: "Μπαταρία νιπτήρα",
  summary: "Μπαταρία νιπτήρα.",
  image: photo("related"),
  imageMode: "isolated",
  href: "/products/other",
};

function view(overrides: Partial<ProductView> = {}): ProductView {
  return {
    href: "/products/zox564",
    alternates: { el: "/products/zox564", en: "/en/products/zox564", "x-default": "/products/zox564" },
    seo: { title: NAME, description: "Μπαταρία" },
    id: "zucchetti-zox564",
    slug: "zucchetti-zox564",
    name: NAME,
    brand: { slug: "zucchetti", name: "Zucchetti", href: "/brands/zucchetti" },
    collection: { slug: "zucchetti-octo-x", name: "Octo X", href: "/collections/zucchetti-octo-x" },
    back: { label: "Octo X", href: "/collections/zucchetti-octo-x", external: false },
    type: "Μπαταρία νιπτήρα με μία λαβή",
    summary: "Μπαταρία νιπτήρα από ανοξείδωτο ατσάλι.",
    features: ["Αερατέρ", "Εύκαμπτες συνδέσεις"],
    formats: [],
    formatLegend: [],
    finishes: FINISHES,
    keyFacts: [{ label: "Υλικό", value: "Ανοξείδωτο ατσάλι AISI 316L" }],
    downloads: [{ label: "Τεχνικό φύλλο", type: "PDF", size: "—", lang: "—", source: "Zucchetti", status: "request", url: "" }],
    enquiry: { types: ["info", "showroom"], href: "#enquiry" },
    gallery: [photo("a"), photo("b"), photo("c")],
    media: { card: photo("a") },
    imageMode: "isolated",
    related: [RELATED],
    ...overrides,
  };
}

const render = (product: ProductView): HTMLElement => renderClient(<ProductPage product={product} locale="el" />).container;
const stageAlt = (container: HTMLElement): string | null => container.querySelector(".ad-gallery__stage > img")?.getAttribute("alt") ?? null;
const askAbout = t.tpl.infoPanel.askAbout.replace("{name}", NAME);

afterEach(cleanup);

describe("the head", () => {
  it("names the manufacturer, the collection, the product and its summary, with the one h1", () => {
    const container = render(view());
    expect(screen.getByRole("heading", { level: 1, name: NAME })).toBeInTheDocument();
    expect(container.querySelector(".fb-product-head .kicker")).toHaveTextContent("Zucchetti · Octo X");
    expect(screen.getByText("Μπαταρία νιπτήρα από ανοξείδωτο ατσάλι.")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
  });

  it("opens with the breadcrumb: Home, the page it leads back to (the collection, or the brand when the product has none), then the product", () => {
    render(view());
    const trail = screen.getByRole("navigation", { name: t.site.shell.breadcrumb });
    expect(within(trail).getByRole("link", { name: "Αρχική" })).toHaveAttribute("href", "/");
    expect(within(trail).getByRole("link", { name: "Octo X" })).toHaveAttribute("href", "/collections/zucchetti-octo-x");
    expect(trail.querySelector("[aria-current=page]")).toHaveTextContent(NAME);
    cleanup();
    render(view({ collection: null, back: { label: "Zucchetti", href: "/brands/zucchetti", external: false } }));
    expect(within(screen.getByRole("navigation", { name: t.site.shell.breadcrumb })).getByRole("link", { name: "Zucchetti" })).toHaveAttribute("href", "/brands/zucchetti");
  });

  it("links to the page it is given instead, while the collection's own page does not exist yet", () => {
    renderClient(<ProductPage product={view()} locale="el" back={{ href: "/categories/taps", label: "Μπαταρίες" }} />);
    expect(within(screen.getByRole("navigation", { name: t.site.shell.breadcrumb })).getByRole("link", { name: "Μπαταρίες" })).toHaveAttribute("href", "/categories/taps");
    expect(screen.queryByRole("link", { name: /Octo X/ })).not.toBeInTheDocument();
  });

  it("has one primary action that leads to the enquiry, and the showroom visit as the secondary", () => {
    render(view());
    expect(screen.getByRole("link", { name: askAbout })).toHaveAttribute("href", "#enquiry");
    expect(screen.getByRole("link", { name: t.ds.visit })).toHaveAttribute("href", "#enquiry");
  });

  it("asks for samples when the record offers them, and leaves out the visit it does not offer", () => {
    render(view({ enquiry: { types: ["samples"], href: "#enquiry" } }));
    expect(screen.getByRole("link", { name: t.ds.requestSamples })).toHaveAttribute("href", "#enquiry");
    expect(screen.queryByRole("link", { name: t.ds.visit })).not.toBeInTheDocument();
  });
});

describe("the enquiry form", () => {
  it("has a consent line with no link, since the site has no privacy page to lead to", () => {
    const container = render(view());
    expect(container.querySelector(".ad-consent")).not.toBeNull();
    expect(container.querySelector(".ad-consent a")).toBeNull();
    expect([...container.querySelectorAll("a")].filter((link) => link.getAttribute("href") === "#")).toEqual([]);
  });
});

describe("the gallery and the finishes", () => {
  it("shows the first finish's photograph, and a finish chosen shows its own and says so", async () => {
    const container = render(view());
    expect(stageAlt(container)).toBe("Φωτογραφία a");
    await userEvent.click(screen.getByRole("radio", { name: /Χρυσό/ }));
    expect(stageAlt(container)).toBe("Φωτογραφία b");
    expect(container.querySelector("p[role=status]")).toHaveTextContent(t.site.finishLink.shown.replace("{finish}", "Χρυσό"));
  });

  it("shows each finish's code under its name", () => {
    render(view());
    expect(screen.getByRole("radio", { name: /Χρυσό.*ZOX564\.XP41/ })).toBeInTheDocument();
  });

  it("says that a finish has no photograph, and leaves the stage as it is", async () => {
    const container = render(view());
    await userEvent.click(screen.getByRole("radio", { name: /Χρυσό/ }));
    await userEvent.click(screen.getByRole("radio", { name: /Μαύρο/ }));
    expect(stageAlt(container)).toBe("Φωτογραφία b");
    expect(container.querySelector("p[role=status]")).toHaveTextContent(t.site.finishLink.none.replace("{finish}", "Μαύρο"));
  });

  it("selects the finish whose photograph a thumbnail shows", async () => {
    render(view());
    await userEvent.click(screen.getByRole("button", { name: /2.*Φωτογραφία b/ }));
    expect(screen.getByRole("radio", { name: /Χρυσό/ })).toHaveAttribute("aria-checked", "true");
  });

  it("contains an isolated product on the stage, and lets a context photograph cover it", () => {
    expect(render(view({ imageMode: "isolated" })).querySelector(".ad-gallery")).toHaveClass("site-gallery--contain");
    cleanup();
    const context = render(view({ imageMode: "context" })).querySelector(".ad-gallery");
    expect(context).not.toHaveClass("site-gallery--contain");
    expect(context).not.toHaveClass("site-gallery--contain");
  });

  it("shows the system's image-pending frame, and no gallery, when no photograph has a file", () => {
    const bare = FINISHES.map(({ id, name, swatch, status, note }) => ({ id, name, swatch, status, note }));
    const container = render(view({ gallery: [null, null], finishes: bare }));
    expect(container.querySelector(".ad-gallery")).toBeNull();
    expect(screen.getByRole("img", { name: t.ds.imagePending })).toBeInTheDocument();
  });
});

describe("the sections", () => {
  it("lists the finishes, the features, the key facts, the files, the enquiry and the related products", () => {
    const container = render(view());
    for (const id of ["finishes", "specs", "files", "enquiry"]) expect(container.querySelector(`#${id}`), id).not.toBeNull();
    expect(screen.getByText("Αερατέρ")).toBeInTheDocument();
    expect(screen.getByText("Ανοξείδωτο ατσάλι AISI 316L")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: t.site.product.enquiryTitle.replace("{name}", NAME) })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ZOX566" })).toHaveAttribute("href", "/products/other");
  });

  it("leaves out what the record does not declare, and the page index names only what is there", () => {
    const container = render(view({ features: [], finishes: [], keyFacts: [], downloads: [], related: [] }));
    for (const id of ["finishes", "specs", "files"]) expect(container.querySelector(`#${id}`), id).toBeNull();
    expect(container.querySelector(".ad-pagenav")).toBeNull();
    expect(screen.queryByRole("heading", { name: t.site.product.relatedTitle })).not.toBeInTheDocument();
    expect(container.querySelector("#enquiry")).not.toBeNull();
  });

  it("offers each document sent on request as an action that leads to the enquiry", () => {
    render(view());
    const files = document.querySelector("#files") as HTMLElement;
    expect(within(files).getByRole("link", { name: new RegExp(t.ds.request) })).toHaveAttribute("href", "#enquiry");
  });

  it("indexes the page by its sections", () => {
    render(view());
    const index = screen.getByRole("navigation", { name: t.tpl.pageNav.label });
    expect(within(index).getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual(["#finishes", "#specs", "#files", "#related"]);
  });
});
