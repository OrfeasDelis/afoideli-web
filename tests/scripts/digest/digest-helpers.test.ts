// The digest's small helpers, in its own folder since the old importer (scripts/import-scraped.ts) that first held them
// was deleted (round 17, wave 8, RD-04): slugs, a collection's short name, a lowered first letter, a picture fitted inside
// a box, and the non-breaking space between a figure and its unit. Their behaviour is the one the records were written
// with, so a redigest writes the same records.
import { describe, expect, it } from "vitest";
import { fitInside } from "../../../scripts/lib/digest/measure.ts";
import { collectionShort, lowerFirst, slugify } from "../../../scripts/lib/digest/names.ts";
import { nbsp } from "../../../scripts/lib/digest/text.ts";

const NBSP = " ";

describe("the digest's helpers", () => {
  it("makes a slug of letters and digits in hyphen groups", () => {
    expect(slugify("ARCH S6P15_3")).toBe("arch-s6p15-3");
    expect(slugify("  Matte White / Chrome  ")).toBe("matte-white-chrome");
    expect(slugify("5002E010B+4400M111A")).toBe("5002e010b-4400m111a");
  });

  it("gives a collection's short name: its slug without the brand's prefix", () => {
    expect(collectionShort("fantini", "fantini-nostromo")).toBe("nostromo");
    expect(collectionShort("4design", "4design-arch")).toBe("arch");
    expect(collectionShort("kronos", "other-name")).toBe("other-name");
  });

  it("lowers the first letter only", () => {
    expect(lowerFirst("Μπαταρία νιπτήρα")).toBe("μπαταρία νιπτήρα");
    expect(lowerFirst("Washbasin mixer")).toBe("washbasin mixer");
  });

  it("scales a picture to fit its longest side, never enlarging it", () => {
    expect(fitInside(3840, 3840, 1200)).toEqual({ width: 1200, height: 1200 });
    expect(fitInside(1417, 1417, 1200)).toEqual({ width: 1200, height: 1200 });
    expect(fitInside(800, 600, 1200)).toEqual({ width: 800, height: 600 });
    expect(fitInside(2000, 1000, 1200)).toEqual({ width: 1200, height: 600 });
    expect(fitInside(2048, 1365, 1600)).toEqual({ width: 1600, height: 1066 });
  });

  it("puts a non-breaking space between a figure and its unit, and only there", () => {
    expect(nbsp("11,5 cm")).toBe(`11,5${NBSP}cm`);
    expect(nbsp("5 l/min at 3 bar")).toBe(`5${NBSP}l/min at 3${NBSP}bar`);
    expect(nbsp("Single-hole")).toBe("Single-hole");
    expect(nbsp("solid 12mm")).toBe("solid 12mm");
  });
});
