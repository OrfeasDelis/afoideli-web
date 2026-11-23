// A technical table's column headings (round 17, wave 6): a heading is text, a plain string where it is written one way in
// both languages (a thickness, a colour, a product's name, as printed) or Greek and English where the Greek page gives the
// printed words in Greek («Value required» as «Απαιτούμενη τιμή»). Each page shows its own language; the English page
// shows the heading as printed. A cell's words follow the same rule; figures, units, classes, codes and names are as
// printed on both pages.
import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));

import { getCollection } from "@/lib/content";
import { TechTable } from "@/lib/content/schemas/shared";
import { greekWords } from "../../scripts/lib/digest/words.ts";

const TABLE = {
  columns: [{ el: "Απαιτούμενη τιμή", en: "Value required" }, "6 mm"],
  source: { el: "Τεχνικό φύλλο", en: "Technical sheet" },
  rows: [{ label: { el: "Υδαταπορρόφηση", en: "Water absorption" }, norm: "ISO 10545-3", values: ["≤ 0,5%", "0,08%"] }],
};

describe("a technical table's column headings", () => {
  it("are plain strings or text in both languages, never empty", () => {
    expect(TechTable.safeParse(TABLE).success).toBe(true);
    expect(TechTable.safeParse({ ...TABLE, columns: ["6 mm", "9 mm"] }).success).toBe(true);
    expect(TechTable.safeParse({ ...TABLE, columns: ["", "9 mm"] }).success).toBe(false);
    expect(TechTable.safeParse({ ...TABLE, columns: [{ el: "Απαιτούμενη τιμή" }, "9 mm"] }).success).toBe(false);
  });

  it.each([
    ["mutina-din", ["Απαιτούμενη τιμή", "DIN"], ["Value required", "DIN"]],
    ["mutina-emisferi", ["Απαιτούμενη τιμή", "Emisferi"], ["Value required", "Emisferi"]],
    ["mutina-faces-figures", ["Απαιτούμενη τιμή", "Faces & Figures", "Body"], ["Value required", "Faces & Figures", "Body"]],
    ["euval-matheria", ["Απαιτούμενη τιμή", "82.10 SIVAK"], ["Value required", "82.10 SIVAK"]],
    ["florim-glam-luxe", ["6\u00A0mm", "9\u00A0mm"], ["6\u00A0mm", "9\u00A0mm"]],
    ["kronos-pierre-vive", ["6mm 120x280", "9mm", "9mm GRIP", "SKE 2.0"], ["6mm 120x280", "9mm", "9mm GRIP", "SKE 2.0"]],
  ])("read on %s's pages in each page's language", async (slug, greek, english) => {
    const el = (await getCollection("el", slug))?.technical?.columns ?? [];
    const en = (await getCollection("en", slug))?.technical?.columns ?? [];

    expect(el.slice(0, greek.length)).toEqual(greek);
    expect(en.slice(0, english.length)).toEqual(english);
  });

  // Round 17, wave 8: the owner's «Yes, the same rule» for Street's «prof.», the depth its article lines print: «βάθος» on
  // the Greek page, in the headings and in the configurations table alike, the codes and figures as printed; the English
  // page as printed. Wave 9 («Greek words through the same list, as in the technical tables»): the table's other cells
  // give the list's words in Greek too, and nothing else.
  it("give Street's «prof.» as «βάθος» on its Greek page, in the headings and the configurations alike, and as printed in English", async () => {
    const printed = ["STREET2040/STREET1040 prof. 40 + STREET4045/STREET4054/STREET4072 prof. 40", "STREET2047/STREET1047 prof. 47 + STREET4745/STREET4754/STREET4772 prof. 47"];
    const greek = printed.map((heading) => heading.replaceAll("prof.", "βάθος"));
    const el = await getCollection("el", "antonio-lupi-street");
    const en = await getCollection("en", "antonio-lupi-street");

    expect(el?.technical?.columns).toEqual(greek);
    expect(en?.technical?.columns).toEqual(printed);
    const articles = (view: typeof el) => (view?.configurations?.rows ?? []).map((row) => row.cells.article ?? "");
    expect(articles(en).length).toBe(44);
    for (const [at, article] of articles(en).entries()) {
      expect(article, `row ${at}`).toMatch(/ prof\. 4[07]/u);
      expect(articles(el)[at], `row ${at}`).toBe(article.replaceAll("prof.", "βάθος"));
    }
    for (const [at, row] of (en?.configurations?.rows ?? []).entries()) {
      for (const [key, cell] of Object.entries(row.cells)) if (key !== "article") expect(el?.configurations?.rows[at]?.cells[key], `row ${at} ${key}`).toBe(cell === null ? null : greekWords(cell).el);
    }
  });
});

describe("a technical value's printed words", () => {
  const row = async (locale: "el" | "en", slug: string, label: string, norm: string) =>
    (await getCollection(locale, slug))?.technical?.rows.find((item) => item.label === label && item.norm === norm)?.values;

  it("are Greek on DIN's Greek page and as printed on its English page", async () => {
    expect(await row("el", "mutina-din", "Αντιολισθητικότητα", "DIN 51130-04")).toEqual(["–", "R10 15x15 και 7,4x15 – ματ; R11 30,2x30,2 σε πλέγμα – ματ"]);
    expect(await row("en", "mutina-din", "slip resistance", "DIN 51130-04")).toEqual(["–", "R10 15x15 and 7,4x15 – Matt; R11 30,2x30,2 su rete / on net – Matt"]);
    expect((await row("el", "mutina-din", "BS 7976-2", ""))?.[1]).toBe("53 στεγνό - ματ; 38 υγρό - ματ");
    expect((await row("en", "mutina-din", "BS 7976-2", ""))?.[1]).toBe("53 asciutto/dry - Matt; 38 bagnato/wet - Matt");
    expect((await row("el", "mutina-din", "DCOF", ""))?.[1]).toBe("> 0,77 ματ");
  });

  it("keep a standard's group in Greek on Pierre Vive's Greek page", async () => {
    expect((await row("el", "kronos-pierre-vive", "Συμμόρφωση με πρότυπα", ""))?.[0]).toBe("UNI EN 14411 G - ομάδα BIA");
    expect((await row("en", "kronos-pierre-vive", "COMPLIANT WITH STANDARDS", ""))?.[0]).toBe("UNI EN 14411 G - GRUPPO BIA");
  });
});
