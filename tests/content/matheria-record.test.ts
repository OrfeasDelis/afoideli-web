// Euval Matheria after the owner's answers (round 17, wave 6): a natural material opens on its name, and Euval prints no
// opening photograph, so the record has no hero. Its one photograph, the 83.10 KOREN colour page's still life, stays the
// collection's card: it stands in the page's collection section and on its listing card, captioned with its colour as
// Euval prints it.
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { tilePhotos } from "@/components/floor-bath/collection/tile/model";
import { getCollection, listCollections } from "@/lib/content";

const SLUG = "euval-matheria";
const STILL = "/media/euval/matheria/83-10-koren-still.webp";
const record = JSON.parse(readFileSync(`content/collections/${SLUG}.json`, "utf8")) as {
  readonly media: Readonly<Record<string, { readonly src: string | null; readonly caption?: { readonly el: string; readonly en: string } }>>;
};

describe("Matheria's record", () => {
  it("has no hero, and its card is the KOREN still, captioned with its colour", () => {
    expect(Object.keys(record.media)).toEqual(["card"]);
    expect(record.media.card).toMatchObject({ src: STILL, caption: { el: "83.10 KOREN", en: "83.10 KOREN" } });
  });

  it.each(["el", "en"] as const)("opens on its name and stands the captioned still in its collection section (%s)", async (locale) => {
    const view = await getCollection(locale, SLUG);
    expect(view?.media.hero).toBeNull();
    const photos = tilePhotos(view!, false);

    expect(photos.opener).toBeNull();
    expect(photos.about.map((image) => [image.src, image.caption])).toEqual([[STILL, "83.10 KOREN"]]);
  });

  it.each(["el", "en"] as const)("keeps the still on its listing card (%s)", async (locale) => {
    const cards = (await listCollections(locale, { category: "natural-materials" })).items;

    expect(cards.find((card) => card.id === SLUG)?.image?.src).toBe(STILL);
  });
});
