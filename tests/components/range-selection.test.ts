// components/ui/RangeExplorer/selection.ts: a saved tile selection carries the colour and the surface in its address.
// Its words name the size, thickness and code only where the surface has one size row and that row gives the colour a
// code: with several rows the choice names no one size, and a code the source withholds is not in the row.
import { describe, expect, it } from "vitest";
import { selectionDetail, selectionHref, selectionItem, type ExplorerFormatRow } from "@/components/ui/RangeExplorer/selection";

const RANGE = { id: "kronos-kore", name: "Kore", brand: "Kronos", href: "/en/collections/kronos-kore" };
const ONE: readonly ExplorerFormatRow[] = [{ format: "5x30 cm - 2”x12”", thickness: "8 mm", codes: { kaolin: "KO001" } }];
const TWO: readonly ExplorerFormatRow[] = [...ONE, { format: "60x120", thickness: "9 mm", codes: { kaolin: "KO101" } }];

describe("a saved tile selection", () => {
  it("carries the colour and the surface in its page's address, and keeps an address that is no page", () => {
    expect(selectionHref("/collections/kronos-kore", "kaolin", "natural")).toBe("/collections/kronos-kore?col=kaolin&sur=natural");
    expect(selectionHref("#", "kaolin", "natural")).toBe("#");
  });

  it("names the size, thickness and code only where the surface's one size row gives the colour a code", () => {
    expect(selectionDetail(ONE, "kaolin")).toEqual(["5x30 cm - 2”x12”", "8 mm", "KO001"]);
    expect(selectionDetail(ONE, "shell")).toEqual([]);
    expect(selectionDetail(TWO, "kaolin")).toEqual([]);
    expect(selectionDetail(undefined, "kaolin")).toEqual([]);
    expect(selectionDetail([{ format: "60x120", thickness: "9 mm", grip: "Grip", label: "2.0", codes: { a: "X1" } }], "a")).toEqual(["60x120 cm", "9 mm", "Grip", "2.0", "X1"]);
  });

  it("is saved with that address and those words, under the same id from either language's page", () => {
    const choice = { colour: { id: "kaolin", name: "Kaolin" }, surface: { id: "natural", name: "Natural finish", description: "" } };
    const english = selectionItem(RANGE, choice, null, ONE);
    expect(english).toEqual({
      id: "kronos-kore-kaolin-natural",
      kind: "selection",
      name: "Kore Kaolin Natural finish",
      brand: "Kronos",
      href: "/en/collections/kronos-kore?col=kaolin&sur=natural",
      sel: "Kaolin · Natural finish · 5x30 cm - 2”x12” · 8 mm · KO001",
    });
    expect(selectionItem({ ...RANGE, href: "/collections/kronos-kore" }, choice, null, ONE).id).toBe(english.id);
  });
});

describe("the band's samples request (round 17, wave 5)", () => {
  const choice = { colour: { id: "kaolin", name: "Kaolin" }, surface: { id: "natural", name: "Natural finish", description: "" } };

  it("attaches the chosen colour and surface at the address a saved selection has, with the same words", async () => {
    const { selectionEnquiry } = await import("@/components/ui/RangeExplorer/selection");
    expect(selectionEnquiry({ ...RANGE, href: "/collections/kronos-kore" }, choice, ONE)).toEqual({
      id: "choice:kronos-kore-kaolin-natural",
      kind: "choice",
      label: "Kronos Kore · Kaolin · Natural finish · 5x30 cm - 2”x12” · 8 mm · KO001",
      href: "/collections/kronos-kore?col=kaolin&sur=natural",
    });
    expect(selectionEnquiry(RANGE, { ...choice, colour: { id: "shell", name: "Shell" } }, TWO).label).toBe("Kronos Kore · Shell · Natural finish");
  });
});
