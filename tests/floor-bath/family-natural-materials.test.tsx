// Natural materials (round 17, wave 5: Euval Matheria; Opificio Ceramico Beat once its files are on file) take the tile
// layout through FAMILIES, their colours as slabs. The material leads: the page opens on its name, never on a photograph
// (Matheria's maker has none, and a colour's still life is no collection's opening photograph); a record's photograph
// stands in the about split. A colour's code printed as its note is a code the page shows; a technical table of a value
// per colour takes the page's width; a long list of files is drawn in rows on a phone. Every value is a test value, not a
// fact of any product.
// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest";
import { cleanup, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CollectionPage } from "@/components/floor-bath/collection";
import { familyOf, missingNote } from "@/components/floor-bath/collection/model";
import { wideTechnical } from "@/components/floor-bath/collection/shared/model";
import { tilePhotos } from "@/components/floor-bath/collection/tile/model";
import { siteTranslator } from "@/components/prototype/messages";
import type { CollectionView, DownloadView, OptionView } from "@/lib/content";
import { renderClient } from "../behaviour/render-client.tsx";
import { collection, photo } from "./collection-fixtures";

const t = siteTranslator("el", "site.collection");
const common = siteTranslator("el", "site.common");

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

const colour = (id: string, extra: Partial<OptionView> = {}): OptionView => ({ id, name: id.toUpperCase(), swatch: `/media/test/${id}.webp`, status: "documented", ...extra });
const file = (label: string): DownloadView => ({ label, type: "PDF", size: "—", lang: "—", source: "Δοκιμή", status: "request", url: "" });
const render = (view: CollectionView, locale: "el" | "en" = "el") => renderClient(<CollectionPage collection={view} />, { locale });

describe("the registry, by the record's category", () => {
  it("gives natural materials the tile layout with colours, opening on its name rather than on a photograph", () => {
    expect(familyOf("natural-materials")).toMatchObject({ layout: "tile", options: "colours", prefers: "samples", opens: false });
  });
});

describe("a page that opens on no photograph", () => {
  const still = photo("still", { width: 1600, height: 1600 });
  const view = collection({ category: "natural-materials", media: { card: still, hero: still } });

  it("gives the hero to the about split instead of the opener, each file once", () => {
    const photos = tilePhotos(view, false);
    expect(photos.opener).toBeNull();
    expect(photos.about.map((image) => image.src)).toEqual([still.src]);
    expect(photos.gallery).toEqual([]);
  });

  it("keeps the hero in the opener for a family that opens on it", () => {
    expect(tilePhotos(view).opener?.src).toBe(still.src);
  });

  it("stands the card's photograph in the about split, with its caption, when the record has no hero (round 17, wave 6)", () => {
    const captioned = photo("still", { width: 1600, height: 1600, caption: "83.10 KOREN" });
    const heroless = collection({ category: "natural-materials", media: { card: captioned, hero: null } });
    const photos = tilePhotos(heroless, false);

    expect(photos.opener).toBeNull();
    expect(photos.about).toEqual([captioned]);
    const { container } = render(heroless);
    const about = container.querySelector("#about");
    expect(about).not.toBeNull();
    expect(within(about as HTMLElement).getByText("83.10 KOREN")).toBeInTheDocument();
  });
});

describe("a technical table of many columns", () => {
  const table = (columns: number) => ({ columns: Array.from({ length: columns }, (_, i) => `C${i}`), rows: [], source: "Πηγή δοκιμής" });

  it("takes the page's width from six columns, so that a colour per column shows at once", () => {
    expect(wideTechnical(collection({ technical: table(10) }))).toBe(true);
    expect(wideTechnical(collection({ technical: table(6) }))).toBe(true);
    expect(wideTechnical(collection({ technical: table(5) }))).toBe(false);
    expect(wideTechnical(collection({}))).toBe(false);
  });
});

describe("what the source does not give", () => {
  it("counts a colour's code printed as its note among the codes the page shows", () => {
    const coded = collection({
      category: "natural-materials",
      colours: [{ id: "a", name: "SIVAK", swatch: null, status: "documented", note: "82.10" }],
      technical: { columns: ["A"], rows: [], source: "Πηγή" },
      downloads: [{ label: "Φυλλάδιο", type: "PDF", size: "—", lang: "—", source: "Δοκιμή", status: "request", url: "" }],
    });
    expect(missingNote(coded, t, common)).toBe("Μεγέθη δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
    const named = { ...coded, colours: [{ id: "a", name: "Γκρι", swatch: null, status: "documented" as const, note: "Ματ" }] };
    expect(missingNote(named, t, common)).toBe("Μεγέθη και κωδικοί δεν δίνονται στην πηγή για αυτή τη συλλογή και δεν εμφανίζονται.");
  });
});

describe("a natural material", () => {
  const still = photo("still", { width: 1600, height: 1600, alt: "Δείγμα δοκιμής σε νεκρή φύση" });
  const view = collection({
    name: "Υλικό δοκιμής",
    category: "natural-materials",
    intro: "Εισαγωγή δοκιμής.",
    facts: ["9 χρώματα"],
    colours: ["a", "b", "c"].map((id, index) => colour(id, { note: `82.${index}0`, group: "Χρώματα" })),
    applications: ["floor"],
    media: { card: still, hero: still },
    technical: { columns: Array.from({ length: 10 }, (_, i) => `C${i}`), rows: [{ label: "Ιδιότητα δοκιμής", norm: "", values: Array.from({ length: 10 }, () => "1") }], source: "Πηγή δοκιμής" },
    downloads: Array.from({ length: 11 }, (_, i) => file(`Φυλλάδιο ${i + 1}`)),
    enquiry: { types: ["samples", "info"], href: "#enquiry" },
  });

  it("opens on its name, with no photograph, and shows its photograph in the about split", () => {
    const { container } = render(view);
    const opener = container.querySelector(".fb-tile-opener") as HTMLElement;
    expect(opener).toHaveClass("fb-tile-opener--plain");
    expect(opener.querySelector("img")).toBeNull();
    expect(within(opener).getByRole("heading", { level: 1 })).toHaveTextContent("Υλικό δοκιμής");
    expect(within(container.querySelector("#about") as HTMLElement).getByRole("img", { name: "Δείγμα δοκιμής σε νεκρή φύση" })).toBeInTheDocument();
  });

  it("names each colour's code under its slab, and its files take the page's width beside a wide technical table", () => {
    const { container } = render(view);
    expect(container.querySelector("#range")).toHaveTextContent("82.10");
    expect(container.querySelector(".fb-tile-help")).toHaveClass("fb-tile-help--wide");
    expect(container.querySelector(".ad-downloads")?.children).toHaveLength(11);
  });
});
