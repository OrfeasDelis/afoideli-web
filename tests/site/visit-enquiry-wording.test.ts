// Round 17, wave 8 (CN-15; the owner's answer of 22 November: «Κλείστε ραντεβού» / "Book a visit" for every visit,
// «Αίτημα» / "Enquiry" throughout): one action, one name in each language. Every link or button that leads a visitor to
// book a showroom visit reads «Κλείστε ραντεβού» / "Book a visit" (the footer's and Home's «↗» kept where the design draws
// it), where five wordings stood; and where the Greek names the enquiry («αίτημα» in any of its forms) the English names it
// "enquiry", never "request". The system's own words that messages replace are noted in messages/register.json, which the
// parity tests read (tests/parity/dictionary.test.ts).
import { describe, expect, it } from "vitest";
import el from "../../messages/el.json";
import en from "../../messages/en.json";
import register from "../../messages/register.json";

type Messages = { readonly [key: string]: string | Messages };

/** Every message by its dotted key. */
function leaves(messages: Messages, prefix = ""): ReadonlyMap<string, string> {
  return new Map(
    Object.entries(messages).flatMap(([key, value]) => {
      const path = prefix === "" ? key : `${prefix}.${key}`;
      return typeof value === "string" ? [[path, value] as const] : [...leaves(value, path)];
    }),
  );
}

const EL = leaves(el as Messages);
const EN = leaves(en as Messages);

/** The keys of every action that leads a visitor to book a showroom visit, and where each stands. */
const VISIT_ACTIONS: ReadonlyMap<string, string> = new Map([
  ["ds.visit", "the assist block under every listing, and a listing's empty state (Contact, the showroom request)"],
  ["ds.book", "each showroom's card, and the showroom page's opener"],
  ["site.shell.planVisit", "the footer's «Επίσκεψη» column, on every page (Contact)"],
  ["site.showrooms.planVisit", "Home's showroom cards, and a collection page's showrooms column"],
]);

/**
 * Strings whose Greek names the enquiry and whose English keeps "request": none on the site's pages. The design system's
 * demonstration form shows its notices only on the preview route, which stands as the system wrote it (CLAUDE.md 1).
 */
const PREVIEW_ONLY: ReadonlySet<string> = new Set(["tpl.enquiryForm.demoSummary", "tpl.enquiryForm.demoSummaryAbout"]);

describe("the showroom visit", () => {
  it.each([...VISIT_ACTIONS])("%s reads «Κλείστε ραντεβού» / “Book a visit” (%s)", (key) => {
    expect(EL.get(key)).toMatch(/^Κλείστε ραντεβού(?: ↗)?$/u);
    expect(EN.get(key)).toMatch(/^Book a visit(?: ↗)?$/u);
  });

  it("is named no other way by any action of the site", () => {
    const others = [...EL].filter(([key, value]) => !VISIT_ACTIONS.has(key) && /^(?:Ραντεβού σε showroom|Σχεδιάστε μια επίσκεψη|Προγραμματίστε επίσκεψη)/u.test(value));
    expect(others).toEqual([]);
    expect([...EN].filter(([, value]) => /^(?:Plan a visit|Book a showroom visit)/u.test(value))).toEqual([]);
  });
});

describe("the enquiry", () => {
  it("is “enquiry” in English wherever the Greek says «αίτημα», on every page of the site", () => {
    const requests = [...EL]
      .filter(([key, value]) => /αίτημ|αιτήμ/iu.test(value) && !PREVIEW_ONLY.has(key))
      .flatMap(([key]) => (/\brequest\b/iu.test(EN.get(key) ?? "") ? [`${key}: ${EN.get(key)}`] : []));
    expect(requests).toEqual([]);
  });

  it("notes in the register where messages replace the system's own words", () => {
    expect(register.visit.replacement).toEqual({ el: "Κλείστε ραντεβού", en: "Book a visit" });
    expect(register.request.replacement).toEqual({ el: "Αίτημα", en: "Enquiry" });
    expect(register.availability.replacement.en).toBe("Availability is confirmed with your enquiry.");
  });
});
