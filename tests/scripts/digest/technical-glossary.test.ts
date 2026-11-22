// The site's one glossary of the words the makers print inside technical values and column headings (round 17, wave 6:
// the owner's answer «Add Greek for the words; figures and names stay as printed»). A form is replaced only where it stands
// as a whole word; every other character of the printed text is kept, so figures, units, classes, codes, norms and names
// are as printed. The test values below are the makers' own, as the records print them.
import { describe, expect, it } from "vitest";
import { greekWords, TECHNICAL_WORDS, technicalNote } from "../../../scripts/lib/digest/technical-glossary.ts";

/** What is left of a text once the glossary's forms (printed) or their Greek are taken out: it must not change. */
const rest = (text: string, forms: readonly string[]): string => forms.reduce((left, form) => left.split(form).join("§"), text);

describe("the technical glossary", () => {
  it("lists each printed form once, each with its Greek and where it is printed", () => {
    const forms = TECHNICAL_WORDS.flatMap((word) => word.printed);
    expect(new Set(forms).size).toBe(forms.length);
    for (const word of TECHNICAL_WORDS) {
      expect(word.printed.length).toBeGreaterThan(0);
      expect(word.el.trim()).not.toBe("");
      expect(word.where.trim()).not.toBe("");
      for (const form of word.printed) expect(form.trim()).toBe(form);
    }
  });

  it.each([
    ["Value required", "Απαιτούμενη τιμή", ["Value required"]],
    ["R10 15x15 and 7,4x15 – Matt; R11 30,2x30,2 su rete / on net – Matt", "R10 15x15 και 7,4x15 – ματ; R11 30,2x30,2 σε πλέγμα – ματ", ["and", "Matt", "su rete / on net"]],
    ["B 15x15 and 7,4x15 – Matt; C 30,2x30,2 su rete / on net – Matt", "B 15x15 και 7,4x15 – ματ; C 30,2x30,2 σε πλέγμα – ματ", ["and", "Matt", "su rete / on net"]],
    ["> 0,77 matt", "> 0,77 ματ", ["matt"]],
    ["53 asciutto/dry - Matt; 38 bagnato/wet - Matt", "53 στεγνό - ματ; 38 υγρό - ματ", ["asciutto/dry", "Matt", "bagnato/wet"]],
    ["UNI EN 14411 G - GRUPPO BIA", "UNI EN 14411 G - ομάδα BIA", ["GRUPPO"]],
  ])("gives «%s» the Greek of its words only: «%s»", (printed, greek, words) => {
    const result = greekWords(printed);

    expect(result.el).toBe(greek);
    expect(result.words).toEqual(words);
    const english = TECHNICAL_WORDS.flatMap((word) => word.printed);
    const greekForms = TECHNICAL_WORDS.map((word) => word.el);
    expect(rest(result.el, greekForms)).toBe(rest(printed, english));
  });

  it.each([
    ["a figure, a unit or a class", "≥ 5 N/mm²"],
    ["a name or a code", "82.10 SIVAK"],
    ["a word inside another word («Matt» in a surface named «Matte», «and» in «Sandstone»)", "MATTE SILK, Matte, Sandstone"],
    ["a form in other capitals than printed", "MATT; AND"],
    ["an abbreviation whose meaning the sheet does not print («Sp»), and «min», kept as printed", "Sp> 7,5 min 1100"],
    ["the pendulum's slider, a name", "PTV > 36 (slider 96)"],
    ["a norm", "METODO BCRA"],
    ["a maker's article designation", "STREET2040/STREET1040 prof. 40 + STREET4045/STREET4054/STREET4072 prof. 40"],
  ])("leaves %s as printed", (_, printed) => {
    expect(greekWords(printed)).toEqual({ el: printed, words: [] });
  });

  it("names, in the record's unknown, each word the Greek translates and its Greek, once, in order", () => {
    expect(technicalNote([])).toEqual([]);
    expect(technicalNote(["Value required", "and", "Matt", "matt", "and"])).toEqual([
      "The source prints no Greek: on the Greek page the technical table gives the printed words «Value required» as «Απαιτούμενη τιμή», «and» as «και» and «Matt», «matt» as «ματ», through the site's technical glossary (scripts/lib/digest/technical-glossary.ts); figures, units, classes, codes, norms and names stay as printed, and the English page shows the table as printed. The Greek awaits the owner's review.",
    ]);
  });
});
