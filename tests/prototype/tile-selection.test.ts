// components/prototype/tile-selection.ts (round 17, wave 4): the band's own states decide. A colour the record leaves
// unknown is named as a question; one it marks unavailable names nothing.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

const { getCollection } = await import("@/lib/content");
const { exactTileSelection } = await import("@/components/prototype/tile-selection");

describe("exactTileSelection", () => {
  it("asks about a colour the record leaves unknown, and names none it marks unavailable", async () => {
    const kore = await getCollection("el", "kronos-kore");
    if (kore === null) throw new Error("no Kore record");
    const marked = { ...kore, colours: kore.colours.map((colour) => (colour.id === "kaolin" ? { ...colour, status: "unknown" as const } : colour.id === "shell" ? { ...colour, status: "unavailable" as const } : colour)) };
    expect(exactTileSelection(marked, { col: "kaolin", sur: "natural" })).toMatchObject({ question: true, detail: ["5x30 cm - 2”x12”", "8 mm", "KO001"] });
    expect(exactTileSelection(marked, { col: "shell", sur: "natural" })).toBeNull();
    expect(exactTileSelection(marked, { col: "desert", sur: "natural" })).toMatchObject({ question: false });
  });

  it("names nothing on a collection whose page shows no range band, though its colours and surfaces exist", async () => {
    const kore = await getCollection("el", "kronos-kore");
    if (kore === null) throw new Error("no Kore record");
    expect(exactTileSelection(kore, { col: "kaolin", sur: "natural" })).not.toBeNull();
    // Without material images the page draws the colours as a list, with no band and no save: no selection exists.
    expect(exactTileSelection({ ...kore, material: {} }, { col: "kaolin", sur: "natural" })).toBeNull();
  });
});
