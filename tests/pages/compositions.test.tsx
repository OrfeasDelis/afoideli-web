// @vitest-environment jsdom
// One definition of a kitchen composition: a product of a category whose family shows its products as compositions,
// inside a collection, has no page of its own; its collection's page shows it, at an anchor named by its slug. The
// product route, the retired /kitchens/ address and the brand page all follow that one rule, so a second kitchen
// collection needs no code. Proved over a copy of content/ to which a second such collection is added, cloned from the
// first one the records hold (its slug and its products' with a suffix); nothing is named here.
import "@testing-library/jest-dom/vitest";
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({
  notFound: (): never => {
    throw new Error("NEXT_HTTP_ERROR_FALLBACK;404");
  },
  permanentRedirect: (to: string): never => {
    throw new Error(`NEXT_REDIRECT;permanent;${to}`);
  },
  redirect: (to: string): never => {
    throw new Error(`NEXT_REDIRECT;${to}`);
  },
  usePathname: (): string | null => null,
}));
vi.mock("next-intl/server", () => ({ setRequestLocale: vi.fn(), getTranslations: vi.fn() }));

import KitchenRoute from "@/app/[locale]/(site)/kitchens/[kitchen]/page";
import ProductRoute from "@/app/[locale]/(site)/products/[product]/page";
import { familyOf } from "@/components/templates/collection/model";
import { BrandRecordView } from "@/components/pages/BrandRecordView";
import { renderClient } from "../behaviour/render-client.tsx";

const ROOT = join(import.meta.dirname, "..", "..");
const SUFFIX = "-second";

type Stored = Record<string, unknown> & { readonly slug: string; readonly id: string; readonly brand: string; readonly category?: string | null; readonly collection?: string | null };

const read = (file: string): Stored => JSON.parse(readFileSync(file, "utf8")) as Stored;
const write = (file: string, value: unknown): void => writeFileSync(file, `${JSON.stringify(value, null, 2)}\n`);

let site: string;
let collection: Stored;
let clones: readonly Stored[];

beforeAll(() => {
  site = mkdtempSync(join(tmpdir(), "compositions-"));
  cpSync(join(ROOT, "content"), join(site, "content"), { recursive: true });
  symlinkSync(join(ROOT, "public"), join(site, "public"), "dir");
  symlinkSync(join(ROOT, "generated"), join(site, "generated"), "dir");
  const collections = join(site, "content", "collections");
  const products = join(site, "content", "products");
  const first = readdirSync(collections)
    .map((name) => read(join(collections, name)))
    .find((record) => familyOf(record.category ?? null).products === "compositions");
  if (first === undefined) throw new Error("the records hold no collection of compositions");
  const slug = `${first.slug}${SUFFIX}`;
  collection = { ...first, id: slug, slug };
  write(join(collections, `${slug}.json`), collection);
  clones = readdirSync(products)
    .map((name) => read(join(products, name)))
    .filter((product) => product.collection === first.slug)
    .map((product) => {
      const clone = { ...product, id: `${product.slug}${SUFFIX}`, slug: `${product.slug}${SUFFIX}`, collection: slug, related: [] };
      write(join(products, `${clone.slug}.json`), clone);
      return clone;
    });
  vi.spyOn(process, "cwd").mockReturnValue(site);
  vi.stubGlobal("IntersectionObserver", class {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  });
});
afterEach(cleanup);
afterAll(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  rmSync(site, { recursive: true, force: true });
});

const params = <T extends Record<string, string>>(values: T) => ({ params: Promise.resolve(values) });
const place = (product: Stored, locale: "el" | "en"): string => `${locale === "el" ? "" : "/en"}/collections/${product.collection}#${product.slug}`;

describe("a kitchen composition", () => {
  it("leads from its product address and its /kitchens/ address to its own collection's page", async () => {
    expect(clones.length).toBeGreaterThan(0);
    for (const clone of clones) {
      for (const locale of ["el", "en"] as const) {
        await expect(ProductRoute(params({ locale, product: clone.slug })), clone.slug).rejects.toThrow(`NEXT_REDIRECT;permanent;${place(clone, locale)}`);
        await expect(KitchenRoute(params({ locale, kitchen: clone.slug })), clone.slug).rejects.toThrow(`NEXT_REDIRECT;permanent;${place(clone, locale)}`);
      }
    }
  }, 30_000);

  it("is a card on its brand's page that leads to its place on its own collection's page", async () => {
    const page = await BrandRecordView({ id: collection.brand, locale: "el" });
    if (page === null) throw new Error("no brand page");
    const { container } = renderClient(page);
    const links = [...container.querySelectorAll('section[aria-labelledby^="brand-products"] .ad-card__name a')].map((link) => link.getAttribute("href") ?? "");
    const shown = links.filter((href) => clones.some((clone) => href.endsWith(`#${clone.slug}`) || href.endsWith(`/${clone.slug}`)));
    expect(shown.length).toBeGreaterThan(0);
    for (const href of shown) expect(href.startsWith(`/collections/${collection.slug}#`), href).toBe(true);
  }, 30_000);
});
