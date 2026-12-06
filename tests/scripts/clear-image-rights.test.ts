// Image rights (scripts/lib/rights.ts): the owner states that every maker has given permission for its photographs and
// logos. Each image with a file in a brand, collection or product record moves from review to cleared, naming that
// statement; an empty frame, an image already decided and every other value stay as they are. No record changes status:
// publishing stays the owner's decision.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { clearImageRights, OWNER_CATEGORY_PHOTOS_STATEMENT, OWNER_DRAWINGS_STATEMENT, OWNER_RIGHTS_CONFIRMATION, OWNER_RIGHTS_CONFIRMATION_2026_11_28, OWNER_RIGHTS_CONFIRMATION_2026_11_29, OWNER_RIGHTS_CONFIRMATION_2026_12_06, OWNER_RIGHTS_STATEMENT, photoRights } from "../../scripts/lib/rights.ts";

const image = (src: string | null, rights = "review") => ({ src, width: src === null ? null : 800, height: src === null ? null : 600, alt: { el: "α", en: "a" }, rights });

describe("clearImageRights", () => {
  it("clears every image with a file under review, at any depth, naming the owner's statement, and leaves the rest", () => {
    const record = {
      status: "review",
      media: { card: image("/media/x/a.webp"), hero: image(null) },
      gallery: [image("/media/x/b.webp"), image("/media/x/c.webp", "none")],
      finishes: [{ id: "f", swatch: "/media/x/s.webp" }],
    };
    const cleared = clearImageRights(record, OWNER_RIGHTS_STATEMENT);

    expect(cleared).toEqual({
      status: "review",
      media: { card: { ...image("/media/x/a.webp"), rights: "cleared", rightsSource: OWNER_RIGHTS_STATEMENT }, hero: image(null) },
      gallery: [{ ...image("/media/x/b.webp"), rights: "cleared", rightsSource: OWNER_RIGHTS_STATEMENT }, image("/media/x/c.webp", "none")],
      finishes: [{ id: "f", swatch: "/media/x/s.webp" }],
    });
    expect(record.media.card.rights).toBe("review");
  });

  it("names the owner's statement, its date and the review's ids", () => {
    expect(OWNER_RIGHTS_STATEMENT).toMatch(/2026-11-20/);
    expect(OWNER_RIGHTS_STATEMENT).toMatch(/D-02/);
    expect(OWNER_RIGHTS_STATEMENT).toMatch(/I-01/);
  });

  it("states the owner's dated confirmation that his statement covers the three makers collected after it", () => {
    expect(OWNER_RIGHTS_CONFIRMATION).toMatch(/2026-11-21/);
    expect(OWNER_RIGHTS_CONFIRMATION).toMatch(/2026-11-20/);
    for (const maker of ["Zebis", "Opificio Ceramico", "4Design"]) expect(OWNER_RIGHTS_CONFIRMATION).toContain(maker);
    expect(OWNER_RIGHTS_CONFIRMATION).toContain("photographs and logos");
  });

  it("states the owner's dated confirmation that his statement covers the two makers new to the site on 2026-11-28, his answer in his words", () => {
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_28).toMatch(/2026-11-28/);
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_28).toMatch(/2026-11-20/);
    for (const maker of ["Ceramica Sant'Agostino", "Provenza (Emilceramica)"]) expect(OWNER_RIGHTS_CONFIRMATION_2026_11_28).toContain(maker);
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_28).toContain("he answered «Yes, both»");
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_28).toContain("photographs and logos");
  });

  it("states the owner's dated confirmation that his statement covers the maker new to the site on 2026-11-29, his answer in his words", () => {
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_29).toMatch(/2026-11-29/);
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_29).toMatch(/2026-11-20/);
    for (const maker of ["Fima"]) expect(OWNER_RIGHTS_CONFIRMATION_2026_11_29).toContain(maker);
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_29).toContain("he answered «Yes»");
    expect(OWNER_RIGHTS_CONFIRMATION_2026_11_29).toContain("photographs and logos");
  });

  it("states the owner's dated confirmation that his statement covers the maker new to the site on 2026-12-06, his answer in his words", () => {
    expect(OWNER_RIGHTS_CONFIRMATION_2026_12_06).toMatch(/2026-12-06/);
    expect(OWNER_RIGHTS_CONFIRMATION_2026_12_06).toMatch(/2026-11-20/);
    for (const maker of ["WOW Design"]) expect(OWNER_RIGHTS_CONFIRMATION_2026_12_06).toContain(maker);
    expect(OWNER_RIGHTS_CONFIRMATION_2026_12_06).toContain("asked «Publish WOW's photos?», he answered «Yes, publish them»");
    expect(OWNER_RIGHTS_CONFIRMATION_2026_12_06).toContain("photographs and logos");
  });

  it("states the owner's answer, with its date and the statement's, that his statement covers the drawings cut from the makers' data sheets", () => {
    expect(OWNER_DRAWINGS_STATEMENT).toMatch(/2026-11-20/);
    expect(OWNER_DRAWINGS_STATEMENT).toMatch(/2026-11-22/);
    expect(OWNER_DRAWINGS_STATEMENT).toContain("drawings cut from the makers' data sheets");
    expect(OWNER_DRAWINGS_STATEMENT).toContain("photographs and logos");
  });

  it("states the owner's dated answer for the category photographs from the brands' sites, in his words", () => {
    expect(OWNER_CATEGORY_PHOTOS_STATEMENT).toMatch(/2026-11-23/);
    expect(OWNER_CATEGORY_PHOTOS_STATEMENT).toContain("round 12 category photographs");
    expect(OWNER_CATEGORY_PHOTOS_STATEMENT).toContain("«Clear them on my statement that the brands permit it, as for the makers' photographs»");
  });
});

describe("photoRights", () => {
  // What scripts/fetch-category-photos.ts writes for a pick into components/pages/category-credits.json: cleared, naming
  // the source right after the rights as a record's image names it, for a pick the owner cleared; under review, with no
  // source, for any other.
  it("records a pick the owner cleared as cleared, its source right after the rights", () => {
    const rights = photoRights(OWNER_CATEGORY_PHOTOS_STATEMENT);
    expect(rights).toEqual({ rights: "cleared", rightsSource: OWNER_CATEGORY_PHOTOS_STATEMENT });
    expect(Object.keys(rights)).toEqual(["rights", "rightsSource"]);
  });

  it("records a pick no one cleared as under review, naming no source", () => {
    expect(photoRights(undefined)).toEqual({ rights: "review" });
  });
});

/**
 * The makers the owner was asked about after his statement, by the day he confirmed that it covers them: their brand
 * files name that confirmation (OWNER_RIGHTS_CONFIRMATION, OWNER_RIGHTS_CONFIRMATION_2026_11_28,
 * OWNER_RIGHTS_CONFIRMATION_2026_11_29, OWNER_RIGHTS_CONFIRMATION_2026_12_06), and every other brand file names the
 * statement itself. No maker's rights await his word.
 */
const CONFIRMED_ON_2026_11_21 = ["4DESIGN", "OPIFICIO-CERAMICO", "ZEBIS"];
const CONFIRMED_ON_2026_11_28 = ["CERAMICA-SANT-AGOSTINO", "PROVENZA"];
const CONFIRMED_ON_2026_11_29 = ["FIMA"];
const CONFIRMED_ON_2026_12_06 = ["WOW"];

/** The source a brand folder's brand file names: the owner's confirmation for a maker he confirmed, else his statement. */
const statedFor = (brand: string): string =>
  CONFIRMED_ON_2026_11_21.includes(brand) ? OWNER_RIGHTS_CONFIRMATION : CONFIRMED_ON_2026_11_28.includes(brand) ? OWNER_RIGHTS_CONFIRMATION_2026_11_28 : CONFIRMED_ON_2026_11_29.includes(brand) ? OWNER_RIGHTS_CONFIRMATION_2026_11_29 : CONFIRMED_ON_2026_12_06.includes(brand) ? OWNER_RIGHTS_CONFIRMATION_2026_12_06 : OWNER_RIGHTS_STATEMENT;

describe("the brand files", () => {
  it("each state the makers' permission in the owner's words, so a digest writes its pictures cleared: the statement, or for the makers he confirmed it covers since, his confirmation", async () => {
    const { readdirSync, readFileSync, existsSync } = await import("node:fs");
    const brands = readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`));
    expect(brands.length).toBeGreaterThan(5);
    for (const brand of brands) {
      const file = JSON.parse(readFileSync(`scraping/${brand}/brand.json`, "utf8")) as { rights?: { source: string } };
      expect([OWNER_RIGHTS_STATEMENT, OWNER_RIGHTS_CONFIRMATION, OWNER_RIGHTS_CONFIRMATION_2026_11_28, OWNER_RIGHTS_CONFIRMATION_2026_11_29, OWNER_RIGHTS_CONFIRMATION_2026_12_06], brand).toContain(file.rights?.source);
      expect(file.rights?.source, brand).toBe(statedFor(brand));
    }
    for (const brand of [...CONFIRMED_ON_2026_11_21, ...CONFIRMED_ON_2026_11_28, ...CONFIRMED_ON_2026_11_29, ...CONFIRMED_ON_2026_12_06]) expect(brands, brand).toContain(brand);
  });

  // Zucchetti's brand file is new with Veloce, but the maker is not: its records (Octo X and its products) were on the
  // site when the owner made his statement, and their pictures were cleared on it.
  it("name the statement itself for Zucchetti, whose records were on the site when the owner made it", () => {
    const file = JSON.parse(readFileSync("scraping/ZUCCHETTI/brand.json", "utf8")) as { rights?: { source: string } };
    expect(file.rights?.source).toBe(OWNER_RIGHTS_STATEMENT);
  });

  // The owner extended his statement to the drawings cut from the makers' data sheets. The brand file of a maker whose
  // records show such a drawing states it, and no other does.
  it("state the owner's answer on drawings cut from data sheets where a record shows such a drawing, and nowhere else", () => {
    const shown = sheetDrawingsShown();
    for (const brand of SHOW_SHEET_DRAWINGS) expect([...shown.keys()], brand).toContain(brand);
    for (const brand of readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`))) {
      const file = JSON.parse(readFileSync(`scraping/${brand}/brand.json`, "utf8")) as { rights?: { drawings?: string } };
      expect(file.rights?.drawings, brand).toBe(shown.has(brand) ? OWNER_DRAWINGS_STATEMENT : undefined);
    }
  });

  it("keep no sentence saying a file has no rights line, once it has one", async () => {
    const { readdirSync, readFileSync, existsSync } = await import("node:fs");
    for (const brand of readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`))) {
      const file = JSON.parse(readFileSync(`scraping/${brand}/brand.json`, "utf8")) as { rights?: unknown; unknown?: string[] };
      if (file.rights !== undefined) expect((file.unknown ?? []).filter((line) => /no rights line/u.test(line)), brand).toEqual([]);
    }
  });
});

/**
 * Makers whose records show a drawing cut from one of their data sheets (Treemme: Aurelia's twelve products); a later
 * one is found by the records.
 */
const SHOW_SHEET_DRAWINGS = ["TREEMME"];

type Json = null | boolean | number | string | readonly Json[] | { readonly [key: string]: Json };

/** Every picture of the records (brands, collections, products) with a file: its address and its rights' source. */
function recordPictures(): readonly { readonly src: string; readonly rightsSource: string | undefined }[] {
  const pictures: { src: string; rightsSource: string | undefined }[] = [];
  const walk = (node: Json): void => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (node === null || typeof node !== "object") return;
    const object = node as { readonly [key: string]: Json };
    if ("src" in object && "rights" in object && typeof object.src === "string") pictures.push({ src: object.src, rightsSource: typeof object.rightsSource === "string" ? object.rightsSource : undefined });
    Object.values(object).forEach(walk);
  };
  for (const folder of ["brands", "collections", "products"]) {
    for (const name of readdirSync(`content/${folder}`).filter((file) => file.endsWith(".json"))) walk(JSON.parse(readFileSync(`content/${folder}/${name}`, "utf8")) as Json);
  }
  return pictures;
}

/** What each brand file states as its pictures' source, by the brand's slug: undefined where it states none. */
function statedByBrand(): ReadonlyMap<string, string | undefined> {
  const files = readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`));
  return new Map(files.map((name) => JSON.parse(readFileSync(`scraping/${name}/brand.json`, "utf8")) as { slug: string; rights?: { source: string } }).map((file) => [file.slug, file.rights?.source]));
}

/** A collected picture's file name as the digest names its copy: lower case, hyphens, .webp (scripts/lib/digest/context.ts). */
const mediaName = (file: string): string => `${(file.split("/").pop() ?? file).replace(/\.[^.]+$/u, "").toLowerCase().replace(/[^a-z0-9]+/gu, "-").replace(/^-+|-+$/gu, "")}.webp`;

/**
 * The drawings cut from a maker's data sheets that its records show, by brand folder: the pictures of kind «drawing» read
 * from a PDF (a collected document, or the maker's own PDF), whose copy a record shows.
 */
function sheetDrawingsShown(): ReadonlyMap<string, readonly string[]> {
  const shown = new Set(recordPictures().map((picture) => picture.src));
  const found = new Map<string, string[]>();
  for (const brand of readdirSync("scraping").filter((name) => existsSync(`scraping/${name}/brand.json`))) {
    const slug = (JSON.parse(readFileSync(`scraping/${brand}/brand.json`, "utf8")) as { slug: string }).slug;
    for (const collection of readdirSync(`scraping/${brand}`).filter((name) => existsSync(`scraping/${brand}/${name}/data/collected.json`))) {
      const collected = JSON.parse(readFileSync(`scraping/${brand}/${collection}/data/collected.json`, "utf8")) as {
        collection: { images?: readonly CollectedPicture[] };
        products?: readonly { images?: readonly CollectedPicture[] }[];
      };
      const pictures = [...(collected.collection.images ?? []), ...(collected.products ?? []).flatMap((product) => product.images ?? [])];
      for (const picture of pictures.filter(isSheetDrawing)) {
        const copies = [...shown].filter((src) => src.startsWith(`/media/${slug}/`) && src.endsWith(`/${mediaName(picture.file)}`));
        if (copies.length > 0) found.set(brand, [...(found.get(brand) ?? []), ...copies]);
      }
    }
  }
  return found;
}

interface CollectedPicture {
  readonly file: string;
  readonly kind?: string | null;
  readonly url?: string | null;
  readonly sourceUrl?: string | null;
}

const isSheetDrawing = (picture: CollectedPicture): boolean => picture.kind === "drawing" && [picture.url, picture.sourceUrl].some((address) => /\.pdf(?:[#?].*)?$/iu.test(address ?? ""));

describe("the pictures the owner's answer on drawings clears", () => {
  // The drawings are those the records show, read from the records and the collected data, so that a new collection's
  // drawings need no edit here; Aurelia's twelve stand as the rule's own case.
  it("are Aurelia's twelve drawings, each the card and the one picture of its product, and no other picture", () => {
    const named = recordPictures().filter((picture) => picture.rightsSource === OWNER_DRAWINGS_STATEMENT);
    const files = new Set(named.map((picture) => picture.src));
    expect(named).toHaveLength(2 * files.size);
    for (const picture of named) expect(picture.src).toMatch(/^\/media\/[a-z0-9-]+\/[a-z0-9-]+\/drawing-[a-z0-9-]+\.webp$/u);
    expect([...new Set([...sheetDrawingsShown().values()].flat())].sort()).toEqual([...files].sort());
    expect([...files].filter((src) => /^\/media\/treemme\/treemme-aurelia-[a-z0-9-]+\/drawing-[a-z0-9-]+\.webp$/u.test(src))).toHaveLength(12);
  });

  // A picture lies in its brand's folder (/media/<brand>/…, scripts/lib/digest/context.ts) and names what that brand's
  // file states; a maker kept by hand with no brand file was cleared on the statement (scripts/clear-image-rights.ts).
  it("leaves every other picture under the statement or a confirmation, as its brand file states", () => {
    const others = recordPictures().filter((picture) => picture.rightsSource !== undefined && picture.rightsSource !== OWNER_DRAWINGS_STATEMENT);
    expect(others.length).toBeGreaterThan(1000);
    const stated = statedByBrand();
    for (const picture of others) {
      expect([OWNER_RIGHTS_STATEMENT, OWNER_RIGHTS_CONFIRMATION, OWNER_RIGHTS_CONFIRMATION_2026_11_28, OWNER_RIGHTS_CONFIRMATION_2026_11_29, OWNER_RIGHTS_CONFIRMATION_2026_12_06], picture.src).toContain(picture.rightsSource);
      const brand = picture.src.split("/")[2] ?? "";
      expect(picture.rightsSource, picture.src).toBe(stated.has(brand) ? stated.get(brand) : OWNER_RIGHTS_STATEMENT);
    }
  });
});
