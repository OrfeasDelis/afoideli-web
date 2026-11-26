// Step 1.7: static imports of the vendored files, as the Logo port makes them (components/ui/vendored-assets.d.ts),
// give next/image's StaticImageData under Vitest as they do in Next.js: typed exactly, with the address Next.js serves
// them under and the intrinsic size it measures. No colour or font literal appears here: npm run verify scans this
// file too.
import { join } from "node:path";
import type { StaticImageData } from "next/image";
import { describe, expect, expectTypeOf, it } from "vitest";
import enPaper from "@/design-system/vendor/assets/Logos/afoideli-logo-en-paper.svg";
import grInk from "@/design-system/vendor/assets/Logos/afoideli-logo-gr-ink.svg";
import { VENDOR_DIR } from "../../scripts/ds-sync.ts";
import { measureImage } from "./image-size.ts";
import { staticImageData, STATIC_MEDIA_PATH } from "./static-images.ts";

describe("a static import of a vendored SVG", () => {
  it("is typed as next/image's StaticImageData, not as Next.js's any for *.svg", () => {
    expectTypeOf(grInk).toEqualTypeOf<StaticImageData>();
    expectTypeOf(enPaper).toEqualTypeOf<StaticImageData>();
  });

  it("gives the file's address under /_next/static/media/ and the size its svg element states", () => {
    expect(grInk).toEqual({ src: `${STATIC_MEDIA_PATH}afoideli-logo-gr-ink.svg`, width: 919, height: 227 });
    expect(enPaper).toEqual({ src: `${STATIC_MEDIA_PATH}afoideli-logo-en-paper.svg`, width: 874, height: 227 });
  });
});

describe("staticImageData", () => {
  it("measures a raster file as Next.js does", () => {
    const file = join(VENDOR_DIR, "assets", "Proof", "pv-orval-living.webp");
    expect(staticImageData(file)).toEqual({ src: `${STATIC_MEDIA_PATH}pv-orval-living.webp`, width: 1091, height: 1327 });
  });

  it("refuses a file without an intrinsic size", () => {
    expect(() => measureImage(join(VENDOR_DIR, "assets", "Icons", "README.md"))).toThrow();
  });
});
