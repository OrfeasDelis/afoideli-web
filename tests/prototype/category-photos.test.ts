// @vitest-environment jsdom
// Round 12, task 3: every category's photograph comes from a real collection. The seven categories without records show a
// photograph from the brand's own site (components/prototype/category-credits.json: brand, collection, page, image address, rights
// "review", a file that exists at its recorded size); the five the data covers show a photograph read from the records,
// with the alternative text the data gives; the brand lines and the brand list carry the brands the user named on
// 2026-11-14; the empty category page credits the brand and the collection and links the source.
import "@testing-library/jest-dom/vitest";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { cleanup, screen } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { demoImage } from "@/components/ds-preview/demo/assets";
import { demo, localize } from "@/components/ds-preview/demo/data";
import { BRANDS } from "@/components/prototype/brands";
import { CATEGORY_BRAND_LINES } from "@/components/prototype/category-brands";
import { categoryEntries, photoCredit } from "@/components/prototype/categories";
import { EmptyCategoryView } from "@/components/prototype/CategoryViews";
import { getCollection, getProduct, listCollections } from "@/lib/content";
import credits from "@/components/prototype/category-credits.json";
import { renderClient } from "../behaviour/render-client.tsx";

afterEach(cleanup);

const NEW_FAMILIES: readonly string[] = ["natural-materials", "wall-panels"];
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
const POSITION = { mirrors: "50% 50%", enclosures: "60% 50%", radiators: "60% 42%", shading: "45% 50%", wellness: "55% 60%", parquet: "35% 35%" } as const;

describe("credits.json", () => {
  it("has the six categories, each from a brand's collection, with rights under review", () => {
    expect(credits.map((entry) => entry.id).sort()).toEqual([...WEB_IDS].sort());
    for (const entry of credits) {
      expect(entry.brand).not.toBe("");
      expect(entry.collection).not.toBe("");
      expect(entry.sourceUrl).toMatch(/^https:\/\//);
      expect(entry.imageUrl).toMatch(/^https:\/\//);
      expect(entry.rights).toBe("review");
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

describe("categoryEntries", () => {
  // Wave 5: the owner's two new families take their first record's card photograph, as Αξεσουάρ does; until their records
  // are digested (after the download) they show the system's placeholder, never a borrowed photograph.
  it("gives the twelve earlier categories an image, and the two new families their records' or the placeholder", async () => {
    const entries = await categoryEntries("el");
    expect(entries).toHaveLength(14);
    for (const entry of entries.filter((candidate) => !NEW_FAMILIES.includes(candidate.id))) expect(entry.image, entry.id).not.toBeNull();
    for (const id of NEW_FAMILIES) {
      const card = (await listCollections("el", { category: id })).items[0];
      const expected = card === undefined ? null : ((await getCollection("el", card.slug))?.media.card ?? null);
      expect(entries.find((candidate) => candidate.id === id)?.image, id).toEqual(expected);
    }
  });

  it("shows the six brand photographs with their alternative text and crop position", async () => {
    const entries = await categoryEntries("el");
    for (const id of WEB_IDS) {
      const entry = entries.find((candidate) => candidate.id === id);
      const credit = credits.find((candidate) => candidate.id === id);
      expect(entry?.image, id).toEqual({ src: `/categories/${credit?.file}`, width: credit?.width, height: credit?.height, alt: ALT[id], position: POSITION[id] });
    }
  });

  it("takes tiles from SensiTerre's configurations, with the data's own alternative text", async () => {
    const configurations = demo.collections.find((entry) => entry.id === "sensiterre")?.media.configurations;
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === "tiles");
    expect(configurations).toBeDefined();
    expect(entry?.image).toMatchObject({ src: demoImage(configurations?.src ?? "", "")?.src, alt: localize(configurations?.alt ?? { el: "", en: "" }, "el") });
  });

  it("takes sanitary from the first gallery photograph of the round freestanding washbasin", async () => {
    const product = await getProduct("el", "ceramica-cielo-itaca-round-freestanding-washbasin");
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === "sanitary");
    expect(product?.gallery[0]).not.toBeNull();
    expect(entry?.image).toMatchObject({ src: product?.gallery[0]?.src, alt: product?.gallery[0]?.alt });
  });

  it("takes taps from the Fantini Nostromo card image", async () => {
    const collection = await getCollection("el", "fantini-nostromo");
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === "taps");
    expect(collection?.media.card).not.toBeNull();
    expect(entry?.image).toMatchObject({ src: collection?.media.card?.src, alt: collection?.media.card?.alt });
  });

  it("takes furniture from Highline's gallery photograph at index 3, the vanity with open shelves", async () => {
    const highline = demo.models.find((entry) => entry.id === "highline" && "gallery" in entry);
    const photo = highline !== undefined && "gallery" in highline ? highline.gallery?.[3] : undefined;
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === "furniture");
    expect(photo?.alt.el).toBe("Μετωπική όψη με ανοιχτά ράφια");
    expect(entry?.image).toMatchObject({ src: demoImage(photo?.src ?? "", "")?.src, alt: "Μετωπική όψη με ανοιχτά ράφια" });
  });

  it("takes accessories, which has no brand photograph, from the card of its first collection record", async () => {
    const collection = await getCollection("el", "decor-walther-brownie");
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === "accessories");
    expect(collection?.media.card).not.toBeNull();
    expect(entry?.image).toMatchObject({ src: collection?.media.card?.src, alt: collection?.media.card?.alt });
  });

  it("takes kitchens from the first gallery photograph of Poetica 6", async () => {
    const product = await getProduct("el", "scavolini-poetica-6");
    const entry = (await categoryEntries("el")).find((candidate) => candidate.id === "kitchens");
    expect(product?.gallery[0]).not.toBeNull();
    expect(entry?.image).toMatchObject({ src: product?.gallery[0]?.src, alt: product?.gallery[0]?.alt });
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

describe("the empty category page's credit", () => {
  it("reads «Φωτογραφία: brand, collection · Πηγή», the source opening outside the site", async () => {
    await renderEmpty("radiators");
    const caption = screen.getByText(/Φωτογραφία:/);
    expect(caption).toHaveTextContent("Φωτογραφία: Tubes, Terre · Πηγή");
    const link = screen.getByRole("link", { name: "Πηγή" });
    expect(link).toHaveAttribute("href", "https://www.tubesradiatori.com/en/products/terre/");
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("rel", "noopener");
  });

  it("shows the photograph's alternative text and the brand line", async () => {
    const { container } = await renderEmpty("mirrors");
    expect(screen.getAllByAltText(ALT.mirrors).length).toBeGreaterThan(0);
    expect(container).toHaveTextContent("Antonio Lupi");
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
    expect(entries.find((entry) => entry.id === "radiators")?.image?.alt).toBe("Tubes Terre vertical radiator in a terracotta shade, on a sand-coloured wall");
  });

  it("credits the photograph in English on the empty category page", async () => {
    await renderEmpty("radiators", "en");
    expect(screen.getByText(/Photograph:/)).toHaveTextContent("Photograph: Tubes, Terre · Source");
    expect(screen.getByRole("link", { name: "Source" })).toHaveAttribute("href", "https://www.tubesradiatori.com/en/products/terre/");
  });
});
