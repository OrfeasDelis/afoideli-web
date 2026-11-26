// getCategoryPhotograph (lib/content/api.ts): a category that holds records stands for itself with its own first
// photograph, so that Home shows no photograph whose rights are not recorded as cleared and no product the site does
// not carry. It is the card photograph of the category's first collection whose card has a file and rights recorded as
// cleared, else that of its first such product, in the listings' order (the record's order, then its name, then its
// id) read in Greek, so that both languages show the same record. A photograph whose rights are not cleared is never
// chosen, so a new record cannot put one on Home; a record the stage does not serve is not read.
import { describe, expect, it } from "vitest";
import { createContentApi } from "@/lib/content/api";
import { createMemorySource } from "@/lib/content/sources/memory";
import { contentFiles, memoryPublicFiles, setIn } from "./fixtures";
import type { Files } from "./fixtures";

const CLEARED = "the owner's statement of 2026-11-20";

/** A card photograph with a file, its rights as given. */
function card(src: string, rights: "cleared" | "review" | "none") {
  return {
    src,
    width: 1200,
    height: 1500,
    alt: { el: `Ελληνικά: ${src}`, en: `English: ${src}` },
    rights,
    ...(rights === "cleared" ? { rightsSource: CLEARED } : {}),
  };
}

/** The fixtures with a second tile collection, and both collections' and the product's cards as given. */
function files(cards: { readonly a1?: ReturnType<typeof card>; readonly b1?: ReturnType<typeof card>; readonly product?: ReturnType<typeof card> }, mode: "review" | "production" = "review"): Files {
  let set = contentFiles(mode);
  set = setIn(set, "collections/brand-b-collection-1.json", ["category"], "tiles");
  if (cards.a1 !== undefined) set = setIn(set, "collections/brand-a-collection-1.json", ["media", "card"], cards.a1);
  if (cards.b1 !== undefined) set = setIn(set, "collections/brand-b-collection-1.json", ["media", "card"], cards.b1);
  if (cards.product !== undefined) set = setIn(set, "products/brand-a-product-1.json", ["media", "card"], cards.product);
  return set;
}

/** The files the cards name, as public/ would hold them. */
const PUBLIC = memoryPublicFiles(Object.fromEntries(["a1", "b1", "p", "review"].map((name) => [`/media/${name}.webp`, { size: 1, width: 1200, height: 1500 }])));

const api = (set: Files, stage: "review" | "production" = "review") => createContentApi(createMemorySource(set, { stage, publicFiles: PUBLIC }), { stage });

describe("getCategoryPhotograph", () => {
  it("gives the card photograph of the category's first collection in the listings' order, in the page's language", async () => {
    const set = files({ a1: card("/media/a1.webp", "cleared"), b1: card("/media/b1.webp", "cleared") });
    const greek = await api(set).getCategoryPhotograph("el", "tiles");
    expect(greek).toMatchObject({ src: "/media/a1.webp", width: 1200, height: 1500, alt: "Ελληνικά: /media/a1.webp" });
    expect(await api(set).getCategoryPhotograph("en", "tiles")).toMatchObject({ src: "/media/a1.webp", alt: "English: /media/a1.webp" });
  });

  it("follows the records' own listing order before their names, so the owner can choose the photograph", async () => {
    const set = setIn(files({ a1: card("/media/a1.webp", "cleared"), b1: card("/media/b1.webp", "cleared") }), "collections/brand-b-collection-1.json", ["order"], 1);
    expect((await api(set).getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/b1.webp");
  });

  it("passes over a collection whose card has no file or rights that are not cleared", async () => {
    expect((await api(files({ a1: card("/media/a1.webp", "review"), b1: card("/media/b1.webp", "cleared") })).getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/b1.webp");
    expect((await api(files({ a1: card("/media/a1.webp", "none"), b1: card("/media/b1.webp", "cleared") })).getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/b1.webp");
    const noFile = { ...card("/media/a1.webp", "cleared"), src: null, width: null, height: null };
    expect((await api(files({ a1: noFile as never, b1: card("/media/b1.webp", "cleared") })).getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/b1.webp");
  });

  it("falls back to the first product's card photograph, and to none, never to a photograph under review", async () => {
    const review = card("/media/review.webp", "review");
    expect((await api(files({ a1: review, b1: review, product: card("/media/p.webp", "cleared") })).getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/p.webp");
    expect(await api(files({ a1: review, b1: review, product: review })).getCategoryPhotograph("el", "tiles")).toBeNull();
    expect(await api(files({ a1: card("/media/a1.webp", "cleared") })).getCategoryPhotograph("el", "kitchens")).toBeNull();
  });

  it("reads only the records the stage serves", async () => {
    // Collection B1 comes first by its order, but the production stage hides it with its brand, its product and the story
    // that names them (as api.test.ts's production set does).
    let set = setIn(files({ a1: card("/media/a1.webp", "cleared"), b1: card("/media/b1.webp", "cleared") }, "production"), "collections/brand-b-collection-1.json", ["order"], 1);
    for (const file of ["brands/brand-b.json", "collections/brand-b-collection-1.json", "products/brand-b-product-1.json", "moodboard/story-2.json"]) set = setIn(set, file, ["status"], "review");
    set = setIn(set, "pages/home.json", ["collections", "items"], ["brand-a-collection-1"]);
    expect((await api(set, "production").getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/a1.webp");
    expect((await api(set, "review").getCategoryPhotograph("el", "tiles"))?.src).toBe("/media/b1.webp");
  });
});
