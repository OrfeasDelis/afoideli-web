// components/site/finish-link.ts: the rules that link a product's finishes to its photographs. Choosing a finish shows
// its photograph, or says there is none and leaves the stage as it is; choosing a photograph selects the finish it
// shows, keeping the current finish when it shows that photograph too. Pure functions, so every rule is proved without
// a page.
import { describe, expect, it } from "vitest";
import {
  chooseFinish,
  chooseImage,
  finishShowing,
  firstChoosable,
  initialLink,
  photographOf,
  type FinishChoice,
} from "@/components/site/finish-link";

const FINISHES: readonly FinishChoice[] = [
  { id: "steel", name: "Brushed steel", image: 0 },
  { id: "gold", name: "Gold", image: 1 },
  { id: "brass", name: "Brass", image: 1 },
  { id: "black", name: "Black" },
  { id: "retired", name: "Retired", status: "unavailable", image: 2 },
];

describe("photographOf", () => {
  it("gives the position a finish names, and null for a finish with none, an unknown id or no choice", () => {
    expect(photographOf(FINISHES, "gold")).toBe(1);
    expect(photographOf(FINISHES, "steel")).toBe(0);
    expect(photographOf(FINISHES, "black")).toBeNull();
    expect(photographOf(FINISHES, "nope")).toBeNull();
    expect(photographOf(FINISHES, null)).toBeNull();
  });
});

describe("firstChoosable", () => {
  it("is the first finish that is not unavailable, and null when there is none", () => {
    expect(firstChoosable(FINISHES)).toBe("steel");
    expect(firstChoosable([{ id: "a", name: "A", status: "unavailable" }])).toBeNull();
    expect(firstChoosable([])).toBeNull();
  });
});

describe("finishShowing", () => {
  it("is the first finish that shows the photograph", () => {
    expect(finishShowing(FINISHES, 1, null)).toBe("gold");
  });

  it("keeps the current finish when it shows that photograph too", () => {
    expect(finishShowing(FINISHES, 1, "brass")).toBe("brass");
  });

  it("is null when no finish shows it, and never an unavailable finish", () => {
    expect(finishShowing(FINISHES, 5, "gold")).toBeNull();
    expect(finishShowing(FINISHES, 2, "gold")).toBeNull();
  });
});

describe("initialLink", () => {
  it("starts on the first choosable finish and its photograph, with nothing to say", () => {
    expect(initialLink(FINISHES)).toEqual({ finish: "steel", image: 0, notice: null });
  });

  it("starts on the first photograph when the first finish shows none", () => {
    expect(initialLink([{ id: "black", name: "Black" }, { id: "gold", name: "Gold", image: 3 }])).toEqual({ finish: "black", image: 0, notice: null });
  });

  it("starts on no finish when none can be chosen", () => {
    expect(initialLink([{ id: "a", name: "A", status: "unavailable" }])).toEqual({ finish: null, image: 0, notice: null });
  });
});

describe("chooseFinish", () => {
  const start = initialLink(FINISHES);

  it("moves the stage to the finish's photograph and says which finish it shows", () => {
    expect(chooseFinish(FINISHES, start, "gold")).toEqual({ finish: "gold", image: 1, notice: { kind: "shown", finish: "Gold" } });
  });

  it("leaves the stage as it is, and says so, for a finish with no photograph", () => {
    const next = chooseFinish(FINISHES, chooseFinish(FINISHES, start, "gold"), "black");
    expect(next).toEqual({ finish: "black", image: 1, notice: { kind: "none", finish: "Black" } });
  });

  it("refuses a finish that is unavailable, or that the product does not have, and changes nothing", () => {
    expect(chooseFinish(FINISHES, start, "retired")).toBe(start);
    expect(chooseFinish(FINISHES, start, "nope")).toBe(start);
  });
});

describe("chooseImage", () => {
  const start = initialLink(FINISHES);

  it("selects the finish that shows the photograph", () => {
    expect(chooseImage(FINISHES, start, 1)).toEqual({ finish: "gold", image: 1, notice: { kind: "shown", finish: "Gold" } });
  });

  it("keeps the current finish when it shows that photograph too", () => {
    const brass = chooseFinish(FINISHES, start, "brass");
    expect(chooseImage(FINISHES, brass, 1).finish).toBe("brass");
  });

  it("keeps the current finish, with nothing to say, for a photograph no finish shows", () => {
    expect(chooseImage(FINISHES, start, 4)).toEqual({ finish: "steel", image: 4, notice: null });
  });
});
