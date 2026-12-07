// @vitest-environment jsdom
// Flaminia App's two WC seats as products, by the owner's decision, so that App's WCs can point to them. QKCW07 and
// QKCW09 are records of the App collection, built through collected.json, the sidecar and the digest from what Flaminia
// prints: each seat's own page (name, code, description, colours with their codes, files) and its sheet in App's
// catalogue (pages 36 and 37: weight, complements). Each seat and the five WCs with a record that its sheet and the
// WC's own sheet name (AP118, AP118G, AP118S, AP119G, AP117RG) point to each other, the proof in the sidecar. The
// urinal and the line's accessories named beside the seats stay out. Each seat shows its product picture first, as its
// card, then the room photographs the maker's pages tie to it, captioned by role, and its facts cite its own data
// sheet, which prints what the catalogue's page does.
import "@testing-library/jest-dom/vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, fireEvent } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const navigation = vi.hoisted(() => ({
  notFound: vi.fn((): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  }),
  permanentRedirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  }),
  redirect: vi.fn((to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  }),
  usePathname: (): string | null => null,
}));
vi.mock("next/navigation", () => navigation);
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import CollectionRoute from "@/app/[locale]/(site)/collections/[collection]/page";
import ProductRoute from "@/app/[locale]/(site)/products/[product]/page";
import { getProduct } from "@/lib/content";
import { parseMediaManifest } from "@/lib/content/sources/media-manifest";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
const LOCALES = ["el", "en"] as const;
const SEATS = { QKCW07: "ceramica-flaminia-app-qkcw07", QKCW09: "ceramica-flaminia-app-qkcw09" } as const;
const WCS = ["ceramica-flaminia-app-ap118", "ceramica-flaminia-app-ap118g", "ceramica-flaminia-app-ap118s", "ceramica-flaminia-app-ap119g", "ceramica-flaminia-app-ap117rg"];
const prefix = (locale: "el" | "en"): string => (locale === "el" ? "" : "/en");

type Json = Readonly<Record<string, unknown>>;
const record = (slug: string): Json => JSON.parse(readFileSync(join(ROOT, "content", "products", `${slug}.json`), "utf8")) as Json;
const sidecar = (): Json => JSON.parse(readFileSync(join(ROOT, "scraping", "FLAMINIA", "APP", "data", "site.json"), "utf8")) as Json;
const related = (slug: string): readonly string[] => ((record(slug).related ?? []) as readonly { id: string }[]).map((ref) => ref.id);

beforeAll(() => {
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);

/** A route's page, rendered (a view that is an async server component called first). */
async function route(page: Promise<unknown>, locale: "el" | "en"): Promise<HTMLElement> {
  const element = (await page) as ReactElement<Record<string, unknown>>;
  const type = element.type as unknown;
  const resolved = typeof type === "function" && type.constructor.name === "AsyncFunction" ? ((await (type as (props: unknown) => Promise<ReactElement>)(element.props)) as ReactElement) : element;
  return renderClient(resolved, { locale }).container;
}

const hrefs = (container: Element | null): readonly string[] => [...(container?.querySelectorAll("a") ?? [])].map((link) => link.getAttribute("href") ?? "");

describe("the two seats, as Flaminia prints them", () => {
  it("are products of the App collection, named and coded as their pages print them, their summary their pages' line", async () => {
    const seven = await getProduct("en", SEATS.QKCW07);
    const nine = await getProduct("en", SEATS.QKCW09);
    expect(seven?.name).toBe("QUICK / APP soft-closing wrapping seat & cover");
    expect(nine?.name).toBe("QUICK / APP soft-closing SLIM seat & cover");
    expect(seven?.collection?.slug).toBe("ceramica-flaminia-app");
    expect(record(SEATS.QKCW07)).toMatchObject({ category: "sanitary", type: { en: "soft-closing wrapping seat & cover" }, summary: { en: "Soft-closing thermosetting wrapping seat & cover" } });
    expect(record(SEATS.QKCW09)).toMatchObject({ category: "sanitary", type: { en: "soft-closing SLIM seat & cover" }, summary: { en: "SLIM soft-closing thermosetting seat&cover." } });
    for (const slug of Object.values(SEATS)) {
      const facts = record(slug).keyFacts as readonly { label: { en: string }; value: unknown }[];
      expect(facts.map((fact) => fact.label.en)).toEqual(["Code", "Weight"]);
      expect(facts[1]?.value).toBe("3\u00A0kg"); // as printed, the figure joined to its unit
    }
  });

  it("take their colours with their printed codes, QKCW07 white alone, QKCW09 six, each swatch the collection's own", () => {
    const colours = (slug: string) => (record(slug).finishes as readonly { name: string; note?: { en: string }; swatch: string | null }[]).map((finish) => [finish.name, finish.note?.en ?? null]);
    expect(colours(SEATS.QKCW07)).toEqual([["White - glossy", "QKCW07."]]);
    expect(colours(SEATS.QKCW09)).toEqual([
      ["Argilla - matt", "QKCW09ARG"],
      ["White - glossy", "QKCW09."],
      ["Carbone - matt", "QKCW09CAR"],
      ["Cenere - matt", "QKCW09CEN"],
      ["Black - glossy", "QKCW09NER"],
      ["Fango - matt", "QKCW09FAN"],
    ]);
    for (const slug of Object.values(SEATS)) for (const finish of record(slug).finishes as readonly { swatch: string | null }[]) expect(finish.swatch).toMatch(/^\/media\/ceramica-flaminia\/app\//u);
  });

  it("name their own pages, with the day they were read, and offer their three files on request", () => {
    expect(record(SEATS.QKCW07).sources).toEqual([{ label: "Ceramica Flaminia, website", file: null, url: "https://www.ceramicaflaminia.it/en/product/wc/copriwater-en/quick-app-2/", retrieved: "2026-11-22" }]);
    expect(record(SEATS.QKCW09).sources).toEqual([{ label: "Ceramica Flaminia, website", file: null, url: "https://www.ceramicaflaminia.it/en/product/wc/copriwater-en/quick-app-slim/", retrieved: "2026-11-22" }]);
    for (const slug of Object.values(SEATS)) {
      const downloads = record(slug).downloads as readonly { label: { en: string }; type: string; status: string }[];
      expect(downloads.map((download) => [download.label.en, download.type, download.status])).toEqual([
        ["DATA SHEET", "PDF", "request"],
        ["2D FILE", "ZIP", "request"],
        ["3D FILE", "ZIP", "request"],
      ]);
    }
  });

  it("show their product picture first, as their card, then each room photograph their pages tie to them, captioned by role", () => {
    type Picture = { readonly src: string | null; readonly caption?: { readonly el: string; readonly en: string } };
    const listed = new Set(parseMediaManifest(readFileSync(join(ROOT, "generated", "media-manifest.json"), "utf8")).files.map((entry) => entry.path));
    const items = (sidecar().products as { items: Readonly<Record<string, { captions?: Readonly<Record<string, unknown>> }>> }).items;
    for (const [code, slug] of Object.entries(SEATS)) {
      const gallery = record(slug).gallery as readonly Picture[];
      const card = (record(slug).media as { card: Picture }).card;
      const captioned = Object.keys(items[code]?.captions ?? {});
      const name = record(slug).name as string;
      expect(captioned.length, code).toBeGreaterThan(0);
      expect(gallery.length, code).toBe(1 + captioned.length);
      expect(card.src, code).toBe(gallery[0]?.src);
      expect(gallery[0], code).not.toHaveProperty("caption");
      // A picture the site shows is one its picture list names (public/media need not be on this disk).
      for (const picture of gallery) expect(listed.has(picture.src ?? "missing"), picture.src ?? code).toBe(true);
      for (const picture of gallery.slice(1)) {
        expect(picture.caption?.el, code).toMatch(new RegExp(`^Κάθισμα: ${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?: · |$)`, "u"));
        expect(picture.caption?.en, code).toMatch(new RegExp(`^Seat: ${name.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&")}(?: · |$)`, "u"));
      }
      expect((record(slug).unknown as readonly string[]).some((line) => line.startsWith("No picture of the seat is on file")), code).toBe(false);
    }
  });

  it("cite their own data sheet for the facts it prints, the same as the catalogue's page", () => {
    type Spec = { readonly label: string; readonly value: string; readonly sourceUrl?: string };
    type Product = { readonly code: string; readonly specs: readonly Spec[]; readonly documents: readonly { title: string; file: string | null }[] };
    const collected = JSON.parse(readFileSync(join(ROOT, "scraping", "FLAMINIA", "APP", "data", "collected.json"), "utf8")) as { products: readonly Product[] };
    for (const code of Object.keys(SEATS)) {
      const product = collected.products.find((entry) => entry.code === code);
      expect(product?.documents.find((document) => document.title === "DATA SHEET")?.file, code).toBe(`documents/${code}_en.pdf`);
      expect(product?.specs.find((spec) => spec.label === "Weight"), code).toEqual({ label: "Weight", value: "3 kg", sourceUrl: `documents/${code}_en.pdf#page=1` });
      for (const spec of product?.specs ?? []) expect(spec.sourceUrl, `${code} ${spec.label}`).toMatch(new RegExp(`^documents/${code}_en\\.pdf#page=[12]$`, "u"));
    }
  });
});

describe("the ties between the seats and the WCs", () => {
  it("point each seat to the five WCs its sheet and theirs name, and each of those WCs to both seats", () => {
    for (const slug of Object.values(SEATS)) expect([...related(slug)].sort()).toEqual([...WCS].sort());
    for (const wc of WCS) expect(related(wc)).toEqual([SEATS.QKCW07, SEATS.QKCW09]);
    for (const other of ["ceramica-flaminia-app-kitap116g", "ceramica-flaminia-app-ap218", "ceramica-flaminia-app-ap28cw03"]) expect(related(other)).toEqual([]);
  });

  it("state each tie's proof in the sidecar, both ways, naming the seat's sheet and the WC's own", () => {
    const items = (sidecar().products as { items: Readonly<Record<string, { related?: readonly { product: string; proof: string }[] }>> }).items;
    for (const seat of ["QKCW07", "QKCW09"]) {
      for (const wc of ["AP118", "AP118G", "AP118S", "AP119G", "AP117RG"]) {
        const fromSeat = items[seat]?.related?.find((entry) => entry.product === wc);
        const fromWc = items[wc]?.related?.find((entry) => entry.product === seat);
        for (const tie of [fromSeat, fromWc]) {
          expect(tie?.proof, `${seat} ${wc}`).toMatch(/App_en\.pdf, page 3[67]/u);
          expect(tie?.proof, `${seat} ${wc}`).toContain(`documents/${wc}_en.pdf`);
          expect(tie?.proof, `${seat} ${wc}`).toContain(seat);
        }
      }
    }
  });

  it("leave out the urinal and the line's accessories named beside the seats", () => {
    for (const absent of ["ap28g", "two", "hoop", "fold", "apcw10", "apcw07"]) expect(existsSync(join(ROOT, "content", "products", `ceramica-flaminia-app-${absent}.json`)), absent).toBe(false);
  });
});

describe("the pages", () => {
  it("list both seats on a WC's page as cards with their pictures, linking their pages, in both languages", async () => {
    for (const locale of LOCALES) {
      const page = await route(ProductRoute({ params: Promise.resolve({ locale, product: "ceramica-flaminia-app-ap118" }) }), locale);
      const section = page.querySelector("#related");
      expect(section).not.toBeNull();
      expect(hrefs(section)).toEqual(expect.arrayContaining([`${prefix(locale)}/products/${SEATS.QKCW07}`, `${prefix(locale)}/products/${SEATS.QKCW09}`]));
      expect(section?.querySelectorAll("article").length).toBe(Object.keys(SEATS).length);
      expect(section?.querySelectorAll("article img").length).toBe(Object.keys(SEATS).length);
      expect(section).toHaveTextContent("QUICK / APP soft-closing wrapping seat & cover");
      cleanup();
    }
  });

  it("show each picture of a seat's gallery by its thumbnail, a room photograph with its caption under the stage, in both languages", async () => {
    type Picture = { readonly alt: { readonly el: string; readonly en: string }; readonly caption?: { readonly el: string; readonly en: string } };
    for (const slug of Object.values(SEATS)) {
      for (const locale of LOCALES) {
        const page = await route(ProductRoute({ params: Promise.resolve({ locale, product: slug }) }), locale);
        const gallery = record(slug).gallery as readonly Picture[];
        const thumbs = [...page.querySelectorAll<HTMLButtonElement>(".ad-gallery__thumb")];
        expect(thumbs.length, `${slug} ${locale}`).toBe(gallery.length);
        gallery.forEach((picture, at) => {
          fireEvent.click(thumbs[at] as HTMLButtonElement);
          expect(thumbs[at]?.getAttribute("aria-label"), `${slug} ${locale} ${at}`).toContain(picture.alt[locale]);
          const shown = page.querySelector(".fb-product-caption");
          if (picture.caption === undefined) expect(shown, `${slug} ${locale} ${at}`).toBeNull();
          else expect(shown, `${slug} ${locale} ${at}`).toHaveTextContent(picture.caption[locale]);
        });
        cleanup();
      }
    }
  });

  it("show a seat's page, its name as its title, the WCs it fits as cards, in both languages", async () => {
    for (const locale of LOCALES) {
      const page = await route(ProductRoute({ params: Promise.resolve({ locale, product: SEATS.QKCW09 }) }), locale);
      expect(page.querySelector("h1")).toHaveTextContent("QUICK / APP soft-closing SLIM seat & cover");
      const section = page.querySelector("#related");
      for (const wc of WCS) expect(hrefs(section)).toContain(`${prefix(locale)}/products/${wc}`);
      expect(section?.querySelectorAll("article").length).toBe(WCS.length);
      cleanup();
    }
  });

  it("list the seats on App's page among its products, as lines of their names", async () => {
    for (const locale of LOCALES) {
      const page = await route(CollectionRoute({ params: Promise.resolve({ locale, collection: "ceramica-flaminia-app" }) }), locale);
      for (const slug of Object.values(SEATS)) expect(hrefs(page)).toContain(`${prefix(locale)}/products/${slug}`);
      cleanup();
    }
  });
});

describe("the download list", () => {
  type Line = { readonly url: string; readonly to: string; readonly page: string; readonly what: string };
  const lines = (): readonly Line[] =>
    readFileSync(join(ROOT, "scraping", "_fetch", "manifest-w6-structure.jsonl"), "utf8")
      .split("\n")
      .filter((line) => line.trim() !== "")
      .map((line) => JSON.parse(line) as Line);

  it("names each seat's picture and its sheet, on Flaminia's own uploads, saved under App's folder", () => {
    const listed = lines();
    expect(listed.map((line) => line.url)).toEqual(
      expect.arrayContaining([
        "https://www.ceramicaflaminia.it/wp-content/uploads/2021/07/LK-QKCW07_imm-prod-2.png",
        "https://www.ceramicaflaminia.it/wp-content/uploads/2021/07/LK-QKCW09_imm-prod-3.png",
        "https://www.ceramicaflaminia.it/wp-content/uploads/2021/05/QKCW07_en.pdf",
        "https://www.ceramicaflaminia.it/wp-content/uploads/2021/05/QKCW09_en.pdf",
      ]),
    );
    for (const line of listed) {
      expect(line.url).toMatch(/^https:\/\/www\.ceramicaflaminia\.it\/wp-content\/uploads\/\d{4}\/\d{2}\/[^/]+\.(?:png|jpe?g|pdf)$/u);
      expect(line.url).not.toMatch(/wc-logs|woocommerce_transient_files|woocommerce_uploads|add-to-cart/u);
      expect(line.to).toMatch(/^scraping\/FLAMINIA\/APP\/(?:images|documents)\/[^/]+$/u);
      expect(line.page).toMatch(/^https:\/\/www\.ceramicaflaminia\.it\/en\/product\//u);
      expect(line.what).toMatch(/QKCW0[79]/u);
    }
  });
});
