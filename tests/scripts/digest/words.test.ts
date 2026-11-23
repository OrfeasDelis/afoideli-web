// The site's one list of the words the makers print inside the values a page shows, and their Greek (round 17: the owner's
// answers of 22 November, «Add Greek for the words; figures and names stay as printed», for technical values and headings
// and for sizes; wave 8, RD-16: one list and one function for both, where wave 6 had a list in code for the tables and one
// per sidecar for the sizes). A form is replaced only where it stands as a whole word; every other character of the
// printed text is kept, so figures, units, classes, codes, norms and names are as printed. The test values below are the
// makers' own, as the records print them.
import { describe, expect, it } from "vitest";
import { technicalNote } from "../../../scripts/lib/digest/technical.ts";
import { greekWords, SITE_WORDS } from "../../../scripts/lib/digest/words.ts";


/**
 * What is left of a text once the glossary's forms (printed) or their Greek are taken out: it must not change. The longest
 * form goes first, as the list matches them, so that a short one inside a longer («υγρό» in «Ανθυγρό MDF») is not cut.
 */
const rest = (text: string, forms: readonly string[]): string => [...forms].sort((a, b) => b.length - a.length).reduce((left, form) => left.split(form).join("§"), text);

describe("the site's word list", () => {
  it("lists each printed form once, each with its Greek and where it is printed", () => {
    const forms = SITE_WORDS.flatMap((word) => word.printed);
    expect(new Set(forms).size).toBe(forms.length);
    for (const word of SITE_WORDS) {
      expect(word.printed.length).toBeGreaterThan(0);
      expect(word.el.trim()).not.toBe("");
      expect(word.where.trim()).not.toBe("");
      for (const form of word.printed) expect(form.trim()).toBe(form);
    }
  });

  it("holds the words of the sizes as well as those of the technical tables: one list", () => {
    const forms = SITE_WORDS.flatMap((word) => word.printed);
    expect(forms).toEqual(expect.arrayContaining(["width", "length", "Value required", "GRUPPO"]));
    expect(greekWords("width 190 mm. – length 1.900 mm**")).toEqual({ el: "πλάτος 190 mm. – μήκος 1.900 mm**", words: ["width", "length"] });
  });

  it("matches a word whole and in the capitals it is printed in", () => {
    expect(greekWords("width 190 mm. – Width 2 mm – widths 380 mm").el).toBe("πλάτος 190 mm. – Width 2 mm – widths 380 mm");
  });

  it.each([
    ["Value required", "Απαιτούμενη τιμή", ["Value required"]],
    ["R10 15x15 and 7,4x15 – Matt; R11 30,2x30,2 su rete / on net – Matt", "R10 15x15 και 7,4x15 – ματ; R11 30,2x30,2 σε πλέγμα – ματ", ["and", "Matt", "su rete / on net"]],
    ["B 15x15 and 7,4x15 – Matt; C 30,2x30,2 su rete / on net – Matt", "B 15x15 και 7,4x15 – ματ; C 30,2x30,2 σε πλέγμα – ματ", ["and", "Matt", "su rete / on net"]],
    ["> 0,77 matt", "> 0,77 ματ", ["matt"]],
    ["53 asciutto/dry - Matt; 38 bagnato/wet - Matt", "53 στεγνό - ματ; 38 υγρό - ματ", ["asciutto/dry", "Matt", "bagnato/wet"]],
    ["UNI EN 14411 G - GRUPPO BIA", "UNI EN 14411 G - ομάδα BIA", ["GRUPPO"]],
    ["RIGID PANELS 3000 (GRAIN DIRECTION) × 1200 MM · FLEXIBLE PANELS 3000 (GRAIN DIRECTION) × 1200 MM", "Άκαμπτα πάνελ 3000 (κατεύθυνση νερών) × 1200 MM · Εύκαμπτα πάνελ 3000 (κατεύθυνση νερών) × 1200 MM", ["RIGID PANELS", "GRAIN DIRECTION", "FLEXIBLE PANELS"]],
    ["SHEETS 3130 (GRAIN DIRECTION) × 600 MM", "Φύλλα 3130 (κατεύθυνση νερών) × 600 MM", ["SHEETS", "GRAIN DIRECTION"]],
    ["18 mm (3 vuoto + 15 pieno) / (3 empty + 15 full)", "18 mm (3 κενό + 15 πλήρες) / (3 κενό + 15 πλήρες)", ["vuoto", "pieno", "empty", "full"]],
    // Round 17, wave 8: the owner's «Yes, the same rule» for Street's «prof.», the depth its article lines print.
    ["STREET2040/STREET1040 prof. 40 + STREET4045/STREET4054/STREET4072 prof. 40", "STREET2040/STREET1040 βάθος 40 + STREET4045/STREET4054/STREET4072 βάθος 40", ["prof."]],
    // Round 17, wave 9: the owner's «Greek words here too» for 4Design's substrates and finish types; the classes NAF and
    // CARB2 and the abbreviation (NWF) as printed.
    [
      "STANDARD MDF · FIRE-RETARDANT MDF · MOISTURE-RESISTANT MDF · NAF MDF · CARB2 MDF · BLACK-CORE MDF · PLYWOOD · NON-WOVEN FABRIC (NWF)",
      "Απλό MDF · Βραδύκαυστο MDF · Ανθυγρό MDF · NAF MDF · CARB2 MDF · MDF με μαύρο πυρήνα · Κόντρα πλακέ · Μη υφασμένο ύφασμα (NWF)",
      ["STANDARD MDF", "FIRE-RETARDANT MDF", "MOISTURE-RESISTANT MDF", "BLACK-CORE MDF", "PLYWOOD", "NON-WOVEN FABRIC"],
    ],
    ["RECONSTITUTED WOOD VENEER · BAMBOO · RAW MDF", "Ανασυνθεμένος καπλαμάς ξύλου · Μπαμπού · Ακατέργαστο MDF", ["RECONSTITUTED WOOD VENEER", "BAMBOO", "RAW MDF"]],
    ["NATURAL WOOD VENEER · RECONSTITUTED WOOD VENEER · MELAMINE FINISH", "Φυσικός καπλαμάς ξύλου · Ανασυνθεμένος καπλαμάς ξύλου · Φινίρισμα μελαμίνης", ["NATURAL WOOD VENEER", "RECONSTITUTED WOOD VENEER", "MELAMINE FINISH"]],
    // Round 17, wave 9: the owner's «Greek words through the same list, as in the technical tables» for Street's
    // configurations; codes, figures and the material's name as printed.
    ["OFF CENTER SINK WITH CANAL", "Νιπτήρας εκτός κέντρου με κανάλι", ["OFF CENTER SINK", "WITH CANAL"]],
    ["CENTERED SINK", "Νιπτήρας στο κέντρο", ["CENTERED SINK"]],
    ["DOUBLE SINK WITH CANAL", "Διπλός νιπτήρας με κανάλι", ["DOUBLE SINK", "WITH CANAL"]],
    ["TOP WITH BACKSPLASH", "Επιφάνεια με ποδιά", ["TOP WITH BACKSPLASH"]],
    ["WITH CLOSED SIDES", "Με κλειστά πλαϊνά", ["WITH CLOSED SIDES"]],
    ["TOP WITH CLOSED SIDES", "Επιφάνεια με κλειστά πλαϊνά", ["TOP WITH CLOSED SIDES"]],
    ["WITHIN WALLS", "Μεταξύ τοίχων", ["WITHIN WALLS"]],
    ["Left version", "Αριστερή εκδοχή", ["Left version"]],
    ["Power supply DC 12V", "Ηλεκτρική τροφοδοσία DC 12V", ["Power supply"]],
    ["Marble as per our samples or Moodlight.", "Μάρμαρο σύμφωνα με τα δείγματα του κατασκευαστή ή Moodlight.", ["Marble as per our samples or Moodlight"]],
    ["Marble or Moodlight", "Μάρμαρο ή Moodlight", ["Marble or Moodlight"]],
    ["NO", "Όχι", ["NO"]],
  ])("gives «%s» the Greek of its words only: «%s»", (printed, greek, words) => {
    const result = greekWords(printed);

    expect(result.el).toBe(greek);
    expect(result.words).toEqual(words);
    const english = SITE_WORDS.flatMap((word) => word.printed);
    const greekForms = SITE_WORDS.map((word) => word.el);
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
    ["a maker's article codes", "STREET2040/STREET1040 + STREET4045/STREET4054/STREET4072"],
    ["«prof.» in other capitals than printed, or inside another word (Street's assembly manual's «PROF. 47», «professional»)", "ART. STREET24754 PROF. 47, professional"],
    ["a material's class, a name: MDF, NAF, CARB2, NWF", "NAF MDF · CARB2 MDF · MDF (NWF)"],
    ["«NO» inside a word or in other capitals, and a material's name alone", "NON-STOP · No · NOT · NOs · Moodlight"],
  ])("leaves %s as printed", (_, printed) => {
    expect(greekWords(printed)).toEqual({ el: printed, words: [] });
  });

  it("names, in the record's unknown, each word the Greek translates and its Greek, once, in order", () => {
    expect(technicalNote([])).toEqual([]);
    expect(technicalNote(["Value required", "and", "Matt", "matt", "and"])).toEqual([
      "The source prints no Greek: on the Greek page the technical table gives the printed words «Value required» as «Απαιτούμενη τιμή», «and» as «και» and «Matt», «matt» as «ματ», through the site's word list (scripts/lib/digest/words.ts); figures, units, classes, codes, norms and names stay as printed, and the English page shows the table as printed. The Greek awaits the owner's review.",
    ]);
  });
});
