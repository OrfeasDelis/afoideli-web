// lib/mail/item-label.ts: what an enquiry calls a record, built from content's names, never from the visitor's words,
// so that no visitor writes a line the email presents as the site's own. A product named only by a code is called by
// its brand, its collection and the code, as the owner chose.
import { describe, expect, it } from "vitest";
import { isCodeName, productLabel, productRequestName, recordLabel } from "@/lib/mail/item-label";

describe("item labels", () => {
  it("knows a name that is only a code", () => {
    for (const name of ["24028436", "42021804WF", "5002E010B+4400M111A", "KR BMD", "BROWNIE AWB"]) expect(isCodeName(name), name).toBe(true);
    for (const name of ["Back to wall one hole bidet", "Wall-hung toilet - RIMLESS", "Kore", "Νιπτήρας", ""]) expect(isCodeName(name), name).toBe(false);
  });

  it("names a product by a code with its brand and collection, and another by its brand", () => {
    expect(productLabel({ name: "24028436", brand: "Fantini", collection: "Nostromo" })).toBe("Fantini Nostromo 24028436");
    expect(productLabel({ name: "Back to wall one hole bidet", brand: "Ceramica Cielo", collection: "Enjoy" })).toBe("Ceramica Cielo Back to wall one hole bidet");
    expect(productLabel({ name: "BROWNIE AWB", brand: "Decor Walther", collection: "Brownie" })).toBe("Decor Walther BROWNIE AWB");
    expect(productLabel({ name: "24028436", brand: "Fantini", collection: null })).toBe("Fantini 24028436");
  });

  it("names a collection with its brand, once", () => {
    expect(recordLabel({ name: "Kore", brand: "Kronos" })).toBe("Kronos Kore");
    expect(recordLabel({ name: "Kronos Kore", brand: "Kronos" })).toBe("Kronos Kore");
    expect(recordLabel({ name: "Fantini" })).toBe("Fantini");
  });

  it("gives a product's band its own name, or its full label when that is only a code", () => {
    expect(productRequestName({ name: "24028436", brand: "Fantini", collection: "Nostromo" })).toBe("Fantini Nostromo 24028436");
    expect(productRequestName({ name: "Back to wall one hole bidet", brand: "Ceramica Cielo", collection: "Enjoy" })).toBe("Back to wall one hole bidet");
  });
});
