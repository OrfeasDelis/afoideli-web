// The size list adds «cm» only to a size that prints no unit of its own: never «60x120 cm cm».
import { describe, expect, it } from "vitest";
import { sizeWithUnit } from "@/components/ds/RangeExplorer/size-unit";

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
