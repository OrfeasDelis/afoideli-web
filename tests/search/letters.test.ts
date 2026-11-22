// BR-03 (wave 8; the owner's answer: «look-alike letters» and «the wrong keyboard»). Codes are where the letters trip a
// visitor: Zebis prints SMILE 100Ε with a Greek capital Ε, which a Latin E does not find, and a code typed while the
// keyboard is set to Greek (ZOX5515 comes out ΖΟΧ5515, R97778 as Ρ97778) finds nothing. A code (a word with figures, or of
// Greek and Latin letters at once) is matched by its skeleton, each Greek capital that looks like a Latin one read as that
// one; a word that finds nothing at all is read again as typed on the other layout of the Greek keyboard.
import { describe, expect, it } from "vitest";
import { isCodeLike, otherLayout, skeleton } from "@/lib/search/letters";

describe("codes", () => {
  it("are words with figures, or with Greek and Latin letters together", () => {
    expect(isCodeLike("zox5515")).toBe(true);
    expect(isCodeLike("100e")).toBe(true);
    expect(isCodeLike("60x120")).toBe(true);
    expect(isCodeLike("smileε")).toBe(true);
    expect(isCodeLike("smile")).toBe(false);
    expect(isCodeLike("νιπτηρασ")).toBe(false);
  });

  it("read each Greek letter that looks like a Latin one, and the times sign, as that letter", () => {
    expect(skeleton("ζοχ5515")).toBe("zox5515");
    expect(skeleton("smile 100ε")).toBe("smile 100e");
    expect(skeleton("ρ97778")).toBe("p97778");
    expect(skeleton("60×120")).toBe("60x120");
    expect(skeleton("αβεζηικμνορτυχ")).toBe("abezhikmnoptyx");
    expect(skeleton("γδθλξπσφψω")).toBe("γδθλξπσφψω");
  });
});

describe("the other keyboard layout", () => {
  it("reads Greek letters as the Latin keys they sit on, a code typed in Greek included", () => {
    expect(otherLayout("ζοχ5515")).toBe("zox5515");
    expect(otherLayout("ρ97778")).toBe("r97778");
    expect(otherLayout("ζαφ120")).toBe("zaf120");
    expect(otherLayout("βαψκςαλλ")).toBe("backwall");
  });

  it("reads Latin letters as the Greek ones on their keys, a Greek word typed in Latin included", () => {
    expect(otherLayout("koyzina")).toBe("κουζινα");
    expect(otherLayout("mpataria")).toBe("μπαταρια");
    expect(otherLayout("wc")).toBe("ςψ");
  });

  it("leaves figures, signs and letters of no layout as they are", () => {
    expect(otherLayout("5515-")).toBe("5515-");
    expect(otherLayout("ø300")).toBe("ø300");
  });
});
