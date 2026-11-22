// BR-03 (wave 8; the owner's answer: «word forms»): a Greek visitor types the singular, the plural, the genitive; the
// records write one of them. A word of the query is matched by its stem, the part every form of it shares: the ending is
// taken off, and the rest found anywhere in a result's words, as the search finds every word. Endings come off only where
// at least three letters stay, so a short word is matched whole; the ι of -ια, -ιο, -ιου stays, so that «χρώμιο» (chrome)
// is not read as «χρώμα» (colour). English plurals lose their s. A code is never cut.
import { describe, expect, it } from "vitest";
import { wordStem } from "@/lib/search/forms";

describe("a word's stem", () => {
  it.each([
    ["κουζινα", "κουζιν"],
    ["κουζινεσ", "κουζιν"],
    ["βρυση", "βρυσ"],
    ["βρυσεσ", "βρυσ"],
    ["καθρεφτησ", "καθρεφτ"],
    ["καθρεφτεσ", "καθρεφτ"],
    ["επιπλο", "επιπλ"],
    ["επιπλα", "επιπλ"],
    ["επιπλων", "επιπλ"],
    ["μπανιο", "μπανι"],
    ["μπανιου", "μπανι"],
    ["πλακακι", "πλακακ"],
    ["πλακακια", "πλακακι"],
    ["πλακακιων", "πλακακι"],
    ["νιπτηρασ", "νιπτηρ"],
    ["νιπτηρεσ", "νιπτηρ"],
    ["μπαταρια", "μπαταρι"],
    ["μπαταριεσ", "μπαταρι"],
    ["χρωμιο", "χρωμι"],
    ["χρωμιου", "χρωμι"],
    ["λευκοσ", "λευκ"],
    ["λευκη", "λευκ"],
    ["χρωματα", "χρωμ"],
    ["σωματοσ", "σωμ"],
    ["επενδυσεισ", "επενδυσ"],
    ["ξυλο", "ξυλ"],
  ])("of «%s» is «%s»", (word, stem) => {
    expect(wordStem(word)).toBe(stem);
  });

  it("keeps a short word whole, and a word whose ending would leave fewer than three letters", () => {
    expect(wordStem("σετ")).toBe("σετ");
    expect(wordStem("ντουσ")).toBe("ντουσ");
    expect(wordStem("και")).toBe("και");
  });

  it("takes the plural s off an English word, never from -ss, -us or -is, and -ies whole", () => {
    expect(wordStem("taps")).toBe("tap");
    expect(wordStem("mirrors")).toBe("mirror");
    expect(wordStem("tiles")).toBe("tile");
    expect(wordStem("accessories")).toBe("accessor");
    expect(wordStem("series")).toBe("serie");
    expect(wordStem("glass")).toBe("glass");
    expect(wordStem("cactus")).toBe("cactus");
    expect(wordStem("axis")).toBe("axis");
    expect(wordStem("bus")).toBe("bus");
  });

  it("leaves a word of mixed letters or with figures alone: that is a code", () => {
    expect(wordStem("zox5515")).toBe("zox5515");
    expect(wordStem("100ε")).toBe("100ε");
    expect(wordStem("60x120")).toBe("60x120");
  });
});
