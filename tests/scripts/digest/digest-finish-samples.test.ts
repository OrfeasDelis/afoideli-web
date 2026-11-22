// Round 17, wave 6 (w5-layouts-fittings.md 6.1; Inda Testadura): a product finish tied to its own picture that is a sample of
// its material (Inda's 512×512 squares) takes that picture as its swatch as well, when the sidecar says that the finishes'
// pictures are samples (products.finishSamples). The fittings cells then show the finishes as dots with their samples, and
// the finish keeps its picture's place in the gallery for the product's page. Each such picture must be one collected.json
// marks as a swatch. A sidecar that does not say so keeps every finish as before. Every value here is invented.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";

/** The mixer's chrome finish shown by a square sample of its own, which collected.json marks as a swatch. */
const COLLECTED = edited(FAMILY_COLLECTED, (c) => {
  Object.assign(c.products[0]!, {
    images: [...c.products[0]!.images, { file: "images/rv100-chrome.jpg", url: null, pageUrl: null, kind: "swatch", caption: null, width: 512, height: 512 }],
  });
});

const tie = (image: string) => ({ finish: "Chrome", image, proof: "The finish tile prints «Chrome» under this picture." });

const sidecar = (finishSamples: boolean | undefined, image = "images/rv100-chrome.jpg") =>
  edited(FAMILY_SIDECAR, (s) =>
    Object.assign(s, {
      products: { ...s.products, ...(finishSamples === undefined ? {} : { finishSamples }), items: { "RV 100": { finishImages: [tie(image)] } } },
    }),
  );

const mixer = (site: unknown) => digestCollection(input(COLLECTED, site, FAMILY_BRAND_SIDECAR, FOLDER)).products[0];

describe("a finish whose own picture is a sample of its material", () => {
  it("takes the sample as its swatch, and keeps its picture's place in the gallery", () => {
    const product = mixer(sidecar(true));
    expect(product?.finishes).toEqual([
      { id: "chrome", name: "Chrome", swatch: "/media/tap-test/tap-test-rivo-rv-100/rv100-chrome.webp", status: "documented", note: { el: "RV 100 CR", en: "RV 100 CR" }, image: 1 },
    ]);
    expect(product?.gallery[1]?.src).toBe("/media/tap-test/tap-test-rivo-rv-100/rv100-chrome.webp");
    expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("keeps the collection's swatch where the sidecar does not say the pictures are samples", () => {
    for (const site of [sidecar(undefined), sidecar(false)]) {
      expect(mixer(site)?.finishes[0]).toMatchObject({ swatch: "/media/tap-test/rivo/swatch-chrome.webp", image: 1 });
    }
  });

  it("refuses a sample collected.json does not mark as a swatch", () => {
    expect(() => mixer(sidecar(true, "images/rv100.jpg"))).toThrow(
      /site\.json: products\.items\["RV 100"\]\.finishImages\[0\]\.image: "images\/rv100\.jpg" is not a swatch in collected\.json \(its kind is "product"\)/u,
    );
  });
});
