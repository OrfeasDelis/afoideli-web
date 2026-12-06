// One file for one picture (scripts/lib/digest/share.ts): a photograph that two records of a collection name, or that
// two collected files hold to the pixel, is written once, and every record names that one file. The shell gives each
// collected file the digest of the picture it holds (tests/scripts/digest/digest-shell.test.ts); here the tests give
// them by hand.
import { describe, expect, it } from "vitest";
import { ProductSchema } from "../../../lib/content/schemas/records.ts";
import { digestCollection } from "../../../scripts/lib/digest/digest.ts";
import { pictureFolders, sharePictures } from "../../../scripts/lib/digest/share.ts";
import { edited, FAMILY_BRAND_SIDECAR, FAMILY_COLLECTED, FAMILY_SIDECAR, input } from "./fixtures.ts";

const FOLDER = "scraping/TAP-TEST/RIVO";
const COLLECTED_FILE = `${FOLDER}/data/collected.json`;
const family = (collected: unknown = FAMILY_COLLECTED, site: unknown = FAMILY_SIDECAR) => digestCollection(input(collected, site, FAMILY_BRAND_SIDECAR, FOLDER));

const picture = (file: string) => ({ file, url: null, pageUrl: null, kind: "product", caption: null, width: 1500, height: 1500 });
/** Each file's bytes named by itself: no two files alike. */
const ownBytes = (files: readonly string[]): Record<string, string> => Object.fromEntries(files.map((file) => [file, `bytes of ${file}`]));

describe("sharePictures", () => {
  it("writes a photograph a product shows with the collection once, in the collection's folder, and the product names that file", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[0] ?? {}, { images: [{ ...picture("images/rivo-scene.jpg"), width: 2000, height: 1000 }] }));
    const digest = family(collected);
    expect(digest.pictures.map((job) => job.to)).toContain("/media/tap-test/tap-test-rivo-rv-100/rivo-scene.webp");

    const shared = sharePictures(digest, ownBytes(digest.pictures.map((job) => job.from)), COLLECTED_FILE);

    expect(shared.pictures.map((job) => job.to)).toEqual(["/media/tap-test/rivo/rivo-scene.webp", "/media/tap-test/rivo/swatch-chrome.webp"]);
    expect(shared.products[0]?.gallery.map((image) => image.src)).toEqual(["/media/tap-test/rivo/rivo-scene.webp"]);
    expect(shared.products[0]?.media.card.src).toBe("/media/tap-test/rivo/rivo-scene.webp");
    expect(shared.collection).toEqual(digest.collection);
    expect(shared.shared).toEqual({ "/media/tap-test/tap-test-rivo-rv-100/rivo-scene.webp": "/media/tap-test/rivo/rivo-scene.webp" });
    for (const product of shared.products) expect(() => ProductSchema.parse(product)).not.toThrow();
  });

  it("writes two files that hold the same bytes for two products once, in the collection's folder, under the first name in path order", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[1] ?? {}, { images: [picture("images/spout.jpg")] }));
    const digest = family(collected);
    const bytes = { ...ownBytes(digest.pictures.map((job) => job.from)), "images/spout.jpg": "bytes of images/rv100.jpg" };

    const shared = sharePictures(digest, bytes, COLLECTED_FILE);

    expect(shared.pictures.map((job) => job.to)).toEqual(["/media/tap-test/rivo/rivo-scene.webp", "/media/tap-test/rivo/spout.webp", "/media/tap-test/rivo/swatch-chrome.webp"]);
    expect(shared.products.map((product) => product.gallery.map((image) => image.src))).toEqual([["/media/tap-test/rivo/spout.webp"], ["/media/tap-test/rivo/spout.webp"]]);
    expect(shared.shared).toEqual({
      "/media/tap-test/tap-test-rivo-rivo-spout/spout.webp": "/media/tap-test/rivo/spout.webp",
      "/media/tap-test/tap-test-rivo-rv-100/rv100.webp": "/media/tap-test/rivo/spout.webp",
    });
  });

  it("keeps two files of one product that hold the same bytes in its own folder, as one file the gallery names twice", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[0] ?? {}, { images: [picture("images/rv100.jpg"), picture("images/rv100-b.jpg")] }));
    const digest = family(collected);
    const bytes = { ...ownBytes(digest.pictures.map((job) => job.from)), "images/rv100-b.jpg": "bytes of images/rv100.jpg" };

    const shared = sharePictures(digest, bytes, COLLECTED_FILE);

    expect(shared.pictures.map((job) => job.to)).toEqual(["/media/tap-test/rivo/rivo-scene.webp", "/media/tap-test/rivo/swatch-chrome.webp", "/media/tap-test/tap-test-rivo-rv-100/rv100-b.webp"]);
    expect(shared.products[0]?.gallery.map((image) => image.src)).toEqual(["/media/tap-test/tap-test-rivo-rv-100/rv100-b.webp", "/media/tap-test/tap-test-rivo-rv-100/rv100-b.webp"]);
    expect(shared.products[0]?.gallery).toHaveLength(digest.products[0]?.gallery.length ?? -1);
  });

  it("leaves a digest whose pictures each hold bytes of their own as it is", () => {
    const digest = family();
    const shared = sharePictures(digest, ownBytes(digest.pictures.map((job) => job.from)), COLLECTED_FILE);
    expect({ ...shared, shared: undefined }).toEqual({ ...digest, shared: undefined });
    expect(shared.shared).toEqual({});
  });

  it("refuses a shared picture whose name the collection's folder gives a different picture, naming both files", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => {
      Object.assign(copy.products[0] ?? {}, { images: [picture("products/rivo-scene.jpg")] });
      Object.assign(copy.products[1] ?? {}, { images: [picture("products/rivo-scene.jpg")] });
    });
    const digest = family(collected);
    expect(() => sharePictures(digest, ownBytes(digest.pictures.map((job) => job.from)), COLLECTED_FILE)).toThrow(
      `${COLLECTED_FILE}: collection.images: /media/tap-test/rivo/rivo-scene.webp would hold both images/rivo-scene.jpg and products/rivo-scene.jpg, which are different pictures; give one of the collected files another name`,
    );
  });

  it("refuses files that hold the same bytes but that collected.json records at different sizes", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[1] ?? {}, { images: [{ ...picture("images/spout.jpg"), width: 1400 }] }));
    const digest = family(collected);
    const bytes = { ...ownBytes(digest.pictures.map((job) => job.from)), "images/spout.jpg": "bytes of images/rv100.jpg" };
    expect(() => sharePictures(digest, bytes, COLLECTED_FILE)).toThrow(
      `${COLLECTED_FILE}: collection.images: images/spout.jpg and images/rv100.jpg hold the same picture, but collected.json records 1400×1500 and 1500×1500 px`,
    );
  });
});

describe("pictureFolders", () => {
  it("names the collection's folder and each product's, so that a rerun clears a product folder whose pictures are now shared", () => {
    const collected = edited(FAMILY_COLLECTED, (copy) => Object.assign(copy.products[0] ?? {}, { images: [{ ...picture("images/rivo-scene.jpg"), width: 2000, height: 1000 }] }));
    const digest = family(collected);
    const shared = sharePictures(digest, ownBytes(digest.pictures.map((job) => job.from)), COLLECTED_FILE);

    expect(pictureFolders(shared)).toEqual(["/media/tap-test/rivo", "/media/tap-test/tap-test-rivo-rivo-spout", "/media/tap-test/tap-test-rivo-rv-100"]);
    expect(shared.pictures.map((job) => job.to).every((path) => pictureFolders(shared).some((folder) => path.startsWith(`${folder}/`)))).toBe(true);
  });
});
