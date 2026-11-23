// @vitest-environment jsdom
// Round 12, task 3: every category's photograph comes from a real collection. A category without records shows a
// photograph from the brand's own site (components/prototype/category-credits.json: brand, collection, page, image address, rights
// cleared on the owner's statement of 2026-11-23 since round 17, wave 9, a file that exists at its recorded size); since
// round 17, wave 8 (CN-04), a category with records shows its own
// first record's photograph, with the alternative text the record gives; the brand list carries the brands the user named
// on 2026-11-14; the empty category page credits the brand and the collection and links the source.
import "@testing-library/jest-dom/vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import type { ImageView } from "@/components/ds/types";
import { BRANDS } from "@/components/prototype/brands";
import { CATEGORY_BRAND_LINES } from "@/components/prototype/category-brands";
import { cataloguePresence, holds } from "@/components/prototype/catalogue-records";
import { categoryEntries, photoCredit } from "@/components/prototype/categories";
import { EmptyCategoryView } from "@/components/prototype/CategoryViews";
import { getCollection, listCollections, listProducts } from "@/lib/content";
import credits from "@/components/prototype/category-credits.json";
import { OWNER_CATEGORY_PHOTOS_STATEMENT } from "../../scripts/lib/rights.ts";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

// Wave 6: Terrazzo is no longer an entry of its own (terrazzo moved under Natural materials, whose record shows the same
// Matheria still), so its brand photograph left credits.json and public/categories.
const WEB_IDS = ["mirrors", "enclosures", "radiators", "shading", "wellness", "parquet"] as const;
const ALT = {
  mirrors: "Στρογγυλός καθρέπτης Circus της Antonio Lupi με περιμετρικό φωτισμό, πίσω από επιδαπέδιο νιπτήρα",
  enclosures: "Διαχωριστικό ντους Indissima Walk In της Inda από διάφανο γυαλί, σε ντους με επένδυση όψης terrazzo",
  radiators: "Κάθετο θερμαντικό σώμα Terre της Tubes σε απόχρωση τερακότα, σε τοίχο στο χρώμα της άμμου",
  shading: "Κεραμικά στοιχεία celosía Medes της Ceràmica Ferrés σε κόκκινο και ανοιχτό πηλό, σε γκρι φόντο",
  wellness: "Σάουνα και χαμάμ Yoku SH της Effe: ξύλινη καμπίνα με γυάλινη πρόσοψη",
  parquet: "Ξύλινο δάπεδο Foyles της Original Parquet, με γυάλινη καράφα και ποτήρι",
} as const;
const ALT_EN = {
  mirrors: "Antonio Lupi Circus round mirror with lighting around its edge, behind a floor-standing washbasin",
  enclosures: "Inda Indissima Walk In shower screen in clear glass, in a shower clad in a terrazzo look",
  radiators: "Tubes Terre vertical radiator in a terracotta shade, on a sand-coloured wall",
  shading: "Ceràmica Ferrés Medes ceramic celosía blocks in red and light clay, on a grey ground",
  wellness: "Effe Yoku SH sauna and hammam: a timber cabin with a glass front",
  parquet: "Original Parquet Foyles wooden floor, with a glass carafe and a glass",
} as const;
const POSITION = { mirrors: "50% 50%", enclosures: "60% 50%", radiators: "60% 42%", shading: "45% 50%", wellness: "55% 60%", parquet: "35% 35%" } as const;

describe("credits.json", () => {
  // Round 17, wave 9: the owner's «Clear them on my statement that the brands permit it, as for the makers' photographs»
  // (2026-11-23). Recorded as a record's cleared image names its source: the rights, then the source right after them.
  it("has the six categories, each from a brand's collection, with rights cleared on the owner's statement of 2026-11-23", () => {
    expect(credits.map((entry) => entry.id).sort()).toEqual([...WEB_IDS].sort());
    for (const entry of credits) {
      expect(entry.brand).not.toBe("");
      expect(entry.collection).not.toBe("");
      expect(entry.sourceUrl).toMatch(/^https:\/\//);
      expect(entry.imageUrl).toMatch(/^https:\/\//);
      expect(entry.rights, entry.id).toBe("cleared");
      expect((entry as { readonly rightsSource?: string }).rightsSource, entry.id).toBe(OWNER_CATEGORY_PHOTOS_STATEMENT);
      const keys = Object.keys(entry);
      expect(keys[keys.indexOf("rights") + 1], entry.id).toBe("rightsSource");
      expect(entry.retrieved).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(entry).not.toHaveProperty("license");
      expect(entry).not.toHaveProperty("creator");
    }
  });

  it("names the brands and collections as the table of the round gives them", () => {
    const named = Object.fromEntries(credits.map((entry) => [entry.id, `${entry.brand} · ${entry.collection}`]));
    expect(named).toEqual({
      mirrors: "Antonio Lupi · Circus",
      enclosures: "Inda · Indissima Walk In",
      radiators: "Tubes · Terre",
      shading: "Ceràmica Ferrés · Medes",
      wellness: "Effe · Yoku SH",
      parquet: "Original Parquet · Foyles",
    });
  });

  it("has a file for each entry that exists at the recorded size, at most 1600px wide", async () => {
    const { default: sharp } = await import("sharp");
    for (const entry of credits) {
      const path = join(process.cwd(), "public", "categories", entry.file);
      expect(existsSync(path), `${entry.file} exists`).toBe(true);
      const meta = await sharp(readFileSync(path)).metadata();
      expect({ width: meta.width, height: meta.height }).toEqual({ width: entry.width, height: entry.height });
      expect(entry.width).toBeLessThanOrEqual(1600);
    }
  });
});

/** The categories the catalogue lists anything in at this stage, as Home orders and links its tiles (read once). */
let heldIds: Promise<ReadonlySet<string>> | null = null;
async function holdsSomething(id: string): Promise<boolean> {
  heldIds ??= cataloguePresence("el").then((presence) => new Set([...presence.keys()].filter((key) => holds(presence.get(key)))));
  return (await heldIds).has(id);
}

/**
 * The photograph a category with records shows, read from the listings as a visitor sees them (wave 8, CN-04): the card of
 * its first collection in the Greek listing's order that has a photograph, else the card of its first such product, the
 * same record in both languages; null when none has one.
 */
async function firstRecordPhotograph(id: string, locale: "el" | "en"): Promise<ImageView> {
  const collection = (await listCollections("el", { category: id })).items.find((card) => card.image !== null);
  if (collection !== undefined) return (await getCollection(locale, collection.slug))?.media.card ?? null;
  const product = (await listProducts("el", { category: id })).items.find((card) => card.image !== null);
  return product === undefined ? null : ((await listProducts(locale, { category: id })).items.find((card) => card.slug === product.slug)?.image ?? null);
}

describe("categoryEntries", () => {
  // Wave 8 (CN-04, the owner's answer of 2026-11-22): a category that holds records shows its own first record's photograph,
  // and the round 12 photograph only where the category is empty. No tile shows a photograph of the design system's demo.
  it("shows a category that holds records with its first record's photograph, in both languages", async () => {
    for (const locale of ["el", "en"] as const) {
      const entries = await categoryEntries(locale);
      expect(entries).toHaveLength(14);
      for (const entry of entries) {
        if (!(await holdsSomething(entry.id))) continue;
        expect(entry.image, `${entry.id} ${locale}`).toEqual(await firstRecordPhotograph(entry.id, locale));
        expect(entry.image, `${entry.id} ${locale}`).not.toBeNull();
      }
    }
  }, 30_000);

  it("shows a category that holds nothing with its round 12 photograph, its alternative text and crop position", async () => {
    const entries = await categoryEntries("el");
    const empty = entries.filter((entry) => WEB_IDS.some((id) => id === entry.id));
    for (const entry of empty) {
      if (await holdsSomething(entry.id)) continue;
      const id = entry.id as (typeof WEB_IDS)[number];
      const credit = credits.find((candidate) => candidate.id === id);
      expect(entry.image, id).toEqual({ src: `/categories/${credit?.file}`, width: credit?.width, height: credit?.height, alt: ALT[id], position: POSITION[id] });
    }
    expect(entries.some((entry) => entry.image?.src.startsWith("/categories/") === true)).toBe(true);
  });

  it("shows no photograph of the design system's demo and no round 12 photograph where a category holds records", async () => {
    for (const locale of ["el", "en"] as const) {
      for (const entry of await categoryEntries(locale)) {
        const src = entry.image?.src ?? "";
        expect(src === "" || src.startsWith("/media/") || src.startsWith("/categories/"), `${entry.id}: ${src}`).toBe(true);
        if (await holdsSomething(entry.id)) expect(src.startsWith("/categories/"), `${entry.id}: ${src}`).toBe(false);
      }
    }
  });
});

describe("the brands of the new categories", () => {
  it("names Antonio Lupi, Inda, Tubes and Ceràmica Ferrés in their categories", () => {
    expect(CATEGORY_BRAND_LINES.mirrors).toBe("Antonio Lupi");
    expect(CATEGORY_BRAND_LINES.enclosures).toBe("Inda");
    expect(CATEGORY_BRAND_LINES.radiators).toBe("Tubes");
    expect(CATEGORY_BRAND_LINES.shading).toBe("Ceràmica Ferrés");
  });

  it("lists Inda, Tubes and Ceràmica Ferrés as brands without a page, and all four under their category", () => {
    for (const name of ["Inda", "Tubes", "Ceràmica Ferrés"]) {
      const brand = BRANDS.find((entry) => entry.name === name);
      expect(brand, name).toBeDefined();
      expect(brand?.hasPage).toBe(false);
    }
    expect(BRANDS.find((entry) => entry.name === "Antonio Lupi")?.categories).toEqual(["mirrors"]);
    expect(BRANDS.find((entry) => entry.name === "Inda")?.categories).toEqual(["enclosures"]);
    expect(BRANDS.find((entry) => entry.name === "Tubes")?.categories).toEqual(["radiators"]);
    expect(BRANDS.find((entry) => entry.name === "Ceràmica Ferrés")?.categories).toEqual(["shading"]);
  });
});

describe("photoCredit", () => {
  it("gives the brand, the collection and the source page for the six, and none for the others", () => {
    expect(photoCredit("mirrors")).toEqual({ brand: "Antonio Lupi", collection: "Circus", href: "https://www.antoniolupi.it/en/products/mirrors-lamps/circus" });
    for (const id of WEB_IDS) expect(photoCredit(id)).not.toBeNull();
    for (const id of ["tiles", "sanitary", "taps", "furniture", "kitchens"]) expect(photoCredit(id)).toBeNull();
  });
});

/** Renders the empty category page: its frame is an async component, resolved here as the server would. */
async function renderEmpty(id: string, locale: "el" | "en" = "el"): Promise<ReturnType<typeof renderClient>> {
  const element = (await EmptyCategoryView({ id, locale })) as ReactElement<Record<string, unknown>>;
  const frame = element.type as (props: Record<string, unknown>) => Promise<ReactElement>;
  return renderClient(await frame(element.props), { locale });
}

/** The categories of credits.json that hold nothing at this stage, and those that hold records. */
async function creditedCategories(): Promise<{ readonly empty: readonly (typeof WEB_IDS)[number][]; readonly held: readonly (typeof WEB_IDS)[number][] }> {
  const holding = await Promise.all(WEB_IDS.map(async (id) => ({ id, held: await holdsSomething(id) })));
  return { empty: holding.filter((entry) => !entry.held).map((entry) => entry.id), held: holding.filter((entry) => entry.held).map((entry) => entry.id) };
}

describe("the empty category page's credit", () => {
  it("reads «Φωτογραφία: brand, collection · Πηγή», the source opening outside the site", async () => {
    const [id] = (await creditedCategories()).empty;
    const credit = credits.find((entry) => entry.id === id);
    expect(credit).toBeDefined();
    await renderEmpty(id ?? "");
    const caption = screen.getByText(/Φωτογραφία:/);
    expect(caption).toHaveTextContent(`Φωτογραφία: ${credit?.brand}, ${credit?.collection} · Πηγή`);
    const link = screen.getByRole("link", { name: "Πηγή" });
    expect(link).toHaveAttribute("href", credit?.sourceUrl);
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
  });

  it("shows the photograph's alternative text and the category's brand line", async () => {
    const [id = "mirrors"] = (await creditedCategories()).empty;
    const { container } = await renderEmpty(id);
    expect(screen.getAllByAltText(ALT[id]).length).toBeGreaterThan(0);
    const line = (await categoryEntries("el")).find((entry) => entry.id === id)?.line ?? "";
    if (line !== "") expect(container).toHaveTextContent(line);
  });

  it("credits no round 12 photograph where the category's photograph is a record's (wave 8)", async () => {
    const { held } = await creditedCategories();
    expect(held.length).toBeGreaterThan(0);
    for (const id of held) {
      await renderEmpty(id);
      expect(screen.queryByText(/Φωτογραφία:/), id).toBeNull();
      cleanup();
    }
  });
});

describe("in English (round 17)", () => {
  it("gives every category its English name and its photograph's English alternative text, at the English address", async () => {
    const entries = await categoryEntries("en");
    expect(entries.map((entry) => entry.id)).toEqual((await categoryEntries("el")).map((entry) => entry.id));
    for (const entry of entries) {
      expect(entry.href === "/en" || entry.href.startsWith("/en/"), entry.id).toBe(true);
      expect(entry.image?.alt ?? "", entry.id).not.toMatch(/\p{Script=Greek}/u);
    }
    for (const id of (await creditedCategories()).empty) expect(entries.find((entry) => entry.id === id)?.image?.alt, id).toBe(ALT_EN[id]);
  });

  it("credits the photograph in English on the empty category page", async () => {
    const [id] = (await creditedCategories()).empty;
    const credit = credits.find((entry) => entry.id === id);
    await renderEmpty(id ?? "", "en");
    expect(screen.getByText(/Photograph:/)).toHaveTextContent(`Photograph: ${credit?.brand}, ${credit?.collection} · Source`);
    expect(screen.getByRole("link", { name: "Source" })).toHaveAttribute("href", credit?.sourceUrl);
  });
});
