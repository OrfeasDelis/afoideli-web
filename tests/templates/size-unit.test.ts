// components/ui/RangeExplorer/size-unit.ts: the size list adds «cm» only to a size that prints no unit of its own:
// never «60x120 cm cm».
import { describe, expect, it } from "vitest";
import { headingUnit, sizeWithUnit } from "@/components/ui/RangeExplorer/size-unit";

describe("sizeWithUnit", () => {
  it("adds cm to a bare size", () => {
    expect(sizeWithUnit("60x120")).toBe("60x120\u00a0cm");
    expect(sizeWithUnit("120×280")).toBe("120×280\u00a0cm");
    expect(sizeWithUnit("7,4x15")).toBe("7,4x15\u00a0cm");
  });

  it("leaves a size that carries its own unit as printed", () => {
    expect(sizeWithUnit("60x120 cm")).toBe("60x120 cm");
    expect(sizeWithUnit("5x30 cm - 2”x12”")).toBe("5x30 cm - 2”x12”");
    expect(sizeWithUnit("15x15cm")).toBe("15x15cm");
    expect(sizeWithUnit("600x1200 mm")).toBe("600x1200 mm");
    expect(sizeWithUnit("6\"x6\"")).toBe("6\"x6\"");
  });
});

// The size column's heading names centimetres only when no row prints its size in another metric unit:
// Impregnati prints its formats in millimetres («width 190 mm. – length 1.900 mm**»), so «Μέγεθος (cm)» would misstate
// them. A size printed in centimetres beside inches (Kore, Pierre Vive, DIN) keeps «(cm)».
describe("headingUnit", () => {
  it("is cm for bare sizes and for sizes in cm, with or without inches", () => {
    expect(headingUnit(["60x120", "120×280"])).toBe("cm");
    expect(headingUnit(["60x120 cm", "5x30 cm - 2”x12”"])).toBe("cm");
    expect(headingUnit(["120x280 - 48”x112”", "15·15 cm (6”·6”)", "33·33·10 cm (13’’·13’’·4’’)"])).toBe("cm");
    expect(headingUnit([])).toBe("cm");
  });

  it("is none when a row prints millimetres or metres", () => {
    expect(headingUnit(["DOGHE TOSCANE 190: width 190 mm. – length 1.900 mm**", "60x120"])).toBeNull();
    expect(headingUnit(["600x1200 mm"])).toBeNull();
    expect(headingUnit(["1,20 x 2,80 m"])).toBeNull();
  });
});
