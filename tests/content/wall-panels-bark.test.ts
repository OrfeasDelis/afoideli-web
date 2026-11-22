// Round 17, wave 6: Bark's seven pictures are full-bleed renders of bark (1121×1400, the relief to every edge, no ground
// and no edge of a piece), so they are context pictures and cover their cards' square frame, as a material photograph
// does, instead of standing small and inset on the stone. Every other 4Design pattern stays an isolated drawing.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { readdirSync, readFileSync } from "node:fs";

const products = readdirSync("content/products")
  .filter((name) => name.startsWith("4design-"))
  .map((name) => JSON.parse(readFileSync(`content/products/${name}`, "utf8")) as { slug: string; collection: string; imageMode: string });

describe("Bark's renders fill their cards", () => {
  it("marks Bark's seven patterns context, and keeps every other pattern isolated", () => {
    const bark = products.filter((product) => product.collection === "4design-bark");
    expect(bark.map((product) => product.slug).sort()).toEqual(["ash", "baobab", "black-cherry", "cedar", "oak", "spruce", "wild-oak"].map((name) => `4design-bark-${name}`));
    expect(bark.every((product) => product.imageMode === "context")).toBe(true);
    expect(products.filter((product) => product.collection !== "4design-bark").every((product) => product.imageMode === "isolated")).toBe(true);
  });

  it.each(["el", "en"] as const)("gives Bark's cards the context mode on the %s page", async (locale) => {
    const view = await getCollection(locale, "4design-bark");
    expect(view?.products.items.map((card) => card.imageMode)).toEqual(Array(7).fill("context"));
  });
});
